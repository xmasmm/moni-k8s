import { NextResponse } from "next/server";
import type { HermesProvider, HermesSettings } from "@/lib/types";
import { DEFAULT_SETTINGS, PROVIDER_INFO, resolveModel } from "@/lib/hermes/config";
import { buildSnapshot, buildSystemPrompt } from "@/lib/hermes/context";
import { generateMockAnswer } from "@/lib/hermes/mock-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface RequestBody {
  messages?: ChatMessage[];
  clusterId?: string;
  settings?: Partial<HermesSettings>;
}

const MAX_MESSAGES = 24;
const MAX_CHARS = 6000;

function cleanSettings(input?: Partial<HermesSettings>): HermesSettings {
  const provider = (input?.provider ?? DEFAULT_SETTINGS.provider) as HermesProvider;
  const safeProvider: HermesProvider = [
    "demo",
    "openai",
    "anthropic",
    "ollama",
  ].includes(provider)
    ? provider
    : "demo";

  return {
    provider: safeProvider,
    apiKey: typeof input?.apiKey === "string" ? input.apiKey.trim().slice(0, 400) : "",
    baseUrl: typeof input?.baseUrl === "string" ? input.baseUrl.trim().slice(0, 300) : "",
    model: typeof input?.model === "string" ? input.model.trim().slice(0, 160) : "",
  };
}

function readMessages(input?: ChatMessage[]): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(
      (message) =>
        message &&
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0,
    )
    .slice(-MAX_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content.slice(0, MAX_CHARS),
    }));
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function callOpenAICompatible(
  settings: HermesSettings,
  messages: ChatMessage[],
  systemPrompt: string,
  apiKey: string,
) {
  const info = PROVIDER_INFO[settings.provider];
  const baseUrl = (settings.baseUrl || info.defaultBaseUrl).replace(/\/+$/, "");
  const model = resolveModel(settings);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      max_tokens: 1400,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
    }),
    signal: AbortSignal.timeout(45000),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `El proveedor respondió ${response.status}. ${detail.slice(0, 280)}`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    model?: string;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("El proveedor devolvió una respuesta vacía.");

  return { text, model: data.model ?? model };
}

async function callAnthropic(
  settings: HermesSettings,
  messages: ChatMessage[],
  systemPrompt: string,
  apiKey: string,
) {
  const baseUrl = (settings.baseUrl || PROVIDER_INFO.anthropic.defaultBaseUrl).replace(
    /\/+$/,
    "",
  );
  const model = resolveModel(settings);

  const normalized: ChatMessage[] = [];
  for (const message of messages) {
    if (normalized.length === 0 && message.role !== "user") continue;
    const last = normalized[normalized.length - 1];
    if (last && last.role === message.role) {
      last.content = `${last.content}\n\n${message.content}`;
    } else {
      normalized.push({ ...message });
    }
  }

  const response = await fetch(`${baseUrl}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1400,
      temperature: 0.25,
      system: systemPrompt,
      messages: normalized.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    }),
    signal: AbortSignal.timeout(45000),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Anthropic respondió ${response.status}. ${detail.slice(0, 280)}`,
    );
  }

  const data = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
    model?: string;
  };
  const text = data.content
    ?.filter((block) => block.type === "text")
    .map((block) => block.text ?? "")
    .join("\n")
    .trim();

  if (!text) throw new Error("Anthropic devolvió una respuesta vacía.");

  return { text, model: data.model ?? model };
}

export async function POST(request: Request) {
  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return errorResponse("El cuerpo de la petición no es JSON válido.");
  }

  const messages = readMessages(body.messages);
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return errorResponse("Falta el mensaje del usuario.");
  }

  const settings = cleanSettings(body.settings);
  const clusterId =
    typeof body.clusterId === "string" && body.clusterId.length < 120
      ? body.clusterId
      : "fleet";
  const snapshot = buildSnapshot(clusterId);
  const started = Date.now();

  if (settings.provider === "demo") {
    await new Promise((resolve) => setTimeout(resolve, 650));
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    return NextResponse.json({
      text: generateMockAnswer(lastUser?.content ?? "", snapshot),
      provider: "demo",
      model: "hermes-core",
      latencyMs: Date.now() - started,
    });
  }

  const fallbackKey =
    settings.provider === "openai"
      ? process.env.OPENAI_API_KEY
      : settings.provider === "anthropic"
        ? process.env.ANTHROPIC_API_KEY
        : "";
  const apiKey = settings.apiKey || fallbackKey || "";
  const info = PROVIDER_INFO[settings.provider];

  if (info.requiresKey && !apiKey) {
    return errorResponse(
      `Falta la API key de ${info.short}. Añádela en los ajustes de Hermes o define ${settings.provider === "openai" ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY"} en el servidor.`,
    );
  }

  const systemPrompt = buildSystemPrompt(snapshot);

  try {
    const result =
      settings.provider === "anthropic"
        ? await callAnthropic(settings, messages, systemPrompt, apiKey)
        : await callOpenAICompatible(settings, messages, systemPrompt, apiKey);

    if (result.text.length > 12000) {
      result.text = `${result.text.slice(0, 12000)}…`;
    }

    return NextResponse.json({
      text: result.text,
      provider: settings.provider,
      model: result.model,
      latencyMs: Date.now() - started,
    });
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Error desconocido del proveedor";
    console.error("[hermes] provider error:", detail);
    return NextResponse.json(
      {
        error:
          "No he podido contactar con el proveedor de IA. Revisa la URL base, la clave y el modelo en los ajustes de Hermes.",
        detail:
          process.env.NODE_ENV === "development" ? detail.slice(0, 300) : undefined,
      },
      { status: 502 },
    );
  }
}
