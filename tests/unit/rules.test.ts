import { describe, expect, it } from "vitest";
import { dayBounds, dueState, localInputToUtc, toLocalInput } from "@/lib/format";
import { activitySchema, companySchema, contactSchema, dealSchema, passwordSchema, taskSchema } from "@/lib/schemas";

const contact = { first_name: "Ana", last_name: "Cruz", email: "", phone: "", status: "lead", company_id: "", assigned_to: "" };
const anyId = "5eed0000-0002-4000-8000-000000000001";

describe("form validation", () => {
  it("requires first and last name (BR-001)", () => {
    expect(contactSchema.safeParse({ ...contact, first_name: "  " }).success).toBe(false);
    expect(contactSchema.safeParse({ ...contact, last_name: "" }).success).toBe(false);
  });
  it("turns blank optional fields into null and accepts its own output", () => {
    const first = contactSchema.parse(contact);
    expect(first).toMatchObject({ email: null, phone: null, company_id: null });
    expect(contactSchema.parse(first)).toEqual(first);
  });
  it("rejects bad email and phone", () => {
    expect(contactSchema.safeParse({ ...contact, email: "nope" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...contact, phone: "call me" }).success).toBe(false);
  });
  it("adds https to websites and rejects other schemes", () => {
    expect(companySchema.parse({ name: "A", website: "example.com" }).website).toBe("https://example.com");
    expect(companySchema.safeParse({ name: "A", website: "javascript://alert(1)" }).success).toBe(false);
  });
  it("requires a contact and a non-negative value on deals (BR-003)", () => {
    const deal = { title: "T", contact_id: anyId, company_id: "", value: "1,500.50", stage: "lead", expected_close_date: "", assigned_to: "", description: "" };
    expect(dealSchema.parse(deal).value).toBe(1500.5);
    expect(dealSchema.safeParse({ ...deal, contact_id: "" }).success).toBe(false);
    expect(dealSchema.safeParse({ ...deal, value: "-1" }).success).toBe(false);
    expect(dealSchema.safeParse({ ...deal, value: "" }).success).toBe(false);
  });
  it("requires a contact or deal on activities and tasks (BR-008)", () => {
    expect(activitySchema.safeParse({ activity_type: "note", description: "x", contact_id: "", deal_id: "" }).success).toBe(false);
    const task = { title: "T", description: "", contact_id: "", deal_id: "", assigned_to: "", priority: "low", status: "pending", due_at: "2026-12-30T09:00" };
    expect(taskSchema.safeParse(task).success).toBe(false);
    expect(taskSchema.safeParse({ ...task, contact_id: anyId }).success).toBe(true);
    expect(taskSchema.safeParse({ ...task, contact_id: anyId, due_at: "" }).success).toBe(false);
  });
  it("does not allow a user to write status-change activities", () => {
    expect(activitySchema.safeParse({ activity_type: "status_change", description: "x", contact_id: anyId }).success).toBe(false);
  });
  it("requires matching passwords of 12 characters or more", () => {
    expect(passwordSchema.safeParse({ password: "short", confirm: "short" }).success).toBe(false);
    expect(passwordSchema.safeParse({ password: "long-enough-123", confirm: "different-123" }).success).toBe(false);
  });
});

describe("dates and reminders", () => {
  const tz = "Asia/Manila";
  const now = new Date("2026-12-28T04:00:00Z"); // 12:00 in Manila

  it("converts local input to UTC and back", () => {
    expect(localInputToUtc("2026-12-28T12:00", tz)).toBe("2026-12-28T04:00:00.000Z");
    expect(toLocalInput("2026-12-28T04:00:00Z", tz)).toBe("2026-12-28T12:00");
    expect(localInputToUtc("garbage", tz)).toBeNull();
  });
  it("uses the local calendar day, not the UTC day (FR-011)", () => {
    expect(dayBounds(tz, now)).toEqual({ start: "2026-12-27T16:00:00.000Z", end: "2026-12-28T16:00:00.000Z" });
  });
  it("classifies overdue, today, upcoming and closed (FR-062, FR-063)", () => {
    const state = (due_at: string, status = "pending") => dueState({ due_at, status }, tz, now);
    expect(state("2026-12-28T03:59:00Z")).toBe("overdue");
    expect(state("2026-12-28T15:00:00Z")).toBe("today");
    expect(state("2026-12-28T16:30:00Z")).toBe("upcoming");
    expect(state("2026-12-01T00:00:00Z", "completed")).toBe("closed");
  });
});
