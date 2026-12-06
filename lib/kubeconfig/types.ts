export type KubeconfigAuthType =
  | "certificate"
  | "token"
  | "exec"
  | "auth-provider"
  | "basic"
  | "none";

export type KubeconfigProvider = "AKS" | "EKS" | "GKE" | "Kubernetes";

export type KubeconfigEnvironment =
  | "prod"
  | "staging"
  | "dev"
  | "sandbox"
  | "qa"
  | "other";

export interface DiscoveredCluster {
  /** Stable id derived from source + context + server. */
  id: string;
  contextName: string;
  clusterName: string;
  server: string;
  namespace: string;
  user: string;
  authType: KubeconfigAuthType;
  /** Safe hint only — never certificates, tokens or env values. */
  authDetail?: string;
  provider: KubeconfigProvider;
  environment: KubeconfigEnvironment;
  current: boolean;
  /** Human readable origin, e.g. `config` or an uploaded filename. */
  source: string;
  /** Absolute path when the kubeconfig was read from disk. */
  sourcePath?: string;
  insecureSkipTlsVerify: boolean;
}

export interface KubeconfigSource {
  path: string;
  name: string;
  ok: boolean;
  contexts: number;
  currentContext?: string;
  error?: string;
}

export interface DiscoveryResult {
  scannedAt: string;
  sources: KubeconfigSource[];
  clusters: DiscoveredCluster[];
  errors: string[];
  /** True when the result comes from an uploaded/pasted kubeconfig. */
  uploaded?: boolean;
}
