import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-24" />
      <Skeleton className="h-72" />
    </div>
  );
}
