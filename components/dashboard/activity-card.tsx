import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import { recentEvents } from "@/lib/mock";
import { EventFeed } from "@/components/events/event-feed";

export function ActivityCard() {
  return (
    <div className="panel flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h3 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-white">
            <Radio className="h-3.5 w-3.5 text-brand" />
            Actividad reciente
          </h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Últimos eventos de los clústeres
          </p>
        </div>
        <Link
          href="/alerts"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-500 transition hover:bg-white/[0.05] hover:text-brand"
        >
          Alertas
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="flex-1 px-4 pt-1">
        <EventFeed events={recentEvents} limit={5} showCluster />
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.05] px-5 py-3">
        <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
          <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-brand" />
          Streaming de eventos activo
        </span>
        <span className="font-mono text-[9.5px] text-slate-600">24 h</span>
      </div>
    </div>
  );
}
