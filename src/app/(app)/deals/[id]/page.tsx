import { Archive, ArchiveRestore, ArrowLeft, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/actions/activities";
import { saveDeal, setDealArchived } from "@/actions/deals";
import { saveTask } from "@/actions/tasks";
import { ActionButton } from "@/components/action-button";
import { ActivityTimeline } from "@/components/activity-timeline";
import { StageBadge } from "@/components/badges";
import { FormDialog, RecordForm } from "@/components/record-form";
import { newTaskDefaults, TASK_SELECT, TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { Badge, Details, PageHeader, Panel } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { activityFields, dealFields, taskFields } from "@/lib/fields";
import { dateTime, day, money } from "@/lib/format";
import { companyOptions, contactOptions, memberOptions, withCurrent } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: deal, error } = await supabase
    .from("deals")
    .select("*, contact:contacts(id, first_name, last_name), company:companies(id, name), assignee:profiles!deals_assigned_to_fkey(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!deal) notFound();

  const [tasks, members, companies, contacts] = await Promise.all([
    supabase.from("tasks").select(TASK_SELECT).eq("deal_id", id).order("due_at", { ascending: false }).limit(100),
    memberOptions(),
    companyOptions(),
    contactOptions(),
  ]);
  const manager = isManager(me);
  const contactName = deal.contact ? `${deal.contact.first_name} ${deal.contact.last_name}` : "";

  return (
    <>
      <PageHeader
        title={deal.title}
        back={
          <Link href="/pipeline" className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
            <ArrowLeft className="size-4" /> Pipeline
          </Link>
        }
        description={
          <>
            <StageBadge stage={deal.stage} />
            <span className="font-display text-xl font-semibold text-foreground">{money(deal.value)}</span>
            {deal.archived_at && <Badge tone="red">Archived</Badge>}
          </>
        }
        actions={
          <>
            <FormDialog
              title="Edit deal"
              schema="deal"
              submitLabel="Save deal"
              action={saveDeal.bind(null, deal.id)}
              fields={dealFields({
                contacts: withCurrent(contacts, deal.contact_id, contactName),
                companies: withCurrent(companies, deal.company_id, deal.company?.name ?? "Current company"),
                members: manager ? withCurrent(members, deal.assigned_to, deal.assignee?.full_name ?? "Current representative") : undefined,
              })}
              defaults={{
                title: deal.title,
                contact_id: deal.contact_id,
                company_id: deal.company_id ?? "",
                value: String(deal.value),
                stage: deal.stage,
                expected_close_date: deal.expected_close_date ?? "",
                assigned_to: deal.assigned_to,
                description: deal.description ?? "",
              }}
              trigger={
                <Button variant="outline" size="sm">
                  <Pencil /> Edit
                </Button>
              }
            />
            {deal.archived_at ? (
              <ActionButton action={setDealArchived.bind(null, deal.id, false)}>
                <ArchiveRestore /> Restore
              </ActionButton>
            ) : (
              <ActionButton
                action={setDealArchived.bind(null, deal.id, true)}
                confirm={{ title: "Archive this deal?", description: "It leaves the pipeline and dashboard. Its history is kept.", button: "Archive deal" }}
              >
                <Archive /> Archive
              </ActionButton>
            )}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Panel title="Details">
            <Details
              items={[
                ["Contact", deal.contact && <Link className="text-primary underline" href={`/contacts/${deal.contact.id}`}>{contactName}</Link>],
                ["Company", deal.company && <Link className="text-primary underline" href={`/companies/${deal.company.id}`}>{deal.company.name}</Link>],
                ["Representative", deal.assignee?.full_name],
                ["Expected close", deal.expected_close_date && day(deal.expected_close_date)],
                ["Closed", deal.closed_at && dateTime(deal.closed_at, me.timezone)],
                ["Created", dateTime(deal.created_at, me.timezone)],
              ]}
            />
            {deal.description && <p className="mt-3 whitespace-pre-wrap break-words border-t border-border pt-3 text-sm">{deal.description}</p>}
          </Panel>
          <Panel title="Log an activity">
            <RecordForm
              schema="activity"
              fields={activityFields}
              defaults={{ activity_type: "call", description: "", contact_id: deal.contact_id, deal_id: deal.id }}
              action={logActivity}
              submitLabel="Log activity"
              resetAfter
            />
          </Panel>
        </div>
        <div className="grid min-w-0 content-start gap-4">
          <Panel
            title="Tasks"
            action={
              <FormDialog
                title="New follow-up task"
                schema="task"
                submitLabel="Create task"
                action={saveTask.bind(null, null)}
                fields={taskFields({ members: manager ? members : undefined })}
                defaults={newTaskDefaults(me, { contact_id: deal.contact_id, deal_id: deal.id })}
                trigger={
                  <Button size="sm" variant="outline">
                    <Plus /> New task
                  </Button>
                }
              />
            }
          >
            <TaskList tasks={tasks.data ?? []} me={me} members={members} emptyTitle="No tasks yet" />
          </Panel>
          <Panel title="History">
            <ActivityTimeline dealIds={[deal.id]} timezone={me.timezone} />
          </Panel>
        </div>
      </div>
    </>
  );
}
