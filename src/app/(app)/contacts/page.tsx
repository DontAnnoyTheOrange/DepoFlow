import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { z } from "zod";
import { saveContact } from "@/actions/contacts";
import { ContactsTable } from "@/components/contacts-table";
import { Filters, Pagination } from "@/components/list-controls";
import { FormDialog } from "@/components/record-form";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { PAGE_SIZE, STATUS_LABEL, toOptions } from "@/lib/constants";
import { Constants } from "@/lib/database.types";
import { contactFields } from "@/lib/fields";
import { companyOptions, likeTerm, memberOptions, pageOf, str } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const params = await searchParams;
  const q = str(params.q);
  const page = pageOf(params.page);
  const status = Constants.public.Enums.contact_status.find((s) => s === str(params.status));
  const rep = z.guid().safeParse(str(params.rep)).data;
  const supabase = await createClient();

  let query = supabase
    .from("contacts")
    .select("*, company:companies(name), owner:profiles!contacts_assigned_to_fkey(full_name)", { count: "exact" })
    .order("last_name")
    .order("id");
  query = str(params.show) === "archived" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (status) query = query.eq("status", status);
  if (str(params.active)) query = query.in("status", ["lead", "prospect"]);
  if (rep) query = query.eq("assigned_to", rep);
  // Every word must match somewhere, so "ana cruz" finds Ana Cruz (FR-027).
  for (const word of q.split(/\s+/).filter(Boolean).slice(0, 5)) {
    const term = likeTerm(word);
    query = query.or(`first_name.ilike.${term},last_name.ilike.${term},email.ilike.${term},phone.ilike.${term}`);
  }
  const [{ data, count, error }, members, companies] = await Promise.all([
    query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    memberOptions(),
    companyOptions(),
  ]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);

  return (
    <>
      <PageHeader
        title="Contacts"
        description={str(params.active) ? "Showing active leads (Lead and Prospect)" : undefined}
        actions={
          <FormDialog
            title="New contact"
            schema="contact"
            submitLabel="Create contact"
            action={saveContact.bind(null, null)}
            fields={contactFields({ companies, members: isManager(me) ? members : undefined })}
            defaults={{ first_name: "", last_name: "", email: "", phone: "", company_id: "", status: "lead", assigned_to: me.id }}
            goTo="/contacts"
            trigger={
              <Button>
                <Plus /> New contact
              </Button>
            }
          />
        }
      />
      <Filters
        search="Search name, email or phone"
        selects={[
          { name: "status", label: "Status", all: "All statuses", options: toOptions(STATUS_LABEL) },
          ...(isManager(me) ? [{ name: "rep", label: "Representative", all: "All representatives", options: members }] : []),
          { name: "show", label: "Record state", all: "Active records", options: [{ value: "archived", label: "Archived" }] },
        ]}
      />
      <ContactsTable
        rows={(data ?? []).map((c) => ({
          id: c.id,
          name: `${c.first_name} ${c.last_name}`,
          email: c.email,
          phone: c.phone,
          company: c.company?.name ?? null,
          owner: c.owner?.full_name ?? null,
          status: c.status,
        }))}
        empty={<EmptyState title="No contacts found" hint="Change the search or filters, or add a contact." />}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </>
  );
}
