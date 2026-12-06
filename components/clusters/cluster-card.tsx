import Link from "next/link";
import {
  Boxes,
  ChevronRight,
  Cloud,
  Layers,
  Server,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Cluster } from "@/lib/types";
import {
  clusterStatusMeta,
  cn,
  formatNumber,
  healthScore,
  providerColor,
} from "@/lib/utils";
import { RingGauge } from "@/components/ui/ring-gauge";
import { Progress } from "@/components/ui/progress";
import { Sparkline } from "@/components/ui/sparkline";

export function ClusterCard({ cluster }: { cluster: Cluster }) {
  const meta = clusterStatusMeta[cluster.status];
  const alerts = cluster.alerts.filter(
    (alert) => alert.status === "open" || alert.status === "acknowledged",
  );
  const gaugeColor =
    cluster.status === "healthy"
      ? "#34D399"
      : cluster.status === "warning"
        ? "#FBBF24"
        : "#FB7185";

  return (
    <Link
      href={`/clusters/${cluster.id}`}
      className="panel panel-hover group relative flex flex-col overflow-hidden p-5"
    >
      <span
        className={cn(
          "absolute inset-x-6 top-0 h-px bg-gradient-to-r opacity-70",
          cluster.status === "healthy"
            ? "from-transparent via-mint/50 to-transparent"
            : cluster.status === "warning"
              ? "from-transparent via-amber/60 to-transparent"
              : "from-transparent via-rose/60 to-transparent",
        )}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "chip gap-1.5 border px-2 py-1 text-[9.5px]",
              providerColor(cluster.provider),
            )}
          >
            <Cloud className="h-2.5 w-2.5" />
            {cluster.provider}
          </span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {cluster.environment}
          </span>
        </div>
        <span className={cn("chip gap-1.5", meta.chip)}>
          <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
          {meta.label}
        </span>
      </div>

      <div className="mt-3">
        <h2 className="truncate font-mono text-[14px] font-medium tracking-tight text-slate-100 transition group-hover:text-white">
          {cluster.name}
        </h2>
        <p className="mt-1 text-[10.5px] text-slate-500">
          {cluster.region} · Kubernetes {cluster.version} · up {cluster.uptime}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <RingGauge
          value={cluster.health}
          size={62}
          stroke={4}
          color={gaugeColor}
          label={
            <div className="flex flex-col items-center leading-none">
              <span className="font-mono text-[10px] font-semibold text-slate-200 tabular-nums">
                {healthScore(cluster.health)}
              </span>
              <span className="mt-0.5 text-[7.5px] uppercase tracking-wider text-slate-600">
                salud
              </span>
            </div>
          }
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] uppercase tracking-wider text-slate-600">
              CPU
            </span>
            <span className={cn("font-mono text-[10px] tabular-nums", cluster.cpu >= 70 ? "text-amber" : "text-slate-400")}>
              {cluster.cpu}%
            </span>
          </div>
          <Progress value={cluster.cpu} className="mt-1 h-1" />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[9px] uppercase tracking-wider text-slate-600">
              Memoria
            </span>
            <span className={cn("font-mono text-[10px] tabular-nums", cluster.memory >= 70 ? "text-amber" : "text-slate-400")}>
              {cluster.memory}%
            </span>
          </div>
          <Progress value={cluster.memory} className="mt-1 h-1" />
          <div className="mt-2.5">
            <Sparkline
              data={cluster.series.cpu}
              color={cluster.status === "critical" ? "#FB7185" : cluster.status === "warning" ? "#FBBF24" : "#5EEBFF"}
              width={150}
              height={22}
              className="h-[22px] w-full opacity-60"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-white/[0.06] rounded-xl border border-white/[0.06] bg-white/[0.02] py-2.5">
        {[
          { icon: Server, label: "Nodos", value: formatNumber(cluster.nodes) },
          { icon: Layers, label: "Pods", value: formatNumber(cluster.pods) },
          { icon: Boxes, label: "Namespaces", value: formatNumber(cluster.namespaces) },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex flex-col items-center gap-1">
              <span className="flex items-center gap-1 text-[9px] text-slate-600">
                <Icon className="h-2.5 w-2.5" />
                {item.label}
              </span>
              <span className="font-mono text-[12px] font-medium text-slate-300 tabular-nums">
                {item.value}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        {alerts.length > 0 ? (
          <span className="flex items-center gap-1.5 text-[10px] text-rose/90">
            <ShieldAlert className="h-3 w-3" />
            {alerts.length} {alerts.length === 1 ? "alerta activa" : "alertas activas"}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-[10px] text-mint/90">
            <ShieldCheck className="h-3 w-3" />
            Sin alertas activas
          </span>
        )}
        <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500 transition group-hover:text-brand">
          Abrir clúster
          <ChevronRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
