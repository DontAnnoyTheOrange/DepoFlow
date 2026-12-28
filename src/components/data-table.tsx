"use client";

import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TableColumn<T> = ColumnDef<T> & { meta?: { className?: string } };

/** TanStack Table with server-side filtering and pagination (rows arrive already paged). */
export function DataTable<T>({ columns, rows, empty, caption }: { columns: TableColumn<T>[]; rows: T[]; empty: ReactNode; caption: string }) {
  // TanStack Table returns non-memoizable functions; opt out of the React Compiler for this component.
  "use no memo";
  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel() });
  const cls = (meta: unknown) => (meta as { className?: string } | undefined)?.className;

  if (!rows.length) return <div className="rounded-md border border-border bg-card">{empty}</div>;
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-muted/60">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((h) => (
                <th key={h.id} scope="col" className={cn("px-4 py-2.5 font-medium text-muted-foreground", cls(h.column.columnDef.meta))}>
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-border">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="hover:bg-muted/40">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className={cn("px-4 py-3 align-top", cls(cell.column.columnDef.meta))}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
