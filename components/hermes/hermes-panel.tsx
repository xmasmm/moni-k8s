"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Maximize2, Settings2, Sparkles, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { providerStatusLabel } from "@/lib/hermes/config";
import { useHermes } from "./hermes-provider";
import { HermesChat } from "./hermes-chat";

export function HermesPanel() {
  const {
    open,
    closeHermes,
    settings,
    settingsOpen,
    setSettingsOpen,
  } = useHermes();
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !settingsOpen) closeHermes();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeHermes, open, settingsOpen]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80]" role="presentation">
      <button
        type="button"
        aria-label="Cerrar Hermes"
        onClick={closeHermes}
        className="absolute inset-0 animate-fade-in cursor-default bg-[#020409]/65 backdrop-blur-sm"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Hermes, copiloto de Kubernetes"
        className="absolute right-0 top-0 flex h-full w-full animate-slide-in flex-col border-l border-white/[0.09] bg-[#070B14]/95 shadow-[-40px_0_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:w-[460px]"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-brand/40 via-violet/20 to-transparent" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet/15 blur-[90px]" />

        <header className="relative border-b border-white/[0.06] px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center">
              <span className="absolute inset-0 animate-orb-spin rounded-full bg-[conic-gradient(from_0deg,transparent,rgba(94,235,255,0.5),transparent_45%)] opacity-70 blur-[2px]" />
              <span className="hermes-orb relative flex h-8 w-8 items-center justify-center rounded-full">
                <Sparkles className="h-4 w-4 text-[#03121A]" />
              </span>
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold tracking-tight text-white">
                  Hermes
                </h2>
                <span className="rounded border border-violet/25 bg-violet/10 px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wider text-violet">
                  Copiloto
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10.5px] text-slate-500">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-mint shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
                <span className="truncate">{providerStatusLabel(settings)}</span>
              </p>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
                title="Ajustes de Hermes"
              >
                <Settings2 className="h-4 w-4" />
              </button>
              {pathname !== "/hermes" && (
                <Link
                  href="/hermes"
                  onClick={closeHermes}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
                  title="Abrir espacio de trabajo completo"
                >
                  <Maximize2 className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={closeHermes}
                className="ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
                title="Cerrar (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <HermesChat variant="panel" />
      </aside>
    </div>
  );
}
