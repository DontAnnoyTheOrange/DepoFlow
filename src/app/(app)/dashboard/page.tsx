import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { ActivityTimeline } from "@/components/activity-timeline";
import { RouteLine } from "@/components/route-line";
import { SalesChart } from "@/components/sales-chart";
import { TASK_SELECT, TaskList } from "@/components/task-list";
import { PageHeader, Panel } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { Constants } from "@/lib/database.types";
import { day, money } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

const metricsSchema = z.object({
  companies: z.number(),
  contacts: z.number(),
  deals: z.number(),
  pipeline_value: z.number(),
  open_deals: z.number(),
  total_value: z.number(),
  won_count: z.number(),
  won_value: z.number(),
  lost_count: z.number(),
  active_leads: z.number(),
  due_today: z.number(),
  overdue: z.number(),
  by_stage: z.array(z.object({ stage: z.enum(Constants.public.Enums.deal_stage), count: z.number(), value: z.number() })),
  won_by_month: z.array(z.object({ month: z.string(), value: z.number() })),
});

export default async function DashboardPage() {
  const me = await requireUser();
  const supabase = await createClient();
  const now = new Date().toISOString();
  const openTasks = () => supabase.from("tasks").select(TASK_SELECT).in("status", ["pending", "in_progress"]).order("due_at").limit(5);
  const [metrics, upcoming, overdue] = await Promise.all([supabase.rpc("dashboard_metrics"), openTasks().gte("due_at", now), openTasks().lt("due_at", now)]);
  const failed = metrics.error ?? upcoming.error ?? overdue.error;
  if (failed) throw new Error(failed.message);
  const m = metricsSchema.parse(metrics.data);

  const kpis = [
    { label: "Total pipeline value", value: money(m.pipeline_value), note: `${m.open_deals} open deals`, href: "/pipeline" },
    { label: "Deals won", value: String(m.won_count), note: money(m.won_value), href: "/pipeline#won" },
    { label: "Active leads", value: String(m.active_leads), note: "Leads and prospects", href: "/contacts?active=1" },
    { label: "Follow-ups due today", value: String(m.due_today), note: "Open tasks", href: "/tasks?view=today" },
    { label: "Overdue tasks", value: String(m.overdue), note: "Past their due time", href: "/tasks?view=overdue", alert: m.overdue > 0 },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description={isManager(me) ? "Figures for the whole team" : "Figures for your assigned records"} />
      <ul className="mb-4 grid grid-cols-2 overflow-hidden rounded-md border border-border bg-border gap-px md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => (
          <li key={k.label} className="bg-card last:col-span-2 md:last:col-span-1">
            <Link href={k.href} className="block h-full p-4 hover:bg-muted/60">
              <span className="block text-sm text-muted-foreground">{k.label}</span>
              <span className={`block font-display text-3xl font-bold ${k.alert ? "text-destructive" : ""}`}>{k.value}</span>
              <span className="block text-sm text-muted-foreground">{k.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Panel title="Pipeline distribution" className="mb-4">
        <RouteLine stages={m.by_stage} />
        <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">
          {m.deals} deals worth {money(m.total_value)} in total, across {m.contacts} contacts and {m.companies} companies.
        </p>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Sales performance, last 6 months">
          <SalesChart data={m.won_by_month.map((r) => ({ label: day(r.month).slice(2, 5), value: r.value }))} />
        </Panel>
        <Panel title="Recent activities">
          <div className="max-h-64 overflow-y-auto">
            <ActivityTimeline timezone={me.timezone} limit={8} showRecord />
          </div>
        </Panel>
        <Panel title="Overdue tasks">
          <TaskList tasks={overdue.data ?? []} me={me} members={[]} emptyTitle="Nothing is overdue" compact />
        </Panel>
        <Panel title="Upcoming tasks">
          <TaskList tasks={upcoming.data ?? []} me={me} members={[]} emptyTitle="No upcoming tasks" compact />
        </Panel>
      </div>
    </>
  );
}
