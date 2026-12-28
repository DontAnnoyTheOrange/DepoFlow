import { TZDate } from "@date-fns/tz";
import { format, isValid } from "date-fns";

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });
const pesoShort = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", notation: "compact", maximumFractionDigits: 1 });

export const money = (value: number) => peso.format(value);
export const moneyShort = (value: number) => pesoShort.format(value);

/** Timestamps are stored in UTC and shown in the user's timezone (NFR-024). */
export const dateTime = (iso: string, timezone: string) => format(new TZDate(iso, timezone), "d MMM yyyy, h:mm a");
export const day = (isoDate: string) => format(new Date(`${isoDate.slice(0, 10)}T00:00:00`), "d MMM yyyy");

/** Value for <input type="datetime-local"> in the user's timezone. */
export const toLocalInput = (iso: string, timezone: string) => format(new TZDate(iso, timezone), "yyyy-MM-dd'T'HH:mm");

/** Reads a datetime-local value as wall-clock time in the user's timezone and returns UTC. */
export function localInputToUtc(value: string, timezone: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  const local = new TZDate(y, mo - 1, d, h, mi, timezone);
  return isValid(local) ? new Date(local.getTime()).toISOString() : null;
}

export function dueState(task: { due_at: string; status: string }, timezone: string, now = new Date()) {
  if (task.status === "completed" || task.status === "cancelled") return "closed" as const;
  const due = new Date(task.due_at);
  if (due < now) return "overdue" as const;
  const sameDay = format(new TZDate(due, timezone), "yyyy-MM-dd") === format(new TZDate(now, timezone), "yyyy-MM-dd");
  return sameDay ? ("today" as const) : ("upcoming" as const);
}

export function dayBounds(timezone: string, now = new Date()) {
  const local = new TZDate(now, timezone);
  const start = new TZDate(local.getFullYear(), local.getMonth(), local.getDate(), timezone);
  const end = new TZDate(local.getFullYear(), local.getMonth(), local.getDate() + 1, timezone);
  return { start: new Date(start.getTime()).toISOString(), end: new Date(end.getTime()).toISOString() };
}
