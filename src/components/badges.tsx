import { Badge, type Tone } from "@/components/ui/misc";
import { PRIORITY_LABEL, STAGE_LABEL, STATUS_LABEL, TASK_STATUS_LABEL } from "@/lib/constants";
import type { ContactStatus, DealStage, TaskPriority, TaskStatus } from "@/lib/types";

const stageTone: Record<DealStage, Tone> = { lead: "neutral", contacted: "teal", proposal: "amber", won: "green", lost: "red" };
const statusTone: Record<ContactStatus, Tone> = { lead: "amber", prospect: "teal", customer: "green", inactive: "neutral" };
const priorityTone: Record<TaskPriority, Tone> = { low: "neutral", medium: "teal", high: "amber", urgent: "red" };
const taskTone: Record<TaskStatus, Tone> = { pending: "neutral", in_progress: "teal", completed: "green", cancelled: "neutral" };

export const StageBadge = ({ stage }: { stage: DealStage }) => <Badge tone={stageTone[stage]}>{STAGE_LABEL[stage]}</Badge>;
export const StatusBadge = ({ status }: { status: ContactStatus }) => <Badge tone={statusTone[status]}>{STATUS_LABEL[status]}</Badge>;
export const PriorityBadge = ({ priority }: { priority: TaskPriority }) => <Badge tone={priorityTone[priority]}>{PRIORITY_LABEL[priority]}</Badge>;
export const TaskStatusBadge = ({ status }: { status: TaskStatus }) => <Badge tone={taskTone[status]}>{TASK_STATUS_LABEL[status]}</Badge>;
