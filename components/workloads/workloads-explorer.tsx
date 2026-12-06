"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  Layers,
  MemoryStick,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { allWorkloads, clusters } from "@/lib/mock";
import {
  cn,
  formatCpu,
  formatMemory,
  formatNumber,
} from "@/lib/utils";
import { WorkloadsTable } from "./workloads-table";

type StatusFilter = "all" | "issues" | "Running" | "Completed";
type SortKey = "cpu" | "memory" | "restarts" | "name";

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: "cpu", label: "CPU" },
  { id: "memory", label: "Memoria" },
  { id: "restarts", label: "Reinicios" },
  { id: "name", label: "Nombre" },
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function WorkloadsExplorer() {
  const [query, setQuery] = useState("");
  const [clusterFilter, setClusterFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("cpu");

  const issues = allWorkloads.filter(
    (workload) => workload.status !== "Running" && workload.status !== "Completed",
  ).length;
  const running = allWorkloads.filter((workload) => workload.status === "Running").length;
  const restarts = allWorkloads.reduce((sum, workload) => sum + workload.restarts, 0);

  const summary = [
    {
      label: "Workloads",
      value: formatNumber(allWorkloads.length),
      icon: Layers,
      tone: "text-brand border-brand/20 bg-brand/[0.07]",
      meta: `${clusters.length} clústeres`,
    },
    {
      label: "En ejecución",
      value: formatNumber(running),
      icon: CheckCircle2,
      tone: "text-mint border-mint/20 bg-mint/[0.07]",
      meta: "estado estable",
    },
    {
      label: "Con problemas",
      value: formatNumber(issues),
      icon: AlertTriangle,
      tone: "text-rose border-rose/20 bg-rose/[0.07]",
      meta: "requieren atención",
    },
    {
      label: "Reinicios",
      value: formatNumber(restarts),
      icon: RefreshCw,
      tone: "text-amber border-amber/20 bg-amber/[0.07]",
      meta: "acumulados",
    },
  ];

  const filtered = useMemo(() => {
    const normalized = normalize(query.trim());
    const result = allWorkloads.filter((workload) => {
      if (clusterFilter !== "all" && workload.clusterId !== clusterFilter) return false;
      if (statusFilter === "issues") {
        if (workload.status === "Running" || workload.status === "Completed") return false;
      } else if (statusFilter !== "all" && workload.status !== statusFilter) {
        return false;
      }
      if (
        normalized &&
        !normalize(
          `${workload.name} ${workload.namespace} ${workload.kind} ${workload.clusterId}`,
        ).includes(normalized)
      ) {
        return false;
      }
      return true;
    });

    return result.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "restarts") return b.restarts - a.restarts;
      if (sort === "memory") return b.memory - a.memory;
      return b.cpu - a.cpu;
    });
  }, [clusterFilter, query, sort, statusFilter]);

  const totalCpu = filtered.reduce((sum, workload) => sum + workload.cpu, 0);
  const totalMemory = filtered.reduce((sum, workload) => sum + workload.memory, 0);
  const hasFilters =
    query.trim().length > 0 || clusterFilter !== "all" || statusFilter !== "all";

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
                <p className="mt-1 text-[9.5px] text-slate-500">
                  {item.label} · {item.meta}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel mt-5 animate-fade-up p-4" style={{ animationDelay: "60ms" }}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 transition focus-within:border-brand/30 focus-within:bg-white/[0.05]">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por workload, namespace o clúster…"
              className="w-full bg-transparent text-[12px] text-ink outline-none placeholder:text-slate-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="rounded p-0.5 text-slate-500 hover:text-slate-300"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </label>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={clusterFilter}
                onChange={(event) => setClusterFilter(event.target.value)}
                className="h-9 appearance-none rounded-xl border border-white/[0.08] bg-white/[0.03] pl-3 pr-8 text-[11px] text-slate-300 outline-none transition hover:bg-white/[0.05] focus:border-brand/30"
              >
                <option value="all">Todos los clústeres</option>
                {clusters.map((cluster) => (
                  <option key={cluster.id} value={cluster.id}>
                    {cluster.name.replace("aks-", "")}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            </div>

            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="h-9 appearance-none rounded-xl border border-white/[0.08] bg-white/[0.03] pl-7 pr-8 text-[11px] text-slate-300 outline-none transition hover:bg-white/[0.05] focus:border-brand/30"
              >
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    Ordenar: {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-wider text-slate-600">
            <SlidersHorizontal className="h-3 w-3" />
            Estado
          </span>
          {[
            { id: "all" as const, label: "Todos", count: allWorkloads.length },
            { id: "issues" as const, label: "Con problemas", count: issues },
            {
              id: "Running" as const,
              label: "Running",
              count: allWorkloads.filter((workload) => workload.status === "Running").length,
            },
            {
              id: "Completed" as const,
              label: "Completados",
              count: allWorkloads.filter((workload) => workload.status === "Completed").length,
            },
          ].map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatusFilter(filter.id)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[10px] font-medium transition",
                statusFilter === filter.id
                  ? "border-brand/25 bg-brand/[0.08] text-brand"
                  : "border-white/[0.07] bg-white/[0.02] text-slate-500 hover:border-white/15 hover:text-slate-300",
              )}
            >
              {filter.label}
              <span className="ml-1 font-mono text-[8.5px] opacity-60">{filter.count}</span>
            </button>
          ))}

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setClusterFilter("all");
                setStatusFilter("all");
              }}
              className="ml-1 text-[10px] text-slate-500 underline-offset-2 transition hover:text-rose hover:underline"
            >
              Limpiar filtros
            </button>
          )}

          <span className="ml-auto text-[10px] text-slate-600">
            {filtered.length} de {allWorkloads.length} workloads
          </span>
        </div>
      </div>

      <div className="panel mt-4 animate-fade-up overflow-hidden" style={{ animationDelay: "120ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
          <p className="text-[12px] font-medium text-slate-300">
            Resultados
            <span className="ml-2 rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-slate-500">
              {filtered.length}
            </span>
          </p>
          <div className="flex items-center gap-4 text-[9.5px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              {formatCpu(totalCpu)} CPU solicitada
            </span>
            <span className="flex items-center gap-1.5">
              <MemoryStick className="h-3 w-3 text-violet" />
              {formatMemory(totalMemory)} memoria
            </span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-slate-500">
              <Search className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[13px] font-medium text-slate-200">
              Sin workloads que coincidan
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Prueba con otro término, clúster o estado.
            </p>
          </div>
        ) : (
          <WorkloadsTable workloads={filtered} showCluster />
        )}

        <div className="flex items-center justify-between border-t border-white/[0.05] px-5 py-3 text-[9.5px] text-slate-600">
          <span>Mostrando {filtered.length} workloads · orden por {SORTS.find((item) => item.id === sort)?.label}</span>
          <span className="hidden font-mono sm:block">actualizado hace 12 s</span>
        </div>
      </div>
    </div>
  );
}
