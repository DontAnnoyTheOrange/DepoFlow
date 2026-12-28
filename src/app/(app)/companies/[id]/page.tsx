import { Archive, ArchiveRestore, ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { saveCompany, setCompanyArchived } from "@/actions/companies";
import { ActionButton } from "@/components/action-button";
import { ActivityTimeline } from "@/components/activity-timeline";
import { StageBadge, StatusBadge } from "@/components/badges";
import { FormDialog } from "@/components/record-form";
import { TASK_SELECT, TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { Badge, Details, EmptyState, PageHeader, Panel } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { companyFields } from "@/lib/fields";
import { dateTime, money } from "@/lib/format";
import { memberOptions } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: company, error } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!company) notFound();

  const [contacts, deals, members] = await Promise.all([
    supabase.from("contacts").select("*").eq("company_id", id).is("archived_at", null).order("last_name").limit(100),
    supabase.from("deals").select("*").eq("company_id", id).is("archived_at", null).order("created_at", { ascending: false }).limit(100),
    memberOptions(),
  ]);
  const contactIds = contacts.data?.map((c) => c.id) ?? [];
  const dealIds = deals.data?.map((d) => d.id) ?? [];
  const links = [contactIds.length && `contact_id.in.(${contactIds.join(",")})`, dealIds.length && `deal_id.in.(${dealIds.join(",")})`].filter(Boolean);
  const tasks = links.length
    ? (await supabase.from("tasks").select(TASK_SELECT).or(links.join(",")).in("status", ["pending", "in_progress"]).order("due_at").limit(50)).data
    : [];

  return (
    <>
      <PageHeader
        title={company.name}
        back={
          <Link href="/companies" className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
            <ArrowLeft className="size-4" /> Companies
          </Link>
        }
        description={company.archived_at && <Badge tone="red">Archived</Badge>}
        actions={
          <>
            <FormDialog
              title="Edit company"
              schema="company"
              submitLabel="Save company"
              action={saveCompany.bind(null, company.id)}
              fields={companyFields}
              defaults={{
                name: company.name,
                industry: company.industry ?? "",
                phone: company.phone ?? "",
                website: company.website ?? "",
                address: company.address ?? "",
              }}
              trigger={
                <Button variant="outline" size="sm">
                  <Pencil /> Edit
                </Button>
              }
            />
            {isManager(me) &&
              (company.archived_at ? (
                <ActionButton action={setCompanyArchived.bind(null, company.id, false)}>
                  <ArchiveRestore /> Restore
                </ActionButton>
              ) : (
                <ActionButton
                  action={setCompanyArchived.bind(null, company.id, true)}
                  confirm={{ title: "Archive this company?", description: "It leaves the active list. Its contacts, deals and history are kept.", button: "Archive company" }}
                >
                  <Archive /> Archive
                </ActionButton>
              ))}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel title="Details" className="self-start">
          <Details
            items={[
              ["Industry", company.industry],
              ["Phone", company.phone],
              [
                "Website",
                company.website && (
                  <a className="text-primary underline" href={company.website} target="_blank" rel="noopener noreferrer">
                    {company.website}
                  </a>
                ),
              ],
              ["Address", company.address],
              ["Added", dateTime(company.created_at, me.timezone)],
            ]}
          />
        </Panel>
        <div className="grid min-w-0 gap-4">
          <Panel title="Contacts">
            {contacts.data?.length ? (
              <ul className="divide-y divide-border text-sm">
                {contacts.data.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <Link href={`/contacts/${c.id}`} className="font-medium text-primary hover:underline">
                      {c.first_name} {c.last_name}
                    </Link>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No contacts to show" />
            )}
          </Panel>
          <Panel title="Deals">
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
              <EmptyState title="No deals to show" />
            )}
          </Panel>
          <Panel title="Open tasks">
            <TaskList tasks={tasks ?? []} me={me} members={members} emptyTitle="No open tasks" />
          </Panel>
          <Panel title="Activity history">
            <ActivityTimeline contactIds={contactIds} dealIds={dealIds} timezone={me.timezone} showRecord />
          </Panel>
        </div>
      </div>
    </>
  );
}
