import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Option } from "@/lib/types";

const LIMIT = 1000; // Upper bound for dropdown choices (NFR-003).

export async function memberOptions(): Promise<Option[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("id, full_name").eq("is_active", true).order("full_name").limit(LIMIT);
  if (error) throw new Error(error.message);
  return data.map((p) => ({ value: p.id, label: p.full_name }));
}

export async function companyOptions(): Promise<Option[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("companies").select("id, name").is("archived_at", null).order("name").limit(LIMIT);
  if (error) throw new Error(error.message);
  return data.map((c) => ({ value: c.id, label: c.name }));
}

export async function contactOptions(): Promise<Option[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("id, first_name, last_name")
    .is("archived_at", null)
    .order("last_name")
    .limit(LIMIT);
  if (error) throw new Error(error.message);
  return data.map((c) => ({ value: c.id, label: `${c.first_name} ${c.last_name}` }));
}

export async function dealOptions(): Promise<Option[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("deals").select("id, title").is("archived_at", null).order("title").limit(LIMIT);
  if (error) throw new Error(error.message);
  return data.map((d) => ({ value: d.id, label: d.title }));
}

/** Keeps the saved value selectable even if it has since been archived or hidden. */
export function withCurrent(options: Option[], value: string | null | undefined, label: string): Option[] {
  return !value || options.some((o) => o.value === value) ? options : [{ value, label }, ...options];
}

/** Safe `%term%` for PostgREST or() filters. */
export function likeTerm(term: string) {
  const like = term.replace(/[\\%_]/g, "\\$&");
  return `"%${like.replace(/["\\]/g, "\\$&")}%"`;
}

export const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
export const pageOf = (v: string | string[] | undefined) => Math.max(1, Math.floor(Number(str(v))) || 1);
