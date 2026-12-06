import {
  AppsV1Api,
  CoreV1Api,
  KubeConfig,
  VersionApi,
} from "@kubernetes/client-node";
import type {
  CoreV1Event,
  V1Container,
  V1DaemonSet,
  V1Deployment,
  V1Node,
  V1Pod,
  V1StatefulSet,
} from "@kubernetes/client-node";
import { discoverFromServer } from "@/lib/kubeconfig/discover";
import type {
  DiscoveredCluster,
  DiscoveryResult,
} from "@/lib/kubeconfig/types";
import { toCpuMillicores, toMemoryMiB } from "./quantity";
import type {
  LiveClusterMeta,
  LiveEvent,
  LiveNode,
  LivePod,
  LivePodPhase,
  LiveSnapshot,
  LiveSummary,
  LiveWorkload,
  LiveWorkloadStatus,
} from "./types";

const DISCOVERY_TTL_MS = 5_000;
const SNAPSHOT_TTL_MS = 10_000;
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_PODS = 1_000;
const MAX_WORKLOADS = 500;
const MAX_EVENTS = 250;
const MAX_NAMESPACES = 500;

export class LiveClusterError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "LiveClusterError";
    this.status = status;
    this.code = code;
  }
}

interface DiscoveryCacheEntry {
  expiresAt: number;
  result: DiscoveryResult;
}

interface SnapshotCacheEntry {
  expiresAt: number;
  snapshot: LiveSnapshot;
}

let discoveryCache: DiscoveryCacheEntry | null = null;
const snapshotCache = new Map<string, SnapshotCacheEntry>();
const inFlight = new Map<string, Promise<LiveSnapshot>>();

async function discoverCached(): Promise<DiscoveryResult> {
  const now = Date.now();
  if (discoveryCache && discoveryCache.expiresAt > now) {
    return discoveryCache.result;
  }

  const result = await discoverFromServer();
  discoveryCache = { expiresAt: now + DISCOVERY_TTL_MS, result };
  return result;
}

/**
 * Resolves a cluster id against the server-side kubeconfig discovery. The id
 * must come from `discoverFromServer()`: the browser can never pass a path.
 */
export async function findLiveCluster(
  id: string,
): Promise<DiscoveredCluster | null> {
  if (!id) return null;
  const result = await discoverCached();
  return result.clusters.find((cluster) => cluster.id === id) ?? null;
}

export function toLiveClusterMeta(
  cluster: DiscoveredCluster,
): LiveClusterMeta {
  return {
    id: cluster.id,
    contextName: cluster.contextName,
    clusterName: cluster.clusterName,
    server: cluster.server,
    namespace: cluster.namespace,
    provider: cluster.provider,
    environment: cluster.environment,
    authType: cluster.authType,
    authDetail: cluster.authDetail,
    source: cluster.source,
    insecureSkipTlsVerify: cluster.insecureSkipTlsVerify,
  };
}

/**
 * Loads the exact kubeconfig context that produced the discovered cluster.
 * `sourcePath` comes from discovery, never from the request.
 */
function createKubeConfig(cluster: DiscoveredCluster): KubeConfig {
  if (!cluster.sourcePath || !cluster.hasContext) {
    throw new LiveClusterError(
      "Este clúster no tiene un contexto utilizable o procede de un kubeconfig subido. Guárdalo en el servidor y vuelve a descubrirlo.",
      400,
      "no_source",
    );
  }

  const kubeConfig = new KubeConfig();
  try {
    kubeConfig.loadFromFile(cluster.sourcePath);
  } catch (error) {
    throw new LiveClusterError(
      `No se pudo cargar el kubeconfig: ${describeError(error)}`,
      400,
      "invalid_kubeconfig",
    );
  }

  const contexts = kubeConfig.getContexts();
  const context =
    contexts.find((candidate) => candidate.name === cluster.contextName) ??
    contexts.find((candidate) => candidate.cluster === cluster.clusterName);

  if (!context) {
    throw new LiveClusterError(
      "El contexto del clúster ya no existe en el kubeconfig. Actualiza /connections.",
      400,
      "context_missing",
    );
  }

  kubeConfig.setCurrentContext(context.name);

  const current = kubeConfig.getCurrentCluster();
  if (!current || current.server !== cluster.server) {
    throw new LiveClusterError(
      "El kubeconfig cambió y el contexto ya no apunta al clúster descubierto. Actualiza /connections.",
      409,
      "server_changed",
    );
  }

  return kubeConfig;
}

function withTimeout<T>(
  promise: Promise<T>,
  milliseconds: number,
  label: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new Error(
          `Tiempo de espera agotado (${Math.round(milliseconds / 1000)}s) para ${label}`,
        ),
      );
    }, milliseconds);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function settle<T>(
  label: string,
  operation: () => Promise<T>,
  warnings: string[],
): Promise<T | null> {
  try {
    return await withTimeout(operation(), REQUEST_TIMEOUT_MS, label);
  } catch (error) {
    warnings.push(`${label}: ${describeError(error)}`);
    return null;
  }
}

function statusCodeOf(error: unknown): number | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "number"
  ) {
    return (error as { code: number }).code;
  }
  return undefined;
}

function describeError(error: unknown): string {
  if (error instanceof LiveClusterError) return error.message;

  const status = statusCodeOf(error);
  if (status === 401) return "credenciales rechazadas (401)";
  if (status === 403) return "sin permisos (403 RBAC)";
  if (status === 404) return "recurso no disponible (404)";
  if (status === 429) return "limitado por el API server (429)";

  if (error instanceof Error) {
    const messageLine = error.message
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.startsWith("Message: "));
    const message = (messageLine?.slice(9) || error.message.split("\n")[0] || "")
      .trim();
    if (!message) return "error desconocido";
    return message.length > 180 ? `${message.slice(0, 177)}…` : message;
  }

  return "error desconocido";
}

function toIso(value: Date | string | undefined | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function mapNode(node: V1Node, podCounts: Map<string, number>): LiveNode {
  const name = node.metadata?.name ?? "sin-nombre";
  const labels = node.metadata?.labels ?? {};
  const conditions = node.status?.conditions ?? [];

  const readyCondition = conditions.find(
    (condition) => condition.type === "Ready",
  );
  const ready = readyCondition?.status === "True";

  const pressures = conditions
    .filter(
      (condition) =>
        typeof condition.type === "string" &&
        condition.type !== "Ready" &&
        condition.type.endsWith("Pressure") &&
        condition.status === "True",
    )
    .map((condition) => condition.type as string);

  const roles = Object.keys(labels)
    .filter((label) => label.startsWith("node-role.kubernetes.io/"))
    .map((label) => label.replace("node-role.kubernetes.io/", ""))
    .filter(Boolean);

  const capacity = node.status?.capacity ?? {};
  const podCapacity = Number.parseInt(String(capacity.pods ?? "0"), 10);

  return {
    name,
    status: ready ? "Ready" : "NotReady",
    roles: roles.length > 0 ? roles : ["worker"],
    version: node.status?.nodeInfo?.kubeletVersion ?? "—",
    osImage: node.status?.nodeInfo?.osImage ?? "—",
    architecture: node.status?.nodeInfo?.architecture ?? "—",
    cpuCapacityMillicores: toCpuMillicores(capacity.cpu),
    memoryCapacityMiB: toMemoryMiB(capacity.memory),
    podCapacity: Number.isFinite(podCapacity) ? podCapacity : 0,
    podCount: podCounts.get(name) ?? 0,
    pressures,
    unschedulable: node.spec?.unschedulable === true,
    createdAt: toIso(node.metadata?.creationTimestamp),
  };
}

function uniqueImages(containers: V1Container[] | undefined): string[] {
  const images = new Set<string>();
  for (const container of containers ?? []) {
    if (container.image) images.add(container.image);
  }
  return [...images];
}

function podRequests(pod: V1Pod): {
  cpuMillicores: number;
  memoryMiB: number;
} {
  let cpu = 0;
  let memory = 0;
  for (const container of pod.spec?.containers ?? []) {
    cpu += toCpuMillicores(container.resources?.requests?.cpu);
    memory += toMemoryMiB(container.resources?.requests?.memory);
  }

  // Kubernetes uses max(sum(containers), max(initContainers)) for scheduling.
  let initCpu = 0;
  let initMemory = 0;
  for (const container of pod.spec?.initContainers ?? []) {
    initCpu = Math.max(
      initCpu,
      toCpuMillicores(container.resources?.requests?.cpu),
    );
    initMemory = Math.max(
      initMemory,
      toMemoryMiB(container.resources?.requests?.memory),
    );
  }

  return {
    cpuMillicores: Math.max(cpu, initCpu),
    memoryMiB: Math.max(memory, initMemory),
  };
}

function normalizePhase(phase: string | undefined): LivePodPhase {
  switch (phase) {
    case "Running":
    case "Pending":
    case "Succeeded":
    case "Failed":
      return phase;
    default:
      return "Unknown";
  }
}

function mapPod(pod: V1Pod): LivePod {
  const name = pod.metadata?.name ?? "sin-nombre";
  const namespace = pod.metadata?.namespace ?? "default";
  const phase = normalizePhase(pod.status?.phase);
  const statuses = pod.status?.containerStatuses ?? [];
  const containers = pod.spec?.containers ?? [];

  const readyContainers = statuses.filter((status) => status.ready).length;
  const totalContainers = Math.max(containers.length, statuses.length);
  const restarts = statuses.reduce(
    (sum, status) => sum + (status.restartCount ?? 0),
    0,
  );

  const waitingReason = statuses
    .map((status) => status.state?.waiting?.reason)
    .find((reason): reason is string => Boolean(reason));
  const terminatedReason = statuses
    .map((status) => status.state?.terminated?.reason)
    .find((reason): reason is string => Boolean(reason));

  const owner =
    pod.metadata?.ownerReferences?.find((reference) => reference.controller) ??
    pod.metadata?.ownerReferences?.[0];

  const requests = podRequests(pod);

  return {
    id: pod.metadata?.uid ?? `${namespace}/${name}`,
    name,
    namespace,
    nodeName: pod.spec?.nodeName ?? "",
    phase,
    readyContainers,
    totalContainers,
    restarts,
    reason:
      waitingReason ??
      (phase === "Failed" || phase === "Succeeded"
        ? terminatedReason
        : undefined),
    ownerKind: owner?.kind,
    ownerName: owner?.name,
    images: uniqueImages(containers),
    requestsCpuMillicores: requests.cpuMillicores,
    requestsMemoryMiB: requests.memoryMiB,
    createdAt: toIso(pod.metadata?.creationTimestamp),
  };
}

function workloadStatus(
  desired: number,
  ready: number,
): LiveWorkloadStatus {
  if (desired <= 0) return "Running";
  if (ready >= desired) return "Running";
  if (ready === 0) return "Pending";
  return "Degraded";
}

function mapDeployment(deployment: V1Deployment): LiveWorkload {
  const name = deployment.metadata?.name ?? "sin-nombre";
  const namespace = deployment.metadata?.namespace ?? "default";
  const desired = deployment.spec?.replicas ?? 1;
  const ready = deployment.status?.readyReplicas ?? 0;

  return {
    id: deployment.metadata?.uid ?? `Deployment/${namespace}/${name}`,
    name,
    namespace,
    kind: "Deployment",
    status: workloadStatus(desired, ready),
    desired,
    ready,
    available: deployment.status?.availableReplicas ?? 0,
    updated: deployment.status?.updatedReplicas ?? 0,
    images: uniqueImages(deployment.spec?.template?.spec?.containers),
    createdAt: toIso(deployment.metadata?.creationTimestamp),
  };
}

function mapStatefulSet(statefulSet: V1StatefulSet): LiveWorkload {
  const name = statefulSet.metadata?.name ?? "sin-nombre";
  const namespace = statefulSet.metadata?.namespace ?? "default";
  const desired = statefulSet.spec?.replicas ?? 0;
  const ready = statefulSet.status?.readyReplicas ?? 0;

  return {
    id: statefulSet.metadata?.uid ?? `StatefulSet/${namespace}/${name}`,
    name,
    namespace,
    kind: "StatefulSet",
    status: workloadStatus(desired, ready),
    desired,
    ready,
    available: statefulSet.status?.readyReplicas ?? 0,
    updated: statefulSet.status?.updatedReplicas ?? 0,
    images: uniqueImages(statefulSet.spec?.template?.spec?.containers),
    createdAt: toIso(statefulSet.metadata?.creationTimestamp),
  };
}

function mapDaemonSet(daemonSet: V1DaemonSet): LiveWorkload {
  const name = daemonSet.metadata?.name ?? "sin-nombre";
  const namespace = daemonSet.metadata?.namespace ?? "default";
  const desired = daemonSet.status?.desiredNumberScheduled ?? 0;
  const ready = daemonSet.status?.numberReady ?? 0;

  return {
    id: daemonSet.metadata?.uid ?? `DaemonSet/${namespace}/${name}`,
    name,
    namespace,
    kind: "DaemonSet",
    status: workloadStatus(desired, ready),
    desired,
    ready,
    available: daemonSet.status?.numberAvailable ?? 0,
    updated: daemonSet.status?.updatedNumberScheduled ?? 0,
    images: uniqueImages(daemonSet.spec?.template?.spec?.containers),
    createdAt: toIso(daemonSet.metadata?.creationTimestamp),
  };
}

function mapEvent(event: CoreV1Event): LiveEvent {
  const involved = event.involvedObject;
  const namespace =
    involved?.namespace ?? event.metadata?.namespace ?? "default";
  const name = event.metadata?.name ?? "sin-nombre";
  const lastSeenAt =
    toIso(event.lastTimestamp) ??
    toIso(event.eventTime) ??
    toIso(event.metadata?.creationTimestamp);

  return {
    id: event.metadata?.uid ?? `${namespace}/${name}`,
    type: event.type === "Warning" ? "Warning" : "Normal",
    reason: event.reason ?? "—",
    message: event.message ?? "",
    namespace,
    objectKind: involved?.kind ?? "—",
    objectName: involved?.name ?? "—",
    count: event.count ?? 1,
    lastSeenAt,
  };
}

function sum<T>(items: T[], selector: (item: T) => number): number {
  return items.reduce((total, item) => total + selector(item), 0);
}

function buildSummary(
  nodes: LiveNode[],
  pods: LivePod[],
  workloads: LiveWorkload[],
  events: LiveEvent[],
  namespaceCount: number,
): LiveSummary {
  const schedulablePods = pods.filter(
    (pod) => pod.phase !== "Succeeded" && pod.phase !== "Failed",
  );

  return {
    nodes: nodes.length,
    nodesReady: nodes.filter((node) => node.status === "Ready").length,
    nodesPressured: nodes.filter((node) => node.pressures.length > 0).length,
    pods: pods.length,
    podsRunning: pods.filter((pod) => pod.phase === "Running").length,
    podsPending: pods.filter((pod) => pod.phase === "Pending").length,
    podsFailed: pods.filter((pod) => pod.phase === "Failed").length,
    workloads: workloads.length,
    workloadsDegraded: workloads.filter(
      (workload) => workload.status !== "Running",
    ).length,
    namespaces: namespaceCount,
    eventsWarning: events.filter((event) => event.type === "Warning").length,
    cpuCapacityMillicores: sum(
      nodes,
      (node) => node.cpuCapacityMillicores,
    ),
    cpuRequestedMillicores: sum(
      schedulablePods,
      (pod) => pod.requestsCpuMillicores,
    ),
    memoryCapacityMiB: sum(nodes, (node) => node.memoryCapacityMiB),
    memoryRequestedMiB: sum(
      schedulablePods,
      (pod) => pod.requestsMemoryMiB,
    ),
    podCapacity: sum(nodes, (node) => node.podCapacity),
    podsScheduled: schedulablePods.filter((pod) => pod.nodeName).length,
  };
}

async function createSnapshot(
  cluster: DiscoveredCluster,
): Promise<LiveSnapshot> {
  const startedAt = Date.now();
  const kubeConfig = createKubeConfig(cluster);
  const core = kubeConfig.makeApiClient(CoreV1Api);
  const apps = kubeConfig.makeApiClient(AppsV1Api);
  const version = kubeConfig.makeApiClient(VersionApi);
  const warnings: string[] = [];

  const [
    versionInfo,
    nodesResult,
    podsResult,
    deploymentsResult,
    statefulSetsResult,
    daemonSetsResult,
    eventsResult,
    namespacesResult,
  ] = await Promise.all([
    settle("versión", () => version.getCode(), warnings),
    settle("nodos", () => core.listNode({}), warnings),
    settle(
      "pods",
      () => core.listPodForAllNamespaces({ limit: MAX_PODS }),
      warnings,
    ),
    settle(
      "deployments",
      () => apps.listDeploymentForAllNamespaces({ limit: MAX_WORKLOADS }),
      warnings,
    ),
    settle(
      "statefulsets",
      () => apps.listStatefulSetForAllNamespaces({ limit: MAX_WORKLOADS }),
      warnings,
    ),
    settle(
      "daemonsets",
      () => apps.listDaemonSetForAllNamespaces({ limit: MAX_WORKLOADS }),
      warnings,
    ),
    settle(
      "eventos",
      () => core.listEventForAllNamespaces({ limit: MAX_EVENTS }),
      warnings,
    ),
    settle(
      "namespaces",
      () => core.listNamespace({ limit: MAX_NAMESPACES }),
      warnings,
    ),
  ]);

  const pods = (podsResult?.items ?? []).map(mapPod);

  const podCounts = new Map<string, number>();
  for (const pod of pods) {
    if (!pod.nodeName) continue;
    podCounts.set(pod.nodeName, (podCounts.get(pod.nodeName) ?? 0) + 1);
  }

  const nodes = (nodesResult?.items ?? []).map((node) =>
    mapNode(node, podCounts),
  );

  const workloads: LiveWorkload[] = [
    ...(deploymentsResult?.items ?? []).map(mapDeployment),
    ...(statefulSetsResult?.items ?? []).map(mapStatefulSet),
    ...(daemonSetsResult?.items ?? []).map(mapDaemonSet),
  ].sort(
    (a, b) =>
      a.namespace.localeCompare(b.namespace) ||
      a.name.localeCompare(b.name) ||
      a.kind.localeCompare(b.kind),
  );

  const events = (eventsResult?.items ?? [])
    .map(mapEvent)
    .sort((a, b) =>
      (b.lastSeenAt ?? "").localeCompare(a.lastSeenAt ?? ""),
    );

  const namespaceCount =
    namespacesResult?.items.length ??
    new Set(pods.map((pod) => pod.namespace)).size;

  const allFailed = [
    versionInfo,
    nodesResult,
    podsResult,
    deploymentsResult,
    statefulSetsResult,
    daemonSetsResult,
    eventsResult,
    namespacesResult,
  ].every((result) => result === null);

  if (allFailed) {
    warnings.unshift(
      "No se pudo obtener ningún dato del clúster. Revisa credenciales, conectividad y permisos RBAC del contexto.",
    );
  }

  return {
    cluster: toLiveClusterMeta(cluster),
    version: versionInfo?.gitVersion ?? null,
    fetchedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    cached: false,
    partial: warnings.length > 0,
    warnings,
    errors: [],
    nodes,
    pods,
    workloads,
    events,
    summary: buildSummary(nodes, pods, workloads, events, namespaceCount),
  };
}

/**
 * Returns a live snapshot for a discovered cluster. Successful results are
 * cached for a few seconds and concurrent requests share one in-flight
 * snapshot. `refresh: true` bypasses the cache (manual refresh).
 */
export async function getLiveSnapshot(
  id: string,
  options: { refresh?: boolean } = {},
): Promise<LiveSnapshot> {
  const cluster = await findLiveCluster(id);

  if (!cluster) {
    throw new LiveClusterError(
      "No se encontró el clúster solicitado. Actualiza /connections y vuelve a intentarlo.",
      404,
      "not_found",
    );
  }

  if (!cluster.sourcePath || !cluster.hasContext) {
    throw new LiveClusterError(
      "Este clúster no tiene un contexto utilizable o procede de un kubeconfig subido. Guárdalo en el servidor y vuelve a descubrirlo.",
      400,
      "no_source",
    );
  }

  if (!options.refresh) {
    const cached = snapshotCache.get(cluster.id);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.snapshot, cached: true };
    }
  }

  const pending = inFlight.get(cluster.id);
  if (pending) return pending;

  const task = createSnapshot(cluster);
  inFlight.set(cluster.id, task);

  try {
    const snapshot = await task;
    snapshotCache.set(cluster.id, {
      expiresAt: Date.now() + SNAPSHOT_TTL_MS,
      snapshot,
    });
    return snapshot;
  } finally {
    inFlight.delete(cluster.id);
  }
}
