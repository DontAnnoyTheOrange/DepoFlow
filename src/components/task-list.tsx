import { Check, Pencil, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { deleteTask, saveTask, setTaskStatus } from "@/actions/tasks";
import { ActionButton } from "@/components/action-button";
import { PriorityBadge, TaskStatusBadge } from "@/components/badges";
import { FormDialog } from "@/components/record-form";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/misc";
import { isManager } from "@/lib/auth";
import { taskFields } from "@/lib/fields";
import { dateTime, dueState, toLocalInput } from "@/lib/format";
import { withCurrent } from "@/lib/queries";
import type { Option, Profile, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

export type TaskRow = Task & {
  assignee: { full_name: string } | null;
  contact: { id: string; first_name: string; last_name: string } | null;
  deal: { id: string; title: string } | null;
};

export const TASK_SELECT =
  "*, assignee:profiles!tasks_assigned_to_fkey(full_name), contact:contacts(id, first_name, last_name), deal:deals(id, title)";

export function TaskList({
  tasks,
  me,
  members,
  emptyTitle = "No tasks",
  compact,
}: {
  tasks: TaskRow[];
  me: Profile;
  members: Option[];
  emptyTitle?: string;
  compact?: boolean;
}) {
  if (!tasks.length) return <EmptyState title={emptyTitle} />;
  return (
    <ul className="divide-y divide-border">
      {tasks.map((t) => {
        const state = dueState(t, me.timezone);
        const done = t.status === "completed";
        const canDelete = !done && (isManager(me) || t.created_by === me.id);
        return (
          <li key={t.id} className="flex flex-wrap items-start gap-3 py-3 first:pt-0 last:pb-0">
            <ActionButton
              size="icon"
              variant={done ? "default" : "outline"}
              label={done ? `Reopen ${t.title}` : `Mark ${t.title} completed`}
              action={setTaskStatus.bind(null, t.id, done ? "pending" : "completed")}
            >
              {done ? <RotateCcw /> : <Check />}
            </ActionButton>
            <div className="min-w-0 flex-1 basis-56 text-sm">
              <p className={cn("break-words font-medium", state === "closed" && "text-muted-foreground line-through")}>{t.title}</p>
              <p className={cn("text-muted-foreground", state === "overdue" && "font-medium text-destructive")}>
                {state === "overdue" ? "Overdue, was due " : state === "today" ? "Due today, " : "Due "}
                {dateTime(t.due_at, me.timezone)}
              </p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {t.deal ? (
                  <Link className="text-primary hover:underline" href={`/deals/${t.deal.id}`}>
                    {t.deal.title}
                  </Link>
                ) : (
                  t.contact && (
                    <Link className="text-primary hover:underline" href={`/contacts/${t.contact.id}`}>
                      {t.contact.first_name} {t.contact.last_name}
                    </Link>
                  )
                )}
                <span className="text-muted-foreground">{t.assignee?.full_name}</span>
              </p>
              {!compact && t.description && <p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{t.description}</p>}
              {done && t.completed_at && <p className="text-muted-foreground">Completed {dateTime(t.completed_at, me.timezone)}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {state === "overdue" && <Badge tone="red">Overdue</Badge>}
              <PriorityBadge priority={t.priority} />
              {t.status !== "pending" && <TaskStatusBadge status={t.status} />}
              {!compact && (
                <>
                  <FormDialog
                    title="Edit task"
                    schema="task"
                    submitLabel="Save task"
                    action={saveTask.bind(null, t.id)}
                    fields={taskFields({
                      members: isManager(me) ? withCurrent(members, t.assigned_to, t.assignee?.full_name ?? "Current assignee") : undefined,
                    })}
                    defaults={{
                      title: t.title,
                      description: t.description ?? "",
                      contact_id: t.contact_id ?? "",
                      deal_id: t.deal_id ?? "",
                      assigned_to: t.assigned_to,
                      priority: t.priority,
                      status: t.status,
                      due_at: toLocalInput(t.due_at, me.timezone),
                    }}
                    trigger={
                      <Button variant="ghost" size="icon" aria-label={`Edit ${t.title}`}>
                        <Pencil />
                      </Button>
                    }
                  />
                  {canDelete && (
                    <ActionButton
                      size="icon"
                      variant="ghost"
                      label={`Delete ${t.title}`}
                      action={deleteTask.bind(null, t.id)}
                      confirm={{ title: "Delete this task?", description: "This permanently removes the task.", button: "Delete task" }}
                    >
                      <Trash2 />
                    </ActionButton>
                  )}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export const newTaskDefaults = (me: Profile, links: { contact_id?: string | null; deal_id?: string | null } = {}) => ({
  title: "",
  description: "",
  contact_id: links.contact_id ?? "",
  deal_id: links.deal_id ?? "",
  assigned_to: me.id,
  priority: "medium",
  status: "pending",
  due_at: "",
});
