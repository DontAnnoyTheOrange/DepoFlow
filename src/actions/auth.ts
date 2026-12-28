"use server";

import { redirect } from "next/navigation";
import { loginSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      error: error.status === 429 ? "Too many attempts. Wait a minute and try again." : "That email and password do not match.",
      email,
    };
  }
  const next = String(form.get("next") ?? "");
  // Only same-site paths, to avoid open redirects.
  redirect(/^\/(?![/\\])/.test(next) ? next : "/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
