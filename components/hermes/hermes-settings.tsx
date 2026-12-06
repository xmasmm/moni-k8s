"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  BrainCircuit,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { HermesProvider, HermesSettings } from "@/lib/types";
import { DEFAULT_SETTINGS, PROVIDER_INFO } from "@/lib/hermes/config";
import { cn } from "@/lib/utils";
import { useHermes } from "./hermes-provider";

const ORDER: HermesProvider[] = ["demo", "openai", "anthropic", "ollama"];

const ICONS: Record<HermesProvider, typeof Bot> = {
  demo: Sparkles,
  openai: Bot,
  anthropic: BrainCircuit,
  ollama: Server,
};

export function HermesSettingsDialog() {
  const { settings, settingsOpen, setSettingsOpen, setSettings } = useHermes();
  const [draft, setDraft] = useState<HermesSettings>(settings);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (settingsOpen) {
      setDraft(settings);
      setShowKey(false);
    }
  }, [settings, settingsOpen]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) return null;

  const info = PROVIDER_INFO[draft.provider];
  const needsUrl = draft.provider !== "demo";

  const selectProvider = (provider: HermesProvider) => {
    setDraft({
      provider,
      apiKey: "",
      baseUrl: "",
      model: "",
    });
  };

  const save = () => {
    setSettings(draft);
    setSettingsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto p-4 sm:items-center">
      <button
        type="button"
        aria-label="Cerrar ajustes"
        onClick={() => setSettingsOpen(false)}
        className="fixed inset-0 animate-fade-in cursor-default bg-[#020409]/75 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ajustes de Hermes"
        className="panel relative my-auto w-full max-w-2xl animate-fade-up overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-violet/50" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-violet/15 blur-[80px]" />

        <div className="relative flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="hermes-orb flex h-9 w-9 items-center justify-center rounded-full">
              <Sparkles className="h-4 w-4 text-[#03121A]" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-white">Configurar Hermes</h2>
              <p className="mt-0.5 text-xs text-muted">
                Elige el motor que responde a tus preguntas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative space-y-5 px-6 py-5">
          <div>
            <p className="label mb-2.5">Proveedor</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ORDER.map((provider) => {
                const providerInfo = PROVIDER_INFO[provider];
                const Icon = ICONS[provider];
                const active = draft.provider === provider;
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => selectProvider(provider)}
                    className={cn(
                      "group flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition",
                      active
                        ? "border-brand/35 bg-brand/[0.07] shadow-[0_0_0_1px_rgba(94,235,255,0.08),0_0_30px_-16px_rgba(94,235,255,0.5)]"
                        : "border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                        active
                          ? "border-brand/30 bg-brand/10 text-brand"
                          : "border-white/10 bg-white/[0.04] text-slate-400 group-hover:text-slate-200",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-[12.5px] font-semibold",
                            active ? "text-white" : "text-slate-300",
                          )}
                        >
                          {providerInfo.short}
                        </span>
                        {provider === "demo" && (
                          <span className="rounded border border-white/10 px-1 py-0.5 text-[8px] uppercase tracking-wide text-slate-500">
                            local
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-snug text-slate-500">
                        {providerInfo.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {draft.provider === "demo" ? (
            <div className="rounded-xl border border-brand/15 bg-brand/[0.04] px-4 py-3.5">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div className="text-[11.5px] leading-relaxed text-slate-400">
                  El modo demo usa un motor de reglas con el contexto real de la flota
                  simulada. No envía datos a ningún servicio externo y es perfecto para
                  probar diagnósticos, runbooks y estimaciones de coste. Cuando quieras
                  conectar una IA real, elige OpenAI, Anthropic u Ollama.
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium text-slate-400">
                    Modelo
                  </span>
                  <input
                    value={draft.model}
                    onChange={(event) =>
                      setDraft({ ...draft, model: event.target.value })
                    }
                    placeholder={info.defaultModel}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5 font-mono text-[12px] text-ink outline-none transition placeholder:text-slate-600 focus:border-brand/30 focus:bg-white/[0.05]"
                  />
                  <span className="mt-1 block text-[10px] text-slate-600">
                    Por defecto: {info.defaultModel}
                  </span>
                </label>

                {needsUrl && (
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium text-slate-400">
                      URL base
                    </span>
                    <input
                      value={draft.baseUrl}
                      onChange={(event) =>
                        setDraft({ ...draft, baseUrl: event.target.value })
                      }
                      placeholder={info.defaultBaseUrl}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5 font-mono text-[12px] text-ink outline-none transition placeholder:text-slate-600 focus:border-brand/30 focus:bg-white/[0.05]"
                    />
                    <span className="mt-1 block text-[10px] text-slate-600">
                      {draft.provider === "anthropic"
                        ? "API de Anthropic"
                        : `Endpoint compatible · ${info.defaultBaseUrl}`}
                    </span>
                  </label>
                )}
              </div>

              {draft.provider !== "ollama" && (
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <KeyRound className="h-3 w-3" />
                    API key
                  </span>
                  <span className="relative block">
                    <input
                      type={showKey ? "text" : "password"}
                      value={draft.apiKey}
                      onChange={(event) =>
                        setDraft({ ...draft, apiKey: event.target.value })
                      }
                      placeholder="sk-…"
                      autoComplete="off"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5 pr-10 font-mono text-[12px] text-ink outline-none transition placeholder:text-slate-600 focus:border-brand/30 focus:bg-white/[0.05]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((current) => !current)}
                      className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/5 hover:text-slate-300"
                      aria-label={showKey ? "Ocultar clave" : "Mostrar clave"}
                    >
                      {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </span>
                  <span className="mt-1 block text-[10px] text-slate-600">
                    Se guarda en este navegador. Si lo dejas vacío se usará la clave del
                    servidor, si existe.
                  </span>
                </label>
              )}
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            <p className="text-[10.5px] leading-relaxed text-slate-500">
              Tu clave nunca se incluye en el bundle del cliente: se envía a la API route
              de este mismo servidor y desde allí al proveedor elegido. Para producción,
              mueve las claves a variables de entorno y elimina el almacenamiento local.
            </p>
          </div>
        </div>

        <div className="relative flex flex-col-reverse items-stretch gap-2 border-t border-white/[0.06] bg-white/[0.015] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_SETTINGS)}
            className="inline-flex items-center justify-center gap-1.5 text-[11px] text-slate-500 transition hover:text-slate-300"
          >
            <RotateCcw className="h-3 w-3" />
            Restablecer demo
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="btn flex-1 sm:flex-none"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={save}
              className="btn btn-primary flex-1 sm:flex-none"
            >
              Guardar configuración
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
