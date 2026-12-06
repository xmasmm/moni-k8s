import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { OverviewActions } from "@/components/dashboard/overview-actions";
import { WorkloadsExplorer } from "@/components/workloads/workloads-explorer";

export const metadata: Metadata = {
  title: "Workloads",
};

export default function WorkloadsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Carga de trabajo"
        title="Workloads de toda la flota"
        description="Explora deployments, statefulsets y jobs de todos los clústeres. Filtra por estado, capacidad o entorno para encontrar el próximo cuello de botella."
        actions={<OverviewActions />}
      />
      <WorkloadsExplorer />
    </>
  );
}
