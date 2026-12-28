import { Archive, ArchiveRestore, ArrowLeft, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/actions/activities";
import { saveContact, setContactArchived } from "@/actions/contacts";
import { saveDeal } from "@/actions/deals";
import { saveTask } from "@/actions/tasks";
import { ActionButton } from "@/components/action-button";
import { ActivityTimeline } from "@/components/activity-timeline";
import { StageBadge, StatusBadge } from "@/components/badges";
import { FormDialog, RecordForm } from "@/components/record-form";
import { newTaskDefaults, TASK_SELECT, TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { Badge, Details, EmptyState, PageHeader, Panel } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { activityFields, contactFields, dealFields, taskFields } from "@/lib/fields";
import { dateTime, money } from "@/lib/format";
import { companyOptions, memberOptions, withCurrent } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: contact, error } = await supabase
    .from("contacts")
    .select("*, company:companies(id, name), owner:profiles!contacts_assigned_to_fkey(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!contact) notFound();

  const [deals, tasks, members, companies] = await Promise.all([
    supabase.from("deals").select("*").eq("contact_id", id).is("archived_at", null).order("created_at", { ascending: false }).limit(100),
    supabase.from("tasks").select(TASK_SELECT).eq("contact_id", id).order("due_at", { ascending: false }).limit(100),
    memberOptions(),
    companyOptions(),
  ]);
  const name = `${contact.first_name} ${contact.last_name}`;
  const manager = isManager(me);
  // Reps may only change contacts assigned to them. They can still see, and log activity on, contacts
  // linked to their deals or open tasks.
  const canEdit = manager || contact.assigned_to === me.id;
  const companyChoices = withCurrent(companies, contact.company_id, contact.company?.name ?? "Current company");

  return (
    <>
      <PageHeader
        title={name}
        back={
          <Link href="/contacts" className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
            <ArrowLeft className="size-4" /> Contacts
          </Link>
        }
        description={
          <>
            <StatusBadge status={contact.status} />
            {contact.archived_at && <Badge tone="red">Archived</Badge>}
          </>
        }
        actions={
          canEdit && (
            <>
              <FormDialog
                title="Edit contact"
                schema="contact"
                submitLabel="Save contact"
                action={saveContact.bind(null, contact.id)}
                fields={contactFields({
                  companies: companyChoices,
                  members: manager ? withCurrent(members, contact.assigned_to, contact.owner?.full_name ?? "Current representative") : undefined,
                })}
                defaults={{
                  first_name: contact.first_name,
                  last_name: contact.last_name,
                  email: contact.email ?? "",
                  phone: contact.phone ?? "",
                  company_id: contact.company_id ?? "",
                  status: contact.status,
                  assigned_to: contact.assigned_to ?? "",
                }}
                trigger={
                  <Button variant="outline" size="sm">
                    <Pencil /> Edit
                  </Button>
                }
              />
              {contact.archived_at ? (
                <ActionButton action={setContactArchived.bind(null, contact.id, false)}>
                  <ArchiveRestore /> Restore
                </ActionButton>
              ) : (
                <ActionButton
                  action={setContactArchived.bind(null, contact.id, true)}
                  confirm={{ title: "Archive this contact?", description: "It leaves the active list. Deals, tasks and history are kept.", button: "Archive contact" }}
                >
                  <Archive /> Archive
                </ActionButton>
              )}
            </>
          )
        }
      />
      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Panel title="Details">
            <Details
              items={[
                ["Email", contact.email && <a className="break-all text-primary underline" href={`mailto:${contact.email}`}>{contact.email}</a>],
                ["Phone", contact.phone && <a className="text-primary underline" href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>],
                ["Company", contact.company && <Link className="text-primary underline" href={`/companies/${contact.company.id}`}>{contact.company.name}</Link>],
                ["Representative", contact.owner?.full_name],
                ["Added", dateTime(contact.created_at, me.timezone)],
              ]}
            />
          </Panel>
            <Panel title="Log an activity">
              <RecordForm
                schema="activity"
                fields={activityFields}
                defaults={{ activity_type: "call", description: "", contact_id: contact.id, deal_id: "" }}
                action={logActivity}
                submitLabel="Log activity"
                resetAfter
              />
            </Panel>
        </div>
        <div className="grid min-w-0 content-start gap-4">
          <Panel
            title="Deals"
            action={
              canEdit && (
                <FormDialog
                  title={`New deal for ${name}`}
                  schema="deal"
                  submitLabel="Create deal"
                  action={saveDeal.bind(null, null)}
                  fields={dealFields({ contacts: [{ value: contact.id, label: name }], companies: companyChoices, members: manager ? members : undefined })}
                  defaults={{ title: "", contact_id: contact.id, company_id: contact.company_id ?? "", value: "", stage: "lead", expected_close_date: "", assigned_to: members.some((m) => m.value === contact.assigned_to) ? (contact.assigned_to ?? me.id) : me.id, description: "" }}
                  goTo="/deals"
                  trigger={
                    <Button size="sm" variant="outline">
                      <Plus /> New deal
                    </Button>
                  }
                />
              )
            }
          >
            {deals.data?.length ? (
              <ul className="divide-y divide-border text-sm">
                {deals.data.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <Link href={`/deals/${d.id}`} className="font-medium text-primary hover:underline">
                      {d.title}
                    </Link>
                    <span className="flex items-center gap-2">
                      {money(d.value)} <StageBadge stage={d.stage} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No deals yet" />
            )}
          </Panel>
          <Panel
            title="Tasks"
            action={
              <FormDialog
                title="New follow-up task"
                schema="task"
                submitLabel="Create task"
                action={saveTask.bind(null, null)}
                fields={taskFields({ members: manager ? members : undefined })}
                defaults={newTaskDefaults(me, { contact_id: contact.id })}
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
          <Panel title="Activity history">
            <ActivityTimeline contactIds={[contact.id]} timezone={me.timezone} />
          </Panel>
        </div>
      </div>
    </>
  );
}
