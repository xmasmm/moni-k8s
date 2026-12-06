"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Boxes,
  ChevronRight,
  CircleDot,
  LayoutDashboard,
  Layers,
  LifeBuoy,
  Plug,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { activeAlerts, clusters, fleetStats } from "@/lib/mock";
import { clusterStatusMeta, cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";

const navItems = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Clústeres", href: "/clusters", icon: Boxes },
  { label: "Conexiones", href: "/connections", icon: Plug },
  { label: "Workloads", href: "/workloads", icon: Layers },
  { label: "Alertas", href: "/alerts", icon: Bell, badge: activeAlerts.length },
];

const bars = [34, 52, 44, 61, 55, 72, 64, 78, 70, 84, 76, 92, 81, 88, 74, 83, 91, 86, 94, 89];

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={onClose}
          className="fixed inset-0 z-40 animate-fade-in bg-[#020409]/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-white/[0.06] bg-[#060A12]/95 backdrop-blur-2xl transition-transform duration-300 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-brand/20 via-white/5 to-violet/15" />

        <div className="flex items-center justify-between px-5 pb-5 pt-5">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="label mb-2 px-3">General</p>
          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition",
                    active
                      ? "bg-gradient-to-r from-brand/[0.1] via-brand/[0.04] to-transparent text-white"
                      : "text-slate-400 hover:bg-white/[0.035] hover:text-slate-200",
                  )}
                >
                  {active && (
                    <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-gradient-to-b from-brand to-violet shadow-[0_0_10px_rgba(94,235,255,0.6)]" />
                  )}
                  <Icon
                    className={cn(
                      "h-[17px] w-[17px] transition",
                      active
                        ? "text-brand"
                        : "text-slate-500 group-hover:text-slate-300",
                    )}
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.badge ? (
                    <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-rose/20 bg-rose/10 px-1 text-[9.5px] font-semibold text-rose">
                      {item.badge}
                    </span>
                  ) : (
                    active && <ChevronRight className="h-3.5 w-3.5 text-brand/60" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mx-3 my-4 hairline" />

          <p className="label mb-2 px-3">Inteligencia</p>
          <Link
            href="/hermes"
            onClick={onClose}
            className={cn(
              "group relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-[13px] font-medium transition",
              pathname.startsWith("/hermes")
                ? "border-violet/25 bg-gradient-to-r from-violet/[0.12] via-brand/[0.05] to-transparent text-white"
                : "border-white/[0.05] bg-gradient-to-r from-violet/[0.06] to-brand/[0.03] text-slate-300 hover:border-violet/20 hover:text-white",
            )}
          >
            <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B1420]">
              <Sparkles className="h-3.5 w-3.5 text-violet" />
            </span>
            <span className="flex-1">Hermes AI</span>
            <span className="rounded border border-violet/20 bg-violet/10 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-violet">
              Copiloto
            </span>
          </Link>

          <div className="mx-3 my-4 hairline" />

          <div className="mb-2 flex items-center justify-between px-3">
            <p className="label">Entornos</p>
            <span className="font-mono text-[9.5px] text-slate-600">
              {clusters.length}
            </span>
          </div>
          <div className="space-y-0.5">
            {clusters.map((cluster) => {
              const meta = clusterStatusMeta[cluster.status];
              const active = pathname === `/clusters/${cluster.id}`;
              return (
                <Link
                  key={cluster.id}
                  href={`/clusters/${cluster.id}`}
                  onClick={onClose}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[11.5px] transition",
                    active
                      ? "bg-white/[0.05] text-slate-100"
                      : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200",
                  )}
                >
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className={cn("absolute h-full w-full rounded-full", meta.dot)} />
                    {cluster.status !== "healthy" && (
                      <span
                        className={cn(
                          "absolute h-full w-full animate-ping rounded-full opacity-50",
                          meta.dot,
                        )}
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-mono text-[10.5px]">
                    {cluster.name.replace("aks-", "")}
                  </span>
                  <span className="shrink-0 text-[9px] uppercase tracking-wider text-slate-600">
                    {cluster.environment.slice(0, 3)}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                <CircleDot className="h-3 w-3 text-mint" />
                Uptime de la flota
              </span>
              <span className="font-mono text-[10.5px] font-semibold text-mint">
                99,98%
              </span>
            </div>
            <div className="mt-2.5 flex h-7 items-end gap-[3px]">
              {bars.map((height, index) => (
                <span
                  key={index}
                  className={cn(
                    "flex-1 rounded-sm",
                    index > 16
                      ? "bg-gradient-to-t from-mint/25 to-mint/80"
                      : "bg-gradient-to-t from-brand/15 to-brand/45",
                  )}
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-[9.5px] text-slate-600">
              <span>últimas 24 h</span>
              <span className="text-slate-500">
                {fleetStats.nodes} nodos · {fleetStats.clusters} regiones
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.06] p-3">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2 transition hover:bg-white/[0.03]">
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-brand/25 via-sky/15 to-violet/25 text-[10px] font-semibold text-white">
              XG
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border-2 border-[#060A12] bg-mint" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11.5px] font-medium text-slate-200">
                Xavier G.
              </p>
              <p className="truncate text-[9.5px] text-slate-500">Platform Engineer</p>
            </div>
            <button
              type="button"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-300"
              title="Ajustes de la plataforma"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between px-2 text-[9px] text-slate-700">
            <span className="flex items-center gap-1">
              <LifeBuoy className="h-2.5 w-2.5" />
              KubePulse v0.1
            </span>
            <span className="rounded border border-white/[0.06] px-1 py-0.5 uppercase tracking-wider">
              demo
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
