import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <Logo />
      <span className="mt-8 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-brand">
        <Compass className="h-5 w-5" />
      </span>
      <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">
        Error 404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
        Este recurso no existe en la flota.
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        El clúster, workload o página que buscas no está disponible. Vuelve al overview
        para seguir monitorizando tus entornos.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver al overview
      </Link>
    </div>
  );
}
