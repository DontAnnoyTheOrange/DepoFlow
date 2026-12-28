import "server-only";
import type { z } from "zod";
import type { ActionResult } from "@/lib/types";

export function invalid(error: z.ZodError): ActionResult {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { ok: false, message: "Check the highlighted fields.", fieldErrors };
}

/** Turns database errors into messages that are useful without leaking internals (FR-006). */
export function dbFail(error: { code?: string; message: string } | null): ActionResult {
  const code = error?.code;
  if (code === "42501") {
    // Our own triggers raise readable messages; raw RLS messages are replaced.
    const own = error && !/row-level security|permission denied/i.test(error.message);
    return { ok: false, message: own ? error.message : "You do not have permission to do that." };
  }
  if (code === "23514" && error && !/constraint/i.test(error.message)) return { ok: false, message: error.message };
  if (code === "23503") return { ok: false, message: "A linked record no longer exists." };
  console.error("Database error", code, error?.message);
  return { ok: false, message: "Something went wrong saving your change. Try again." };
}

export const denied: ActionResult = { ok: false, message: "That record was not found, or you do not have permission to change it." };
