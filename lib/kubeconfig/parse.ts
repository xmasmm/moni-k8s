import { createHash } from "node:crypto";
import { parse } from "yaml";
import type {
  DiscoveredCluster,
  KubeconfigAuthType,
  KubeconfigEnvironment,
  KubeconfigProvider,
} from "./types";

type Dict = Record<string, unknown>;

export interface ParsedKubeconfig {
  clusters: DiscoveredCluster[];
  currentContext?: string;
}

interface RawCluster {
  server: string;
  insecureSkipTlsVerify: boolean;
}

function isRecord(value: unknown): value is Dict {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function hashId(input: string) {
  return createHash("sha1").update(input).digest("hex").slice(0, 12);
}

function detectAuth(user: Dict | undefined): {
  authType: KubeconfigAuthType;
  authDetail?: string;
} {
  if (!user) return { authType: "none" };

  if (isRecord(user.exec)) {
    const command = asString(user.exec.command);
    return {
      authType: "exec",
      authDetail: command ? `exec · ${command}` : "exec",
    };
  }

  const authProvider = isRecord(user["auth-provider"])
    ? user["auth-provider"]
    : undefined;
  const providerName = authProvider ? asString(authProvider.name) : undefined;
  if (providerName) {
    return { authType: "auth-provider", authDetail: providerName };
  }

  if (asString(user.token) || asString(user.tokenFile)) {
    return { authType: "token" };
  }

  if (
    asString(user["client-certificate"]) ||
    asString(user["client-certificate-data"])
  ) {
    return { authType: "certificate" };
  }

  if (asString(user.username) || asString(user.password)) {
    return { authType: "basic" };
  }

  return { authType: "none" };
}

function inferProvider(server: string): KubeconfigProvider {
  const value = server.toLowerCase();
  if (value.includes("azmk8s.io") || value.includes(".hcp.")) return "AKS";
  if (value.includes("eks.amazonaws.com") || value.includes("amazonaws.com")) {
    return "EKS";
  }
  if (value.includes("googleapis.com") || value.includes("gke")) return "GKE";
  return "Kubernetes";
}

function inferEnvironment(
  contextName: string,
  clusterName: string,
  namespace: string,
): KubeconfigEnvironment {
  const value = `${contextName} ${clusterName} ${namespace}`.toLowerCase();

  if (/(^|[\s\-_.])(prod|production|prd|live)([\s\-_.]|$)/.test(value)) {
    return "prod";
  }
  if (/(^|[\s\-_.])(stag|staging|stage|stg|preprod|pre-prod)([\s\-_.]|$)/.test(value)) {
    return "staging";
  }
  if (/(^|[\s\-_.])(dev|development|develop)([\s\-_.]|$)/.test(value)) {
    return "dev";
  }
  if (/(^|[\s\-_.])(sandbox|sbx)([\s\-_.]|$)/.test(value)) {
    return "sandbox";
  }
  if (/(^|[\s\-_.])(qa|test|testing|uat)([\s\-_.]|$)/.test(value)) {
    return "qa";
  }
  return "other";
}

/**
 * Parses a kubeconfig document and returns only non-sensitive metadata.
 * Certificates, tokens, exec environments and passwords never leave this
 * function.
 */
export function parseKubeconfig(
  content: string,
  source: string,
  sourcePath?: string,
): ParsedKubeconfig {
  let document: unknown;
  try {
    document = parse(content);
  } catch (error) {
    throw new Error(
      `YAML no válido: ${error instanceof Error ? error.message : "error desconocido"}`,
    );
  }

  if (!isRecord(document)) {
    throw new Error("El archivo no contiene un objeto YAML válido.");
  }

  const clusterMap = new Map<string, RawCluster>();
  for (const entry of asArray(document.clusters)) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name);
    const cluster = isRecord(entry.cluster) ? entry.cluster : undefined;
    const server = cluster ? asString(cluster.server) : undefined;
    if (!name || !server) continue;
    clusterMap.set(name, {
      server,
      insecureSkipTlsVerify: cluster?.["insecure-skip-tls-verify"] === true,
    });
  }

  const userMap = new Map<string, Dict>();
  for (const entry of asArray(document.users)) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name);
    if (!name) continue;
    userMap.set(name, isRecord(entry.user) ? entry.user : {});
  }

  const currentContext = asString(document["current-context"]);
  const clusters: DiscoveredCluster[] = [];
  const seenClusterNames = new Set<string>();

  for (const entry of asArray(document.contexts)) {
    if (!isRecord(entry)) continue;
    const contextName = asString(entry.name);
    if (!contextName) continue;

    const context = isRecord(entry.context) ? entry.context : {};
    const clusterName = asString(context.cluster);
    const cluster = clusterName ? clusterMap.get(clusterName) : undefined;
    if (!clusterName || !cluster) continue;

    const userName = asString(context.user) ?? "";
    const namespace = asString(context.namespace) ?? "default";
    const auth = detectAuth(userMap.get(userName));

    clusters.push({
      id: hashId(`${sourcePath ?? source}::${contextName}::${cluster.server}`),
      contextName,
      clusterName,
      server: cluster.server,
      namespace,
      user: userName,
      hasContext: true,
      authType: auth.authType,
      authDetail: auth.authDetail,
      provider: inferProvider(cluster.server),
      environment: inferEnvironment(contextName, clusterName, namespace),
      current: contextName === currentContext,
      source,
      sourcePath,
      insecureSkipTlsVerify: cluster.insecureSkipTlsVerify,
    });
    seenClusterNames.add(clusterName);
  }

  // Some kubeconfigs declare clusters without a context. Surface them anyway
  // so the discovery view reflects everything the file knows about.
  for (const [clusterName, cluster] of clusterMap) {
    if (seenClusterNames.has(clusterName)) continue;
    clusters.push({
      id: hashId(`${sourcePath ?? source}::${clusterName}::${cluster.server}`),
      contextName: clusterName,
      clusterName,
      server: cluster.server,
      namespace: "default",
      user: "",
      hasContext: false,
      authType: "none",
      provider: inferProvider(cluster.server),
      environment: inferEnvironment(clusterName, clusterName, "default"),
      current: false,
      source,
      sourcePath,
      insecureSkipTlsVerify: cluster.insecureSkipTlsVerify,
    });
  }

  if (clusters.length === 0) {
    throw new Error(
      "No se encontraron contextos ni clústeres válidos en el kubeconfig.",
    );
  }

  return { clusters, currentContext };
}
