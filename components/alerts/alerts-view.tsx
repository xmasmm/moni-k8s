"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { allAlerts, clusters, getClusterName } from "@/lib/mock";
import type { AlertStatus, AlertSeverity } from "@/lib/types";
import {
  alertStatusMeta,
  cn,
  severityMeta,
} from "@/lib/utils";
import { useHermes } from "@/components/hermes/hermes-provider";

type Filter = "all" | AlertStatus;

const ICONS: Record<AlertSeverity, typeof Info> = {
  critical: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const SEVERITY_ORDER: Record<string, number> = { critical: 0, warning: 1, info: 2 };
const STATUS_ORDER: Record<string, number> = {
  open: 0,
  acknowledged: 1,
  resolved: 2,
};

export function AlertsView() {
  const { openHermes } = useHermes();
  const [filter, setFilter] = useState<Filter>("all");
  const [clusterFilter, setClusterFilter] = useState("all");
  const [acked, setAcked] = useState<Set<string>>(new Set());

  const resolved = useMemo(
    () =>
      allAlerts.map((alert) => ({
        ...alert,
        status: (acked.has(alert.id) ? "acknowledged" : alert.status) as AlertStatus,
      })),
    [acked],
  );

  const active = resolved.filter(
    (alert) => alert.status === "open" || alert.status === "acknowledged",
  );

  const summary = [
    {
      label: "Críticas",
      value: active.filter((alert) => alert.severity === "critical").length,
      icon: XCircle,
      tone: "text-rose border-rose/20 bg-rose/[0.07]",
      meta: "requieren acción inmediata",
    },
    {
      label: "Avisos",
      value: active.filter((alert) => alert.severity === "warning").length,
      icon: AlertTriangle,
      tone: "text-amber border-amber/20 bg-amber/[0.07]",
      meta: "vigilar en las próximas horas",
    },
    {
      label: "En seguimiento",
      value: resolved.filter((alert) => alert.status === "acknowledged").length,
      icon: Clock,
      tone: "text-violet border-violet/20 bg-violet/[0.07]",
      meta: "reconocidas por el equipo",
    },
    {
      label: "Resueltas",
      value: resolved.filter((alert) => alert.status === "resolved").length,
      icon: CheckCircle2,
      tone: "text-mint border-mint/20 bg-mint/[0.07]",
      meta: "en las últimas 24 h",
    },
  ];

  const filtered = useMemo(() => {
    return resolved
      .filter((alert) => {
        if (filter !== "all" && alert.status !== filter) return false;
        if (clusterFilter !== "all" && alert.clusterId !== clusterFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const statusDiff = (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3);
        if (statusDiff !== 0) return statusDiff;
        return (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3);
      });
  }, [clusterFilter, filter, resolved]);

  const tabs: Array<{ id: Filter; label: string; count: number }> = [
    { id: "all", label: "Todas", count: resolved.length },
    {
      id: "open",
      label: "Abiertas",
      count: resolved.filter((alert) => alert.status === "open").length,
    },
    {
      id: "acknowledged",
      label: "En seguimiento",
      count: resolved.filter((alert) => alert.status === "acknowledged").length,
    },
    {
      id: "resolved",
      label: "Resueltas",
      count: resolved.filter((alert) => alert.status === "resolved").length,
    },
  ];

  return (
    <div>
      <div className="grid animate-fade-up grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="panel flex items-center gap-3 p-4">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${item.tone}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[19px] font-semibold leading-none text-white tabular-nums">
                  {item.value}
                </p>
                <p className="mt-1 text-[9.5px] text-slate-500">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel relative mt-5 animate-fade-up overflow-hidden border-violet/[0.14] p-4" style={{ animationDelay: "60ms" }}>
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet/15 blur-[60px]" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
          <span className="hermes-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
            <Sparkles className="h-4 w-4 text-[#03121A]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-slate-200">
              Hermes ha priorizado las alertas por impacto
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-500">
              La presión de memoria en dev y el CrashLoop de staging son las dos que más
              afectan al servicio. Los certificados pueden esperar a la ventana de
              mantenimiento.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openHermes()}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-violet/25 bg-violet/[0.1] px-3 py-1.5 text-[10.5px] font-medium text-violet transition hover:bg-violet/[0.16] sm:self-auto"
          >
            <Sparkles className="h-3 w-3" />
            Pedir plan de acción
          </button>
        </div>
      </div>

      <div className="panel mt-4 animate-fade-up overflow-hidden" style={{ animationDelay: "120ms" }}>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10px] font-medium transition",
                  filter === tab.id
                    ? "border-brand/25 bg-brand/[0.08] text-brand"
                    : "border-white/[0.07] bg-white/[0.02] text-slate-500 hover:border-white/15 hover:text-slate-300",
                )}
              >
                {tab.label}
                <span className="ml-1 font-mono text-[8.5px] opacity-60">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={clusterFilter}
                onChange={(event) => setClusterFilter(event.target.value)}
                className="h-8 appearance-none rounded-lg border border-white/[0.08] bg-white/[0.03] pl-2.5 pr-7 text-[10.5px] text-slate-300 outline-none transition hover:bg-white/[0.05] focus:border-brand/30"
              >
                <option value="all">Todos los clústeres</option>
                {clusters.map((cluster) => (
                  <option key={cluster.id} value={cluster.id}>
                    {cluster.name.replace("aks-", "")}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            </div>
            <span className="text-[10px] text-slate-600">{filtered.length} alertas</span>
          </div>
        </div>

        <div className="space-y-2 p-3 sm:p-4">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-mint/20 bg-mint/[0.06] text-mint">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[13px] font-medium text-slate-200">
                Sin alertas con estos filtros
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Prueba cambiando el estado o el clúster seleccionado.
              </p>
            </div>
          ) : (
            filtered.map((alert) => {
              const severity = severityMeta[alert.severity];
              const status = alertStatusMeta[alert.status];
              const Icon = ICONS[alert.severity];
              const cluster = getClusterName(alert.clusterId);
              const isResolved = alert.status === "resolved";

              return (
                <div
                  key={alert.id}
                  className={cn(
                    "group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-white/[0.12] hover:bg-white/[0.03] sm:flex-row sm:items-start",
                    isResolved && "opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "absolute inset-y-3 left-0 w-[2px] rounded-full",
                      alert.severity === "critical"
                        ? "bg-rose/70"
                        : alert.severity === "warning"
                          ? "bg-amber/70"
                          : "bg-sky/70",
                    )}
                  />
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                      severity.chip,
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[12.5px] font-medium text-slate-100">
                        {alert.title}
                      </h3>
                      <span className={cn("chip px-1.5 py-0.5 text-[8.5px]", severity.chip)}>
                        {severity.label}
                      </span>
                      <span className={cn("chip px-1.5 py-0.5 text-[8.5px]", status.chip)}>
                        {status.label}
                      </span>
                    </div>
                    <p className="mt-1.5 max-w-3xl text-[11px] leading-relaxed text-slate-500">
                      {alert.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] text-slate-600">
                      <Link
                        href={`/clusters/${alert.clusterId}`}
                        className="font-mono text-slate-500 transition hover:text-brand"
                      >
                        {cluster.replace("aks-", "")}
                      </Link>
                      <span className="text-slate-700">·</span>
                      <span className="rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 font-mono">
                        {alert.resource}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {alert.age}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    {alert.status === "open" && (
                      <button
                        type="button"
                        onClick={() =>
                          setAcked((current) => {
                            const next = new Set(current);
                            next.add(alert.id);
                            return next;
                          })
                        }
                        className="btn btn-sm"
                      >
                        <Check className="h-3 w-3" />
                        Reconocer
                      </button>
                    )}
                    {alert.status === "acknowledged" && (
                      <span className="chip border-amber/15 bg-amber/[0.06] text-[9px] text-amber">
                        <Bell className="h-2.5 w-2.5" />
                        En seguimiento
                      </span>
                    )}
                    {isResolved && (
                      <span className="chip border-mint/15 bg-mint/[0.06] text-[9px] text-mint">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Resuelta
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openHermes(alert.clusterId)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[9.5px] text-slate-500 transition hover:bg-white/[0.05] hover:text-violet"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      Investigar
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
