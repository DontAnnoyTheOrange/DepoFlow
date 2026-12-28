"use server";

import { revalidatePath } from "next/cache";
import { dbFail, denied, invalid } from "@/lib/action-utils";
import { requireUser } from "@/lib/auth";
import { companySchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function saveCompany(id: string | null, input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = companySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const query = id
    ? supabase.from("companies").update(parsed.data).eq("id", id)
    : supabase.from("companies").insert(parsed.data);
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Company saved" : "Company created", id: data.id };
}

export async function setCompanyArchived(id: string, archived: boolean): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: archived ? "Company archived" : "Company restored" };
}
