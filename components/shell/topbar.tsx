"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronRight,
  Command,
  Menu,
  Search,
  Sparkles,
} from "lucide-react";
import { activeAlerts, getCluster } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { useHermes } from "@/components/hermes/hermes-provider";
import { Logo } from "@/components/ui/logo";

const sectionTitles: Record<string, string> = {
  clusters: "Clústeres",
  workloads: "Workloads",
  alerts: "Alertas",
  hermes: "Hermes AI",
};

function useBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return [{ label: "Overview", href: "/" }];
  }

  const first = segments[0];
  const base = [{ label: sectionTitles[first] ?? "KubePulse", href: `/${first}` }];

  if (first === "clusters" && segments[1]) {
    const cluster = getCluster(segments[1]);
    base.push({
      label: cluster ? cluster.name.replace("aks-", "") : segments[1],
      href: pathname,
    });
  }

  return base;
}

export function Topbar({
  onMenu,
  onSearch,
}: {
  onMenu: () => void;
  onSearch: () => void;
}) {
  const breadcrumb = useBreadcrumb();
  const { openHermes } = useHermes();

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#05080F]/75 backdrop-blur-2xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenu}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 lg:hidden">
          <Logo compact />
        </div>

        <nav className="hidden min-w-0 items-center gap-1.5 text-[12px] sm:flex">
          <Link
            href="/"
            className="shrink-0 text-slate-500 transition hover:text-slate-300"
          >
            Fleet
          </Link>
          {breadcrumb.map((item, index) => (
            <span key={`${item.href}-${index}`} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight className="h-3 w-3 shrink-0 text-slate-700" />
              <Link
                href={item.href}
                className={cn(
                  "truncate font-medium transition",
                  index === breadcrumb.length - 1
                    ? "font-mono text-[11.5px] text-slate-300"
                    : "text-slate-500 hover:text-slate-300",
                )}
              >
                {item.label}
              </Link>
            </span>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onSearch}
            className="group hidden items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] py-1.5 pl-2.5 pr-1.5 text-[11.5px] text-slate-500 transition hover:border-white/[0.12] hover:bg-white/[0.045] hover:text-slate-300 md:flex md:w-[260px] xl:w-[320px]"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 truncate text-left">
              Buscar clústeres, workloads…
            </span>
            <span className="flex items-center gap-0.5">
              <kbd className="kbd">
                <Command className="h-2.5 w-2.5" />
              </kbd>
              <kbd className="kbd">K</kbd>
            </span>
          </button>

          <button
            type="button"
            onClick={onSearch}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200 md:hidden"
            aria-label="Buscar"
          >
            <Search className="h-4 w-4" />
          </button>

          <span className="hidden items-center gap-1.5 rounded-full border border-amber/15 bg-amber/[0.06] px-2.5 py-1 text-[10px] font-medium text-amber/90 xl:inline-flex">
            <span className="h-1 w-1 rounded-full bg-amber" />
            Datos demo
          </span>

          <div className="hidden items-center gap-1.5 rounded-full border border-mint/15 bg-mint/[0.05] px-2.5 py-1 text-[10px] font-medium text-mint sm:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-mint" />
            </span>
            Live
            <span className="text-mint/50">·</span>
            <span className="font-mono text-[9.5px] text-mint/70">hace 12 s</span>
          </div>

          <Link
            href="/alerts"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200"
            aria-label="Ver alertas"
          >
            <Bell className="h-4 w-4" />
            {activeAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-[#05080F] bg-rose px-1 text-[8.5px] font-bold text-[#1A060A]">
                {activeAlerts.length}
              </span>
            )}
          </Link>

          <span className="mx-0.5 hidden h-6 w-px bg-white/[0.07] sm:block" />

          <button
            type="button"
            onClick={() => openHermes()}
            className="group relative hidden rounded-xl p-px transition sm:block"
            aria-label="Abrir Hermes"
          >
            <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand/60 via-sky/40 to-violet/60 opacity-70 transition group-hover:opacity-100" />
            <span className="relative flex items-center gap-2 rounded-[11px] bg-[#08111D] px-3 py-1.5 text-[11.5px] font-medium text-slate-200 transition group-hover:bg-[#0A1524]">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              Hermes
              <span className="rounded border border-white/10 bg-white/[0.05] px-1 py-0.5 text-[8px] uppercase tracking-wider text-slate-500">
                IA
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => openHermes()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-400 transition hover:bg-white/[0.06] hover:text-brand sm:hidden"
            aria-label="Abrir Hermes"
          >
            <Sparkles className="h-4 w-4" />
          </button>

          <span className="relative hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-brand/25 via-sky/15 to-violet/25 text-[9.5px] font-semibold text-white sm:flex">
            XG
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border-2 border-[#05080F] bg-mint" />
          </span>
        </div>
      </div>
    </header>
  );
}
