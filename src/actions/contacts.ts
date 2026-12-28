"use server";

import { revalidatePath } from "next/cache";
import { dbFail, denied, invalid } from "@/lib/action-utils";
import { isManager, requireUser } from "@/lib/auth";
import { contactSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function saveContact(id: string | null, input: unknown, confirmedDuplicate = false): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { assigned_to, ...values } = parsed.data;
  const supabase = await createClient();

  if (!confirmedDuplicate && (values.email || values.phone)) {
    const { data: matches, error } = await supabase.rpc("find_duplicate_contacts", {
      p_email: values.email ?? "",
      p_phone: values.phone ?? "",
      p_exclude: id ?? undefined,
    });
    if (error) return dbFail(error);
    if (matches.length) {
      return {
        ok: false,
        message: "This may be a duplicate contact.",
        duplicates: matches.map((m) => `${m.full_name} (same ${m.matched_on}, owner: ${m.owner_name ?? "unassigned"})`),
      };
    }
  }

  // Reps always own what they create and cannot reassign (BR-011).
  const query = id
    ? supabase.from("contacts").update(isManager(me) ? { ...values, assigned_to } : values).eq("id", id)
    : supabase.from("contacts").insert({ ...values, assigned_to: isManager(me) ? assigned_to : me.id });
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Contact saved" : "Contact created", id: data.id };
}

export async function setContactArchived(id: string, archived: boolean): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: archived ? "Contact archived" : "Contact restored" };
}
