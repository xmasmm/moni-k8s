import type { Metadata } from "next";
import { ConnectionsView } from "@/components/connections/connections-view";
import {
  discoverFromServer,
  toPublicDiscovery,
} from "@/lib/kubeconfig/discover";

export const metadata: Metadata = {
  title: "Conexiones",
  description:
    "Descubre los clústeres de Kubernetes definidos en tus kubeconfig sin exponer credenciales.",
};

export const dynamic = "force-dynamic";

export default async function ConnectionsPage() {
  const initial = toPublicDiscovery(await discoverFromServer());
  return <ConnectionsView initial={initial} />;
}
