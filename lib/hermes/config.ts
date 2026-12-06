import type { HermesProvider, HermesSettings } from "@/lib/types";

export const DEFAULT_SETTINGS: HermesSettings = {
  provider: "demo",
  apiKey: "",
  baseUrl: "",
  model: "",
};

export const PROVIDER_INFO: Record<
  HermesProvider,
  {
    label: string;
    short: string;
    description: string;
    defaultModel: string;
    defaultBaseUrl: string;
    requiresKey: boolean;
  }
> = {
  demo: {
    label: "Hermes Core (demo)",
    short: "Demo local",
    description: "Respuestas simuladas con el contexto real de la flota de demostración. Sin claves ni conexiones externas.",
    defaultModel: "hermes-core",
    defaultBaseUrl: "",
    requiresKey: false,
  },
  openai: {
    label: "OpenAI",
    short: "OpenAI",
    description: "Cualquier modelo compatible con la API de Chat Completions de OpenAI, incluidos endpoints propios.",
    defaultModel: "gpt-4o-mini",
    defaultBaseUrl: "https://api.openai.com/v1",
    requiresKey: true,
  },
  anthropic: {
    label: "Anthropic",
    short: "Anthropic",
    description: "Claude Sonnet u Opus a través de la API Messages de Anthropic.",
    defaultModel: "claude-sonnet-4-20250514",
    defaultBaseUrl: "https://api.anthropic.com",
    requiresKey: true,
  },
  ollama: {
    label: "Ollama / local",
    short: "Ollama",
    description: "Modelos ejecutados en tu propia máquina u otro endpoint compatible con OpenAI.",
    defaultModel: "llama3.1",
    defaultBaseUrl: "http://localhost:11434/v1",
    requiresKey: false,
  },
};

export function resolveModel(settings: HermesSettings) {
  return settings.model.trim() || PROVIDER_INFO[settings.provider].defaultModel;
}

export function providerStatusLabel(settings: HermesSettings) {
  const info = PROVIDER_INFO[settings.provider];
  if (settings.provider === "demo") return "Simulado · sin claves";
  return `${info.short} · ${resolveModel(settings)}`;
}
