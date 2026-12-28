"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFail, denied, invalid } from "@/lib/action-utils";
import { isManager, requireUser } from "@/lib/auth";
import { Constants } from "@/lib/database.types";
import { localInputToUtc } from "@/lib/format";
import { taskSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, TaskStatus } from "@/lib/types";

export async function saveTask(id: string | null, input: unknown): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { assigned_to, due_at, ...values } = parsed.data;
  const dueUtc = localInputToUtc(due_at, me.timezone);
  if (!dueUtc) return { ok: false, message: "Check the highlighted fields.", fieldErrors: { due_at: "Enter a valid date and time" } };

  const supabase = await createClient();
  const owner = isManager(me) ? (assigned_to ?? me.id) : me.id;
  const query = id
    ? supabase.from("tasks").update({ ...values, due_at: dueUtc, ...(isManager(me) ? { assigned_to: owner } : {}) }).eq("id", id)
    : supabase.from("tasks").insert({ ...values, due_at: dueUtc, assigned_to: owner, created_by: me.id });
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Task saved" : "Task created", id: data.id };
}

export async function setTaskStatus(id: string, status: TaskStatus): Promise<ActionResult> {
  await requireUser();
  const parsed = z.object({ id: z.guid(), status: z.enum(Constants.public.Enums.task_status) }).safeParse({ id, status });
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();
  if (error) return dbFail(error);
  if (!data) return denied;
  revalidatePath("/", "layout");
  return { ok: true, message: status === "completed" ? "Task completed" : "Task reopened" };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("id").maybeSingle();
  if (error) return dbFail(error);
  if (!data) return { ok: false, message: "Completed tasks are kept as history. Only the creator or a manager can delete open tasks." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Task deleted" };
}
