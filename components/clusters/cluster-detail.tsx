"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Cpu,
  Layers,
  MemoryStick,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { Cluster } from "@/lib/types";
import {
  clusterStatusMeta,
  cn,
  formatMemory,
  formatNumber,
  healthScore,
  providerColor,
} from "@/lib/utils";
import { useHermes } from "@/components/hermes/hermes-provider";
import { RingGauge } from "@/components/ui/ring-gauge";
import { Progress } from "@/components/ui/progress";
import { NodesTable } from "./nodes-table";
import { ClusterUsageCard } from "./cluster-usage-card";
import { ClusterAlerts } from "./cluster-alerts";
import { WorkloadsTable } from "@/components/workloads/workloads-table";
import { EventFeed } from "@/components/events/event-feed";

type TabId = "overview" | "workloads" | "nodes" | "events" | "alerts";
type WorkloadFilter = "all" | "issues" | "completed";

export function ClusterDetail({ cluster }: { cluster: Cluster }) {
  const [tab, setTab] = useState<TabId>("overview");
  const [workloadFilter, setWorkloadFilter] = useState<WorkloadFilter>("all");
  const [refreshing, setRefreshing] = useState(false);
  const { openHermes, setClusterId } = useHermes();

  useEffect(() => {
    setClusterId(cluster.id);
  }, [cluster.id, setClusterId]);

  const activeAlerts = cluster.alerts.filter(
    (alert) => alert.status === "open" || alert.status === "acknowledged",
  );
  const readyNodes = cluster.nodeList.filter((node) => node.status === "Ready").length;
  const pressuredNodes = cluster.nodeList.filter((node) => node.pressure).length;
  const failedPodCount = cluster.workloads
    .filter((workload) => workload.status !== "Running" && workload.status !== "Completed")
    .reduce(
      (sum, workload) => sum + Math.max(1, Number(workload.ready.split("/")[1] || 1)),
      0,
    );
  const runningPods = Math.max(0, cluster.pods - failedPodCount);
  const capacityPods = cluster.nodeList.reduce((sum, node) => sum + node.capacityPods, 0);
  const assignedPods = cluster.nodeList.reduce((sum, node) => sum + node.pods, 0);
  const pressurePercent = Math.min(100, (assignedPods / capacityPods) * 100);

  const topNamespaces = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const workload of cluster.workloads) {
      if (workload.status === "Completed") continue;
      grouped.set(
        workload.namespace,
        (grouped.get(workload.namespace) ?? 0) + workload.memory,
      );
    }
    return [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [cluster.workloads]);

  const filteredWorkloads = useMemo(() => {
    if (workloadFilter === "issues") {
      return cluster.workloads.filter(
        (workload) => workload.status !== "Running" && workload.status !== "Completed",
      );
    }
    if (workloadFilter === "completed") {
      return cluster.workloads.filter((workload) => workload.status === "Completed");
    }
    return cluster.workloads;
  }, [cluster.workloads, workloadFilter]);

  const issues = cluster.workloads.filter(
    (workload) => workload.status !== "Running" && workload.status !== "Completed",
  ).length;
  const completed = cluster.workloads.filter(
    (workload) => workload.status === "Completed",
  ).length;

  const meta = clusterStatusMeta[cluster.status];
  const gaugeColor =
    cluster.status === "healthy"
      ? "#34D399"
      : cluster.status === "warning"
        ? "#FBBF24"
        : "#FB7185";

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "overview", label: "Resumen" },
    { id: "workloads", label: "Workloads", count: cluster.workloads.length },
    { id: "nodes", label: "Nodos", count: cluster.nodeList.length },
    { id: "events", label: "Eventos", count: cluster.events.length },
    { id: "alerts", label: "Alertas", count: activeAlerts.length },
  ];

  const refresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 900);
  };

  const stats = [
    {
      label: "Nodos Ready",
      value: `${readyNodes}/${cluster.nodes}`,
      meta: `${pressuredNodes} con presión de memoria`,
      icon: Server,
      tone: pressuredNodes > 0 ? "amber" : "mint",
    },
    {
      label: "Pods en ejecución",
      value: formatNumber(runningPods),
      meta: `${formatNumber(cluster.pods)} pods totales`,
      icon: Layers,
      tone: "brand",
    },
  ] as const;

  return (
    <div className="animate-fade-up">
      <Link
        href="/clusters"
        className="inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-[10.5px] font-medium text-slate-500 transition hover:text-slate-300"
      >
        <ArrowLeft className="h-3 w-3" />
        Clústeres
      </Link>

      <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={cn("chip text-[9.5px]", providerColor(cluster.provider))}>
              {cluster.provider}
            </span>
            <span className="chip border-white/[0.08] bg-white/[0.03] text-[9.5px] text-slate-400">
              {cluster.environment}
            </span>
            <span className={cn("chip gap-1.5", meta.chip)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
              {meta.label}
            </span>
            <span className="chip border-white/[0.08] bg-white/[0.03] font-mono text-[9.5px] text-slate-500">
              k8s {cluster.version}
            </span>
            <span className="chip border-white/[0.08] bg-white/[0.03] font-mono text-[9.5px] text-slate-500">
              health {healthScore(cluster.health)}%
            </span>
          </div>

          <h1 className="mt-2.5 truncate font-mono text-[24px] font-semibold tracking-tight text-white sm:text-[27px]">
            {cluster.name}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
            <span>{cluster.region}</span>
            <span className="text-slate-700">·</span>
            <span>{cluster.nodes} nodos</span>
            <span className="text-slate-700">·</span>
            <span>{cluster.namespaces} namespaces</span>
            <span className="text-slate-700">·</span>
            <span>uptime {cluster.uptime}</span>
            <span className="text-slate-700">·</span>
            <span className="font-mono">${formatNumber(cluster.costPerDay)}/día</span>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={refresh} className="btn" aria-live="polite">
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin text-brand")} />
            <span className="hidden sm:inline">
              {refreshing ? "Actualizando…" : "Actualizar"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => openHermes(cluster.id)}
            className="group relative rounded-xl p-px"
          >
            <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand/70 via-sky/40 to-violet/70 opacity-80 transition group-hover:opacity-100" />
            <span className="relative flex items-center gap-2 rounded-[11px] bg-[#08111D] px-3.5 py-2 text-sm font-medium text-white transition group-hover:bg-[#0A1524]">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              Preguntar a Hermes
            </span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="panel flex items-center justify-between gap-3 p-4">
              <div>
                <p className="label">{stat.label}</p>
                <p className="mt-2 font-mono text-[21px] font-semibold leading-none text-white tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-[9.5px] text-slate-500">{stat.meta}</p>
              </div>
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                  stat.tone === "amber"
                    ? "border-amber/20 bg-amber/[0.07] text-amber"
                    : stat.tone === "mint"
                      ? "border-mint/20 bg-mint/[0.07] text-mint"
                      : "border-brand/20 bg-brand/[0.07] text-brand",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
          );
        })}

        {[
          { label: "CPU", value: cluster.cpu, icon: Cpu, color: "#5EEBFF" },
          { label: "Memoria", value: cluster.memory, icon: MemoryStick, color: "#A78BFA" },
        ].map((stat) => (
          <div key={stat.label} className="panel flex items-center justify-between gap-3 p-4">
            <div>
              <p className="label">{stat.label}</p>
              <p className="mt-2 font-mono text-[21px] font-semibold leading-none text-white tabular-nums">
                {stat.value}%
              </p>
              <p className="mt-1.5 text-[9.5px] text-slate-500">media 24 h</p>
            </div>
            <RingGauge
              value={stat.value}
              size={44}
              stroke={4}
              color={stat.color}
              label={
                <stat.icon className="h-3.5 w-3.5" style={{ color: stat.color }} />
              }
            />
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-x-auto border-b border-white/[0.06]">
        <div className="flex min-w-max gap-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "relative flex items-center gap-1.5 px-3 pb-3 pt-1 text-[11.5px] font-medium transition",
                tab === item.id
                  ? "text-white"
                  : "text-slate-500 hover:text-slate-300",
              )}
            >
              {item.label}
              {typeof item.count === "number" && (
                <span
                  className={cn(
                    "rounded border px-1 py-0.5 font-mono text-[8.5px]",
                    tab === item.id
                      ? "border-brand/20 bg-brand/[0.08] text-brand"
                      : "border-white/[0.07] bg-white/[0.03] text-slate-600",
                  )}
                >
                  {item.count}
                </span>
              )}
              {tab === item.id && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-brand to-violet shadow-[0_0_10px_rgba(94,235,255,0.5)]" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        {tab === "overview" && (
          <div className="animate-fade-in space-y-5">
            <div className="grid gap-5 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <ClusterUsageCard
                  name={cluster.name}
                  series={cluster.series}
                  cpu={cluster.cpu}
                  memory={cluster.memory}
                />
              </div>

              <div className="panel flex flex-col p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
                      Capacidad y presión
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Agregado de {cluster.nodes} nodos
                    </p>
                  </div>
                  <span className="rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-slate-500">
                    live
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="flex flex-col items-center rounded-xl border border-white/[0.06] bg-white/[0.02] py-3">
                    <RingGauge
                      value={cluster.cpu}
                      size={72}
                      stroke={5}
                      color="#5EEBFF"
                      label={
                        <div className="flex flex-col items-center leading-none">
                          <span className="font-mono text-[13px] font-semibold text-white">
                            {cluster.cpu}%
                          </span>
                          <span className="mt-0.5 text-[7.5px] uppercase tracking-wider text-slate-600">
                            CPU
                          </span>
                        </div>
                      }
                    />
                    <p className="mt-1.5 text-[9px] text-slate-500">media del clúster</p>
                  </div>
                  <div className="flex flex-col items-center rounded-xl border border-white/[0.06] bg-white/[0.02] py-3">
                    <RingGauge
                      value={cluster.memory}
                      size={72}
                      stroke={5}
                      color="#A78BFA"
                      label={
                        <div className="flex flex-col items-center leading-none">
                          <span className="font-mono text-[13px] font-semibold text-white">
                            {cluster.memory}%
                          </span>
                          <span className="mt-0.5 text-[7.5px] uppercase tracking-wider text-slate-600">
                            MEM
                          </span>
                        </div>
                      }
                    />
                    <p className="mt-1.5 text-[9px] text-slate-500">media del clúster</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-3.5">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Server className="h-3 w-3" />
                      Nodos Ready
                    </span>
                    <span className="font-mono text-slate-300">
                      {readyNodes}/{cluster.nodes}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Layers className="h-3 w-3" />
                        Pods asignados
                      </span>
                      <span className="font-mono text-slate-300">
                        {assignedPods}/{capacityPods}
                      </span>
                    </div>
                    <Progress value={pressurePercent} className="mt-1.5 h-1" />
                  </div>
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Boxes className="h-3 w-3" />
                      Namespaces
                    </span>
                    <span className="font-mono text-slate-300">{cluster.namespaces}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <ShieldAlert className="h-3 w-3" />
                      Alertas activas
                    </span>
                    <span className={cn("font-mono", activeAlerts.length > 0 ? "text-rose" : "text-mint")}>
                      {activeAlerts.length}
                    </span>
                  </div>
                </div>

                <div className="mt-auto border-t border-white/[0.06] pt-3.5">
                  <p className="text-[9px] uppercase tracking-wider text-slate-600">
                    Namespaces con más memoria
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {topNamespaces.map(([namespace, value]) => (
                      <div key={namespace} className="flex items-center justify-between text-[10px]">
                        <span className="font-mono text-slate-400">{namespace}</span>
                        <span className="font-mono text-slate-500">{formatMemory(value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <div className="panel overflow-hidden xl:col-span-2">
                <div className="flex items-start justify-between gap-3 px-5 pt-5">
                  <div>
                    <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
                      Nodos del clúster
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {readyNodes} listos · {pressuredNodes} bajo presión
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("nodes")}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-500 transition hover:bg-white/[0.05] hover:text-brand"
                  >
                    Ver todos
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-3">
                  <NodesTable nodes={cluster.nodeList} limit={5} />
                </div>
                <div className="border-t border-white/[0.05] px-5 py-2.5 text-[9.5px] text-slate-600">
                  Mostrando 5 de {cluster.nodes} nodos · pool system + user
                </div>
              </div>

              <div className="panel overflow-hidden">
                <div className="flex items-start justify-between gap-3 px-5 pt-5">
                  <div>
                    <h3 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-white">
                      <Radio className="h-3.5 w-3.5 text-brand" />
                      Eventos recientes
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Últimas acciones del scheduler y kubelet
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("events")}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-500 transition hover:bg-white/[0.05] hover:text-brand"
                  >
                    Ver todos
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <div className="px-4 pt-1">
                  <EventFeed events={cluster.events} limit={4} />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "workloads" && (
          <div className="animate-fade-in panel overflow-hidden">
            <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
                  Workloads
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Deployments, StatefulSets, DaemonSets y Jobs
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: "all" as const, label: "Todos", count: cluster.workloads.length },
                  { id: "issues" as const, label: "Con problemas", count: issues },
                  { id: "completed" as const, label: "Completados", count: completed },
                ].map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setWorkloadFilter(filter.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[10px] font-medium transition",
                      workloadFilter === filter.id
                        ? "border-brand/25 bg-brand/[0.08] text-brand"
                        : "border-white/[0.07] bg-white/[0.02] text-slate-500 hover:text-slate-300",
                    )}
                  >
                    {filter.label}
                    <span className="ml-1 font-mono text-[8.5px] opacity-60">
                      {filter.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <WorkloadsTable workloads={filteredWorkloads} />
            </div>
            <div className="border-t border-white/[0.05] px-5 py-3 text-[9.5px] text-slate-600">
              {filteredWorkloads.length} workloads · namespace y requests en vivo
            </div>
          </div>
        )}

        {tab === "nodes" && (
          <div className="animate-fade-in panel overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
              <div>
                <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
                  Nodos del clúster
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Utilización, pools y condiciones del kubelet
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="chip border-mint/20 bg-mint/[0.07] text-[9px] text-mint">
                  {readyNodes} Ready
                </span>
                <span className="chip border-white/[0.08] bg-white/[0.03] text-[9px] text-slate-400">
                  {cluster.nodes - readyNodes} NotReady
                </span>
                <span
                  className={cn(
                    "chip text-[9px]",
                    pressuredNodes
                      ? "border-amber/20 bg-amber/[0.07] text-amber"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-400",
                  )}
                >
                  {pressuredNodes} con presión
                </span>
              </div>
            </div>
            <div className="mt-3">
              <NodesTable nodes={cluster.nodeList} />
            </div>
          </div>
        )}

        {tab === "events" && (
          <div className="animate-fade-in panel overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
              <div>
                <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
                  Eventos del clúster
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Últimos eventos emitidos por Kubernetes
                </p>
              </div>
              <span className="chip border-brand/15 bg-brand/[0.06] text-[9px] text-brand">
                streaming
              </span>
            </div>
            <div className="px-5 pb-3 pt-2">
              <EventFeed events={cluster.events} />
            </div>
          </div>
        )}

        {tab === "alerts" && (
          <div className="animate-fade-in">
            <ClusterAlerts alerts={cluster.alerts} clusterName={cluster.name} />
          </div>
        )}
      </div>
    </div>
  );
}
