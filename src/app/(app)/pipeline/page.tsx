import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { z } from "zod";
import { saveDeal } from "@/actions/deals";
import { Filters } from "@/components/list-controls";
import { PipelineBoard } from "@/components/pipeline-board";
import { FormDialog } from "@/components/record-form";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { dealFields } from "@/lib/fields";
import { companyOptions, contactOptions, likeTerm, memberOptions, str } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pipeline" };
const BOARD_LIMIT = 300;

export default async function PipelinePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const params = await searchParams;
  const q = str(params.q);
  const sort = str(params.sort);
  const rep = z.guid().safeParse(str(params.rep)).data;
  const company = z.guid().safeParse(str(params.company)).data;
  const archived = str(params.show) === "archived";
  const supabase = await createClient();

  let query = supabase
    .from("deals")
    .select("*, contact:contacts(first_name, last_name), assignee:profiles!deals_assigned_to_fkey(full_name)", { count: "exact" });
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (rep) query = query.eq("assigned_to", rep);
  if (company) query = query.eq("company_id", company);
  if (q) query = query.or(`title.ilike.${likeTerm(q)},description.ilike.${likeTerm(q)}`);
  if (sort === "value") query = query.order("value", { ascending: false });
  else if (sort === "close") query = query.order("expected_close_date", { nullsFirst: false });
  else query = query.order("updated_at", { ascending: false });

  const [{ data, count, error }, members, companies, contacts] = await Promise.all([
    query.order("id").limit(BOARD_LIMIT),
    memberOptions(),
    companyOptions(),
    contactOptions(),
  ]);
  if (error) throw new Error(error.message);

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Drag a card to another stage, or use the menu on the card. On a phone, press and hold to drag."
        actions={
          <FormDialog
            title="New deal"
            schema="deal"
            submitLabel="Create deal"
            action={saveDeal.bind(null, null)}
            fields={dealFields({ contacts, companies, members: isManager(me) ? members : undefined })}
            defaults={{ title: "", contact_id: "", company_id: "", value: "", stage: "lead", expected_close_date: "", assigned_to: me.id, description: "" }}
            goTo="/deals"
            trigger={
              <Button>
                <Plus /> New deal
              </Button>
            }
          />
        }
      />
      <Filters
        search="Search deals"
        selects={[
          ...(isManager(me) ? [{ name: "rep", label: "Representative", all: "All representatives", options: members }] : []),
          { name: "company", label: "Company", all: "All companies", options: companies },
          {
            name: "sort",
            label: "Sort by",
            all: "Recently updated",
            options: [
              { value: "value", label: "Highest value" },
              { value: "close", label: "Closing soonest" },
            ],
          },
          { name: "show", label: "Record state", all: "Active records", options: [{ value: "archived", label: "Archived" }] },
        ]}
      />
      {(count ?? 0) > BOARD_LIMIT && (
        <p className="mb-2 text-sm text-destructive">
          Showing {BOARD_LIMIT} of {count} deals. Filter to narrow the board.
        </p>
      )}
      <PipelineBoard
        deals={(data ?? []).map((d) => ({
          id: d.id,
          title: d.title,
          value: d.value,
          stage: d.stage,
          expected_close_date: d.expected_close_date,
          contact: d.contact ? `${d.contact.first_name} ${d.contact.last_name}` : "",
          assignee: d.assignee?.full_name ?? "",
        }))}
      />
    </>
  );
}
