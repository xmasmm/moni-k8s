import type { NodeInfo } from "@/lib/types";
import { cn, formatPercent, usageText } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

export function NodesTable({
  nodes,
  limit,
}: {
  nodes: NodeInfo[];
  limit?: number;
}) {
  const visible = limit ? nodes.slice(0, limit) : nodes;

  return (
    <div className="overflow-x-auto">
      <table className="table-base min-w-[760px]">
        <thead>
          <tr>
            <th>Nodo</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Zona</th>
            <th className="w-[150px]">CPU</th>
            <th className="w-[150px]">Memoria</th>
            <th className="text-right">Pods</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((node) => (
            <tr key={node.name}>
              <td className="max-w-[260px]">
                <p className="truncate font-mono text-[10.5px] text-slate-300">
                  {node.name}
                </p>
                <p className="mt-0.5 text-[9px] text-slate-600">
                  uptime {node.uptime} · k8s {node.version}
                </p>
              </td>
              <td>
                <span
                  className={cn(
                    "rounded border px-1.5 py-0.5 text-[9px] font-medium",
                    node.role === "system"
                      ? "border-violet/15 bg-violet/[0.07] text-violet/90"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-500",
                  )}
                >
                  {node.role}
                </span>
              </td>
              <td>
                <div className="flex flex-wrap gap-1">
                  <span
                    className={cn(
                      "chip gap-1 px-1.5 py-0.5 text-[9px]",
                      node.status === "Ready"
                        ? "border-mint/20 bg-mint/[0.08] text-mint"
                        : "border-rose/20 bg-rose/[0.08] text-rose",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1 w-1 rounded-full",
                        node.status === "Ready" ? "bg-mint" : "bg-rose",
                      )}
                    />
                    {node.status}
                  </span>
                  {node.pressure && (
                    <span className="chip border-amber/20 bg-amber/[0.08] px-1.5 py-0.5 text-[9px] text-amber">
                      MemoryPressure
                    </span>
                  )}
                </div>
              </td>
              <td className="font-mono text-[10px] text-slate-500">{node.zone}</td>
              <td>
                <div className="flex items-center gap-2">
                  <Progress value={node.cpu} className="h-1 w-20" />
                  <span className={cn("font-mono text-[10px] tabular-nums", usageText(node.cpu))}>
                    {formatPercent(node.cpu)}
                  </span>
                </div>
              </td>
              <td>
                <div className="flex items-center gap-2">
                  <Progress value={node.memory} className="h-1 w-20" />
                  <span className={cn("font-mono text-[10px] tabular-nums", usageText(node.memory))}>
                    {formatPercent(node.memory)}
                  </span>
                </div>
              </td>
              <td className="text-right font-mono text-[10px] text-slate-400 tabular-nums">
                {node.pods}/{node.capacityPods}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
