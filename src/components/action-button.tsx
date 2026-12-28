"use client";

import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { ActionResult } from "@/lib/types";

/** Runs a server action with loading and toast feedback; asks first when `confirm` is set. */
export function ActionButton({
  action,
  children,
  confirm,
  variant = "outline",
  size = "sm",
  label,
}: {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  confirm?: { title: string; description: string; button: string };
  variant?: "default" | "outline" | "ghost" | "destructive";
  size?: "default" | "sm" | "icon";
  label?: string;
}) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const run = () =>
    start(async () => {
      const result = await action();
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
      setOpen(false);
    });

  const trigger = (
    <Button variant={variant} size={size} disabled={pending} aria-label={label} title={label} onClick={confirm ? undefined : run}>
      {children}
    </Button>
  );
  if (!confirm) return trigger;
  return (
    <Dialog open={open} onOpenChange={setOpen} title={confirm.title} description={confirm.description} trigger={trigger}>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => setOpen(false)}>
          Keep it
        </Button>
        <Button variant="destructive" onClick={run} disabled={pending}>
          {confirm.button}
        </Button>
      </div>
    </Dialog>
  );
}
