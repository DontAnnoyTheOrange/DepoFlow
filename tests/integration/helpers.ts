import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import type { Database } from "@/lib/database.types";

// These tests create and archive records. They only ever run against the local stack.
const env = Object.fromEntries(
  readFileSync(new URL("../../.env.test.local", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(env.NEXT_PUBLIC_SUPABASE_URL)) {
  throw new Error("Integration tests refuse to run against a non-local database.");
}

export const anonymous = () =>
  createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });

export async function signIn(user: "admin" | "manager" | "rep1" | "rep2" | "disabled") {
  const client = anonymous();
  const { data, error } = await client.auth.signInWithPassword({ email: `${user}@test.local`, password: "Test-password-123" });
  if (error) throw error;
  return { db: client, id: data.user.id };
}
