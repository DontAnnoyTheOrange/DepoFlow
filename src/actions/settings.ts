"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFail, denied, invalid } from "@/lib/action-utils";
import { requireUser } from "@/lib/auth";
import { memberSchema, passwordSchema, profileSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function saveProfile(_: string | null, input: unknown): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update(parsed.data).eq("id", me.id).select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved" };
}

export async function changePassword(_: string | null, input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Password changed" };
}

export async function updateMember(id: string, input: unknown): Promise<ActionResult> {
  const me = await requireUser();
  if (me.role !== "super_admin") return { ok: false, message: "Only a Super Admin can manage team access." };
  const parsed = memberSchema.safeParse(input);
  if (!parsed.success || !z.guid().safeParse(id).success) return { ok: false, message: "That change is not valid." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update(parsed.data).eq("id", id).select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: "Team access updated" };
}
