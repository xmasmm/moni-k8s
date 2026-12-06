import { allAlerts, allWorkloads, clusters, fleetStats, getCluster } from "@/lib/mock";
import type { NodeInfo, Workload } from "@/lib/types";

export interface SnapshotWorkload {
  name: string;
  kind: string;
  namespace: string;
  cluster: string;
  status: string;
  ready: string;
  restarts: number;
  cpu: number;
  memory: number;
}

export interface SnapshotAlert {
  severity: string;
  status: string;
  title: string;
  resource: string;
  cluster: string;
  age: string;
}

export interface SnapshotNode {
  name: string;
  cluster: string;
  status: string;
  cpu: number;
  memory: number;
  pods: number;
  pressure: boolean;
}

export interface SnapshotNamespace {
  namespace: string;
  cpu: number;
  memory: number;
}

export interface HermesSnapshot {
  scope: string;
  generatedFor: string;
  fleet: {
    clusters: Array<{
      name: string;
      environment: string;
      status: string;
      health: number;
      nodes: number;
      pods: number;
      cpu: number;
      memory: number;
      costPerDay: number;
    }>;
    nodes: number;
    pods: number;
    namespaces: number;
    cpu: number;
    memory: number;
    activeAlerts: SnapshotAlert[];
    problematicWorkloads: SnapshotWorkload[];
    hotWorkloads: SnapshotWorkload[];
    pressuredNodes: SnapshotNode[];
    topNamespaces: SnapshotNamespace[];
    monthlyCost: number;
  };
  cluster: {
    name: string;
    environment: string;
    status: string;
    health: number;
    nodes: number;
    pods: number;
    namespaces: number;
    cpu: number;
    memory: number;
    uptime: string;
    costPerDay: number;
    workloads: SnapshotWorkload[];
    nodesDetail: SnapshotNode[];
    alerts: SnapshotAlert[];
    topNamespaces: SnapshotNamespace[];
  } | null;
}

function toWorkload(workload: Workload): SnapshotWorkload {
  return {
    name: workload.name,
    kind: workload.kind,
    namespace: workload.namespace,
    cluster: workload.clusterId,
    status: workload.status,
    ready: workload.ready,
    restarts: workload.restarts,
    cpu: workload.cpu,
    memory: workload.memory,
  };
}

function toAlert(alert: (typeof allAlerts)[number]): SnapshotAlert {
  return {
    severity: alert.severity,
    status: alert.status,
    title: alert.title,
    resource: alert.resource,
    cluster: alert.clusterId,
    age: alert.age,
  };
}

function toNode(node: NodeInfo, clusterId: string): SnapshotNode {
  return {
    name: node.name,
    cluster: clusterId,
    status: node.status,
    cpu: node.cpu,
    memory: node.memory,
    pods: node.pods,
    pressure: Boolean(node.pressure),
  };
}

function topNamespaces(workloads: Workload[]): SnapshotNamespace[] {
  const grouped = new Map<string, SnapshotNamespace>();
  for (const workload of workloads) {
    if (workload.status === "Completed") continue;
    const current = grouped.get(workload.namespace) ?? {
      namespace: workload.namespace,
      cpu: 0,
      memory: 0,
    };
    current.cpu += workload.cpu;
    current.memory += workload.memory;
    grouped.set(workload.namespace, current);
  }
  return [...grouped.values()]
    .sort((a, b) => b.memory + b.cpu - (a.memory + a.cpu))
    .slice(0, 8);
}

export function buildSnapshot(clusterId = "fleet"): HermesSnapshot {
  const cluster = getCluster(clusterId);
  const active = allAlerts.filter(
    (alert) => alert.status === "open" || alert.status === "acknowledged",
  );

  return {
    scope: cluster ? cluster.id : "fleet",
    generatedFor: cluster ? cluster.name : "Flota completa",
    fleet: {
      clusters: clusters.map((item) => ({
        name: item.name,
        environment: item.environment,
        status: item.status,
        health: item.health,
        nodes: item.nodes,
        pods: item.pods,
        cpu: item.cpu,
        memory: item.memory,
        costPerDay: item.costPerDay,
      })),
      nodes: fleetStats.nodes,
      pods: fleetStats.pods,
      namespaces: fleetStats.namespaces,
      cpu: fleetStats.cpu,
      memory: fleetStats.memory,
      activeAlerts: active.map(toAlert),
      problematicWorkloads: allWorkloads
        .filter(
          (workload) =>
            workload.status !== "Running" && workload.status !== "Completed",
        )
        .map(toWorkload),
      hotWorkloads: [...allWorkloads]
        .filter((workload) => workload.status !== "Completed")
        .sort((a, b) => b.cpu + b.memory / 4 - (a.cpu + a.memory / 4))
        .slice(0, 8)
        .map(toWorkload),
      pressuredNodes: clusters
        .flatMap((item) =>
          item.nodeList
            .filter((node) => node.pressure || node.memory >= 88 || node.cpu >= 90)
            .map((node) => toNode(node, item.name)),
        )
        .slice(0, 8),
      topNamespaces: topNamespaces(allWorkloads),
      monthlyCost: fleetStats.monthlyCost,
    },
    cluster: cluster
      ? {
          name: cluster.name,
          environment: cluster.environment,
          status: cluster.status,
          health: cluster.health,
          nodes: cluster.nodes,
          pods: cluster.pods,
          namespaces: cluster.namespaces,
          cpu: cluster.cpu,
          memory: cluster.memory,
          uptime: cluster.uptime,
          costPerDay: cluster.costPerDay,
          workloads: cluster.workloads.map(toWorkload),
          nodesDetail: cluster.nodeList.map((node) => toNode(node, cluster.name)),
          alerts: cluster.alerts
            .filter(
              (alert) =>
                alert.status === "open" || alert.status === "acknowledged",
            )
            .map(toAlert),
          topNamespaces: topNamespaces(cluster.workloads),
        }
      : null,
  };
}

export function buildSystemPrompt(snapshot: HermesSnapshot) {
  return [
    "Eres Hermes, un copiloto SRE experto en Kubernetes y Azure AKS integrado en KubePulse.",
    "Respondes en español, de forma concisa, técnica y accionable. Usa markdown con listas y bloques de código.",
    "Basa tus respuestas únicamente en el contexto de la flota que se incluye a continuación.",
    "Cuando propongas comandos kubectl, hazlos seguros y de solo lectura salvo que se pida explícitamente un cambio.",
    "No inventes métricas. Si falta información, dilo y sugiere qué consultar.",
    "Puedes usar encabezados ###, negritas, listas y bloques de código con ```.",
    "",
    "CONTEXTO DE LA FLOTA (JSON):",
    JSON.stringify(snapshot, null, 2),
  ].join("\n");
}
