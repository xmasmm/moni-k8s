export type LiveNodeStatus = "Ready" | "NotReady";

export type LiveWorkloadKind = "Deployment" | "StatefulSet" | "DaemonSet";

export type LiveWorkloadStatus = "Running" | "Degraded" | "Pending";

export type LivePodPhase =
  | "Running"
  | "Pending"
  | "Succeeded"
  | "Failed"
  | "Unknown";

/**
 * Metadata safe to send to the browser. It deliberately excludes
 * `sourcePath`: the absolute kubeconfig path stays on the server.
 */
export interface LiveClusterMeta {
  id: string;
  contextName: string;
  clusterName: string;
  server: string;
  namespace: string;
  provider: string;
  environment: string;
  authType: string;
  authDetail?: string;
  source: string;
  insecureSkipTlsVerify: boolean;
}

export interface LiveNode {
  name: string;
  status: LiveNodeStatus;
  roles: string[];
  version: string;
  osImage: string;
  architecture: string;
  cpuCapacityMillicores: number;
  memoryCapacityMiB: number;
  podCapacity: number;
  podCount: number;
  pressures: string[];
  unschedulable: boolean;
  createdAt: string | null;
}

export interface LivePod {
  id: string;
  name: string;
  namespace: string;
  nodeName: string;
  phase: LivePodPhase;
  readyContainers: number;
  totalContainers: number;
  restarts: number;
  reason?: string;
  ownerKind?: string;
  ownerName?: string;
  images: string[];
  requestsCpuMillicores: number;
  requestsMemoryMiB: number;
  createdAt: string | null;
}

export interface LiveWorkload {
  id: string;
  name: string;
  namespace: string;
  kind: LiveWorkloadKind;
  status: LiveWorkloadStatus;
  desired: number;
  ready: number;
  available: number;
  updated: number;
  images: string[];
  createdAt: string | null;
}

export interface LiveEvent {
  id: string;
  type: "Normal" | "Warning";
  reason: string;
  message: string;
  namespace: string;
  objectKind: string;
  objectName: string;
  count: number;
  lastSeenAt: string | null;
}

export interface LiveSummary {
  nodes: number;
  nodesReady: number;
  nodesPressured: number;
  pods: number;
  podsRunning: number;
  podsPending: number;
  podsFailed: number;
  workloads: number;
  workloadsDegraded: number;
  namespaces: number;
  eventsWarning: number;
  cpuCapacityMillicores: number;
  cpuRequestedMillicores: number;
  memoryCapacityMiB: number;
  memoryRequestedMiB: number;
  podCapacity: number;
  podsScheduled: number;
}

export interface LiveSnapshot {
  cluster: LiveClusterMeta;
  version: string | null;
  fetchedAt: string;
  durationMs: number;
  cached: boolean;
  partial: boolean;
  warnings: string[];
  errors: string[];
  nodes: LiveNode[];
  pods: LivePod[];
  workloads: LiveWorkload[];
  events: LiveEvent[];
  summary: LiveSummary;
}
