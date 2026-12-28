import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <h1 className="text-3xl">Not found</h1>
        <p className="mt-2 text-muted-foreground">This record does not exist, or your account does not have access to it.</p>
        <Link href="/dashboard" className="mt-4 inline-block text-primary underline">
          Go to the dashboard
        </Link>
      </div>
    </main>
  );
}
