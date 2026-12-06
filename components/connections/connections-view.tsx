"use client";

import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  Check,
  CheckCircle2,
  CircleDot,
  Copy,
  FileText,
  FolderSearch,
  Lock,
  Plug,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  Upload,
  User,
  X,
} from "lucide-react";
import type {
  KubeconfigAuthType,
  KubeconfigEnvironment,
  KubeconfigProvider,
  PublicDiscoveredCluster,
  PublicDiscoveryResult,
} from "@/lib/kubeconfig/types";
import { cn } from "@/lib/utils";

const providerTone: Record<KubeconfigProvider, string> = {
  AKS: "border-sky/20 bg-sky/10 text-sky",
  EKS: "border-amber/20 bg-amber/10 text-amber",
  GKE: "border-mint/20 bg-mint/10 text-mint",
  Kubernetes: "border-violet/20 bg-violet/10 text-violet",
};

const environmentMeta: Record<
  KubeconfigEnvironment,
  { label: string; className: string }
> = {
  prod: {
    label: "Producción",
    className: "border-rose/20 bg-rose/10 text-rose",
  },
  staging: {
    label: "Staging",
    className: "border-amber/20 bg-amber/10 text-amber",
  },
  qa: { label: "QA", className: "border-sky/20 bg-sky/10 text-sky" },
  dev: {
    label: "Desarrollo",
    className: "border-brand/20 bg-brand/10 text-brand",
  },
  sandbox: {
    label: "Sandbox",
    className: "border-violet/20 bg-violet/10 text-violet",
  },
  other: {
    label: "Sin entorno",
    className: "border-white/10 bg-white/5 text-slate-400",
  },
};

const authLabel: Record<KubeconfigAuthType, string> = {
  certificate: "Certificado cliente",
  token: "Token",
  exec: "Exec plugin",
  "auth-provider": "Auth provider",
  basic: "Usuario / contraseña",
  none: "Sin credenciales",
};

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function mergeDiscovery(
  previous: PublicDiscoveryResult,
  next: PublicDiscoveryResult,
): PublicDiscoveryResult {
  const clusters = [
    ...next.clusters,
    ...previous.clusters.filter(
      (cluster) => !next.clusters.some((item) => item.id === cluster.id),
    ),
  ];
  const sources = [
    ...next.sources,
    ...previous.sources.filter(
      (source) => !next.sources.some((item) => item.id === source.id),
    ),
  ];

  return {
    ...previous,
    scannedAt: next.scannedAt,
    clusters,
    sources,
    errors: Array.from(new Set([...previous.errors, ...next.errors])),
  };
}

export function ConnectionsView({
  initial,
}: {
  initial: PublicDiscoveryResult;
}) {
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState<"Todos" | KubeconfigProvider>("Todos");
  const [currentOnly, setCurrentOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadText, setUploadText] = useState("");
  const [uploadName, setUploadName] = useState("kubeconfig.yaml");
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const providers = useMemo(
    () =>
      ["Todos", ...Array.from(new Set(data.clusters.map((item) => item.provider)))] as (
        | "Todos"
        | KubeconfigProvider
      )[],
    [data.clusters],
  );

  const visible = useMemo(() => {
    const normalized = normalize(query.trim());
    return data.clusters.filter((cluster) => {
      if (provider !== "Todos" && cluster.provider !== provider) return false;
      if (currentOnly && !cluster.current) return false;
      if (!normalized) return true;
      return normalize(
        [
          cluster.contextName,
          cluster.clusterName,
          cluster.server,
          cluster.namespace,
          cluster.user,
          cluster.provider,
          cluster.source,
        ].join(" "),
      ).includes(normalized);
    });
  }, [currentOnly, data.clusters, provider, query]);

  const uniqueClusters = useMemo(
    () => new Set(data.clusters.map((cluster) => cluster.server)).size,
    [data.clusters],
  );
  const currentContexts = data.clusters.filter((cluster) => cluster.current).length;
  const okSources = data.sources.filter((source) => source.ok).length;

  const stats = [
    {
      label: "Contextos detectados",
      value: data.clusters.length,
      icon: Boxes,
      tone: "text-brand border-brand/20 bg-brand/[0.07]",
    },
    {
      label: "Clústeres únicos",
      value: uniqueClusters,
      icon: Server,
      tone: "text-violet border-violet/20 bg-violet/[0.07]",
    },
    {
      label: "Contexto actual",
      value: currentContexts,
      icon: CircleDot,
      tone: "text-mint border-mint/20 bg-mint/[0.07]",
    },
    {
      label: "Fuentes leídas",
      value: okSources,
      icon: FileText,
      tone: "text-sky border-sky/20 bg-sky/[0.07]",
    },
  ];

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    setUploadMessage(null);
    try {
      const response = await fetch("/api/connections", { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudieron leer los kubeconfig.");
      setData((await response.json()) as PublicDiscoveryResult);
    } catch (error) {
      setUploadMessage({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "No se pudieron leer los kubeconfig.",
      });
    } finally {
      setRefreshing(false);
    }
  }

  async function copyContext(cluster: PublicDiscoveredCluster) {
    try {
      await navigator.clipboard.writeText(
        `kubectl config use-context ${cluster.contextName}`,
      );
      setCopied(cluster.id);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setUploadMessage({
        tone: "error",
        text: "El navegador no permitió copiar al portapapeles.",
      });
    }
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUploadMessage({
        tone: "error",
        text: "El archivo supera el límite de 2 MB.",
      });
      event.target.value = "";
      return;
    }
    setUploadName(file.name);
    setUploadText(await file.text());
    setUploadOpen(true);
    setUploadMessage(null);
    event.target.value = "";
  }

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadText.trim() || uploading) return;

    setUploading(true);
    setUploadMessage(null);
    try {
      const response = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: uploadText, filename: uploadName }),
      });
      const result = (await response.json()) as PublicDiscoveryResult & {
        error?: string;
      };

      if (!response.ok) {
        setUploadMessage({
          tone: "error",
          text:
            result.error ??
            result.errors?.[0] ??
            "No se pudo interpretar el kubeconfig.",
        });
        return;
      }

      setData((previous) => mergeDiscovery(previous, result));
      setUploadMessage({
        tone: "ok",
        text: `${result.clusters.length} contexto(s) detectados en ${uploadName}.`,
      });
      setUploadText("");
      setUploadName("kubeconfig.yaml");
    } catch (error) {
      setUploadMessage({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "No se pudo interpretar el kubeconfig.",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <div className="animate-fade-up flex flex-col gap-5 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-brand shadow-[0_0_8px_rgba(94,235,255,0.9)]" />
            <span className="label text-brand/80">Infraestructura</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[30px] sm:leading-tight">
            Conexiones
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Descubre qué clústeres existen leyendo tus kubeconfig. Solo se
            muestran metadatos: los certificados, tokens y credenciales nunca
            salen del servidor.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            className="btn"
            aria-live="polite"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin text-brand")}
            />
            <span className="hidden sm:inline">
              {refreshing ? "Leyendo…" : "Actualizar"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen((open) => !open)}
            className="btn btn-primary"
          >
            <Upload className="h-3.5 w-3.5" />
            Cargar kubeconfig
          </button>
        </div>
      </div>

      <div className="mb-6 grid animate-fade-up grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="panel flex items-center gap-3 px-4 py-3.5">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                  item.tone,
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-mono text-[17px] font-semibold leading-none text-white tabular-nums">
                  {item.value}
                </p>
                <p className="mt-1 text-[9.5px] text-slate-500">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="panel mb-4 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por contexto, clúster, servidor o namespace…"
                className="w-full rounded-lg border border-white/[0.07] bg-black/20 py-2 pl-9 pr-3 text-[12px] text-slate-200 placeholder:text-slate-600 focus:border-brand/30 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {providers.map((item) => {
                const count =
                  item === "Todos"
                    ? data.clusters.length
                    : data.clusters.filter((cluster) => cluster.provider === item)
                        .length;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setProvider(item)}
                    className={cn(
                      "rounded-full border px-2.5 py-1.5 text-[10px] font-medium transition",
                      provider === item
                        ? "border-brand/25 bg-brand/[0.08] text-brand"
                        : "border-white/[0.07] bg-white/[0.025] text-slate-500 hover:border-white/15 hover:text-slate-300",
                    )}
                  >
                    {item}
                    <span className="ml-1.5 font-mono text-[9px] opacity-60">
                      {count}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCurrentOnly((value) => !value)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-medium transition",
                  currentOnly
                    ? "border-mint/25 bg-mint/[0.08] text-mint"
                    : "border-white/[0.07] bg-white/[0.025] text-slate-500 hover:border-white/15 hover:text-slate-300",
                )}
              >
                <CircleDot className="h-2.5 w-2.5" />
                Solo actual
              </button>
            </div>
          </div>

          {visible.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {visible.map((cluster) => {
                const environment = environmentMeta[cluster.environment];
                return (
                  <article
                    key={cluster.id}
                    className="panel panel-hover min-w-0 overflow-hidden p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "chip border text-[9.5px]",
                            providerTone[cluster.provider],
                          )}
                        >
                          {cluster.provider}
                        </span>
                        <span
                          className={cn(
                            "chip border text-[9.5px]",
                            environment.className,
                          )}
                        >
                          {environment.label}
                        </span>
                        {cluster.current && (
                          <span className="chip border-mint/25 bg-mint/10 text-[9.5px] text-mint">
                            <CircleDot className="h-2 w-2" />
                            Actual
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => copyContext(cluster)}
                        title="Copiar kubectl config use-context"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
                      >
                        {copied === cluster.id ? (
                          <Check className="h-3.5 w-3.5 text-mint" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <h2
                      className="mt-3 truncate font-mono text-[13px] font-semibold text-white"
                      title={cluster.contextName}
                    >
                      {cluster.contextName}
                    </h2>
                    <p
                      className="mt-0.5 truncate text-[10.5px] text-slate-500"
                      title={cluster.clusterName}
                    >
                      {cluster.clusterName}
                    </p>

                    <div className="mt-3 space-y-1.5 text-[10.5px] text-slate-400">
                      <p className="flex items-center gap-2">
                        <Server className="h-3 w-3 shrink-0 text-slate-600" />
                        <span className="truncate font-mono text-[10px]" title={cluster.server}>
                          {cluster.server}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Boxes className="h-3 w-3 shrink-0 text-slate-600" />
                        <span className="truncate">
                          namespace{" "}
                          <span className="font-mono text-slate-300">
                            {cluster.namespace}
                          </span>
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <User className="h-3 w-3 shrink-0 text-slate-600" />
                        <span className="truncate" title={cluster.authDetail}>
                          {cluster.user || "sin usuario"} ·{" "}
                          {authLabel[cluster.authType]}
                        </span>
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.05] pt-2.5">
                      <span
                        className="truncate text-[9px] text-slate-600"
                        title={cluster.source}
                      >
                        {cluster.source}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        {cluster.insecureSkipTlsVerify && (
                          <span
                            className="flex shrink-0 items-center gap-1 text-[9px] text-amber"
                            title="insecure-skip-tls-verify: true"
                          >
                            <AlertTriangle className="h-2.5 w-2.5" />
                            TLS sin verificar
                          </span>
                        )}
                        {cluster.canOpenLive && (
                          <Link
                            href={`/live/${cluster.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-brand/20 bg-brand/[0.06] px-2 py-1 text-[9.5px] font-medium text-brand transition hover:border-brand/40 hover:bg-brand/[0.12]"
                          >
                            <Radio className="h-2.5 w-2.5" />
                            Abrir en vivo
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <FolderSearch className="h-5 w-5 text-slate-500" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-white">
                No hay clústeres que coincidan
              </h2>
              <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-slate-500">
                Ajusta la búsqueda o carga un kubeconfig para descubrir tus
                contextos.
              </p>
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="btn btn-primary mt-4"
              >
                <Upload className="h-3.5 w-3.5" />
                Cargar kubeconfig
              </button>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between text-[10px] text-slate-600">
            <span>
              {visible.length} de {data.clusters.length} contextos
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="h-2.5 w-2.5" />
              Solo lectura · credenciales fuera del navegador
            </span>
          </div>
        </div>

        <aside className="space-y-4">
          {uploadOpen && (
            <section className="panel animate-fade-up p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                    <Upload className="h-3.5 w-3.5 text-brand" />
                    Cargar kubeconfig
                  </h2>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                    Se procesa en memoria y no se guarda en disco.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
                  aria-label="Cerrar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".yaml,.yml,.kubeconfig,.conf,config"
                onChange={onFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn mt-3 w-full"
              >
                <FileText className="h-3.5 w-3.5" />
                Seleccionar archivo
              </button>

              <div className="my-3 flex items-center gap-2">
                <span className="h-px flex-1 bg-white/[0.07]" />
                <span className="text-[9px] uppercase tracking-wider text-slate-600">
                  o pega el YAML
                </span>
                <span className="h-px flex-1 bg-white/[0.07]" />
              </div>

              <form onSubmit={submitUpload}>
                <textarea
                  value={uploadText}
                  onChange={(event) => setUploadText(event.target.value)}
                  rows={8}
                  spellCheck={false}
                  placeholder={"apiVersion: v1\nkind: Config\nclusters:\n  - name: mi-cluster\n..."}
                  className="w-full resize-y rounded-xl border border-white/[0.07] bg-black/25 p-3 font-mono text-[10px] leading-relaxed text-slate-300 placeholder:text-slate-700 focus:border-brand/30 focus:outline-none"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[9px] text-slate-600">
                    {uploadName}
                  </span>
                  <button
                    type="submit"
                    disabled={!uploadText.trim() || uploading}
                    className="btn btn-primary btn-sm"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        Leyendo…
                      </>
                    ) : (
                      <>
                        <Plug className="h-3 w-3" />
                        Descubrir
                      </>
                    )}
                  </button>
                </div>
              </form>

              {uploadMessage && (
                <p
                  className={cn(
                    "mt-3 flex items-start gap-1.5 rounded-lg border px-2.5 py-2 text-[10px] leading-relaxed",
                    uploadMessage.tone === "ok"
                      ? "border-mint/20 bg-mint/[0.06] text-mint"
                      : "border-rose/20 bg-rose/[0.06] text-rose",
                  )}
                >
                  {uploadMessage.tone === "ok" ? (
                    <CheckCircle2 className="mt-px h-3 w-3 shrink-0" />
                  ) : (
                    <AlertTriangle className="mt-px h-3 w-3 shrink-0" />
                  )}
                  {uploadMessage.text}
                </p>
              )}
            </section>
          )}

          <section className="panel p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                <FileText className="h-3.5 w-3.5 text-sky" />
                Fuentes escaneadas
              </h2>
              <span className="font-mono text-[9.5px] text-slate-600">
                {data.sources.length}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {data.sources.length === 0 && (
                <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-center text-[10px] leading-relaxed text-slate-600">
                  No se encontró ningún archivo. Define{" "}
                  <code className="text-slate-400">KUBEPULSE_KUBECONFIG</code> o
                  carga uno manualmente.
                </p>
              )}
              {data.sources.map((source) => (
                <div key={`${source.id}-${source.name}`} className="panel-soft p-2.5">
                  <div className="flex items-start gap-2">
                    {source.ok ? (
                      <CheckCircle2 className="mt-px h-3 w-3 shrink-0 text-mint" />
                    ) : (
                      <AlertTriangle className="mt-px h-3 w-3 shrink-0 text-rose" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-[10px] text-slate-300">
                        {source.name}
                      </p>
                      <p className="truncate text-[9px] text-slate-600">
                        leído en el servidor
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 truncate text-[9px]",
                          source.ok ? "text-slate-500" : "text-rose",
                        )}
                        title={source.error}
                      >
                        {source.ok
                          ? `${source.contexts} contexto(s)${
                              source.currentContext
                                ? ` · actual: ${source.currentContext}`
                                : ""
                            }`
                          : source.error}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {data.errors.length > 0 && (
              <div className="mt-3 rounded-lg border border-amber/20 bg-amber/[0.05] px-2.5 py-2">
                <p className="flex items-center gap-1.5 text-[9.5px] font-medium text-amber">
                  <AlertTriangle className="h-3 w-3" />
                  Avisos
                </p>
                <ul className="mt-1 space-y-0.5">
                  {data.errors.slice(0, 4).map((error) => (
                    <li key={error} className="text-[9px] leading-relaxed text-slate-500">
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="panel p-4">
            <h2 className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
              <Terminal className="h-3.5 w-3.5 text-violet" />
              Configuración
            </h2>
            <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
              KubePulse busca kubeconfig en el servidor. Apunta a un archivo o a
              una carpeta:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-white/[0.06] bg-black/30 p-2.5 font-mono text-[9px] leading-relaxed text-slate-400">
              {`KUBEPULSE_KUBECONFIG=C:\\Users\\tu-usuario\\.kube\\config\n# o una carpeta\nKUBEPULSE_KUBECONFIG_DIR=C:\\kubeconfigs`}
            </pre>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
              También se respeta{" "}
              <code className="text-slate-400">KUBECONFIG</code> y{" "}
              <code className="text-slate-400">~/.kube/config</code>. Los
              kubeconfig subidos desaparecen al actualizar.
            </p>
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-mint/15 bg-mint/[0.04] px-2.5 py-2">
              <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-mint" />
              <p className="text-[9.5px] leading-relaxed text-slate-500">
                El servidor solo devuelve contexto, servidor, namespace, usuario
                y tipo de autenticación. Nunca certificados, tokens ni secretos.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
