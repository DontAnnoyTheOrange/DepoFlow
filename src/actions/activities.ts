"use server";

import { revalidatePath } from "next/cache";
import { dbFail, invalid } from "@/lib/action-utils";
import { requireUser } from "@/lib/auth";
import { activitySchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function logActivity(input: unknown): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = activitySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("activities").insert({ ...parsed.data, created_by: me.id });
  if (error) return dbFail(error);
  revalidatePath("/", "layout");
  return { ok: true, message: "Activity logged" };
}
