"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  ChevronDown,
  Crosshair,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { HermesMessage, HermesProvider } from "@/lib/types";
import { clusters } from "@/lib/mock";
import { PROVIDER_INFO, providerStatusLabel } from "@/lib/hermes/config";
import { cn } from "@/lib/utils";
import { useHermes } from "./hermes-provider";
import { RichText } from "./rich-text";

interface ChatMessage extends HermesMessage {
  provider?: HermesProvider | "demo";
  model?: string;
  error?: boolean;
}

const SUGGESTIONS = [
  "Resume la salud de la flota",
  "¿Qué está fallando ahora mismo?",
  "¿Dónde se está yendo la memoria?",
  "Prepárame un runbook de rollback",
  "Estima el coste mensual",
];

function welcomeMessage(): ChatMessage {
  return {
    id: "hermes-welcome",
    role: "assistant",
    timestamp: Date.now(),
    content: [
      "Hola 👋 Soy **Hermes**, tu copiloto SRE.",
      "",
      "Tengo contexto de **4 clústeres**, **26 nodos** y **913 pods**. Ahora mismo detecto **8 alertas activas** y dos entornos que requieren atención.",
      "",
      "Puedo diagnosticar workloads, revisar capacidad, preparar runbooks o estimar costes. ¿Por dónde empezamos?",
    ].join("\n"),
  };
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-1">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-brand/80"
          style={{ animationDelay: `${index * 180}ms` }}
        />
      ))}
    </span>
  );
}

export function HermesChat({
  variant = "panel",
  className,
}: {
  variant?: "panel" | "page";
  className?: string;
}) {
  const { clusterId, setClusterId, settings, setSettingsOpen } = useHermes();
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage()]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => window.clearInterval(timer));
    };
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, busy]);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(132, element.scrollHeight)}px`;
  }, [input]);

  const typewrite = useCallback(
    (id: string, text: string) =>
      new Promise<void>((resolve) => {
        let visible = 0;
        const timer = window.setInterval(() => {
          visible = Math.min(text.length, visible + 4 + Math.floor(Math.random() * 5));
          setMessages((current) =>
            current.map((message) =>
              message.id === id
                ? {
                    ...message,
                    content: text.slice(0, visible),
                    streaming: visible < text.length,
                  }
                : message,
            ),
          );
          if (visible >= text.length) {
            window.clearInterval(timer);
            setBusy(false);
            resolve();
          }
        }, 12);
        timers.current.push(timer);
      }),
    [],
  );

  const send = useCallback(
    async (raw?: string) => {
      const content = (raw ?? input).trim();
      if (!content || busy) return;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content,
        timestamp: Date.now(),
      };
      const history = [...messages, userMessage]
        .filter((message) => message.content.trim().length > 0)
        .map((message) => ({ role: message.role, content: message.content }));

      setMessages((current) => [...current, userMessage]);
      setInput("");
      setBusy(true);

      try {
        const response = await fetch("/api/hermes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            clusterId,
            settings,
          }),
        });
        const data = (await response.json()) as {
          text?: string;
          provider?: HermesProvider;
          model?: string;
          error?: string;
          detail?: string;
        };

        if (!response.ok || !data.text) {
          throw new Error(data.error ?? "Hermes no ha podido generar una respuesta.");
        }

        const assistantId = `assistant-${Date.now()}`;
        setMessages((current) => [
          ...current,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            timestamp: Date.now(),
            streaming: true,
            provider: data.provider,
            model: data.model,
          },
        ]);
        await typewrite(assistantId, data.text);
      } catch (error) {
        setBusy(false);
        setMessages((current) => [
          ...current,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content:
              error instanceof Error
                ? error.message
                : "Ha ocurrido un error inesperado al contactar con Hermes.",
            timestamp: Date.now(),
            error: true,
          },
        ]);
      }
    },
    [busy, clusterId, input, messages, settings, typewrite],
  );

  const reset = () => {
    timers.current.forEach((timer) => window.clearInterval(timer));
    timers.current = [];
    setMessages([welcomeMessage()]);
    setBusy(false);
    setInput("");
  };

  const showThinking =
    busy && messages[messages.length - 1]?.role === "user";
  const lastAssistant = [...messages]
    .reverse()
    .find((message) => message.role === "assistant" && message.content);

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div
        ref={scrollRef}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          variant === "panel" ? "px-5 py-5" : "px-5 py-6 sm:px-7",
        )}
      >
        <div className="space-y-5">
          {messages.map((message, index) => {
            if (message.role === "user") {
              return (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[86%] rounded-2xl rounded-br-md border border-brand/20 bg-brand/[0.08] px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-100">
                    {message.content}
                  </div>
                </div>
              );
            }

            return (
              <div key={message.id} className="animate-fade-in flex gap-3">
                <span className="hermes-orb mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full">
                  <Sparkles className="h-3 w-3 text-[#03121A]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-200">Hermes</span>
                    {message.provider && message.provider !== "demo" && (
                      <span className="chip border-violet/20 bg-violet/10 px-1.5 py-0.5 text-[9px] text-violet">
                        {PROVIDER_INFO[message.provider as HermesProvider]?.short ??
                          message.provider}
                      </span>
                    )}
                    {message.error && (
                      <span className="chip border-rose/20 bg-rose/10 px-1.5 py-0.5 text-[9px] text-rose">
                        error
                      </span>
                    )}
                  </div>

                  {message.error ? (
                    <div className="rounded-xl border border-rose/20 bg-rose/[0.06] px-3.5 py-3">
                      <div className="flex gap-2 text-[12.5px] leading-relaxed text-rose/90">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{message.content}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className="mt-2 text-[11px] font-medium text-brand underline-offset-2 hover:underline"
                      >
                        Revisar configuración del proveedor
                      </button>
                    </div>
                  ) : (
                    <div>
                      <RichText content={message.content} />
                      {message.streaming && (
                        <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-blink bg-brand/80 align-middle" />
                      )}
                      {index === messages.length - 1 &&
                        !message.streaming &&
                        message.provider === "demo" && (
                          <p className="mt-2 text-[10px] text-slate-600">
                            Respuesta generada en modo demo con datos simulados.
                          </p>
                        )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {showThinking && (
            <div className="flex gap-3">
              <span className="hermes-orb mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full">
                <Sparkles className="h-3 w-3 text-[#03121A]" />
              </span>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11px] font-semibold text-slate-200">Hermes</span>
                <TypingDots />
                <span className="text-[11px] text-slate-500">analizando la flota…</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/[0.06] bg-[#070C15]/70 px-4 pb-4 pt-3 backdrop-blur-xl sm:px-5">
        {messages.length <= 1 && !busy && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SUGGESTIONS.slice(0, variant === "panel" ? 3 : 4).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => send(suggestion)}
                className="rounded-full border border-white/[0.08] bg-white/[0.035] px-2.5 py-1.5 text-[10.5px] text-slate-400 transition hover:border-brand/25 hover:bg-brand/[0.07] hover:text-brand"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <div className="mb-2 flex items-center justify-between gap-2 text-[10.5px]">
          <label className="flex min-w-0 items-center gap-1.5 text-slate-500">
            <Crosshair className="h-3 w-3 shrink-0 text-brand/70" />
            <span className="shrink-0">Contexto</span>
            <span className="relative min-w-0">
              <select
                value={clusterId}
                onChange={(event) => setClusterId(event.target.value)}
                className="max-w-[210px] cursor-pointer appearance-none truncate rounded-md border border-transparent bg-transparent py-0.5 pl-1 pr-5 font-medium text-slate-300 outline-none transition hover:border-white/10 hover:bg-white/[0.04] focus:border-white/15"
              >
                <option value="fleet">Flota completa</option>
                {clusters.map((cluster) => (
                  <option key={cluster.id} value={cluster.id}>
                    {cluster.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            </span>
          </label>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="mr-1 hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[9.5px] text-slate-400 transition hover:border-white/20 hover:text-slate-200 sm:inline-flex"
              title={providerStatusLabel(settings)}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
              {providerStatusLabel(settings)}
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-300"
              title="Nueva conversación"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
          className="group relative"
        >
          <div className="relative rounded-2xl border border-white/[0.09] bg-white/[0.035] transition focus-within:border-brand/30 focus-within:bg-white/[0.05] focus-within:shadow-[0_0_0_3px_rgba(94,235,255,0.06)]">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              rows={1}
              placeholder="Pregunta a Hermes sobre tus clústeres…"
              className="max-h-[132px] min-h-[46px] w-full resize-none bg-transparent px-3.5 py-3 pr-12 text-[12.5px] leading-relaxed text-ink outline-none placeholder:text-slate-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              className={cn(
                "absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-xl transition",
                input.trim() && !busy
                  ? "bg-gradient-to-br from-brand to-[#7DD3FC] text-[#03121A] shadow-[0_0_18px_-4px_rgba(94,235,255,0.7)] hover:brightness-110"
                  : "border border-white/10 bg-white/[0.04] text-slate-600",
              )}
              aria-label="Enviar mensaje"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </form>

        <p className="mt-2 text-center text-[9.5px] leading-relaxed text-slate-600">
          Hermes puede cometer errores · datos de demostración · verifica los comandos
          antes de ejecutarlos
        </p>
      </div>
    </div>
  );
}
