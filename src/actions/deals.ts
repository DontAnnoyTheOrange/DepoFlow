"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFail, denied, invalid } from "@/lib/action-utils";
import { isManager, requireUser } from "@/lib/auth";
import { Constants } from "@/lib/database.types";
import { STAGE_LABEL } from "@/lib/constants";
import { dealSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, DealStage } from "@/lib/types";

export async function saveDeal(id: string | null, input: unknown): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = dealSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { assigned_to, ...values } = parsed.data;
  const supabase = await createClient();
  const owner = isManager(me) ? (assigned_to ?? me.id) : me.id;
  const query = id
    ? supabase.from("deals").update(isManager(me) ? { ...values, assigned_to: owner } : values).eq("id", id)
    : supabase.from("deals").insert({ ...values, assigned_to: owner });
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Deal saved" : "Deal created", id: data.id };
}

export async function moveDeal(id: string, stage: DealStage): Promise<ActionResult> {
  await requireUser();
  const parsed = z.object({ id: z.guid(), stage: z.enum(Constants.public.Enums.deal_stage) }).safeParse({ id, stage });
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .update({ stage: parsed.data.stage })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: `Moved to ${STAGE_LABEL[parsed.data.stage]}` };
}

export async function setDealArchived(id: string, archived: boolean): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: archived ? "Deal archived" : "Deal restored" };
}
