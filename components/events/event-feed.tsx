import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ClusterEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

export function EventFeed({
  events,
  showCluster = false,
  limit,
}: {
  events: ClusterEvent[];
  showCluster?: boolean;
  limit?: number;
}) {
  const visible = limit ? events.slice(0, limit) : events;

  return (
    <div className="relative space-y-0">
      <span className="absolute bottom-3 left-[13px] top-3 w-px bg-gradient-to-b from-white/10 via-white/[0.06] to-transparent" />
      {visible.map((event) => {
        const warning = event.type === "Warning";
        return (
          <div key={event.id} className="relative flex gap-3 py-2.5">
            <span
              className={cn(
                "relative z-10 mt-0.5 flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border bg-[#0A101B]",
                warning
                  ? "border-amber/25 text-amber"
                  : "border-mint/20 text-mint",
              )}
            >
              {warning ? (
                <AlertTriangle className="h-3 w-3" />
              ) : (
                <CheckCircle2 className="h-3 w-3" />
              )}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11.5px] font-medium text-slate-300">
                  {event.reason}
                </p>
                <span className="shrink-0 text-[9.5px] text-slate-600">
                  {event.age}
                </span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-relaxed text-slate-500">
                {event.message}
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-[9.5px] text-slate-600">
                <span className="truncate font-mono">{event.object}</span>
                {showCluster && (
                  <>
                    <span className="text-slate-700">·</span>
                    <span className="truncate">
                      {event.clusterId.replace("aks-", "")}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
