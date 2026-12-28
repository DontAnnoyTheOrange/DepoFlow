import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm placeholder:text-muted-foreground aria-invalid:border-destructive disabled:opacity-60";

export const Input = ({ className, ...props }: ComponentProps<"input">) => <input className={cn(control, "h-10", className)} {...props} />;
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea className={cn(control, "min-h-24 py-2", className)} {...props} />
);
/** Native select: accessible, and uses the phone's own picker on mobile. */
export const Select = ({ className, ...props }: ComponentProps<"select">) => <select className={cn(control, "h-10", className)} {...props} />;

export function Field({ id, label, error, children, className }: { id: string; label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
