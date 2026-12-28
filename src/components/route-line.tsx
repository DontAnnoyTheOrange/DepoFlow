import Link from "next/link";
import { STAGE_LABEL } from "@/lib/constants";
import { moneyShort } from "@/lib/format";
import type { DealStage } from "@/lib/types";
import { cn } from "@/lib/utils";

export type StageTotal = { stage: DealStage; count: number; value: number };

/** The pipeline drawn as a route: Lead, Contacted and Proposal are stops; it ends at Won or Lost. */
export function RouteLine({ stages }: { stages: StageTotal[] }) {
  return (
    <ol className="grid gap-y-4 sm:grid-cols-5">
      {stages.map((s, i) => (
        <li key={s.stage} className="relative flex gap-3 sm:block">
          {i < stages.length - 1 && (
            <span
              aria-hidden
              className={cn(
                "absolute left-[9px] top-5 h-full w-0.5 sm:left-5 sm:top-[9px] sm:h-0.5 sm:w-full",
                i === 3 ? "border-l-2 border-dashed border-border sm:border-l-0 sm:border-t-2" : "bg-signal",
              )}
            />
          )}
          <span
            aria-hidden
            className={cn(
              "relative block size-5 shrink-0 rounded-full border-4",
              s.stage === "won" ? "border-success bg-success" : s.stage === "lost" ? "border-destructive bg-card" : "border-signal bg-card",
            )}
          />
          <Link href={`/pipeline#${s.stage}`} className="block rounded-md hover:underline sm:mt-2">
            <span className="block text-sm text-muted-foreground">{STAGE_LABEL[s.stage]}</span>
            <span className="block font-display text-2xl font-semibold leading-tight">{moneyShort(s.value)}</span>
            <span className="block text-sm text-muted-foreground">
              {s.count} {s.count === 1 ? "deal" : "deals"}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
