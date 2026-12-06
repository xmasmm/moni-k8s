"use client";

import { useMemo, useState } from "react";
import { Cpu, MemoryStick } from "lucide-react";
import { AreaChart } from "@/components/charts/area-chart";
import { cn } from "@/lib/utils";

const TIMEFRAMES = [
  { id: "1h", label: "1 h", points: 10 },
  { id: "24h", label: "24 h", points: 48 },
  { id: "7d", label: "7 d", points: 42 },
] as const;

type Timeframe = (typeof TIMEFRAMES)[number]["id"];

function resample(data: number[], points: number) {
  return Array.from({ length: points }, (_, index) => {
    const position = (index / (points - 1)) * (data.length - 1);
    const lower = Math.floor(position);
    const upper = Math.min(data.length - 1, lower + 1);
    const t = position - lower;
    return data[lower] * (1 - t) + data[upper] * t;
  });
}

export function ClusterUsageCard({
  name,
  series,
  cpu,
  memory,
}: {
  name: string;
  series: { cpu: number[]; memory: number[] };
  cpu: number;
  memory: number;
}) {
  const [timeframe, setTimeframe] = useState<Timeframe>("24h");

  const view = useMemo(() => {
    if (timeframe === "1h") {
      return { cpu: series.cpu.slice(-10), memory: series.memory.slice(-10) };
    }
    if (timeframe === "24h") return series;
    return {
      cpu: resample(series.cpu, 42).map((value, index) =>
        Math.min(98, Math.max(2, value + Math.sin(index / 3.5) * 4)),
      ),
      memory: resample(series.memory, 42).map((value, index) =>
        Math.min(98, Math.max(2, value + Math.cos(index / 4.2) * 3)),
      ),
    };
  }, [series, timeframe]);

  const points = view.cpu.length;
  const pointLabels = Array.from({ length: points }, (_, index) => {
    if (index === points - 1) return "ahora";
    const ratio = 1 - index / (points - 1);
    if (timeframe === "1h") return `hace ${Math.round(ratio * 60)} min`;
    if (timeframe === "24h") return `hace ${Math.round(ratio * 24)} h`;
    return `hace ${Math.round(ratio * 7 * 24)} h`;
  });

  const axis =
    timeframe === "1h"
      ? ["−60 min", "−45 min", "−30 min", "−15 min", "ahora"]
      : timeframe === "24h"
        ? ["−24 h", "−18 h", "−12 h", "−6 h", "ahora"]
        : ["−7 d", "−5 d", "−3 d", "−1 d", "ahora"];

  return (
    <div className="panel overflow-hidden p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
            Utilización del clúster
          </h3>
          <p className="mt-1 text-[11px] text-slate-500">
            {name} · CPU y memoria medias
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 self-start rounded-lg border border-white/[0.07] bg-white/[0.025] p-0.5">
          {TIMEFRAMES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTimeframe(item.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[10.5px] font-medium transition",
                timeframe === item.id
                  ? "bg-white/[0.08] text-white"
                  : "text-slate-500 hover:text-slate-300",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand/20 bg-brand/[0.07] text-brand">
            <Cpu className="h-3 w-3" />
          </span>
          <div>
            <p className="font-mono text-[16px] font-semibold leading-none text-white tabular-nums">
              {cpu}%
            </p>
            <p className="mt-0.5 text-[9px] text-slate-500">CPU actual</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet/20 bg-violet/[0.07] text-violet">
            <MemoryStick className="h-3 w-3" />
          </span>
          <div>
            <p className="font-mono text-[16px] font-semibold leading-none text-white tabular-nums">
              {memory}%
            </p>
            <p className="mt-0.5 text-[9px] text-slate-500">Memoria actual</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3 text-[9px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            CPU
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-violet" />
            Memoria
          </span>
        </div>
      </div>

      <div className="mt-3.5">
        <AreaChart
          series={[
            { name: "CPU", color: "#5EEBFF", data: view.cpu },
            { name: "Memoria", color: "#A78BFA", data: view.memory },
          ]}
          height={196}
          max={100}
          xLabels={axis}
          pointLabels={pointLabels}
        />
      </div>

      <div className="mt-3 border-t border-white/[0.06] pt-2.5 text-[9.5px] text-slate-600">
        5 760 muestras procesadas · agregación de {name}
      </div>
    </div>
  );
}
