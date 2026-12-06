import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveClusterDetail } from "@/components/live/live-cluster-detail";
import { findLiveCluster, toLiveClusterMeta } from "@/lib/k8s/live";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const cluster = await findLiveCluster(id);
  return {
    title: cluster ? `${cluster.contextName} en vivo` : "Clúster",
    description: cluster
      ? `Nodos, pods, workloads y eventos en vivo de ${cluster.contextName}.`
      : undefined,
  };
}

export default async function LiveClusterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cluster = await findLiveCluster(id);

  // Uploaded/pasted kubeconfigs have no source path, and clusters declared
  // without a context cannot be selected, so neither can be queried live.
  if (!cluster || !cluster.sourcePath || !cluster.hasContext) notFound();

  return (
    <LiveClusterDetail
      id={cluster.id}
      initialCluster={toLiveClusterMeta(cluster)}
    />
  );
}
