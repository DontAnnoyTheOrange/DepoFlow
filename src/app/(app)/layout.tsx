import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const supabase = await createClient();
  // In-app reminder: how many of my own tasks are overdue.
  const { count } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("assigned_to", me.id)
    .in("status", ["pending", "in_progress"])
    .lt("due_at", new Date().toISOString());
  return (
    <AppShell name={me.full_name} role={ROLE_LABEL[me.role]} overdue={count ?? 0}>
      {children}
    </AppShell>
  );
}
