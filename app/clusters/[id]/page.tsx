import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClusterDetail } from "@/components/clusters/cluster-detail";
import { getCluster } from "@/lib/mock";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const cluster = getCluster(id);
  return {
    title: cluster ? cluster.name : "Clúster",
  };
}

export default async function ClusterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cluster = getCluster(id);

  if (!cluster) notFound();

  return <ClusterDetail cluster={cluster} />;
}
