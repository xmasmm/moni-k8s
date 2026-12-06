import Link from "next/link";
import { ArrowUpRight, FolderTree } from "lucide-react";
import { allWorkloads } from "@/lib/mock";
import { formatCpu, formatMemory } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

export function NamespacesCard() {
  const grouped = new Map<string, { namespace: string; cpu: number; memory: number; workloads: number }>();
  for (const workload of allWorkloads) {
    if (workload.status === "Completed") continue;
    const current = grouped.get(workload.namespace) ?? {
      namespace: workload.namespace,
      cpu: 0,
      memory: 0,
      workloads: 0,
    };
    current.cpu += workload.cpu;
    current.memory += workload.memory;
    current.workloads += 1;
    grouped.set(workload.namespace, current);
  }

  const namespaces = [...grouped.values()]
    .sort((a, b) => b.memory - a.memory)
    .slice(0, 5);
  const max = Math.max(...namespaces.map((item) => item.memory), 1);

  return (
    <div className="panel flex flex-col overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-white">
            <FolderTree className="h-3.5 w-3.5 text-violet" />
            Top namespaces
          </h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Por memoria solicitada en la flota
          </p>
        </div>
        <Link
          href="/workloads"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-500 transition hover:bg-white/[0.05] hover:text-brand"
        >
          Ver más
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="mt-4 flex-1 space-y-3.5">
        {namespaces.map((namespace, index) => (
          <div key={namespace.namespace}>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-[9px] text-slate-600">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="truncate font-mono text-[11px] text-slate-300">
                  {namespace.namespace}
                </span>
                <span className="shrink-0 text-[9px] text-slate-600">
                  {namespace.workloads}w
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                {formatMemory(namespace.memory)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Progress
                value={(namespace.memory / max) * 100}
                tone="violet"
                className="h-1 flex-1"
              />
              <span className="w-12 shrink-0 text-right font-mono text-[9px] text-slate-600">
                {formatCpu(namespace.cpu)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[9.5px] text-slate-600">
        <span>Requests agregados, no uso real</span>
        <span className="font-mono">top 5</span>
      </div>
    </div>
  );
}
