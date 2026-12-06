import { Box, Boxes } from "lucide-react";
import type { Workload } from "@/lib/types";
import { cn, formatCpu, formatMemory, workloadStatusMeta } from "@/lib/utils";

export function WorkloadsTable({
  workloads,
  showCluster = false,
  compact = false,
  className,
}: {
  workloads: Workload[];
  showCluster?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="table-base min-w-[640px]">
        <thead>
          <tr>
            <th>Workload</th>
            {showCluster && <th>Clúster</th>}
            <th>Namespace</th>
            <th>Estado</th>
            {!compact && <th className="text-right">Ready</th>}
            {!compact && <th className="text-right">Reinicios</th>}
            <th className="text-right">CPU</th>
            <th className="text-right">Memoria</th>
            {!compact && <th className="text-right">Edad</th>}
          </tr>
        </thead>
        <tbody>
          {workloads.map((workload) => {
            const meta = workloadStatusMeta[workload.status];
            return (
              <tr key={workload.id} className="group">
                <td className="max-w-[240px]">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-slate-500">
                      {workload.kind === "Deployment" ? (
                        <Box className="h-3.5 w-3.5" />
                      ) : (
                        <Boxes className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-slate-200">
                        {workload.name}
                      </p>
                      <p className="truncate text-[10px] text-slate-500">
                        {workload.kind}
                        {!compact && ` · ${workload.image}`}
                      </p>
                    </div>
                  </div>
                </td>
                {showCluster && (
                  <td>
                    <span className="font-mono text-[10.5px] text-slate-400">
                      {workload.clusterId.replace("aks-", "")}
                    </span>
                  </td>
                )}
                <td>
                  <span className="rounded-md border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    {workload.namespace}
                  </span>
                </td>
                <td>
                  <span className={cn("chip gap-1.5 whitespace-nowrap", meta.chip)}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                    {meta.label}
                  </span>
                </td>
                {!compact && (
                  <td className="text-right font-mono text-[11px] tabular-nums text-slate-400">
                    {workload.ready}
                  </td>
                )}
                {!compact && (
                  <td className="text-right">
                    <span
                      className={cn(
                        "font-mono text-[11px] tabular-nums",
                        workload.restarts > 10
                          ? "text-rose"
                          : workload.restarts > 0
                            ? "text-amber"
                            : "text-slate-500",
                      )}
                    >
                      {workload.restarts}
                    </span>
                  </td>
                )}
                <td className="text-right font-mono text-[11px] tabular-nums text-slate-300">
                  {formatCpu(workload.cpu)}
                </td>
                <td className="text-right font-mono text-[11px] tabular-nums text-slate-400">
                  {workload.memory > 0 ? formatMemory(workload.memory) : "—"}
                </td>
                {!compact && (
                  <td className="text-right font-mono text-[11px] text-slate-500">
                    {workload.age}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
