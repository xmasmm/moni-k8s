"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  XCircle,
} from "lucide-react";
import type { Alert } from "@/lib/types";
import {
  alertStatusMeta,
  cn,
  severityMeta,
} from "@/lib/utils";

const ICONS = {
  critical: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ClusterAlerts({
  alerts,
  clusterName,
}: {
  alerts: Alert[];
  clusterName: string;
}) {
  const [acked, setAcked] = useState<Set<string>>(new Set());

  const resolved = useMemo(
    () =>
      alerts.map((alert) => ({
        ...alert,
        status: acked.has(alert.id) ? "acknowledged" : alert.status,
      })),
    [acked, alerts],
  );

  const active = resolved.filter(
    (alert) => alert.status === "open" || alert.status === "acknowledged",
  );
  const counts = {
    critical: active.filter((alert) => alert.severity === "critical").length,
    warning: active.filter((alert) => alert.severity === "warning").length,
    resolved: resolved.filter((alert) => alert.status === "resolved").length,
  };
  const order = { critical: 0, warning: 1, info: 2 } as Record<string, number>;
  const sorted = [...resolved].sort(
    (a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3),
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Críticas", value: counts.critical, tone: "text-rose", dot: "bg-rose" },
          { label: "Avisos", value: counts.warning, tone: "text-amber", dot: "bg-amber" },
          { label: "Resueltas", value: counts.resolved, tone: "text-mint", dot: "bg-mint" },
        ].map((item) => (
          <div key={item.label} className="panel flex items-center gap-3 px-4 py-3">
            <span className={cn("h-1.5 w-1.5 rounded-full", item.dot)} />
            <div>
              <p className={cn("font-mono text-[16px] font-semibold leading-none tabular-nums", item.tone)}>
                {item.value}
              </p>
              <p className="mt-1 text-[9.5px] text-slate-500">{item.label} activas</p>
            </div>
          </div>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-mint/20 bg-mint/[0.07] text-mint">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-medium text-slate-200">
            Sin alertas en {clusterName}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Todos los chequeos de salud están en verde.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((alert) => {
            const severity = severityMeta[alert.severity];
            const status = alertStatusMeta[alert.status];
            const Icon = ICONS[alert.severity];
            const isResolved = alert.status === "resolved";

            return (
              <div
                key={alert.id}
                className={cn(
                  "panel flex flex-col gap-3 p-4 transition sm:flex-row sm:items-start",
                  isResolved && "opacity-60",
                )}
              >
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
                    <h4 className="text-[12.5px] font-medium text-slate-100">
                      {alert.title}
                    </h4>
                    <span className={cn("chip px-1.5 py-0.5 text-[8.5px]", severity.chip)}>
                      {severity.label}
                    </span>
                    <span className={cn("chip px-1.5 py-0.5 text-[8.5px]", status.chip)}>
                      {status.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                    {alert.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] text-slate-600">
                    <span className="rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 font-mono">
                      {alert.resource}
                    </span>
                    <span>{alert.age}</span>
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
                      Reconocer
                    </button>
                  )}
                  {alert.status === "acknowledged" && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber/15 bg-amber/[0.06] px-2 py-1 text-[9.5px] text-amber">
                      <Bell className="h-2.5 w-2.5" />
                      En seguimiento
                    </span>
                  )}
                  {isResolved && (
                    <span className="inline-flex items-center gap-1.5 text-[9.5px] text-mint">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Resuelta
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
