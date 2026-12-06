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
  /** False for clusters declared in `clusters:` without a usable context. */
  hasContext: boolean;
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

export type PublicKubeconfigSource = Omit<KubeconfigSource, "path"> & {
  /** Opaque, stable id derived from the server-side path. */
  id: string;
};

/**
 * Shape sent to the browser. It keeps the kubeconfig path on the server and
 * only exposes whether the cluster can be opened in live mode.
 */
export type PublicDiscoveredCluster = Omit<
  DiscoveredCluster,
  "sourcePath"
> & {
  canOpenLive: boolean;
};

export type PublicDiscoveryResult = Omit<
  DiscoveryResult,
  "clusters" | "sources"
> & {
  clusters: PublicDiscoveredCluster[];
  sources: PublicKubeconfigSource[];
};
