"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { DataTable, type TableColumn } from "@/components/data-table";

export type CompanyRow = { id: string; name: string; industry: string | null; phone: string | null; website: string | null; contacts: number };

const columns: TableColumn<CompanyRow>[] = [
  {
    header: "Company",
    cell: ({ row: { original: c } }) => (
      <Link href={`/companies/${c.id}`} className="font-medium text-primary hover:underline">
        {c.name}
      </Link>
    ),
  },
  { header: "Industry", accessorKey: "industry" },
  { header: "Phone", accessorKey: "phone", meta: { className: "hidden md:table-cell whitespace-nowrap" } },
  { header: "Website", accessorKey: "website", meta: { className: "hidden lg:table-cell break-all" } },
  { header: "Contacts", accessorKey: "contacts", meta: { className: "hidden sm:table-cell" } },
];

export const CompaniesTable = ({ rows, empty }: { rows: CompanyRow[]; empty: ReactNode }) => (
  <DataTable caption="Companies" columns={columns} rows={rows} empty={empty} />
);
