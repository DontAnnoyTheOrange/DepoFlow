import { Constants } from "@/lib/database.types";
import type { ActivityType, AppRole, ContactStatus, DealStage, Option, TaskPriority, TaskStatus } from "@/lib/types";

const E = Constants.public.Enums;

export const STAGES = E.deal_stage;
export const STAGE_LABEL: Record<DealStage, string> = { lead: "Lead", contacted: "Contacted", proposal: "Proposal", won: "Won", lost: "Lost" };
export const STATUS_LABEL: Record<ContactStatus, string> = { lead: "Lead", prospect: "Prospect", customer: "Customer", inactive: "Inactive" };
export const ACTIVITY_LABEL: Record<ActivityType, string> = { call: "Call", email: "Email", meeting: "Meeting", note: "Note", status_change: "Status change" };
export const PRIORITY_LABEL: Record<TaskPriority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = { pending: "Pending", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled" };
export const ROLE_LABEL: Record<AppRole, string> = { super_admin: "Super Admin", manager: "Sales Manager", sales_rep: "Sales Representative" };
export const PAGE_SIZE = 10;

export const toOptions = <T extends string>(labels: Record<T, string>): Option[] =>
  (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
