import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { parseKubeconfig } from "./parse";
import type {
  DiscoveredCluster,
  DiscoveryResult,
  KubeconfigSource,
  PublicDiscoveredCluster,
  PublicDiscoveryResult,
} from "./types";

const MAX_KUBECONFIG_BYTES = 2 * 1024 * 1024;

const ENVIRONMENT_ORDER: Record<DiscoveredCluster["environment"], number> = {
  prod: 0,
  staging: 1,
  qa: 2,
  dev: 3,
  sandbox: 4,
  other: 5,
};

function homeDirectory() {
  return process.env.USERPROFILE || process.env.HOME || process.cwd();
}

function expandHome(value: string) {
  const trimmed = value.trim().replace(/^["']|["']$/g, "");
  if (!trimmed) return trimmed;
  if (trimmed === "~") return homeDirectory();
  if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
    // The path points outside the project (user home), so it must not be
    // traced into the build output.
    return path.join(/* turbopackIgnore: true */ homeDirectory(), trimmed.slice(2));
  }
  return trimmed;
}

function splitPathList(value: string | undefined) {
  if (!value) return [];
  return value
    .split(path.delimiter)
    .map((entry) => expandHome(entry))
    .filter(Boolean);
}

function looksLikeKubeconfig(name: string) {
  return (
    name === "config" ||
    name.startsWith("config.") ||
    name.startsWith("config-") ||
    name.startsWith("config_") ||
    /\.(ya?ml|kubeconfig|conf)$/i.test(name)
  );
}

async function listDirectoryCandidates(directory: string) {
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && looksLikeKubeconfig(entry.name))
      .map((entry) => path.join(directory, entry.name));
  } catch {
    return [];
  }
}

async function candidatePaths() {
  const home = homeDirectory();
  const paths: string[] = [
    ...splitPathList(process.env.KUBEPULSE_KUBECONFIG),
    ...splitPathList(process.env.KUBECONFIG),
  ];

  const explicitDirs = splitPathList(process.env.KUBEPULSE_KUBECONFIG_DIR);
  for (const directory of explicitDirs) {
    paths.push(...(await listDirectoryCandidates(directory)));
  }

  // Sensible defaults for local development. Explicit configuration always
  // wins, but discovering the standard file keeps the first run frictionless.
  paths.push(path.join(home, ".kube", "config"));
  paths.push(...(await listDirectoryCandidates(path.join(home, ".kube", "configs"))));

  const unique = new Map<string, string>();
  for (const candidate of paths) {
    if (!candidate) continue;
    const resolved = path.resolve(candidate);
    const key = process.platform === "win32" ? resolved.toLowerCase() : resolved;
    if (!unique.has(key)) unique.set(key, resolved);
  }
  return [...unique.values()];
}

function sortClusters(clusters: DiscoveredCluster[]) {
  return [...clusters].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    const environment =
      ENVIRONMENT_ORDER[a.environment] - ENVIRONMENT_ORDER[b.environment];
    if (environment !== 0) return environment;
    const provider = a.provider.localeCompare(b.provider);
    if (provider !== 0) return provider;
    return a.contextName.localeCompare(b.contextName);
  });
}

/**
 * Reads every kubeconfig reachable from the environment and returns a
 * credential-free inventory of contexts and clusters.
 *
 * Search order:
 *   1. KUBEPULSE_KUBECONFIG (single path or path list)
 *   2. KUBECONFIG (single path or path list)
 *   3. KUBEPULSE_KUBECONFIG_DIR (directory or path list of directories)
 *   4. ~/.kube/config
 *   5. ~/.kube/configs/*
 */
export async function discoverFromServer(): Promise<DiscoveryResult> {
  const paths = await candidatePaths();
  const sources: KubeconfigSource[] = [];
  const clusters: DiscoveredCluster[] = [];
  const errors: string[] = [];

  for (const filePath of paths) {
    const name = path.basename(filePath);
    try {
      const stat = await fs.stat(filePath);
      if (!stat.isFile()) {
        sources.push({
          path: filePath,
          name,
          ok: false,
          contexts: 0,
          error: "No es un archivo.",
        });
        continue;
      }
      if (stat.size > MAX_KUBECONFIG_BYTES) {
        const error = "El archivo supera el límite de 2 MB.";
        sources.push({ path: filePath, name, ok: false, contexts: 0, error });
        errors.push(`${filePath}: ${error}`);
        continue;
      }

      const content = await fs.readFile(filePath, "utf8");
      const parsed = parseKubeconfig(content, name, filePath);
      sources.push({
        path: filePath,
        name,
        ok: true,
        contexts: parsed.clusters.length,
        currentContext: parsed.currentContext,
      });
      clusters.push(...parsed.clusters);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error desconocido";
      // ENOENT is expected for the default path when the user has no kubeconfig.
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      sources.push({
        path: filePath,
        name,
        ok: false,
        contexts: 0,
        error: message,
      });
      errors.push(`${filePath}: ${message}`);
    }
  }

  if (sources.length === 0) {
    errors.push(
      "No se encontró ningún kubeconfig. Define KUBEPULSE_KUBECONFIG, KUBECONFIG o KUBEPULSE_KUBECONFIG_DIR.",
    );
  }

  return {
    scannedAt: new Date().toISOString(),
    sources,
    clusters: sortClusters(clusters),
    errors,
  };
}

/**
 * Parses a kubeconfig uploaded or pasted from the browser. The document is
 * processed in memory and never persisted.
 */
export function discoverFromContent(
  content: string,
  filename: string,
): DiscoveryResult {
  const name = path.basename(filename || "kubeconfig.yaml");
  try {
    const parsed = parseKubeconfig(content, name);
    return {
      scannedAt: new Date().toISOString(),
      sources: [
        {
          path: name,
          name,
          ok: true,
          contexts: parsed.clusters.length,
          currentContext: parsed.currentContext,
        },
      ],
      clusters: sortClusters(parsed.clusters),
      errors: [],
      uploaded: true,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error desconocido";
    return {
      scannedAt: new Date().toISOString(),
      sources: [
        { path: name, name, ok: false, contexts: 0, error: message },
      ],
      clusters: [],
      errors: [`${name}: ${message}`],
      uploaded: true,
    };
  }
}

/**
 * Removes server-only fields from a discovery result before it reaches the
 * browser. Absolute kubeconfig paths never cross this boundary.
 */
export function toPublicDiscovery(
  result: DiscoveryResult,
): PublicDiscoveryResult {
  const pathToName = new Map(
    result.sources.map((source) => [source.path, source.name]),
  );

  const hidePaths = (value: string) => {
    let message = value;
    for (const [sourcePath, name] of pathToName) {
      if (sourcePath && sourcePath !== name) {
        message = message.split(sourcePath).join(name);
      }
    }
    return message;
  };

  return {
    ...result,
    sources: result.sources.map(({ path: sourcePath, ...source }) => ({
      ...source,
      error: source.error ? hidePaths(source.error) : source.error,
      id: createHash("sha1").update(sourcePath).digest("hex").slice(0, 12),
    })),
    clusters: result.clusters.map((cluster): PublicDiscoveredCluster => {
      const { sourcePath, ...rest } = cluster;
      return {
        ...rest,
        canOpenLive: Boolean(sourcePath && cluster.hasContext),
      };
    }),
    errors: result.errors.map(hidePaths),
  };
}
