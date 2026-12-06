import { NextResponse } from "next/server";
import {
  discoverFromContent,
  discoverFromServer,
  toPublicDiscovery,
} from "@/lib/kubeconfig/discover";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const result = await discoverFromServer();
    return NextResponse.json(toPublicDiscovery(result), {
      headers: NO_STORE,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudieron leer los kubeconfig.",
      },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Falta el contenido del kubeconfig." },
      { status: 400, headers: NO_STORE },
    );
  }

  const record = body as Record<string, unknown>;
  const content = typeof record.content === "string" ? record.content : "";
  const filename =
    typeof record.filename === "string" && record.filename.trim()
      ? record.filename.trim()
      : "kubeconfig.yaml";

  if (!content.trim()) {
    return NextResponse.json(
      { error: "El kubeconfig está vacío." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (content.length > 2 * 1024 * 1024) {
    return NextResponse.json(
      { error: "El kubeconfig supera el límite de 2 MB." },
      { status: 413, headers: NO_STORE },
    );
  }

  const result = discoverFromContent(content, filename);
  const ok = result.sources.some((source) => source.ok);
  return NextResponse.json(toPublicDiscovery(result), {
    status: ok ? 200 : 400,
    headers: NO_STORE,
  });
}
