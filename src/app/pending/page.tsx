import { redirect } from "next/navigation";
import { logout } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";

export default async function PendingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.profile?.is_active) redirect("/dashboard");
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md">
        <h1 className="text-3xl">Your account is not active</h1>
        <p className="mt-2 text-muted-foreground">
          {session.user.email} cannot open DepoFlow yet. Ask a Super Admin to activate it, then reload this page.
        </p>
        <form action={logout} className="mt-4">
          <Button type="submit" variant="outline">
            Log out
          </Button>
        </form>
      </div>
    </main>
  );
}
