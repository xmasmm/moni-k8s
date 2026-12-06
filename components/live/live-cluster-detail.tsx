"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Clock,
  Cpu,
  Layers,
  MemoryStick,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Terminal,
  XCircle,
} from "lucide-react";
import type {
  LiveClusterMeta,
  LiveEvent,
  LiveNode,
  LivePod,
  LiveSnapshot,
  LiveWorkload,
} from "@/lib/k8s/types";
import { formatAge } from "@/lib/k8s/format";
import {
  cn,
  formatCpu,
  formatMemory,
  formatNumber,
  providerColor,
} from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { RingGauge } from "@/components/ui/ring-gauge";

type TabId = "overview" | "nodes" | "workloads" | "pods" | "events";
type FilterId = "all" | "issues";
type EventFilter = "all" | "warning";

const ENVIRONMENT_LABEL: Record<string, string> = {
  prod: "Producción",
  staging: "Staging",
  dev: "Desarrollo",
  sandbox: "Sandbox",
  qa: "QA",
  other: "Otro",
};

const AUTH_LABEL: Record<string, string> = {
  certificate: "certificado",
  token: "token",
  exec: "exec",
  "auth-provider": "auth-provider",
  basic: "basic",
  none: "sin auth",
};

const PODS_PAGE_SIZE = 200;
const EVENTS_PAGE_SIZE = 200;

export function LiveClusterDetail({
  id,
  initialCluster,
}: {
  id: string;
  initialCluster: LiveClusterMeta;
}) {
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<TabId>("overview");
  const [now, setNow] = useState(() => Date.now());
  const [podQuery, setPodQuery] = useState("");
  const [podFilter, setPodFilter] = useState<FilterId>("all");
  const [workloadFilter, setWorkloadFilter] = useState<FilterId>("all");
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");

  const cluster = snapshot?.cluster ?? initialCluster;

  const load = useCallback(
    async (mode: "initial" | "refresh") => {
      if (mode === "initial") setLoading(true);
      else setRefreshing(true);

      try {
        const response = await fetch(
          `/api/live/${encodeURIComponent(id)}${
            mode === "refresh" ? "?refresh=1" : ""
          }`,
          { cache: "no-store" },
        );
        const payload = (await response.json()) as LiveSnapshot & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(
            payload.error ?? "No se pudo consultar el clúster.",
          );
        }

        setSnapshot(payload);
        setError(null);
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudo consultar el clúster.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
        setNow(Date.now());
      }
    },
    [id],
  );

  useEffect(() => {
    void load("initial");
  }, [load]);

  useEffect(() => {
    if (!snapshot) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load("refresh");
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [load, snapshot]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const summary = snapshot?.summary;

  const namespaceRows = useMemo(() => {
    if (!snapshot) return [];
    const grouped = new Map<
      string,
      { pods: number; cpu: number; memory: number; issues: number }
    >();

    for (const pod of snapshot.pods) {
      const entry = grouped.get(pod.namespace) ?? {
        pods: 0,
        cpu: 0,
        memory: 0,
        issues: 0,
      };
      entry.pods += 1;
      if (pod.phase !== "Succeeded" && pod.phase !== "Failed") {
        entry.cpu += pod.requestsCpuMillicores;
        entry.memory += pod.requestsMemoryMiB;
      }
      if (isPodIssue(pod)) entry.issues += 1;
      grouped.set(pod.namespace, entry);
    }

    return [...grouped.entries()]
      .sort((a, b) => b[1].pods - a[1].pods)
      .slice(0, 6);
  }, [snapshot]);

  const recentWarnings = useMemo(
    () =>
      snapshot?.events
        .filter((event) => event.type === "Warning")
        .slice(0, 5) ?? [],
    [snapshot],
  );

  const filteredWorkloads = useMemo(() => {
    if (!snapshot) return [];
    if (workloadFilter === "issues") {
      return snapshot.workloads.filter(
        (workload) => workload.status !== "Running",
      );
    }
    return snapshot.workloads;
  }, [snapshot, workloadFilter]);

  const filteredPods = useMemo(() => {
    if (!snapshot) return [];
    const query = podQuery.trim().toLowerCase();

    return snapshot.pods.filter((pod) => {
      if (podFilter === "issues" && !isPodIssue(pod)) return false;
      if (!query) return true;
      return [pod.name, pod.namespace, pod.nodeName, ...pod.images]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [podFilter, podQuery, snapshot]);

  const filteredEvents = useMemo(() => {
    if (!snapshot) return [];
    if (eventFilter === "warning") {
      return snapshot.events.filter((event) => event.type === "Warning");
    }
    return snapshot.events;
  }, [eventFilter, snapshot]);

  const tabs: Array<{ id: TabId; label: string; count?: number }> = summary
    ? [
        { id: "overview", label: "Resumen" },
        { id: "nodes", label: "Nodos", count: summary.nodes },
        {
          id: "workloads",
          label: "Workloads",
          count: summary.workloads,
        },
        { id: "pods", label: "Pods", count: summary.pods },
        { id: "events", label: "Eventos", count: summary.eventsWarning },
      ]
    : [];

  const cpuPercent = summary
    ? percentOf(summary.cpuRequestedMillicores, summary.cpuCapacityMillicores)
    : 0;
  const memoryPercent = summary
    ? percentOf(summary.memoryRequestedMiB, summary.memoryCapacityMiB)
    : 0;
  const podPercent = summary
    ? percentOf(summary.podsScheduled, summary.podCapacity)
    : 0;

  return (
    <div className="animate-fade-up">
      <Link
        href="/connections"
        className="inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-[10.5px] font-medium text-slate-500 transition hover:text-slate-300"
      >
        <ArrowLeft className="h-3 w-3" />
        Conexiones
      </Link>

      <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "chip text-[9.5px]",
                providerColor(cluster.provider),
              )}
            >
              {cluster.provider}
            </span>
            <span className="chip border-white/[0.08] bg-white/[0.03] text-[9.5px] text-slate-400">
              {ENVIRONMENT_LABEL[cluster.environment] ?? cluster.environment}
            </span>
            <span
              className={cn(
                "chip gap-1.5 text-[9.5px]",
                snapshot?.partial
                  ? "border-amber/25 bg-amber/10 text-amber"
                  : snapshot
                    ? "border-mint/25 bg-mint/10 text-mint"
                    : "border-sky/25 bg-sky/10 text-sky",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  snapshot?.partial
                    ? "bg-amber"
                    : snapshot
                      ? "bg-mint"
                      : "bg-sky",
                  snapshot && !snapshot.partial && "animate-pulse",
                )}
              />
              {snapshot?.partial
                ? "En vivo · parcial"
                : snapshot
                  ? "En vivo"
                  : "Conectando"}
            </span>
            {snapshot?.version && (
              <span className="chip border-white/[0.08] bg-white/[0.03] font-mono text-[9.5px] text-slate-500">
                k8s {snapshot.version}
              </span>
            )}
            {cluster.insecureSkipTlsVerify && (
              <span className="chip gap-1 border-amber/20 bg-amber/10 text-[9.5px] text-amber">
                <ShieldAlert className="h-2.5 w-2.5" />
                TLS sin verificar
              </span>
            )}
          </div>

          <h1 className="mt-2.5 truncate font-mono text-[24px] font-semibold tracking-tight text-white sm:text-[27px]">
            {cluster.contextName}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
            <span className="truncate font-mono text-[10.5px]">
              {cluster.server}
            </span>
            <span className="text-slate-700">·</span>
            <span>
              namespace{" "}
              <span className="font-mono text-slate-400">
                {cluster.namespace}
              </span>
            </span>
            <span className="text-slate-700">·</span>
            <span>
              auth{" "}
              {AUTH_LABEL[cluster.authType] ?? cluster.authType}
              {cluster.authDetail ? ` (${cluster.authDetail})` : ""}
            </span>
            <span className="text-slate-700">·</span>
            <span className="font-mono text-[10px]">{cluster.source}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[9.5px] text-slate-600">
            <Clock className="h-2.5 w-2.5" />
            {snapshot
              ? `Actualizado hace ${formatAge(snapshot.fetchedAt, now)}${
                  snapshot.cached ? " · caché" : ""
                } · ${snapshot.durationMs} ms`
              : "Consultando el API server…"}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load("refresh")}
            className="btn"
            disabled={refreshing}
            aria-live="polite"
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5",
                refreshing && "animate-spin text-brand",
              )}
            />
            <span className="hidden sm:inline">
              {refreshing ? "Actualizando…" : "Actualizar"}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose/20 bg-rose/[0.05] px-3.5 py-3 text-[11px] text-rose">
          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div>
            <p className="font-medium">
              {snapshot ? "No se pudo actualizar" : "No se pudo abrir el clúster"}
            </p>
            <p className="mt-0.5 text-rose/80">{error}</p>
            {snapshot && (
              <p className="mt-0.5 text-[10px] text-slate-500">
                Mostrando la última lectura disponible.
              </p>
            )}
          </div>
        </div>
      )}

      {loading && !snapshot && <LoadingPanel />}

      {snapshot && summary && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Nodos Ready"
              value={`${summary.nodesReady}/${summary.nodes}`}
              meta={`${summary.nodesPressured} con presión`}
              icon={Server}
              tone={
                summary.nodesReady === summary.nodes
                  ? "text-mint border-mint/20 bg-mint/[0.07]"
                  : "text-amber border-amber/20 bg-amber/[0.07]"
              }
            />
            <StatCard
              label="Pods"
              value={formatNumber(summary.pods)}
              meta={`${formatNumber(summary.podsRunning)} running · ${
                summary.podsPending
              } pending`}
              icon={Layers}
              tone="text-brand border-brand/20 bg-brand/[0.07]"
            />
            <StatCard
              label="Workloads"
              value={formatNumber(summary.workloads)}
              meta={`${summary.workloadsDegraded} con issues`}
              icon={Boxes}
              tone={
                summary.workloadsDegraded > 0
                  ? "text-amber border-amber/20 bg-amber/[0.07]"
                  : "text-violet border-violet/20 bg-violet/[0.07]"
              }
            />
            <StatCard
              label="Namespaces"
              value={formatNumber(summary.namespaces)}
              meta={`${summary.eventsWarning} eventos warning`}
              icon={Terminal}
              tone="text-sky border-sky/20 bg-sky/[0.07]"
            />
          </div>

          {snapshot.warnings.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber/20 bg-amber/[0.05] px-3.5 py-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-amber">
                    Datos parciales
                  </p>
                  <ul className="mt-1 space-y-0.5 text-[10px] leading-relaxed text-amber/80">
                    {snapshot.warnings.map((warning, index) => (
                      <li key={index}>· {warning}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <nav className="mt-5 flex flex-wrap gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition",
                  tab === item.id
                    ? "border-brand/25 bg-brand/[0.09] text-brand"
                    : "border-white/[0.06] bg-white/[0.02] text-slate-500 hover:border-white/15 hover:text-slate-300",
                )}
              >
                {item.label}
                {item.count !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[9px] leading-none tabular-nums",
                      tab === item.id
                        ? "bg-brand/10 text-brand/80"
                        : "bg-white/[0.05] text-slate-500",
                    )}
                  >
                    {formatNumber(item.count)}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-3">
            {tab === "overview" && (
              <div className="grid gap-3 lg:grid-cols-3">
                <section className="panel p-4 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                      <Activity className="h-3.5 w-3.5 text-brand" />
                      Capacidad solicitada
                    </h2>
                    <span className="chip border-white/[0.08] bg-white/[0.03] text-[9px] text-slate-500">
                      requests, no uso real
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                    Suma de requests de los pods no terminados frente a la
                    capacidad de los nodos. No se consulta metrics-server.
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <GaugeBlock
                      label="CPU"
                      percent={cpuPercent}
                      detail={`${formatCpu(
                        summary.cpuRequestedMillicores,
                      )} / ${formatCpu(summary.cpuCapacityMillicores)}`}
                      icon={Cpu}
                    />
                    <GaugeBlock
                      label="Memoria"
                      percent={memoryPercent}
                      detail={`${formatMemory(
                        summary.memoryRequestedMiB,
                      )} / ${formatMemory(summary.memoryCapacityMiB)}`}
                      icon={MemoryStick}
                    />
                    <GaugeBlock
                      label="Pods"
                      percent={podPercent}
                      detail={`${formatNumber(
                        summary.podsScheduled,
                      )} / ${formatNumber(summary.podCapacity)}`}
                      icon={Layers}
                    />
                  </div>
                </section>

                <section className="panel p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                      <Boxes className="h-3.5 w-3.5 text-violet" />
                      Namespaces
                    </h2>
                    <span className="text-[9.5px] text-slate-600">
                      por pods
                    </span>
                  </div>

                  {namespaceRows.length > 0 ? (
                    <ul className="mt-3 space-y-2.5">
                      {namespaceRows.map(([namespace, value]) => (
                        <li key={namespace}>
                          <div className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="truncate font-mono text-slate-300">
                              {namespace}
                            </span>
                            <span className="shrink-0 tabular-nums text-slate-500">
                              {formatNumber(value.pods)} pods
                            </span>
                          </div>
                          <Progress
                            value={percentOf(
                              value.pods,
                              namespaceRows[0]?.[1].pods ?? value.pods,
                            )}
                            className="mt-1.5"
                            tone="violet"
                          />
                          <div className="mt-1 flex items-center justify-between text-[9px] text-slate-600">
                            <span>
                              {formatCpu(value.cpu)} · {formatMemory(value.memory)}
                            </span>
                            {value.issues > 0 && (
                              <span className="text-amber">
                                {value.issues} con issues
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-[10.5px] text-slate-500">
                      No se pudieron leer pods para agrupar por namespace.
                    </p>
                  )}
                </section>

                <section className="panel p-4 lg:col-span-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber" />
                      Eventos warning recientes
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("events")}
                      className="text-[10px] font-medium text-brand/80 transition hover:text-brand"
                    >
                      Ver todos
                    </button>
                  </div>

                  {recentWarnings.length > 0 ? (
                    <ul className="mt-3 divide-y divide-white/[0.04]">
                      {recentWarnings.map((event) => (
                        <li
                          key={event.id}
                          className="flex items-start gap-3 py-2.5"
                        >
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-amber/20 bg-amber/[0.06] text-amber">
                            <AlertTriangle className="h-3 w-3" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px]">
                              <span className="font-medium text-slate-200">
                                {event.reason}
                              </span>
                              <span className="text-slate-600">
                                {event.objectKind}/{event.objectName}
                              </span>
                              <span className="text-slate-700">·</span>
                              <span className="font-mono text-[9.5px] text-slate-500">
                                {event.namespace}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                              {event.message}
                            </p>
                          </div>
                          <span className="shrink-0 text-[9px] tabular-nums text-slate-600">
                            {formatAge(event.lastSeenAt, now)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-[10.5px] text-slate-500">
                      Sin eventos warning recientes.
                    </p>
                  )}
                </section>
              </div>
            )}

            {tab === "nodes" && (
              <NodesSection nodes={snapshot.nodes} now={now} />
            )}

            {tab === "workloads" && (
              <WorkloadsSection
                workloads={filteredWorkloads}
                total={snapshot.workloads.length}
                filter={workloadFilter}
                onFilter={setWorkloadFilter}
                now={now}
              />
            )}

            {tab === "pods" && (
              <PodsSection
                pods={filteredPods}
                total={snapshot.pods.length}
                query={podQuery}
                onQuery={setPodQuery}
                filter={podFilter}
                onFilter={setPodFilter}
                now={now}
              />
            )}

            {tab === "events" && (
              <EventsSection
                events={filteredEvents}
                total={snapshot.events.length}
                filter={eventFilter}
                onFilter={setEventFilter}
                now={now}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

function isPodIssue(pod: LivePod): boolean {
  return (
    pod.phase === "Failed" ||
    pod.phase === "Pending" ||
    Boolean(pod.reason) ||
    pod.restarts > 0 ||
    (pod.totalContainers > 0 && pod.readyContainers < pod.totalContainers)
  );
}

function percentOf(used: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.max(0, (used / total) * 100));
}

function StatCard({
  label,
  value,
  meta,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  meta: string;
  icon: ComponentType<{ className?: string }>;
  tone: string;
}) {
  return (
    <div className="panel flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="label">{label}</p>
        <p className="mt-2 font-mono text-[21px] font-semibold leading-none tabular-nums text-white">
          {value}
        </p>
        <p className="mt-1.5 truncate text-[9.5px] text-slate-500">{meta}</p>
      </div>
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
          tone,
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
    </div>
  );
}

function GaugeBlock({
  label,
  percent,
  detail,
  icon: Icon,
}: {
  label: string;
  percent: number;
  detail: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="panel-soft flex flex-col items-center gap-2 p-3 text-center">
      <RingGauge value={percent} size={78} stroke={6} />
      <div>
        <p className="flex items-center justify-center gap-1.5 text-[10.5px] font-semibold text-slate-300">
          <Icon className="h-3 w-3 text-slate-500" />
          {label}
        </p>
        <p className="mt-0.5 font-mono text-[9.5px] tabular-nums text-slate-500">
          {detail}
        </p>
      </div>
    </div>
  );
}

function NodesSection({ nodes, now }: { nodes: LiveNode[]; now: number }) {
  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        icon={Server}
        title="Nodos"
        count={nodes.length}
        description="Estado, capacidad y presión de cada nodo."
      />

      {nodes.length === 0 ? (
        <EmptyState
          icon={Server}
          title="Sin nodos visibles"
          description="El contexto no devolvió nodos o no tiene permisos para listarlos."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base min-w-[920px]">
            <thead>
              <tr>
                <th>Nodo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Versión</th>
                <th>CPU</th>
                <th>Memoria</th>
                <th>Pods</th>
                <th>Presión</th>
                <th className="text-right">Edad</th>
              </tr>
            </thead>
            <tbody>
              {nodes.map((node) => (
                <tr key={node.name}>
                  <td className="max-w-[280px]">
                    <p className="truncate font-mono text-[10.5px] text-slate-300">
                      {node.name}
                    </p>
                    <p
                      className="mt-0.5 truncate text-[9px] text-slate-600"
                      title={`${node.osImage} · ${node.architecture}`}
                    >
                      {node.osImage} · {node.architecture}
                    </p>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {node.roles.map((role) => (
                        <span
                          key={role}
                          className="chip border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[9px] text-slate-400"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <Badge tone={node.status === "Ready" ? "mint" : "rose"}>
                      {node.status}
                    </Badge>
                    {node.unschedulable && (
                      <p className="mt-1 text-[9px] text-amber">
                        cordoned
                      </p>
                    )}
                  </td>
                  <td className="font-mono text-[10px] text-slate-400">
                    {node.version}
                  </td>
                  <td className="font-mono text-[10px] tabular-nums text-slate-400">
                    {formatCpu(node.cpuCapacityMillicores)}
                  </td>
                  <td className="font-mono text-[10px] tabular-nums text-slate-400">
                    {formatMemory(node.memoryCapacityMiB)}
                  </td>
                  <td className="font-mono text-[10px] tabular-nums text-slate-400">
                    {formatNumber(node.podCount)} /{" "}
                    {formatNumber(node.podCapacity)}
                  </td>
                  <td>
                    {node.pressures.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {node.pressures.map((pressure) => (
                          <Badge key={pressure} tone="amber">
                            {pressure}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-600">—</span>
                    )}
                  </td>
                  <td className="text-right font-mono text-[10px] tabular-nums text-slate-500">
                    {formatAge(node.createdAt, now)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function WorkloadsSection({
  workloads,
  total,
  filter,
  onFilter,
  now,
}: {
  workloads: LiveWorkload[];
  total: number;
  filter: FilterId;
  onFilter: (filter: FilterId) => void;
  now: number;
}) {
  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        icon={Boxes}
        title="Workloads"
        count={total}
        description="Deployments, StatefulSets y DaemonSets de todos los namespaces."
        actions={
          <FilterToggle
            value={filter}
            onChange={onFilter}
            options={[
              { id: "all", label: "Todos" },
              { id: "issues", label: "Con issues" },
            ]}
          />
        }
      />

      {workloads.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title={
            filter === "issues"
              ? "Sin workloads con issues"
              : "Sin workloads visibles"
          }
          description={
            filter === "issues"
              ? "Todos los workloads leídos están listos."
              : "El contexto no devolvió workloads o no tiene permisos para listarlos."
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base min-w-[880px]">
            <thead>
              <tr>
                <th>Workload</th>
                <th>Namespace</th>
                <th>Estado</th>
                <th>Ready</th>
                <th>Updated</th>
                <th>Imagen</th>
                <th className="text-right">Edad</th>
              </tr>
            </thead>
            <tbody>
              {workloads.map((workload) => (
                <tr key={workload.id}>
                  <td className="max-w-[280px]">
                    <p className="truncate font-mono text-[10.5px] text-slate-300">
                      {workload.name}
                    </p>
                    <p className="mt-0.5 text-[9px] text-slate-600">
                      {workload.kind}
                    </p>
                  </td>
                  <td className="font-mono text-[10px] text-slate-400">
                    {workload.namespace}
                  </td>
                  <td>
                    <Badge tone={workloadTone(workload.status)}>
                      {workload.status}
                    </Badge>
                  </td>
                  <td className="font-mono text-[10px] tabular-nums text-slate-300">
                    {workload.ready}/{workload.desired}
                    <span className="ml-2 text-[9px] text-slate-600">
                      avail {workload.available}
                    </span>
                  </td>
                  <td className="font-mono text-[10px] tabular-nums text-slate-400">
                    {workload.updated}
                  </td>
                  <td className="max-w-[240px]">
                    <p
                      className="truncate font-mono text-[9.5px] text-slate-500"
                      title={workload.images[0]}
                    >
                      {workload.images[0] ?? "—"}
                    </p>
                    {workload.images.length > 1 && (
                      <p className="mt-0.5 text-[9px] text-slate-600">
                        +{workload.images.length - 1} imágenes
                      </p>
                    )}
                  </td>
                  <td className="text-right font-mono text-[10px] tabular-nums text-slate-500">
                    {formatAge(workload.createdAt, now)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function PodsSection({
  pods,
  total,
  query,
  onQuery,
  filter,
  onFilter,
  now,
}: {
  pods: LivePod[];
  total: number;
  query: string;
  onQuery: (query: string) => void;
  filter: FilterId;
  onFilter: (filter: FilterId) => void;
  now: number;
}) {
  const visible = pods.slice(0, PODS_PAGE_SIZE);

  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        icon={Layers}
        title="Pods"
        count={total}
        description="Estado, reinicios, nodo y requests de cada pod."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-600" />
              <input
                value={query}
                onChange={(event) => onQuery(event.target.value)}
                placeholder="Buscar pod, namespace, nodo…"
                className="h-7 w-[190px] rounded-lg border border-white/[0.07] bg-white/[0.025] pl-7 pr-2 text-[10.5px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-brand/30"
              />
            </div>
            <FilterToggle
              value={filter}
              onChange={onFilter}
              options={[
                { id: "all", label: "Todos" },
                { id: "issues", label: "Con issues" },
              ]}
            />
          </div>
        }
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Sin pods que coincidan"
          description="Ajusta la búsqueda o el filtro, o revisa los permisos del contexto."
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="table-base min-w-[980px]">
              <thead>
                <tr>
                  <th>Pod</th>
                  <th>Namespace</th>
                  <th>Estado</th>
                  <th>Ready</th>
                  <th>Restarts</th>
                  <th>Nodo</th>
                  <th>CPU req</th>
                  <th>Mem req</th>
                  <th className="text-right">Edad</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((pod) => (
                  <tr key={pod.id}>
                    <td className="max-w-[280px]">
                      <p className="truncate font-mono text-[10.5px] text-slate-300">
                        {pod.name}
                      </p>
                      <p className="mt-0.5 truncate text-[9px] text-slate-600">
                        {pod.ownerKind
                          ? `${pod.ownerKind}/${pod.ownerName ?? "—"}`
                          : pod.images[0] ?? "—"}
                      </p>
                    </td>
                    <td className="font-mono text-[10px] text-slate-400">
                      {pod.namespace}
                    </td>
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        <Badge tone={podTone(pod)}>
                          {pod.reason ?? pod.phase}
                        </Badge>
                        {pod.reason && pod.reason !== pod.phase && (
                          <span className="text-[9px] text-slate-600">
                            {pod.phase}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="font-mono text-[10px] tabular-nums text-slate-300">
                      {pod.readyContainers}/{pod.totalContainers}
                    </td>
                    <td
                      className={cn(
                        "font-mono text-[10px] tabular-nums",
                        pod.restarts > 0 ? "text-amber" : "text-slate-500",
                      )}
                    >
                      {formatNumber(pod.restarts)}
                    </td>
                    <td className="max-w-[180px]">
                      <p className="truncate font-mono text-[10px] text-slate-400">
                        {pod.nodeName || "—"}
                      </p>
                    </td>
                    <td className="font-mono text-[10px] tabular-nums text-slate-400">
                      {formatCpu(pod.requestsCpuMillicores)}
                    </td>
                    <td className="font-mono text-[10px] tabular-nums text-slate-400">
                      {formatMemory(pod.requestsMemoryMiB)}
                    </td>
                    <td className="text-right font-mono text-[10px] tabular-nums text-slate-500">
                      {formatAge(pod.createdAt, now)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/[0.05] px-4 py-2.5 text-[9.5px] text-slate-600">
            <span>
              Mostrando {formatNumber(visible.length)} de{" "}
              {formatNumber(pods.length)} pods filtrados
              {pods.length !== total
                ? ` (${formatNumber(total)} en total)`
                : ""}
            </span>
            {pods.length > PODS_PAGE_SIZE && (
              <span>
                Refina la búsqueda para ver el resto (máx.{" "}
                {PODS_PAGE_SIZE} por vista).
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function EventsSection({
  events,
  total,
  filter,
  onFilter,
  now,
}: {
  events: LiveEvent[];
  total: number;
  filter: EventFilter;
  onFilter: (filter: EventFilter) => void;
  now: number;
}) {
  const visible = events.slice(0, EVENTS_PAGE_SIZE);

  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        icon={AlertTriangle}
        title="Eventos"
        count={total}
        description="Eventos del API server ordenados por última aparición."
        actions={
          <FilterToggle
            value={filter}
            onChange={onFilter}
            options={[
              { id: "all", label: "Todos" },
              { id: "warning", label: "Warning" },
            ]}
          />
        }
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title={
            filter === "warning"
              ? "Sin eventos warning"
              : "Sin eventos visibles"
          }
          description="El contexto no devolvió eventos o no tiene permisos para listarlos."
        />
      ) : (
        <>
          <div className="relative px-4 py-2">
            <span className="absolute bottom-4 left-[27px] top-4 w-px bg-gradient-to-b from-white/10 via-white/[0.06] to-transparent" />
            {visible.map((event) => (
              <div key={event.id} className="relative flex gap-3 py-2.5">
                <span
                  className={cn(
                    "relative z-10 mt-0.5 flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border bg-[#0A101B]",
                    event.type === "Warning"
                      ? "border-amber/25 text-amber"
                      : "border-mint/20 text-mint",
                  )}
                >
                  {event.type === "Warning" ? (
                    <AlertTriangle className="h-3 w-3" />
                  ) : (
                    <Activity className="h-3 w-3" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[10.5px] font-medium text-slate-200">
                      {event.reason}
                    </span>
                    <Badge
                      tone={event.type === "Warning" ? "amber" : "mint"}
                    >
                      {event.type}
                    </Badge>
                    <span className="text-[9.5px] text-slate-600">
                      {event.objectKind}/{event.objectName}
                    </span>
                    <span className="text-slate-700">·</span>
                    <span className="font-mono text-[9.5px] text-slate-500">
                      {event.namespace}
                    </span>
                    {event.count > 1 && (
                      <span className="chip border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[9px] text-slate-500">
                        x{formatNumber(event.count)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 break-words text-[10px] leading-relaxed text-slate-500">
                    {event.message}
                  </p>
                </div>
                <span className="shrink-0 text-[9px] tabular-nums text-slate-600">
                  {formatAge(event.lastSeenAt, now)}
                </span>
              </div>
            ))}
          </div>

          {events.length > EVENTS_PAGE_SIZE && (
            <div className="border-t border-white/[0.05] px-4 py-2.5 text-[9.5px] text-slate-600">
              Mostrando {EVENTS_PAGE_SIZE} de {formatNumber(events.length)}{" "}
              eventos filtrados.
            </div>
          )}
        </>
      )}
    </section>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  count,
  description,
  actions,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  count: number;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 border-b border-white/[0.05] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
          <Icon className="h-3.5 w-3.5 text-brand" />
          {title}
          <span className="rounded-full bg-white/[0.05] px-1.5 py-0.5 text-[9px] font-medium tabular-nums text-slate-500">
            {formatNumber(count)}
          </span>
        </h2>
        <p className="mt-1 text-[10px] text-slate-500">{description}</p>
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}

function FilterToggle<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ id: T; label: string }>;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-0.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onChange(option.id)}
          className={cn(
            "rounded-md px-2 py-1 text-[10px] font-medium transition",
            value === option.id
              ? "bg-white/[0.07] text-slate-200"
              : "text-slate-500 hover:text-slate-300",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <Icon className="h-4 w-4 text-slate-500" />
      </span>
      <h3 className="mt-3 text-[12.5px] font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-[10.5px] leading-relaxed text-slate-500">
        {description}
      </p>
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className="mt-5 grid gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel p-4">
            <div className="shimmer h-2.5 w-16 rounded-full" />
            <div className="shimmer mt-3 h-5 w-20 rounded-md" />
            <div className="shimmer mt-2.5 h-2 w-24 rounded-full" />
          </div>
        ))}
      </div>
      <div className="panel p-4">
        <div className="shimmer h-2.5 w-32 rounded-full" />
        <div className="mt-4 grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="shimmer mx-auto h-[78px] w-[78px] rounded-full"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Badge({
  tone,
  children,
}: {
  tone: "mint" | "amber" | "rose" | "sky" | "slate";
  children: ReactNode;
}) {
  const classes: Record<typeof tone, string> = {
    mint: "border-mint/20 bg-mint/10 text-mint",
    amber: "border-amber/20 bg-amber/10 text-amber",
    rose: "border-rose/20 bg-rose/10 text-rose",
    sky: "border-sky/20 bg-sky/10 text-sky",
    slate: "border-white/[0.08] bg-white/[0.03] text-slate-400",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-medium leading-none",
        classes[tone],
      )}
    >
      {children}
    </span>
  );
}

function workloadTone(
  status: LiveWorkload["status"],
): "mint" | "amber" | "rose" | "sky" {
  if (status === "Running") return "mint";
  if (status === "Pending") return "sky";
  return "amber";
}

function podTone(
  pod: LivePod,
): "mint" | "amber" | "rose" | "sky" | "slate" {
  if (pod.reason) {
    if (
      /backoff|error|failed|evicted|crash/i.test(pod.reason) ||
      pod.phase === "Failed"
    ) {
      return "rose";
    }
    return "amber";
  }
  switch (pod.phase) {
    case "Running":
      return pod.readyContainers === pod.totalContainers ? "mint" : "amber";
    case "Pending":
      return "amber";
    case "Failed":
      return "rose";
    case "Succeeded":
      return "sky";
    default:
      return "slate";
  }
}
