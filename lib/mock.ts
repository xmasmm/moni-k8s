import type {
  Alert,
  Cluster,
  ClusterEvent,
  NodeInfo,
  Workload,
} from "./types";

/* ------------------------------------------------------------------ */
/*  Deterministic helpers — the demo stays stable between SSR/CSR      */
/* ------------------------------------------------------------------ */

function noise(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function clamp(value: number, min = 3, max = 97) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function buildSeries(base: number, seed: number, points = 48, spread = 9) {
  const raw = Array.from({ length: points }, (_, i) => {
    const wave =
      Math.sin((i + seed) / 5.1) * (spread * 0.55) +
      Math.sin((i + seed) / 13.7) * (spread * 0.35) +
      Math.sin((i + seed) / 2.3) * (spread * 0.12);
    const jitter = (noise(seed * 31 + i * 7) - 0.5) * spread * 0.5;
    return clamp(base + wave + jitter);
  });

  const offset = base - raw[raw.length - 1];
  return raw.map((value, i) => {
    const t = i / (points - 1);
    return round(clamp(value + offset * t ** 2), 1);
  });
}

function buildNodes(
  clusterName: string,
  location: string,
  count: number,
  baseCpu: number,
  baseMemory: number,
  totalPods: number,
  seed: number,
  version: string,
  pressureIndex?: number,
): NodeInfo[] {
  return Array.from({ length: count }, (_, i) => {
    const isPressure = pressureIndex === i;
    const role: NodeInfo["role"] = i < Math.min(3, count) ? "system" : "user";
    const cpu = isPressure
      ? 94
      : round(clamp(baseCpu + (noise(seed + i * 3) - 0.5) * 26, 6, 93));
    const memory = isPressure
      ? 96
      : round(clamp(baseMemory + (noise(seed + i * 5 + 2) - 0.5) * 22, 8, 92));
    const pods = Math.round(
      (totalPods / count) * (0.72 + noise(seed + i * 11) * 0.6),
    );

    return {
      name: `${clusterName}-np-${role === "system" ? "sys" : "app"}-${2000 + i}`,
      role,
      status: "Ready",
      cpu,
      memory,
      pods: Math.min(pods, role === "system" ? 30 : 110),
      capacityPods: role === "system" ? 30 : 110,
      zone: `${location}-${(i % 3) + 1}`,
      version,
      uptime: `${8 + Math.round(noise(seed + i) * 39)}d ${Math.round(noise(seed + i * 2) * 23)}h`,
      pressure: isPressure,
    };
  });
}

let workloadSeq = 0;
function workload(
  clusterId: string,
  name: string,
  kind: Workload["kind"],
  namespace: string,
  status: Workload["status"],
  ready: string,
  restarts: number,
  cpu: number,
  memory: number,
  age: string,
  image: string,
): Workload {
  workloadSeq += 1;
  return {
    id: `${clusterId}-${namespace}-${name}-${workloadSeq}`,
    name,
    kind,
    namespace,
    clusterId,
    status,
    ready,
    restarts,
    cpu,
    memory,
    age,
    image,
  };
}

function event(
  clusterId: string,
  type: ClusterEvent["type"],
  reason: string,
  message: string,
  object: string,
  age: string,
  seq: number,
): ClusterEvent {
  return {
    id: `${clusterId}-event-${seq}`,
    type,
    reason,
    message,
    object,
    age,
    clusterId,
  };
}

/* ------------------------------------------------------------------ */
/*  Clusters                                                           */
/* ------------------------------------------------------------------ */

const prodWorkloads: Workload[] = [
  workload("aks-prod-westeurope", "checkout-api", "Deployment", "payments", "Running", "6/6", 0, 780, 1420, "14d", "ghcr.io/acme/checkout-api:2.14.3"),
  workload("aks-prod-westeurope", "api-gateway", "Deployment", "ingress", "Running", "4/4", 1, 340, 620, "21d", "ghcr.io/acme/api-gateway:1.9.0"),
  workload("aks-prod-westeurope", "worker-queue", "Deployment", "jobs", "Running", "8/8", 0, 1240, 1960, "9d", "ghcr.io/acme/worker-queue:2.14.3"),
  workload("aks-prod-westeurope", "postgres-primary", "StatefulSet", "data", "Running", "3/3", 0, 520, 3810, "47d", "postgres:16.4"),
  workload("aks-prod-westeurope", "redis-cache", "StatefulSet", "data", "Running", "3/3", 0, 180, 940, "47d", "redis:7.4-alpine"),
  workload("aks-prod-westeurope", "prometheus", "StatefulSet", "observability", "Running", "2/2", 0, 290, 2200, "32d", "prom/prometheus:v3.0.1"),
  workload("aks-prod-westeurope", "grafana", "Deployment", "observability", "Running", "2/2", 0, 90, 410, "32d", "grafana/grafana:11.4.0"),
  workload("aks-prod-westeurope", "ingress-nginx", "DaemonSet", "ingress", "Running", "12/12", 0, 210, 780, "47d", "registry.k8s.io/ingress-nginx/controller:v1.12.0"),
  workload("aks-prod-westeurope", "cert-manager", "Deployment", "security", "Running", "2/2", 0, 40, 180, "47d", "quay.io/jetstack/cert-manager-controller:v1.17.1"),
  workload("aks-prod-westeurope", "nightly-backup", "CronJob", "ops", "Completed", "—", 0, 0, 0, "6h", "ghcr.io/acme/backup:1.4.0"),
];

const stagingWorkloads: Workload[] = [
  workload("aks-staging-westeurope", "checkout-api", "Deployment", "payments", "Running", "4/4", 0, 310, 680, "8d", "ghcr.io/acme/checkout-api:2.15.0-rc.2"),
  workload("aks-staging-westeurope", "api-gateway", "Deployment", "ingress", "CrashLoopBackOff", "1/3", 42, 60, 140, "2d", "ghcr.io/acme/api-gateway:1.10.0-rc.1"),
  workload("aks-staging-westeurope", "payment-worker", "Deployment", "jobs", "Pending", "0/2", 0, 0, 0, "4h", "ghcr.io/acme/payment-worker:2.15.0-rc.2"),
  workload("aks-staging-westeurope", "frontend", "Deployment", "storefront", "Running", "3/3", 0, 120, 360, "8d", "ghcr.io/acme/frontend:5.9.0-rc.1"),
  workload("aks-staging-westeurope", "postgres-primary", "StatefulSet", "data", "Running", "1/1", 0, 140, 1120, "23d", "postgres:16.4"),
  workload("aks-staging-westeurope", "redis-cache", "StatefulSet", "data", "Running", "1/1", 0, 40, 220, "23d", "redis:7.4-alpine"),
  workload("aks-staging-westeurope", "load-generator", "Deployment", "qa", "Running", "2/2", 0, 240, 310, "1d", "grafana/k6:0.56.0"),
  workload("aks-staging-westeurope", "prometheus", "StatefulSet", "observability", "Running", "1/1", 0, 110, 890, "23d", "prom/prometheus:v3.0.1"),
];

const devWorkloads: Workload[] = [
  workload("aks-dev-northeurope", "api-gateway", "Deployment", "ingress", "Running", "2/2", 2, 90, 240, "5d", "ghcr.io/acme/api-gateway:1.10.0-rc.3"),
  workload("aks-dev-northeurope", "checkout-api", "Deployment", "payments", "CrashLoopBackOff", "1/2", 17, 70, 180, "3d", "ghcr.io/acme/checkout-api:2.15.0-rc.3"),
  workload("aks-dev-northeurope", "ml-inference", "Deployment", "ml", "ImagePullBackOff", "0/1", 0, 0, 0, "6h", "ghcr.io/acme/ml-inference:0.7.1"),
  workload("aks-dev-northeurope", "feature-store", "Deployment", "ml", "Pending", "0/1", 0, 0, 0, "3h", "ghcr.io/acme/feature-store:0.3.0"),
  workload("aks-dev-northeurope", "frontend", "Deployment", "storefront", "Running", "1/1", 0, 50, 190, "5d", "ghcr.io/acme/frontend:5.9.0-rc.3"),
  workload("aks-dev-northeurope", "mysql", "StatefulSet", "data", "Running", "1/1", 0, 190, 1400, "11d", "mysql:8.4"),
  workload("aks-dev-northeurope", "redis-cache", "StatefulSet", "data", "Running", "1/1", 0, 30, 160, "11d", "redis:7.4-alpine"),
  workload("aks-dev-northeurope", "notebook-runner", "Job", "ml", "Running", "1/1", 0, 620, 2600, "2h", "ghcr.io/acme/notebook-runner:0.9.2"),
];

const sandboxWorkloads: Workload[] = [
  workload("aks-sandbox-francecentral", "demo-app", "Deployment", "sandbox", "Running", "2/2", 0, 40, 120, "4d", "ghcr.io/acme/demo-app:1.0.0"),
  workload("aks-sandbox-francecentral", "docs-portal", "Deployment", "sandbox", "Running", "1/1", 0, 20, 90, "4d", "ghcr.io/acme/docs:3.2.0"),
  workload("aks-sandbox-francecentral", "redis-cache", "StatefulSet", "data", "Running", "1/1", 0, 15, 80, "15d", "redis:7.4-alpine"),
  workload("aks-sandbox-francecentral", "postgres", "StatefulSet", "data", "Running", "1/1", 0, 30, 210, "15d", "postgres:16.4"),
  workload("aks-sandbox-francecentral", "k6-smoke-test", "Job", "qa", "Completed", "—", 0, 0, 0, "2d", "grafana/k6:0.56.0"),
  workload("aks-sandbox-francecentral", "ingress-nginx", "DaemonSet", "ingress", "Running", "4/4", 0, 30, 160, "15d", "registry.k8s.io/ingress-nginx/controller:v1.12.0"),
];

const prodAlerts: Alert[] = [
  {
    id: "alert-prod-cert",
    title: "Certificado TLS a 7 días de expirar",
    description:
      "El certificado wildcard de *.acme.io no se ha renovado automáticamente. cert-manager reporta un fallo de validación DNS-01.",
    severity: "warning",
    status: "open",
    resource: "Certificate/ingress-tls",
    clusterId: "aks-prod-westeurope",
    age: "hace 3 h",
  },
  {
    id: "alert-prod-restarts",
    title: "Reinicios elevados en checkout-api",
    description:
      "La réplica checkout-api-7c9f8b6d5-x2k4m acumula 5 reinicios en la última hora. El resto de réplicas permanece estable.",
    severity: "warning",
    status: "acknowledged",
    resource: "Deployment/checkout-api",
    clusterId: "aks-prod-westeurope",
    age: "hace 34 min",
  },
  {
    id: "alert-prod-rollout",
    title: "Rollout de checkout-api completado",
    description:
      "El despliegue de la versión 2.14.3 ha terminado correctamente: 6/6 réplicas disponibles.",
    severity: "info",
    status: "resolved",
    resource: "Deployment/checkout-api",
    clusterId: "aks-prod-westeurope",
    age: "hace 2 h",
  },
];

const stagingAlerts: Alert[] = [
  {
    id: "alert-stg-crash",
    title: "CrashLoopBackOff en api-gateway",
    description:
      "El contenedor api-gateway reinicia cada 45 segundos. Los logs muestran un fallo al resolver la variable SALESFORCE_TOKEN.",
    severity: "critical",
    status: "open",
    resource: "Deployment/api-gateway",
    clusterId: "aks-staging-westeurope",
    age: "hace 2 h",
  },
  {
    id: "alert-stg-p99",
    title: "Latencia p99 por encima de 2 s",
    description:
      "La ruta /v1/checkout acumula una latencia p99 de 2,4 s durante los últimos 30 minutos.",
    severity: "warning",
    status: "acknowledged",
    resource: "Service/checkout-api",
    clusterId: "aks-staging-westeurope",
    age: "hace 5 h",
  },
  {
    id: "alert-stg-disk",
    title: "Disco efímero al 85%",
    description:
      "El nodo aks-staging-westeurope-np-app-2004 ha superado el umbral de disco. Se liberaron 12 GiB automáticamente.",
    severity: "warning",
    status: "resolved",
    resource: "Node/app-2004",
    clusterId: "aks-staging-westeurope",
    age: "hace 11 h",
  },
];

const devAlerts: Alert[] = [
  {
    id: "alert-dev-memory",
    title: "Presión de memoria en un nodo",
    description:
      "El nodo app-2002 mantiene MemoryPressure al 96%. El kubelet está desalojando pods de menor prioridad.",
    severity: "critical",
    status: "open",
    resource: "Node/aks-dev-northeurope-np-app-2002",
    clusterId: "aks-dev-northeurope",
    age: "hace 18 min",
  },
  {
    id: "alert-dev-pending",
    title: "3 pods pendientes de scheduling",
    description:
      "Los pods payment-worker y feature-store no encuentran nodo con memoria suficiente. El pool user está al 92% de asignación.",
    severity: "warning",
    status: "open",
    resource: "Namespace/jobs",
    clusterId: "aks-dev-northeurope",
    age: "hace 41 min",
  },
  {
    id: "alert-dev-cpu",
    title: "Uso de CPU por encima del 80%",
    description:
      "La media del clúster se mantiene en 79% durante 15 minutos. notebook-runner consume 620m en el namespace ml.",
    severity: "warning",
    status: "open",
    resource: "Cluster/aks-dev-northeurope",
    clusterId: "aks-dev-northeurope",
    age: "hace 12 min",
  },
  {
    id: "alert-dev-image",
    title: "ImagePullBackOff en ml-inference",
    description:
      "No se puede descargar ghcr.io/acme/ml-inference:0.7.1. El pull secret del namespace ml no tiene permisos sobre el registro.",
    severity: "warning",
    status: "acknowledged",
    resource: "Deployment/ml-inference",
    clusterId: "aks-dev-northeurope",
    age: "hace 6 h",
  },
  {
    id: "alert-dev-oom",
    title: "OOMKilled en checkout-api",
    description:
      "Un contenedor superó su límite de 256 MiB y fue reiniciado por el kubelet. Se amplió el límite a 384 MiB.",
    severity: "info",
    status: "resolved",
    resource: "Pod/checkout-api-5d7f9",
    clusterId: "aks-dev-northeurope",
    age: "hace 9 h",
  },
];

const sandboxAlerts: Alert[] = [
  {
    id: "alert-sbx-cert",
    title: "Certificado renovado correctamente",
    description: "Let’s Encrypt renovó el certificado de docs.sandbox.acme.io.",
    severity: "info",
    status: "resolved",
    resource: "Certificate/docs-tls",
    clusterId: "aks-sandbox-francecentral",
    age: "hace 1 d",
  },
];

const clusterSeeds = {
  prod: 11,
  staging: 29,
  dev: 47,
  sandbox: 73,
};

export const clusters: Cluster[] = [
  {
    id: "aks-prod-westeurope",
    name: "aks-prod-westeurope",
    provider: "AKS",
    region: "West Europe",
    location: "westeurope",
    version: "1.30.8",
    environment: "Producción",
    status: "healthy",
    health: 99.98,
    nodes: 12,
    pods: 486,
    namespaces: 24,
    cpu: 62,
    memory: 71,
    uptime: "47d 08h",
    costPerDay: 418,
    series: {
      cpu: buildSeries(62, clusterSeeds.prod, 48, 9),
      memory: buildSeries(71, clusterSeeds.prod + 4, 48, 6),
      network: buildSeries(44, clusterSeeds.prod + 9, 48, 14),
    },
    workloads: prodWorkloads,
    nodeList: buildNodes("aks-prod-westeurope", "westeurope", 12, 62, 71, 486, 17, "1.30.8"),
    events: [
      event("aks-prod-westeurope", "Normal", "ScalingReplicaSet", "Scaled up replica set checkout-api-7d9f8 to 6 from 4", "Deployment/checkout-api", "hace 8 min", 1),
      event("aks-prod-westeurope", "Warning", "Unhealthy", "Readiness probe failed: HTTP probe failed with statuscode: 503", "Pod/api-gateway-5f8c9d", "hace 22 min", 2),
      event("aks-prod-westeurope", "Normal", "Pulled", "Container image already present on machine", "Pod/worker-queue-6b7d4", "hace 41 min", 3),
      event("aks-prod-westeurope", "Normal", "Scheduled", "Successfully assigned payments/worker-queue-6b7d4 to node app-2005", "Pod/worker-queue-6b7d4", "hace 1 h", 4),
      event("aks-prod-westeurope", "Normal", "Completed", "Job nightly-backup completed successfully", "CronJob/nightly-backup", "hace 6 h", 5),
    ],
    alerts: prodAlerts,
  },
  {
    id: "aks-staging-westeurope",
    name: "aks-staging-westeurope",
    provider: "AKS",
    region: "West Europe",
    location: "westeurope",
    version: "1.30.8",
    environment: "Staging",
    status: "warning",
    health: 96.41,
    nodes: 6,
    pods: 218,
    namespaces: 18,
    cpu: 44,
    memory: 57,
    uptime: "21d 14h",
    costPerDay: 174,
    series: {
      cpu: buildSeries(44, clusterSeeds.staging, 48, 11),
      memory: buildSeries(57, clusterSeeds.staging + 5, 48, 8),
      network: buildSeries(36, clusterSeeds.staging + 10, 48, 18),
    },
    workloads: stagingWorkloads,
    nodeList: buildNodes("aks-staging-westeurope", "westeurope", 6, 44, 57, 218, 23, "1.30.8"),
    events: [
      event("aks-staging-westeurope", "Warning", "BackOff", "Back-off restarting failed container api-gateway in pod api-gateway-7c6d9-xt2nq", "Pod/api-gateway-7c6d9-xt2nq", "hace 6 min", 1),
      event("aks-staging-westeurope", "Warning", "FailedScheduling", "0/6 nodes are available: 3 Insufficient memory", "Pod/payment-worker-5b8f7", "hace 19 min", 2),
      event("aks-staging-westeurope", "Normal", "SuccessfulCreate", "Created pod: frontend-6c7d8-9xk2p", "ReplicaSet/frontend-6c7d8", "hace 33 min", 3),
      event("aks-staging-westeurope", "Normal", "ScalingReplicaSet", "Scaled down replica set load-generator-5f7d9 to 2 from 4", "Deployment/load-generator", "hace 1 h", 4),
    ],
    alerts: stagingAlerts,
  },
  {
    id: "aks-dev-northeurope",
    name: "aks-dev-northeurope",
    provider: "AKS",
    region: "North Europe",
    location: "northeurope",
    version: "1.30.9",
    environment: "Desarrollo",
    status: "critical",
    health: 84.22,
    nodes: 4,
    pods: 112,
    namespaces: 11,
    cpu: 79,
    memory: 83,
    uptime: "11d 03h",
    costPerDay: 96,
    series: {
      cpu: buildSeries(79, clusterSeeds.dev, 48, 12),
      memory: buildSeries(83, clusterSeeds.dev + 6, 48, 9),
      network: buildSeries(52, clusterSeeds.dev + 12, 48, 20),
    },
    workloads: devWorkloads,
    nodeList: buildNodes("aks-dev-northeurope", "northeurope", 4, 79, 83, 112, 31, "1.30.9", 2),
    events: [
      event("aks-dev-northeurope", "Warning", "Evicted", "The node was low on resource: memory. Pod notebook-runner was evicted", "Pod/notebook-runner-8c7f5", "hace 11 min", 1),
      event("aks-dev-northeurope", "Warning", "Failed", "Failed to pull image \"ghcr.io/acme/ml-inference:0.7.1\": unauthorized", "Pod/ml-inference-6d8f7-q2x9k", "hace 27 min", 2),
      event("aks-dev-northeurope", "Warning", "BackOff", "Back-off restarting failed container checkout-api", "Pod/checkout-api-5d7f9", "hace 39 min", 3),
      event("aks-dev-northeurope", "Normal", "Started", "Started container mysql", "Pod/mysql-0", "hace 2 h", 4),
    ],
    alerts: devAlerts,
  },
  {
    id: "aks-sandbox-francecentral",
    name: "aks-sandbox-francecentral",
    provider: "AKS",
    region: "France Central",
    location: "francecentral",
    version: "1.30.7",
    environment: "Sandbox",
    status: "healthy",
    health: 99.97,
    nodes: 4,
    pods: 97,
    namespaces: 9,
    cpu: 28,
    memory: 36,
    uptime: "15d 19h",
    costPerDay: 51,
    series: {
      cpu: buildSeries(28, clusterSeeds.sandbox, 48, 8),
      memory: buildSeries(36, clusterSeeds.sandbox + 7, 48, 5),
      network: buildSeries(18, clusterSeeds.sandbox + 14, 48, 12),
    },
    workloads: sandboxWorkloads,
    nodeList: buildNodes("aks-sandbox-francecentral", "francecentral", 4, 28, 36, 97, 41, "1.30.7"),
    events: [
      event("aks-sandbox-francecentral", "Normal", "Pulled", "Successfully pulled image demo-app:1.0.0 in 3.2s", "Pod/demo-app-6f8d7", "hace 1 h", 1),
      event("aks-sandbox-francecentral", "Normal", "Completed", "Job k6-smoke-test completed: 128 checks passed", "Job/k6-smoke-test", "hace 2 d", 2),
      event("aks-sandbox-francecentral", "Normal", "Renewed", "Certificate docs-tls renewed by cert-manager", "Certificate/docs-tls", "hace 1 d", 3),
    ],
    alerts: sandboxAlerts,
  },
];

/* ------------------------------------------------------------------ */
/*  Derived fleet data                                                 */
/* ------------------------------------------------------------------ */

export const allWorkloads: Workload[] = clusters.flatMap((c) => c.workloads);

export const allAlerts: Alert[] = clusters.flatMap((c) => c.alerts);

export const activeAlerts = allAlerts.filter(
  (a) => a.status === "open" || a.status === "acknowledged",
);

export const totalNodes = clusters.reduce((sum, c) => sum + c.nodes, 0);

export const totalPods = clusters.reduce((sum, c) => sum + c.pods, 0);

export const totalNamespaces = clusters.reduce((sum, c) => sum + c.namespaces, 0);

export const runningPods =
  clusters.reduce((sum, c) => sum + c.pods, 0) -
  allWorkloads
    .filter((w) => w.status !== "Running" && w.status !== "Completed")
    .reduce((sum, w) => sum + Math.max(1, Number(w.ready.split("/")[1] || 1)), 0);

function weightedAverage(pick: (c: Cluster) => number) {
  const weight = clusters.reduce((sum, c) => sum + c.nodes, 0);
  return round(
    clusters.reduce((sum, c) => sum + pick(c) * c.nodes, 0) / weight,
    1,
  );
}

export const fleetCpu = weightedAverage((c) => c.cpu);
export const fleetMemory = weightedAverage((c) => c.memory);
export const fleetCostPerDay = clusters.reduce(
  (sum, c) => sum + c.costPerDay,
  0,
);

function aggregateSeries(key: "cpu" | "memory" | "network") {
  const points = clusters[0].series[key].length;
  return Array.from({ length: points }, (_, i) =>
    round(
      clusters.reduce((sum, c) => sum + c.series[key][i] * c.nodes, 0) /
        totalNodes,
      1,
    ),
  );
}

export const fleetSeries = {
  cpu: aggregateSeries("cpu"),
  memory: aggregateSeries("memory"),
  network: aggregateSeries("network"),
};

export const fleetStats = {
  clusters: clusters.length,
  nodes: totalNodes,
  pods: totalPods,
  runningPods,
  namespaces: totalNamespaces,
  cpu: fleetCpu,
  memory: fleetMemory,
  activeAlerts: activeAlerts.length,
  criticalAlerts: activeAlerts.filter((a) => a.severity === "critical").length,
  warningClusters: clusters.filter((c) => c.status !== "healthy").length,
  monthlyCost: fleetCostPerDay * 30,
};

export const recentEvents: ClusterEvent[] = [
  clusters[2].events[0],
  clusters[2].events[1],
  clusters[1].events[0],
  clusters[0].events[1],
  clusters[0].events[0],
  clusters[1].events[1],
];

export function getCluster(id: string) {
  return clusters.find((cluster) => cluster.id === id);
}

export function getClusterName(id: string) {
  return getCluster(id)?.name ?? id;
}

export function getClusterShortName(id: string) {
  const cluster = getCluster(id);
  if (!cluster) return id;
  return cluster.name.replace(/^aks-/, "");
}

export const topWorkloads = [...allWorkloads]
  .filter((w) => w.status !== "Completed")
  .sort((a, b) => b.cpu - a.cpu)
  .slice(0, 6);
