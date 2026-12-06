import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { OverviewActions } from "@/components/dashboard/overview-actions";
import { AlertsView } from "@/components/alerts/alerts-view";

export const metadata: Metadata = {
  title: "Alertas",
};

export default function AlertsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Incidentes"
        title="Alertas y seguimiento"
        description="Todo lo que requiere tu atención, priorizado por severidad e impacto. Reconoce una alerta para indicar que el equipo ya está trabajando en ella."
        actions={<OverviewActions />}
      />
      <AlertsView />
    </>
  );
}
