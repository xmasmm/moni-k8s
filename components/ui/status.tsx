import { cn, clusterStatusMeta } from "@/lib/utils";
import type { ClusterStatus } from "@/lib/types";

export function StatusDot({
  status,
  pulse = false,
  className,
}: {
  status: ClusterStatus;
  pulse?: boolean;
  className?: string;
}) {
  const meta = clusterStatusMeta[status];
  return (
    <span className={cn("relative inline-flex h-2 w-2", className)}>
      {pulse && (
        <span
          className={cn(
            "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
            meta.dot,
          )}
        />
      )}
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", meta.dot)} />
    </span>
  );
}

export function StatusChip({
  status,
  pulse = false,
  className,
}: {
  status: ClusterStatus;
  pulse?: boolean;
  className?: string;
}) {
  const meta = clusterStatusMeta[status];
  return (
    <span className={cn("chip", meta.chip, className)}>
      <StatusDot status={status} pulse={pulse} />
      {meta.label}
    </span>
  );
}
