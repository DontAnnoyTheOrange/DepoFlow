"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import type { Option } from "@/lib/types";

function useParamSetter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    if (!("page" in changes)) next.delete("page");
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    start(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  };
  return { params, set, pending };
}

export function Filters({ search, selects }: { search?: string; selects: { name: string; label: string; all: string; options: Option[] }[] }) {
  const { params, set, pending } = useParamSetter();
  return (
    <form
      role="search"
      className="mb-3 flex flex-wrap items-center gap-2"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        set({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() });
      }}
    >
      {search && (
        <div className="flex w-full gap-2 sm:w-auto">
          <Input key={params.get("q") ?? ""} name="q" type="search" defaultValue={params.get("q") ?? ""} placeholder={search} aria-label={search} className="sm:w-72" />
          <Button type="submit" variant="outline" size="icon" className="size-10 shrink-0" aria-label="Search">
            <Search />
          </Button>
        </div>
      )}
      {selects.map((s) => (
        <Select key={s.name} aria-label={s.label} value={params.get(s.name) ?? ""} onChange={(e) => set({ [s.name]: e.target.value })} className="w-auto max-w-full">
          <option value="">{s.all}</option>
          {s.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      ))}
      {pending && <span className="text-sm text-muted-foreground">Loading…</span>}
    </form>
  );
}

export function Pagination({ page, pageSize, total }: { page: number; pageSize: number; total: number }) {
  const { set, pending } = useParamSetter();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (!total) return null;
  return (
    <nav aria-label="Pagination" className="mt-3 flex items-center justify-between gap-2 text-sm text-muted-foreground">
      <span>
        Page {page} of {pages} ({total} {total === 1 ? "record" : "records"})
      </span>
      <span className="flex gap-2">
        <Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1 || pending} onClick={() => set({ page: String(page - 1) })}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= pages || pending} onClick={() => set({ page: String(page + 1) })}>
          <ChevronRight />
        </Button>
      </span>
    </nav>
  );
}
