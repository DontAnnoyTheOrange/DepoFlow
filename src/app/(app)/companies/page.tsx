import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { saveCompany } from "@/actions/companies";
import { CompaniesTable } from "@/components/companies-table";
import { Filters, Pagination } from "@/components/list-controls";
import { FormDialog } from "@/components/record-form";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/constants";
import { companyFields } from "@/lib/fields";
import { likeTerm, pageOf, str } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const params = await searchParams;
  const q = str(params.q);
  const archived = str(params.show) === "archived";
  const page = pageOf(params.page);
  const supabase = await createClient();

  let query = supabase.from("companies").select("*, contacts(count)", { count: "exact" }).order("name").order("id");
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (str(params.industry)) query = query.eq("industry", str(params.industry));
  if (q) {
    const term = likeTerm(q);
    query = query.or(`name.ilike.${term},industry.ilike.${term},phone.ilike.${term},website.ilike.${term},address.ilike.${term}`);
  }
  const [{ data, count, error }, industries] = await Promise.all([
    query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from("companies").select("industry").not("industry", "is", null).limit(1000),
  ]);
  // PGRST103: asked for a page past the end.
  if (error && error.code !== "PGRST103") throw new Error(error.message);

  const add = (
    <FormDialog
      title="New company"
      schema="company"
      submitLabel="Create company"
      action={saveCompany.bind(null, null)}
      fields={companyFields}
      defaults={{ name: "", industry: "", phone: "", website: "", address: "" }}
      goTo="/companies"
      trigger={
        <Button>
          <Plus /> New company
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Companies" actions={add} />
      <Filters
        search="Search name, industry, phone, address"
        selects={[
          {
            name: "industry",
            label: "Industry",
            all: "All industries",
            options: [...new Set((industries.data ?? []).map((r) => r.industry ?? ""))].sort().map((v) => ({ value: v, label: v })),
          },
          { name: "show", label: "Record state", all: "Active records", options: [{ value: "archived", label: "Archived" }] },
        ]}
      />
      <CompaniesTable
        rows={(data ?? []).map((c) => ({ id: c.id, name: c.name, industry: c.industry, phone: c.phone, website: c.website, contacts: c.contacts[0]?.count ?? 0 }))}
        empty={<EmptyState title="No companies found" hint={q ? "Try a different search." : "Add the first company to get started."} />}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </>
  );
}
