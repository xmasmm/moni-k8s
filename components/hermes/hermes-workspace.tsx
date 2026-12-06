"use client";

import {
  Activity,
  ArrowUpRight,
  Boxes,
  Cpu,
  Gauge,
  MemoryStick,
  Settings2,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { useHermes } from "@/components/hermes/hermes-provider";
import { HermesChat } from "@/components/hermes/hermes-chat";
import { clusters, fleetStats } from "@/lib/mock";
import { PROVIDER_INFO, providerStatusLabel } from "@/lib/hermes/config";
import { clusterStatusMeta, cn, formatNumber } from "@/lib/utils";

const capabilities = [
  {
    icon: Activity,
    title: "Diagnóstico",
    description: "Encuentra la causa de un CrashLoop, un OOMKilled o un pod Pending.",
    tone: "text-brand border-brand/20 bg-brand/[0.07]",
  },
  {
    icon: Terminal,
    title: "Runbooks",
    description: "Genera pasos y comandos kubectl seguros para responder a un incidente.",
    tone: "text-violet border-violet/20 bg-violet/[0.07]",
  },
  {
    icon: Gauge,
    title: "Capacidad",
    description: "Detecta nodos bajo presión y workloads que consumen de más.",
    tone: "text-amber border-amber/20 bg-amber/[0.07]",
  },
  {
    icon: ShieldCheck,
    title: "Seguridad y costes",
    description: "Revisa certificados, pull secrets y oportunidades de ahorro.",
    tone: "text-mint border-mint/20 bg-mint/[0.07]",
  },
];

export function HermesWorkspace() {
  const { settings, setSettingsOpen } = useHermes();
  const provider = PROVIDER_INFO[settings.provider];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Copiloto SRE"
        title="Hermes, tu experto en Kubernetes."
        description="Pregunta en lenguaje natural sobre la salud, capacidad o incidentes de tu flota. Hermes recibe el contexto de los clústeres de forma automática."
        actions={
          <>
            <span className="chip hidden border-mint/15 bg-mint/[0.06] text-[10px] text-mint sm:inline-flex">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute h-full w-full animate-ping rounded-full bg-mint opacity-60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-mint" />
              </span>
              Conectado
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="btn btn-primary"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Configurar
            </button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3.5">
              <h2 className="flex items-center gap-2 text-[12px] font-semibold text-white">
                <Boxes className="h-3.5 w-3.5 text-brand" />
                Contexto de la flota
              </h2>
              <span className="flex items-center gap-1 rounded-full border border-mint/15 bg-mint/[0.05] px-1.5 py-0.5 text-[8px] font-medium text-mint">
                <span className="h-1 w-1 animate-pulse-soft rounded-full bg-mint" />
                vivo
              </span>
            </div>

            <div className="divide-y divide-white/[0.04]">
              {clusters.map((cluster) => {
                const meta = clusterStatusMeta[cluster.status];
                return (
                  <Link
                    key={cluster.id}
                    href={`/clusters/${cluster.id}`}
                    className="group flex items-center gap-2.5 px-4 py-2.5 transition hover:bg-white/[0.025]"
                  >
                    <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-[10px] text-slate-300">
                        {cluster.name.replace("aks-", "")}
                      </p>
                      <p className="mt-0.5 text-[8.5px] text-slate-600">
                        {cluster.environment} · {cluster.nodes} nodos
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[8.5px] text-slate-500">
                      <span className="flex items-center gap-0.5">
                        <Cpu className="h-2.5 w-2.5" />
                        {cluster.cpu}%
                      </span>
                      <span className="flex items-center gap-0.5">
                        <MemoryStick className="h-2.5 w-2.5" />
                        {cluster.memory}%
                      </span>
                      <ArrowUpRight className="h-2.5 w-2.5 text-slate-700 transition group-hover:text-slate-400" />
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.05] bg-white/[0.015] px-4 py-2.5 text-[9px] text-slate-600">
              <span>
                {fleetStats.clusters} clústeres · {fleetStats.nodes} nodos
              </span>
              <span className="font-mono">{formatNumber(fleetStats.pods)} pods</span>
            </div>
          </div>

          <div className="panel p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5 text-violet" />
              Qué puede hacer
            </h2>
            <div className="mt-3 space-y-2.5">
              {capabilities.map((capability) => {
                const Icon = capability.icon;
                return (
                  <div key={capability.title} className="flex gap-2.5">
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                        capability.tone,
                      )}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    <div>
                      <p className="text-[10.5px] font-medium text-slate-300">
                        {capability.title}
                      </p>
                      <p className="mt-0.5 text-[9.5px] leading-relaxed text-slate-500">
                        {capability.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel relative overflow-hidden p-4">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-violet/10 blur-[50px]" />
            <div className="relative flex items-center justify-between">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Motor de IA
              </p>
              <span className="flex items-center gap-1 text-[8.5px] text-mint">
                <span className="h-1 w-1 rounded-full bg-mint" />
                listo
              </span>
            </div>
            <div className="relative mt-2.5 flex items-center gap-2.5">
              <span className="hermes-orb flex h-8 w-8 items-center justify-center rounded-full">
                <Sparkles className="h-3.5 w-3.5 text-[#03121A]" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-medium text-slate-200">
                  {provider.label}
                </p>
                <p className="mt-0.5 truncate font-mono text-[9px] text-slate-500">
                  {providerStatusLabel(settings)}
                </p>
              </div>
            </div>
            <p className="relative mt-2.5 text-[9.5px] leading-relaxed text-slate-500">
              {provider.description}
            </p>
            <div className="relative mt-3">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="btn btn-sm w-full"
              >
                <Settings2 className="h-3 w-3" />
                Cambiar proveedor
              </button>
            </div>
          </div>
        </div>

        <div className="panel flex h-[72dvh] min-h-[580px] flex-col overflow-hidden lg:h-[calc(100dvh-232px)]">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-mint opacity-50" />
                <span className="relative h-2 w-2 rounded-full bg-mint" />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-slate-200">
                  Conversación
                </p>
                <p className="truncate text-[9px] text-slate-600">
                  Contexto inyectado en cada mensaje · datos de demostración
                </p>
              </div>
            </div>
            <span className="hidden shrink-0 rounded-full border border-violet/20 bg-violet/[0.08] px-2 py-0.5 text-[8.5px] font-medium text-violet sm:inline-flex">
              {provider.short}
            </span>
          </div>
          <HermesChat variant="page" />
        </div>
      </div>
    </div>
  );
}
