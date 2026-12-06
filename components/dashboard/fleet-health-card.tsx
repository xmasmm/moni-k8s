import Link from "next/link";
import { ArrowUpRight, ChevronRight, ShieldCheck } from "lucide-react";
import { clusters } from "@/lib/mock";
import { clusterStatusMeta, cn, healthScore } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

export function FleetHealthCard() {
  return (
    <div className="panel flex flex-col overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-white">
            Salud de la flota
            <span className="flex items-center gap-1 rounded-full border border-mint/15 bg-mint/[0.06] px-1.5 py-0.5 text-[8.5px] font-medium text-mint">
              <span className="h-1 w-1 rounded-full bg-mint" />
              4/4
            </span>
          </h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Estado por entorno y utilización
          </p>
        </div>
        <Link
          href="/clusters"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-500 transition hover:bg-white/[0.05] hover:text-brand"
        >
          Ver todos
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="mt-3 flex-1 space-y-0.5">
        {clusters.map((cluster) => {
          const meta = clusterStatusMeta[cluster.status];
          const alerts = cluster.alerts.filter(
            (alert) => alert.status === "open" || alert.status === "acknowledged",
          ).length;

          return (
            <Link
              key={cluster.id}
              href={`/clusters/${cluster.id}`}
              className="group flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-white/[0.03]"
            >
              <span
                className={cn(
                  "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-white/[0.025]",
                  cluster.status === "healthy"
                    ? "border-mint/15"
                    : cluster.status === "warning"
                      ? "border-amber/20"
                      : "border-rose/20",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot, meta.glow)} />
                {cluster.status !== "healthy" && (
                  <span
                    className={cn(
                      "absolute h-3.5 w-3.5 animate-ping rounded-full opacity-20",
                      meta.dot,
                    )}
                  />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-mono text-[11px] font-medium text-slate-300 transition group-hover:text-white">
                  {cluster.name.replace("aks-", "")}
                  {alerts > 0 && (
                    <span className="rounded border border-rose/20 bg-rose/10 px-1 py-0.5 font-sans text-[8px] font-semibold text-rose">
                      {alerts}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 truncate text-[9.5px] text-slate-500">
                  {cluster.environment} · {cluster.region} · {cluster.nodes} nodos
                </p>
              </div>

              <div className="hidden w-[104px] shrink-0 flex-col gap-1.5 sm:flex">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-600">CPU</span>
                  <span className="font-mono text-slate-400 tabular-nums">{cluster.cpu}%</span>
                </div>
                <Progress value={cluster.cpu} className="h-1" />
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-600">MEM</span>
                  <span className="font-mono text-slate-400 tabular-nums">{cluster.memory}%</span>
                </div>
                <Progress value={cluster.memory} className="h-1" />
              </div>

              <div className="hidden w-12 shrink-0 flex-col items-end md:flex">
                <span className="font-mono text-[10.5px] font-medium text-slate-300 tabular-nums">
                  {healthScore(cluster.health)}%
                </span>
                <span className="text-[8.5px] uppercase tracking-wider text-slate-600">
                  salud
                </span>
              </div>

              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-700 transition group-hover:translate-x-0.5 group-hover:text-slate-400" />
            </Link>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5">
        <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
          <ShieldCheck className="h-3 w-3 text-mint" />
          Uptime medio
        </span>
        <span className="font-mono text-[10.5px] font-medium text-mint">99,98%</span>
      </div>
    </div>
  );
}
