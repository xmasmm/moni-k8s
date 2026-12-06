"use client";

import Link from "next/link";
import { ArrowRight, Sparkles, Zap } from "lucide-react";
import { useHermes } from "@/components/hermes/hermes-provider";

export function HermesInsightCard() {
  const { openHermes } = useHermes();

  return (
    <div className="panel relative flex flex-col overflow-hidden border-violet/[0.14] p-5">
      <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-violet/15 blur-[70px]" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-brand/[0.08] blur-[70px]" />

      <div className="relative flex items-center gap-2">
        <span className="hermes-orb flex h-6 w-6 items-center justify-center rounded-full">
          <Sparkles className="h-3 w-3 text-[#03121A]" />
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet">
          Hermes insight
        </span>
        <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-slate-500">
          AI
        </span>
        <span className="ml-auto flex items-center gap-1 text-[9px] text-slate-500">
          <span className="h-1 w-1 animate-pulse-soft rounded-full bg-mint" />
          actualizado
        </span>
      </div>

      <div className="relative mt-4 flex-1">
        <h3 className="max-w-md text-[15px] font-semibold leading-snug tracking-tight text-white">
          El CrashLoop de <span className="font-mono text-[13px] text-brand">api-gateway</span> en staging está bloqueando el próximo release.
        </h3>
        <p className="mt-2 max-w-lg text-[11.5px] leading-relaxed text-slate-400">
          El contenedor reinicia cada 45 s y los logs apuntan a una variable de entorno
          ausente. He correlacionado el evento con el último rollout de la imagen{" "}
          <span className="font-mono text-[10px] text-slate-300">1.10.0-rc.1</span>. Un
          rollback a la versión anterior desbloquearía el pipeline en menos de 5 minutos.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="chip border-rose/20 bg-rose/[0.07] text-[9.5px] text-rose">
            <Zap className="h-2.5 w-2.5" />
            Impacto alto
          </span>
          <span className="chip border-white/[0.08] bg-white/[0.03] text-[9.5px] text-slate-400">
            42 reinicios
          </span>
          <span className="chip border-white/[0.08] bg-white/[0.03] text-[9.5px] text-slate-400">
            namespace ingress
          </span>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3.5">
        <button
          type="button"
          onClick={() => openHermes("aks-staging-westeurope")}
          className="group inline-flex items-center gap-2 rounded-lg border border-violet/25 bg-violet/[0.1] px-3 py-1.5 text-[11px] font-medium text-violet transition hover:border-violet/40 hover:bg-violet/[0.16]"
        >
          Investigar con Hermes
          <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
        </button>
        <Link
          href="/alerts"
          className="rounded-lg px-2.5 py-1.5 text-[11px] text-slate-500 transition hover:bg-white/[0.05] hover:text-slate-300"
        >
          Ver alerta relacionada
        </Link>
        <span className="ml-auto hidden text-[9px] text-slate-600 sm:block">
          modelo demo · hace 2 min
        </span>
      </div>
    </div>
  );
}
