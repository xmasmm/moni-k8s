import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Cpu,
  Layers,
  MemoryStick,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ResourceUsageCard } from "@/components/dashboard/resource-usage-card";
import { FleetHealthCard } from "@/components/dashboard/fleet-health-card";
import { TopWorkloadsCard } from "@/components/dashboard/top-workloads-card";
import { ActivityCard } from "@/components/dashboard/activity-card";
import { NamespacesCard } from "@/components/dashboard/namespaces-card";
import { HermesInsightCard } from "@/components/dashboard/hermes-insight-card";
import { OverviewActions } from "@/components/dashboard/overview-actions";
import { activeAlerts, fleetSeries, fleetStats } from "@/lib/mock";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Overview",
};

const critical = activeAlerts.filter((alert) => alert.severity === "critical");

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        eyebrow="Fleet overview"
        title="Tus clústeres, en una sola mirada."
        description="Métricas, salud y actividad de todos tus entornos de Kubernetes. Hermes está conectado y analizando la flota en tiempo real."
        actions={<OverviewActions />}
      />

      {critical.length > 0 && (
        <div className="mb-5 flex animate-fade-up flex-col gap-3 rounded-xl border border-rose/15 bg-gradient-to-r from-rose/[0.07] via-rose/[0.035] to-transparent px-4 py-3 sm:flex-row sm:items-center">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose/20 bg-rose/10 text-rose">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-rose/90">
              {critical.length} alertas críticas requieren atención
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-500">
              CrashLoopBackOff en <span className="font-mono text-slate-400">api-gateway</span>{" "}
              (staging) y presión de memoria en el clúster de desarrollo.
            </p>
          </div>
          <Link
            href="/alerts"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-rose/20 bg-rose/[0.08] px-2.5 py-1.5 text-[10.5px] font-medium text-rose transition hover:bg-rose/[0.13] sm:self-auto"
          >
            Revisar alertas
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      <div className="grid animate-fade-up gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Clústeres"
          value={formatNumber(fleetStats.clusters)}
          icon={Boxes}
          tone="brand"
          meta={`${fleetStats.warningClusters} entornos con avisos · ${fleetStats.nodes} nodos`}
          metaTone="amber"
        />
        <KpiCard
          label="Pods"
          value={formatNumber(fleetStats.pods)}
          icon={Layers}
          tone="mint"
          meta={`${formatNumber(fleetStats.runningPods)} en ejecución · 18 nuevas`}
          metaTone="mint"
          spark={fleetSeries.network}
        />
        <KpiCard
          label="CPU media"
          value={fleetStats.cpu.toFixed(1).replace(".", ",")}
          suffix="%"
          icon={Cpu}
          tone="violet"
          meta="+2,4% vs. hace 24 h"
          metaTone="amber"
          spark={fleetSeries.cpu}
        />
        <KpiCard
          label="Memoria media"
          value={fleetStats.memory.toFixed(1).replace(".", ",")}
          suffix="%"
          icon={MemoryStick}
          tone="rose"
          meta="−0,8% vs. hace 24 h"
          metaTone="mint"
          spark={fleetSeries.memory}
        />
      </div>

      <div
        className="mt-5 grid animate-fade-up gap-5 xl:grid-cols-3"
        style={{ animationDelay: "80ms" }}
      >
        <div className="xl:col-span-2">
          <ResourceUsageCard />
        </div>
        <FleetHealthCard />
      </div>

      <div
        className="mt-5 grid animate-fade-up gap-5 xl:grid-cols-3"
        style={{ animationDelay: "140ms" }}
      >
        <div className="xl:col-span-2">
          <TopWorkloadsCard />
        </div>
        <ActivityCard />
      </div>

      <div
        className="mt-5 grid animate-fade-up gap-5 lg:grid-cols-5"
        style={{ animationDelay: "200ms" }}
      >
        <div className="lg:col-span-2">
          <NamespacesCard />
        </div>
        <div className="lg:col-span-3">
          <HermesInsightCard />
        </div>
      </div>
    </>
  );
}
