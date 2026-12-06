import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { topWorkloads } from "@/lib/mock";
import { WorkloadsTable } from "@/components/workloads/workloads-table";

export function TopWorkloadsCard() {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h3 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-white">
            Workloads con más consumo
            <span className="rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8.5px] font-normal text-slate-500">
              top 6
            </span>
          </h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Ordenados por CPU solicitada en toda la flota
          </p>
        </div>
        <Link
          href="/workloads"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-500 transition hover:bg-white/[0.05] hover:text-brand"
        >
          Explorar
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="mt-3">
        <WorkloadsTable workloads={topWorkloads} compact showCluster />
      </div>

      <div className="flex items-center gap-2 border-t border-white/[0.05] px-5 py-3 text-[10px] text-slate-600">
        <Layers className="h-3 w-3" />
        31 workloads monitorizados · 22 en ejecución estable
      </div>
    </div>
  );
}
