"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-destructive/40 bg-card p-6">
      <h1 className="text-2xl">This page could not load</h1>
      <p className="mt-1 text-muted-foreground">Check your connection, then try again. If it keeps happening, tell your administrator.</p>
      <Button className="mt-4" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
