import type { Database } from "@/lib/database.types";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

export type Profile = Tables["profiles"]["Row"];
export type Company = Tables["companies"]["Row"];
export type Contact = Tables["contacts"]["Row"];
export type Deal = Tables["deals"]["Row"];
export type Activity = Tables["activities"]["Row"];
export type Task = Tables["tasks"]["Row"];
export type AppRole = Enums["app_role"];
export type ContactStatus = Enums["contact_status"];
export type DealStage = Enums["deal_stage"];
export type ActivityType = Enums["activity_type"];
export type TaskPriority = Enums["task_priority"];
export type TaskStatus = Enums["task_status"];

export type Option = { value: string; label: string };
export type ActionResult =
  | { ok: true; message: string; id?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string>; duplicates?: string[] };
