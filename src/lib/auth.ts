import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { user, profile };
});

/** Every protected page and action starts here. The database enforces the same rules again through RLS. */
export async function requireUser(): Promise<Profile> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.profile?.is_active) redirect("/pending");
  return session.profile;
}

export const isManager = (profile: Pick<Profile, "role">) => profile.role !== "sales_rep";
