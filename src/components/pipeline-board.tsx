"use client";

import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import Link from "next/link";
import { useId, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { moveDeal } from "@/actions/deals";
import { Select } from "@/components/ui/field";
import { STAGE_LABEL, STAGES } from "@/lib/constants";
import { day, money } from "@/lib/format";
import type { DealStage } from "@/lib/types";
import { cn } from "@/lib/utils";

export type BoardDeal = {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  expected_close_date: string | null;
  contact: string;
  assignee: string;
};

function CardBody({ deal }: { deal: BoardDeal }) {
  return (
    <>
      <Link href={`/deals/${deal.id}`} className="block break-words pr-6 font-medium hover:underline">
        {deal.title}
      </Link>
      <p className="font-display text-xl font-semibold">{money(deal.value)}</p>
      <p className="text-muted-foreground">{deal.contact}</p>
      <p className="text-muted-foreground">
        {deal.assignee}
        {deal.expected_close_date && <span className="block">Expected {day(deal.expected_close_date)}</span>}
      </p>
    </>
  );
}

function DealCard({ deal, onMove, busy }: { deal: BoardDeal; onMove: (stage: DealStage) => void; busy: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: deal.id });
  return (
    <li ref={setNodeRef} {...listeners} className={cn("relative cursor-grab rounded-md border border-border bg-card p-3 text-sm", isDragging && "opacity-40")}>
      <button type="button" {...attributes} aria-label={`Drag ${deal.title}`} className="absolute right-1 top-2 rounded p-1 text-muted-foreground">
        <GripVertical className="size-4" />
      </button>
      <CardBody deal={deal} />
      <Select
        aria-label={`Move ${deal.title} to stage`}
        value={deal.stage}
        disabled={busy}
        onChange={(e) => onMove(STAGES.find((s) => s === e.target.value) ?? deal.stage)}
        // Keep the dropdown from starting a drag.
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="mt-2 h-9"
      >
        {STAGES.map((s) => (
          <option key={s} value={s}>
            {STAGE_LABEL[s]}
          </option>
        ))}
      </Select>
    </li>
  );
}

function Column({ stage, deals, children }: { stage: DealStage; deals: BoardDeal[]; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section
      id={stage}
      ref={setNodeRef}
      aria-label={STAGE_LABEL[stage]}
      className={cn("flex w-[17rem] shrink-0 snap-start flex-col rounded-md bg-muted p-2 xl:w-auto xl:min-w-0", isOver && "outline-2 outline-signal")}
    >
      <header
        className={cn(
          "mb-2 border-t-4 px-1 pt-2",
          stage === "won" ? "border-success" : stage === "lost" ? "border-destructive" : "border-signal",
        )}
      >
        <h2 className="text-lg">
          {STAGE_LABEL[stage]} <span className="font-normal text-muted-foreground">{deals.length}</span>
        </h2>
        <p className="text-sm text-muted-foreground">{money(deals.reduce((sum, d) => sum + d.value, 0))}</p>
      </header>
      <ul className="grid min-h-24 flex-1 content-start gap-2">{children}</ul>
      {!deals.length && <p className="px-1 pb-2 text-sm text-muted-foreground">Drop a deal here</p>}
    </section>
  );
}

export function PipelineBoard({ deals }: { deals: BoardDeal[] }) {
  const id = useId();
  const [pending, start] = useTransition();
  const [dragging, setDragging] = useState<string | null>(null);
  // Shows the move at once; if the save fails, React falls back to the saved data.
  const [shown, applyMove] = useOptimistic(deals, (current, move: { id: string; stage: DealStage }) =>
    current.map((d) => (d.id === move.id ? { ...d, stage: move.stage } : d)),
  );
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Long press on touch screens so the board can still be scrolled.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const move = (dealId: string, stage: DealStage) => {
    const deal = shown.find((d) => d.id === dealId);
    if (!deal || deal.stage === stage) return;
    start(async () => {
      applyMove({ id: dealId, stage });
      try {
        const result = await moveDeal(dealId, stage);
        if (result.ok) toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("The move was not saved. Check your connection and try again.");
      }
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const stage = STAGES.find((s) => s === over?.id);
    if (stage) move(String(active.id), stage);
  };
  const active = shown.find((d) => d.id === dragging);

  return (
    <DndContext id={id} sensors={sensors} onDragStart={(e) => setDragging(String(e.active.id))} onDragCancel={() => setDragging(null)} onDragEnd={onDragEnd}>
      <p role="status" className="sr-only">
        {pending ? "Saving move" : ""}
      </p>
      <div className="flex snap-x gap-3 overflow-x-auto pb-3 xl:grid xl:grid-cols-5" aria-busy={pending}>
        {STAGES.map((stage) => {
          const inStage = shown.filter((d) => d.stage === stage);
          return (
            <Column key={stage} stage={stage} deals={inStage}>
              {inStage.map((d) => (
                <DealCard key={d.id} deal={d} busy={pending} onMove={(s) => move(d.id, s)} />
              ))}
            </Column>
          );
        })}
      </div>
      <DragOverlay>
        {active && (
          <div className="rounded-md border-2 border-signal bg-card p-3 text-sm">
            <CardBody deal={active} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
