"use client";

import { useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHermes } from "@/components/hermes/hermes-provider";

export function OverviewActions() {
  const { openHermes } = useHermes();
  const [refreshing, setRefreshing] = useState(false);
  const [updated, setUpdated] = useState(false);

  const refresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setUpdated(true);
      window.setTimeout(() => setUpdated(false), 2400);
    }, 900);
  };

  return (
    <>
      <button
        type="button"
        onClick={refresh}
        className="btn"
        aria-live="polite"
      >
        <RefreshCw
          className={cn(
            "h-3.5 w-3.5 transition",
            refreshing && "animate-spin text-brand",
            !refreshing && updated && "text-mint",
          )}
        />
        <span className="hidden sm:inline">
          {refreshing ? "Actualizando…" : updated ? "Actualizado" : "Actualizar"}
        </span>
      </button>

      <button
        type="button"
        onClick={() => openHermes()}
        className="group relative rounded-xl p-px"
      >
        <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand/70 via-sky/40 to-violet/70 opacity-80 transition group-hover:opacity-100" />
        <span className="relative flex items-center gap-2 rounded-[11px] bg-[#08111D] px-3.5 py-2 text-sm font-medium text-white transition group-hover:bg-[#0A1524]">
          <Sparkles className="h-3.5 w-3.5 text-brand" />
          Preguntar a Hermes
          <kbd className="ml-1 hidden rounded border border-white/10 bg-white/[0.05] px-1 py-0.5 font-mono text-[8.5px] text-slate-500 lg:inline">
            ⌘J
          </kbd>
        </span>
      </button>
    </>
  );
}
