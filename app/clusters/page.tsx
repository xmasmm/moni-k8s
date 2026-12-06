import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, Boxes, Layers, Plug, Server } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { OverviewActions } from "@/components/dashboard/overview-actions";
import { ClustersGrid } from "@/components/clusters/clusters-grid";
import { activeAlerts, fleetStats } from "@/lib/mock";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Clústeres",
};

const summary = [
  {
    label: "Clústeres conectados",
    value: formatNumber(fleetStats.clusters),
    icon: Boxes,
    tone: "text-brand border-brand/20 bg-brand/[0.07]",
  },
  {
    label: "Nodos en total",
    value: formatNumber(fleetStats.nodes),
    icon: Server,
    tone: "text-violet border-violet/20 bg-violet/[0.07]",
  },
  {
    label: "Pods monitorizados",
    value: formatNumber(fleetStats.pods),
    icon: Layers,
    tone: "text-mint border-mint/20 bg-mint/[0.07]",
  },
  {
    label: "Alertas activas",
    value: formatNumber(activeAlerts.length),
    icon: Bell,
    tone: "text-rose border-rose/20 bg-rose/[0.07]",
  },
];

export default function ClustersPage() {
  return (
    <>
      <PageHeader
        eyebrow="Infraestructura"
        title="Clústeres conectados"
        description="Todos tus entornos de Kubernetes, con su salud, capacidad y alertas en una sola vista. Los datos se actualizan de forma continua."
        actions={<OverviewActions />}
      />

      <div className="mb-6 grid animate-fade-up grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="panel flex items-center gap-3 px-4 py-3.5"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${item.tone}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-mono text-[17px] font-semibold leading-none text-white tabular-nums">
                  {item.value}
                </p>
                <p className="mt-1 text-[9.5px] text-slate-500">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <Link
        href="/connections"
        className="panel panel-hover group mb-5 flex items-center gap-3.5 p-3.5"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/20 bg-brand/[0.07] text-brand">
          <Plug className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-slate-200">
            ¿Tienes kubeconfigs? Descubre tus clústeres reales
          </p>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Lee los contextos de tu equipo y compáralos con la flota demo, sin
            enviar credenciales al navegador.
          </p>
        </div>
        <span className="hidden shrink-0 items-center gap-1 text-[10.5px] font-medium text-brand sm:flex">
          Descubrir
          <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
        </span>
      </Link>

      <ClustersGrid />
    </>
  );
}
