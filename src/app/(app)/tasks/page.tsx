import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { saveTask } from "@/actions/tasks";
import { Filters, Pagination } from "@/components/list-controls";
import { FormDialog } from "@/components/record-form";
import { newTaskDefaults, TASK_SELECT, TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { PAGE_SIZE, PRIORITY_LABEL, TASK_STATUS_LABEL, toOptions } from "@/lib/constants";
import { Constants } from "@/lib/database.types";
import { taskFields } from "@/lib/fields";
import { dayBounds } from "@/lib/format";
import { contactOptions, dealOptions, likeTerm, memberOptions, pageOf, str } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tasks" };

const VIEWS = [
  ["open", "All open"],
  ["overdue", "Overdue"],
  ["today", "Due today"],
  ["upcoming", "Upcoming"],
  ["all", "Everything"],
] as const;

export default async function TasksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const params = await searchParams;
  const view = VIEWS.find(([v]) => v === str(params.view))?.[0] ?? "open";
  const page = pageOf(params.page);
  const priority = Constants.public.Enums.task_priority.find((p) => p === str(params.priority));
  const status = Constants.public.Enums.task_status.find((s) => s === str(params.status));
  const assignee = z.guid().safeParse(str(params.assignee)).data;
  const supabase = await createClient();
  const now = new Date().toISOString();
  const today = dayBounds(me.timezone);

  let query = supabase.from("tasks").select(TASK_SELECT, { count: "exact" });
  if (view !== "all") query = query.in("status", ["pending", "in_progress"]);
  if (view === "overdue") query = query.lt("due_at", now);
  if (view === "today") query = query.gte("due_at", today.start).lt("due_at", today.end);
  if (view === "upcoming") query = query.gte("due_at", today.end);
  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (assignee) query = query.eq("assigned_to", assignee);
  if (str(params.q)) query = query.or(`title.ilike.${likeTerm(str(params.q))},description.ilike.${likeTerm(str(params.q))}`);

  const [{ data, count, error }, members, contacts, deals] = await Promise.all([
    query
      .order("due_at", { ascending: view !== "all" })
      .order("id")
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    memberOptions(),
    contactOptions(),
    dealOptions(),
  ]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);

  return (
    <>
      <PageHeader
        title="Tasks"
        actions={
          <FormDialog
            title="New task"
            schema="task"
            submitLabel="Create task"
            action={saveTask.bind(null, null)}
            fields={taskFields({ contacts, deals, members: isManager(me) ? members : undefined })}
            defaults={newTaskDefaults(me)}
            trigger={
              <Button>
                <Plus /> New task
              </Button>
            }
          />
        }
      />
      <nav aria-label="Task views" className="mb-3 flex gap-1 overflow-x-auto border-b border-border">
        {VIEWS.map(([value, label]) => (
          <Link
            key={value}
            href={`/tasks?view=${value}`}
            aria-current={view === value ? "page" : undefined}
            className={cn("whitespace-nowrap border-b-4 border-transparent px-3 py-2 text-sm", view === value && "border-signal font-semibold")}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Filters
        search="Search tasks"
        selects={[
          { name: "status", label: "Status", all: "Any status", options: toOptions(TASK_STATUS_LABEL) },
          { name: "priority", label: "Priority", all: "Any priority", options: toOptions(PRIORITY_LABEL) },
          ...(isManager(me) ? [{ name: "assignee", label: "Assignee", all: "Everyone", options: members }] : []),
        ]}
      />
      <Panel>
        <TaskList tasks={data ?? []} me={me} members={members} emptyTitle="No tasks in this view" />
      </Panel>
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </>
  );
}
