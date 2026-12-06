export type ClusterStatus = "healthy" | "warning" | "critical";

export type WorkloadKind =
  | "Deployment"
  | "StatefulSet"
  | "DaemonSet"
  | "CronJob"
  | "Job";

export type WorkloadStatus =
  | "Running"
  | "CrashLoopBackOff"
  | "ImagePullBackOff"
  | "Pending"
  | "Completed"
  | "Degraded";

export type AlertSeverity = "critical" | "warning" | "info";
export type AlertStatus = "open" | "acknowledged" | "resolved";

export type ProviderKind = "AKS" | "EKS" | "GKE";

export interface Workload {
  id: string;
  name: string;
  kind: WorkloadKind;
  namespace: string;
  clusterId: string;
  status: WorkloadStatus;
  ready: string;
  restarts: number;
  cpu: number;
  memory: number;
  age: string;
  image: string;
}

export interface NodeInfo {
  name: string;
  role: "system" | "user";
  status: "Ready" | "NotReady";
  cpu: number;
  memory: number;
  pods: number;
  capacityPods: number;
  zone: string;
  version: string;
  uptime: string;
  pressure?: boolean;
}

export interface ClusterEvent {
  id: string;
  type: "Normal" | "Warning";
  reason: string;
  message: string;
  object: string;
  age: string;
  clusterId: string;
}

export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: AlertStatus;
  resource: string;
  clusterId: string;
  age: string;
}

export interface Cluster {
  id: string;
  name: string;
  provider: ProviderKind;
  region: string;
  location: string;
  version: string;
  environment: string;
  status: ClusterStatus;
  health: number;
  nodes: number;
  pods: number;
  namespaces: number;
  cpu: number;
  memory: number;
  uptime: string;
  costPerDay: number;
  series: {
    cpu: number[];
    memory: number[];
    network: number[];
  };
  workloads: Workload[];
  nodeList: NodeInfo[];
  events: ClusterEvent[];
  alerts: Alert[];
}

export interface HermesMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  streaming?: boolean;
}

export type HermesProvider = "demo" | "openai" | "anthropic" | "ollama";

export interface HermesSettings {
  provider: HermesProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface HermesReply {
  text: string;
  provider: string;
  model: string;
  latencyMs: number;
}
