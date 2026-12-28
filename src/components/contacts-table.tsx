"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/badges";
import { DataTable, type TableColumn } from "@/components/data-table";
import type { ContactStatus } from "@/lib/types";
import type { ReactNode } from "react";

export type ContactRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  owner: string | null;
  status: ContactStatus;
};

const columns: TableColumn<ContactRow>[] = [
  {
    header: "Name",
    cell: ({ row: { original: c } }) => (
      <>
        <Link href={`/contacts/${c.id}`} className="font-medium text-primary hover:underline">
          {c.name}
        </Link>
        <span className="block break-all text-muted-foreground">{c.email}</span>
      </>
    ),
  },
  { header: "Company", accessorKey: "company", meta: { className: "hidden md:table-cell" } },
  { header: "Phone", accessorKey: "phone", meta: { className: "hidden lg:table-cell whitespace-nowrap" } },
  { header: "Representative", accessorKey: "owner", meta: { className: "hidden sm:table-cell" } },
  { header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
];

export const ContactsTable = ({ rows, empty }: { rows: ContactRow[]; empty: ReactNode }) => (
  <DataTable caption="Contacts" columns={columns} rows={rows} empty={empty} />
);
