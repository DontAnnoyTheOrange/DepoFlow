import { ArrowRightLeft, Mail, Phone, StickyNote, Users } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/misc";
import { ACTIVITY_LABEL } from "@/lib/constants";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const ICON = { call: Phone, email: Mail, meeting: Users, note: StickyNote, status_change: ArrowRightLeft };

/** Newest first (FR-052). Pass the records whose history to show; omit for recent activity across the CRM. */
export async function ActivityTimeline({
  contactIds,
  dealIds,
  timezone,
  limit = 50,
  showRecord,
}: {
  contactIds?: string[];
  dealIds?: string[];
  timezone: string;
  limit?: number;
  showRecord?: boolean;
}) {
  const supabase = await createClient();
  let query = supabase
    .from("activities")
    .select("*, author:profiles!activities_created_by_fkey(full_name), contact:contacts(id, first_name, last_name), deal:deals(id, title)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (contactIds || dealIds) {
    const parts = [];
    if (contactIds?.length) parts.push(`contact_id.in.(${contactIds.join(",")})`);
    if (dealIds?.length) parts.push(`deal_id.in.(${dealIds.join(",")})`);
    if (!parts.length) return <EmptyState title="No activity yet" />;
    query = query.or(parts.join(","));
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  if (!data.length) return <EmptyState title="No activity yet" hint="Calls, emails, meetings, notes and stage changes appear here." />;

  return (
    <ol className="grid gap-4">
      {data.map((a) => {
        const Icon = ICON[a.activity_type];
        return (
          <li key={a.id} className="flex gap-3">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-muted text-primary">
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 text-sm">
              <p className="whitespace-pre-wrap break-words">{a.description}</p>
              <p className="text-muted-foreground">
                {ACTIVITY_LABEL[a.activity_type]} by {a.author?.full_name ?? "Unknown"}, {dateTime(a.created_at, timezone)}
              </p>
              {showRecord && (
                <p>
                  {a.deal ? (
                    <Link className="text-primary hover:underline" href={`/deals/${a.deal.id}`}>
                      {a.deal.title}
                    </Link>
                  ) : (
                    a.contact && (
                      <Link className="text-primary hover:underline" href={`/contacts/${a.contact.id}`}>
                        {a.contact.first_name} {a.contact.last_name}
                      </Link>
                    )
                  )}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
