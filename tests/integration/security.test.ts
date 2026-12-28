import { beforeAll, describe, expect, it } from "vitest";
import { anonymous, signIn } from "./helpers";

type Session = Awaited<ReturnType<typeof signIn>>;
let admin: Session, manager: Session, rep1: Session, rep2: Session, disabled: Session;
let companyId: string, contactId: string, dealId: string, taskId: string;
const TABLES = ["profiles", "companies", "contacts", "deals", "activities", "tasks"] as const;
const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString();

beforeAll(async () => {
  [admin, manager, rep1, rep2, disabled] = await Promise.all(
    (["admin", "manager", "rep1", "rep2", "disabled"] as const).map(signIn),
  );
});

describe("authentication", () => {
  it("rejects wrong passwords (FR-001)", async () => {
    const { error } = await anonymous().auth.signInWithPassword({ email: "rep1@test.local", password: "wrong" });
    expect(error).not.toBeNull();
  });
  it("refuses public sign-up", async () => {
    const { error } = await anonymous().auth.signUp({ email: "stranger@test.local", password: "Test-password-123" });
    expect(error).not.toBeNull();
  });
  it("gives anonymous visitors nothing (FR-004)", async () => {
    for (const table of TABLES) {
      const { data, error } = await anonymous().from(table).select("id");
      expect(error, table).not.toBeNull();
      expect(data).toBeNull();
    }
    expect((await anonymous().rpc("dashboard_metrics")).error).not.toBeNull();
    expect((await anonymous().rpc("find_duplicate_contacts", { p_email: "a@b.co", p_phone: "" })).error).not.toBeNull();
  });
  it("gives a disabled account nothing but its own profile (FR-069)", async () => {
    for (const table of TABLES.slice(1)) {
      const { data } = await disabled.db.from(table).select("id");
      expect(data, table).toEqual([]);
    }
    const own = await disabled.db.from("profiles").select("id");
    expect(own.data).toEqual([{ id: disabled.id }]);
    expect((await disabled.db.from("companies").insert({ name: "Nope" })).error).not.toBeNull();
    const enable = await disabled.db.from("profiles").update({ is_active: true }).eq("id", disabled.id).select();
    expect(enable.data).toEqual([]);
  });
});

describe("roles", () => {
  it("stops users promoting themselves (BR-011)", async () => {
    for (const s of [rep1, manager]) {
      const { error } = await s.db.from("profiles").update({ role: "super_admin" }).eq("id", s.id);
      expect(error).not.toBeNull();
    }
  });
  it("lets only the Super Admin manage others", async () => {
    const byManager = await manager.db.from("profiles").update({ is_active: false }).eq("id", rep2.id).select();
    expect(byManager.data).toEqual([]);
    const off = await admin.db.from("profiles").update({ is_active: false }).eq("id", rep2.id).select();
    expect(off.data).toHaveLength(1);
    // The existing session loses access immediately, without waiting for the token to expire.
    expect((await rep2.db.from("companies").select("id")).data).toEqual([]);
    await admin.db.from("profiles").update({ is_active: true }).eq("id", rep2.id);
    expect((await rep2.db.from("companies").select("id")).data?.length).toBeGreaterThan(0);
  });
});

describe("records and ownership", () => {
  it("lets a rep create a company, contact and deal of their own", async () => {
    const company = await rep1.db.from("companies").insert({ name: "Test Trading", created_by: rep2.id }).select().single();
    expect(company.error).toBeNull();
    expect(company.data?.created_by).toBe(rep1.id); // client-supplied author is ignored
    companyId = company.data!.id;
    const contact = await rep1.db
      .from("contacts")
      .insert({ first_name: "Test", last_name: "Person", email: "test.person@example.com", phone: "0917 123 4567", company_id: companyId, assigned_to: rep1.id })
      .select()
      .single();
    expect(contact.error).toBeNull();
    contactId = contact.data!.id;
    const deal = await rep1.db.from("deals").insert({ title: "Test deal", contact_id: contactId, value: 1000, assigned_to: rep1.id }).select().single();
    expect(deal.error).toBeNull();
    dealId = deal.data!.id;
  });

  it("hides another rep's contacts and deals, but not from managers", async () => {
    expect((await rep2.db.from("contacts").select("id").eq("id", contactId)).data).toEqual([]);
    expect((await rep2.db.from("deals").select("id").eq("id", dealId)).data).toEqual([]);
    expect((await manager.db.from("deals").select("id").eq("id", dealId)).data).toHaveLength(1);
    expect((await rep2.db.from("deals").update({ stage: "won" }).eq("id", dealId).select()).data).toEqual([]);
    expect((await rep2.db.from("activities").insert({ contact_id: contactId, activity_type: "note", description: "x" })).error).not.toBeNull();
    expect((await rep2.db.from("deals").insert({ title: "Steal", contact_id: contactId, assigned_to: rep2.id })).error).not.toBeNull();
  });

  it("only lets managers assign to someone else (BR-011)", async () => {
    expect((await rep1.db.from("contacts").insert({ first_name: "A", last_name: "B", assigned_to: rep2.id })).error).not.toBeNull();
    expect((await rep1.db.from("contacts").update({ assigned_to: rep2.id }).eq("id", contactId)).error).not.toBeNull();
    expect((await rep1.db.from("deals").update({ assigned_to: rep2.id }).eq("id", dealId)).error).not.toBeNull();
    expect((await manager.db.from("deals").update({ assigned_to: disabled.id }).eq("id", dealId)).error).not.toBeNull();
  });

  it("finds duplicates across owners without exposing contact details (FR-031)", async () => {
    const byPhone = await rep2.db.rpc("find_duplicate_contacts", { p_email: "", p_phone: "+63 917 123 4567" });
    expect(byPhone.data).toEqual([{ id: contactId, full_name: "Test Person", owner_name: "Rita Rep", matched_on: "phone" }]);
    const byEmail = await rep2.db.rpc("find_duplicate_contacts", { p_email: "TEST.person@example.com", p_phone: "" });
    expect(byEmail.data?.[0]?.matched_on).toBe("email");
  });
});

describe("pipeline history", () => {
  it("persists stage moves, records each one and stamps closing time (FR-044, FR-045)", async () => {
    for (const stage of ["contacted", "proposal", "won"] as const) {
      expect((await rep1.db.from("deals").update({ stage }).eq("id", dealId)).error).toBeNull();
    }
    const deal = await rep1.db.from("deals").select("stage, closed_at").eq("id", dealId).single();
    expect(deal.data?.stage).toBe("won");
    expect(deal.data?.closed_at).not.toBeNull();
    const history = await rep1.db.from("activities").select("description, created_by").eq("deal_id", dealId).order("created_at");
    expect(history.data?.map((a) => a.description)).toEqual([
      "Deal created in Lead",
      "Stage changed from Lead to Contacted",
      "Stage changed from Contacted to Proposal",
      "Stage changed from Proposal to Won",
    ]);
    expect(history.data?.every((a) => a.created_by === rep1.id)).toBe(true);
  });

  it("keeps history read-only and system-only (NFR-025)", async () => {
    const forged = await rep1.db.from("activities").insert({ deal_id: dealId, activity_type: "status_change", description: "fake" });
    expect(forged.error).not.toBeNull();
    expect((await admin.db.from("activities").delete().eq("deal_id", dealId)).error).not.toBeNull();
    expect((await admin.db.from("activities").update({ description: "edited" }).eq("deal_id", dealId)).error).not.toBeNull();
  });
});

describe("tasks", () => {
  it("sets completion time in the database (FR-065, BR-010)", async () => {
    const task = await rep1.db.from("tasks").insert({ title: "Call back", deal_id: dealId, assigned_to: rep1.id, due_at: tomorrow() }).select().single();
    expect(task.error).toBeNull();
    taskId = task.data!.id;
    expect(task.data?.contact_id).toBe(contactId);
    const done = await rep1.db.from("tasks").update({ status: "completed", completed_at: "2000-01-01T00:00:00Z" }).eq("id", taskId).select().single();
    expect(new Date(done.data!.completed_at!).getFullYear()).toBeGreaterThan(2000);
  });
  it("never deletes completed tasks, but allows open ones", async () => {
    expect((await admin.db.from("tasks").delete().eq("id", taskId).select()).data).toEqual([]);
    const reopened = await rep1.db.from("tasks").update({ status: "pending" }).eq("id", taskId).select().single();
    expect(reopened.data?.completed_at).toBeNull();
    expect((await rep2.db.from("tasks").delete().eq("id", taskId).select()).data).toEqual([]);
    expect((await rep1.db.from("tasks").delete().eq("id", taskId).select()).data).toHaveLength(1);
  });
  it("shows an assigned task to its assignee, and requires a linked record (BR-008, BR-009)", async () => {
    const t = await manager.db.from("tasks").insert({ title: "For Ramon", contact_id: contactId, assigned_to: rep2.id, due_at: tomorrow() }).select().single();
    expect(t.error).toBeNull();
    expect((await rep2.db.from("tasks").select("id").eq("id", t.data!.id)).data).toHaveLength(1);
    expect((await manager.db.from("tasks").insert({ title: "Orphan", assigned_to: rep1.id, due_at: tomorrow() })).error).not.toBeNull();
    expect((await rep1.db.from("tasks").insert({ title: "For other", contact_id: contactId, assigned_to: rep2.id, due_at: tomorrow() })).error).not.toBeNull();
  });
});

describe("tasks assigned across owners", () => {
  it("lets the assignee see the contact and complete the task, without taking over the contact", async () => {
    const t = await manager.db.from("tasks").insert({ title: "Help out", deal_id: dealId, assigned_to: rep2.id, due_at: tomorrow() }).select().single();
    expect(t.error).toBeNull();
    expect((await rep2.db.from("contacts").select("id").eq("id", contactId)).data).toHaveLength(1);
    expect((await rep2.db.from("contacts").update({ first_name: "Hijack" }).eq("id", contactId).select()).data).toEqual([]);
    expect((await rep2.db.from("deals").insert({ title: "Poach", contact_id: contactId, assigned_to: rep2.id })).error).not.toBeNull();
    const done = await rep2.db.from("tasks").update({ status: "completed" }).eq("id", t.data!.id).select();
    expect(done.error).toBeNull();
    expect(done.data).toHaveLength(1);
    // Access ends once no open task links the user to the contact.
    await manager.db.from("tasks").update({ status: "cancelled" }).eq("contact_id", contactId).eq("assigned_to", rep2.id).eq("status", "pending");
    expect((await rep2.db.from("contacts").select("id").eq("id", contactId)).data).toEqual([]);
  });
  it("still blocks re-pointing a task at a record the user cannot see", async () => {
    const own = await rep2.db.from("contacts").insert({ first_name: "Own", last_name: "Contact", assigned_to: rep2.id }).select().single();
    const t = await rep2.db.from("tasks").insert({ title: "Mine", contact_id: own.data!.id, assigned_to: rep2.id, due_at: tomorrow() }).select().single();
    const other = await manager.db.from("contacts").insert({ first_name: "Hidden", last_name: "Contact", assigned_to: rep1.id }).select().single();
    const moved = await rep2.db.from("tasks").update({ contact_id: other.data!.id }).eq("id", t.data!.id);
    expect(moved.error).not.toBeNull();
  });
});

describe("archiving and dashboard", () => {
  it("never hard-deletes business records (BR-013)", async () => {
    for (const table of ["companies", "contacts", "deals"] as const) {
      expect((await admin.db.from(table).delete().eq("id", companyId)).error, table).not.toBeNull();
    }
  });
  it("lets only managers archive companies (FR-020)", async () => {
    const archived_at = new Date().toISOString();
    expect((await rep1.db.from("companies").update({ archived_at }).eq("id", companyId)).error).not.toBeNull();
    expect((await manager.db.from("companies").update({ archived_at }).eq("id", companyId).select()).data).toHaveLength(1);
  });
  it("excludes won, lost and archived deals from pipeline value (BR-007) and scopes reps", async () => {
    const all = await manager.db.from("deals").select("value, stage").is("archived_at", null);
    const expected = all.data!.filter((d) => d.stage !== "won" && d.stage !== "lost").reduce((s, d) => s + d.value, 0);
    const team = (await manager.db.rpc("dashboard_metrics")).data as { pipeline_value: number; won_count: number; deals: number };
    expect(team.pipeline_value).toBe(expected);
    expect(team.won_count).toBe(all.data!.filter((d) => d.stage === "won").length);
    const mine = (await rep1.db.rpc("dashboard_metrics")).data as { deals: number };
    expect(mine.deals).toBeLessThan(team.deals);
  });
});
