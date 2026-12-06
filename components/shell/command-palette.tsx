"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Box,
  Boxes,
  CornerDownLeft,
  Info,
  LayoutDashboard,
  Layers,
  Plug,
  Search,
  Sparkles,
} from "lucide-react";
import { activeAlerts, allWorkloads, clusters } from "@/lib/mock";
import { cn } from "@/lib/utils";

interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  group: string;
  href: string;
  icon: LucideIcon;
  tone?: string;
}

const GROUP_ORDER = ["Páginas", "Clústeres", "Workloads", "Alertas"];

const pages: PaletteItem[] = [
  {
    id: "page-overview",
    label: "Overview",
    hint: "Estado general de la flota",
    group: "Páginas",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    id: "page-clusters",
    label: "Clústeres",
    hint: "Todos los entornos conectados",
    group: "Páginas",
    href: "/clusters",
    icon: Boxes,
  },
  {
    id: "page-connections",
    label: "Conexiones",
    hint: "Clústeres detectados vía kubeconfig",
    group: "Páginas",
    href: "/connections",
    icon: Plug,
  },
  {
    id: "page-workloads",
    label: "Workloads",
    hint: "Deployments, StatefulSets y Jobs",
    group: "Páginas",
    href: "/workloads",
    icon: Layers,
  },
  {
    id: "page-alerts",
    label: "Alertas",
    hint: "Incidentes y avisos activos",
    group: "Páginas",
    href: "/alerts",
    icon: Bell,
  },
  {
    id: "page-hermes",
    label: "Hermes AI",
    hint: "Copiloto SRE con contexto de la flota",
    group: "Páginas",
    href: "/hermes",
    icon: Sparkles,
  },
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const index = useMemo<PaletteItem[]>(() => {
    const clusterItems: PaletteItem[] = clusters.map((cluster) => ({
      id: `cluster-${cluster.id}`,
      label: cluster.name,
      hint: `${cluster.environment} · ${cluster.region} · ${cluster.status}`,
      group: "Clústeres",
      href: `/clusters/${cluster.id}`,
      icon: Boxes,
    }));

    const workloadItems: PaletteItem[] = allWorkloads.map((workload) => ({
      id: `workload-${workload.id}`,
      label: workload.name,
      hint: `${workload.namespace} · ${workload.kind} · ${workload.clusterId.replace("aks-", "")}`,
      group: "Workloads",
      href: `/clusters/${workload.clusterId}`,
      icon: Box,
    }));

    const alertItems: PaletteItem[] = activeAlerts.map((alert) => ({
      id: `alert-${alert.id}`,
      label: alert.title,
      hint: `${alert.clusterId.replace("aks-", "")} · ${alert.resource}`,
      group: "Alertas",
      href: "/alerts",
      icon:
        alert.severity === "critical"
          ? AlertTriangle
          : alert.severity === "warning"
            ? AlertCircle
            : Info,
      tone:
        alert.severity === "critical"
          ? "text-rose"
          : alert.severity === "warning"
            ? "text-amber"
            : "text-sky",
    }));

    return [...pages, ...clusterItems, ...workloadItems, ...alertItems];
  }, []);

  const results = useMemo(() => {
    const normalized = normalize(query.trim());
    if (!normalized) {
      return index.filter((item) => item.group === "Páginas" || item.group === "Clústeres");
    }
    return index
      .filter((item) =>
        normalize(`${item.label} ${item.hint} ${item.group}`).includes(normalized),
      )
      .slice(0, 18);
  }, [index, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelected(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelected((current) => Math.min(results.length - 1, current + 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelected((current) => Math.max(0, current - 1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        const item = results[selected];
        if (item) {
          router.push(item.href);
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open, results, router, selected]);

  if (!open) return null;

  const groups = GROUP_ORDER.map((group) => ({
    group,
    items: results.filter((item) => item.group === group),
  })).filter((entry) => entry.items.length > 0);

  return (
    <div className="fixed inset-0 z-[85] flex items-start justify-center px-4 pt-[12vh] sm:pt-[15vh]">
      <button
        type="button"
        aria-label="Cerrar búsqueda"
        onClick={onClose}
        className="fixed inset-0 animate-fade-in cursor-default bg-[#020409]/70 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Búsqueda global"
        className="panel relative w-full max-w-xl animate-fade-up overflow-hidden shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)]"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-violet/50" />

        <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-brand/80" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Busca clústeres, workloads, alertas…"
            className="flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-slate-600"
          />
          <kbd className="kbd">esc</kbd>
        </div>

        <div className="max-h-[52vh] overflow-y-auto py-2">
          {groups.length === 0 && (
            <div className="px-4 py-10 text-center">
              <p className="text-[13px] font-medium text-slate-300">
                Sin resultados para “{query}”
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Prueba con nombres de clúster, namespace o recursos.
              </p>
            </div>
          )}

          {groups.map((group) => (
            <div key={group.group} className="mb-1">
              <p className="px-4 pb-1 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-600">
                {group.group}
              </p>
              <div className="px-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const itemIndex = results.findIndex((entry) => entry.id === item.id);
                  const active = itemIndex === selected;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelected(itemIndex)}
                      onClick={() => {
                        router.push(item.href);
                        onClose();
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition",
                        active ? "bg-white/[0.06]" : "hover:bg-white/[0.03]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                          active
                            ? "border-brand/25 bg-brand/10 text-brand"
                            : "border-white/[0.07] bg-white/[0.03] text-slate-500",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5",
                            active ? "text-brand" : item.tone ?? "text-slate-500",
                          )}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-medium text-slate-200">
                          {item.label}
                        </span>
                        <span className="block truncate text-[10.5px] text-slate-500">
                          {item.hint}
                        </span>
                      </span>
                      {active && (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.015] px-4 py-2.5 text-[9.5px] text-slate-600">
          <span className="flex items-center gap-3">
            <span>
              <kbd className="kbd mr-1">↑</kbd>
              <kbd className="kbd mr-1">↓</kbd>
              navegar
            </span>
            <span>
              <kbd className="kbd mr-1">↵</kbd>
              abrir
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-violet/70" />
            Buscador global
          </span>
        </div>
      </div>
    </div>
  );
}
