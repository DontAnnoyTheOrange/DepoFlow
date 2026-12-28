import type { Metadata } from "next";
import { changePassword, saveProfile } from "@/actions/settings";
import { MemberControls } from "@/components/member-controls";
import { RecordForm } from "@/components/record-form";
import { Badge, PageHeader, Panel } from "@/components/ui/misc";
import { isManager, requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

const TIMEZONES = ["Asia/Manila", "Asia/Singapore", "Asia/Hong_Kong", "Asia/Tokyo", "Asia/Dubai", "Europe/London", "America/New_York", "America/Los_Angeles", "UTC"];

export default async function SettingsPage() {
  const me = await requireUser();
  const supabase = await createClient();
  const team = isManager(me) ? await supabase.from("profiles").select("*").order("is_active").order("full_name").limit(500) : null;
  if (team?.error) throw new Error(team.error.message);
  const zones = TIMEZONES.includes(me.timezone) ? TIMEZONES : [me.timezone, ...TIMEZONES];

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Your profile">
          <p className="mb-3 text-sm text-muted-foreground">
            {me.email}, {ROLE_LABEL[me.role]}
          </p>
          <RecordForm
            schema="profile"
            submitLabel="Save profile"
            action={saveProfile.bind(null, null)}
            defaults={{ full_name: me.full_name, timezone: me.timezone }}
            fields={[
              { name: "full_name", label: "Name" },
              { name: "timezone", label: "Timezone", type: "select", options: zones.map((z) => ({ value: z, label: z })) },
            ]}
          />
        </Panel>
        <Panel title="Change password">
          <RecordForm
            schema="password"
            submitLabel="Change password"
            action={changePassword.bind(null, null)}
            defaults={{ password: "", confirm: "" }}
            resetAfter
            fields={[
              { name: "password", label: "New password", type: "password" },
              { name: "confirm", label: "Repeat new password", type: "password" },
            ]}
          />
        </Panel>
        {team?.data && (
          <Panel title="Team" className="lg:col-span-2">
            <p className="mb-2 text-sm text-muted-foreground">
              {me.role === "super_admin"
                ? "New accounts are created in the Supabase dashboard, then activated here."
                : "Only a Super Admin can change roles or access."}
            </p>
            <ul className="divide-y divide-border">
              {team.data.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {p.full_name} {!p.is_active && <Badge tone="red">No access</Badge>}
                    </p>
                    <p className="break-all text-muted-foreground">{p.email}</p>
                  </div>
                  {me.role === "super_admin" && p.id !== me.id ? (
                    <MemberControls id={p.id} name={p.full_name} role={p.role} active={p.is_active} />
                  ) : (
                    <span className="text-muted-foreground">{ROLE_LABEL[p.role]}</span>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  );
}
