import { NextResponse } from "next/server";
import { getLiveSnapshot, LiveClusterError } from "@/lib/k8s/live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const url = new URL(request.url);
  const value = (url.searchParams.get("refresh") ?? "").toLowerCase();
  const refresh = value === "1" || value === "true" || value === "yes";

  try {
    const snapshot = await getLiveSnapshot(id, { refresh });
    return NextResponse.json(snapshot, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof LiveClusterError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status, headers: NO_STORE },
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo consultar el clúster.",
      },
      { status: 500, headers: NO_STORE },
    );
  }
}
