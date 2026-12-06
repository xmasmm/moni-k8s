"use client";

import { useMemo, useState } from "react";
import { Cpu, MemoryStick } from "lucide-react";
import { AreaChart } from "@/components/charts/area-chart";
import { fleetSeries } from "@/lib/mock";
import { cn } from "@/lib/utils";

const TIMEFRAMES = [
  { id: "1h", label: "1 h", points: 10 },
  { id: "24h", label: "24 h", points: 48 },
  { id: "7d", label: "7 d", points: 42 },
] as const;

type Timeframe = (typeof TIMEFRAMES)[number]["id"];

function clamp(value: number) {
  return Math.min(98, Math.max(2, value));
}

function resample(data: number[], points: number) {
  return Array.from({ length: points }, (_, index) => {
    const position = (index / (points - 1)) * (data.length - 1);
    const lower = Math.floor(position);
    const upper = Math.min(data.length - 1, lower + 1);
    const t = position - lower;
    return data[lower] * (1 - t) + data[upper] * t;
  });
}

function buildView(timeframe: Timeframe) {
  if (timeframe === "1h") {
    return {
      cpu: fleetSeries.cpu.slice(-10),
      memory: fleetSeries.memory.slice(-10),
    };
  }
  if (timeframe === "24h") {
    return { cpu: fleetSeries.cpu, memory: fleetSeries.memory };
  }
  const cpu = resample(fleetSeries.cpu, 42).map((value, index) =>
    clamp(value + Math.sin(index / 3.2) * 4.5 + Math.cos(index / 7) * 2.5),
  );
  const memory = resample(fleetSeries.memory, 42).map((value, index) =>
    clamp(value + Math.sin(index / 4.4 + 1) * 3 + 1.5),
  );
  return { cpu, memory };
}

function pointLabels(timeframe: Timeframe, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const ratio = index / (count - 1);
    if (index === count - 1) return "ahora";
    if (timeframe === "1h") return `hace ${Math.round((1 - ratio) * 60)} min`;
    if (timeframe === "24h") return `hace ${Math.round((1 - ratio) * 24)} h`;
    return `hace ${Math.round((1 - ratio) * 7 * 24)} h`;
  });
}

function axisLabels(timeframe: Timeframe) {
  if (timeframe === "1h") return ["−60 min", "−45 min", "−30 min", "−15 min", "ahora"];
  if (timeframe === "24h") return ["−24 h", "−18 h", "−12 h", "−6 h", "ahora"];
  return ["−7 d", "−5 d", "−3 d", "−1 d", "ahora"];
}

export function ResourceUsageCard() {
  const [timeframe, setTimeframe] = useState<Timeframe>("24h");
  const view = useMemo(() => buildView(timeframe), [timeframe]);

  const stats = useMemo(() => {
    const values = view.cpu;
    return {
      avg: values.reduce((sum, value) => sum + value, 0) / values.length,
      max: Math.max(...values),
      min: Math.min(...values),
    };
  }, [view]);

  const currentCpu = view.cpu[view.cpu.length - 1];
  const currentMemory = view.memory[view.memory.length - 1];

  return (
    <div className="panel overflow-hidden p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
            Consumo de recursos
          </h3>
          <p className="mt-1 text-[11px] text-slate-500">
            CPU y memoria agregadas de la flota
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/[0.07] bg-white/[0.025] p-0.5">
          {TIMEFRAMES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTimeframe(item.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[10.5px] font-medium transition",
                timeframe === item.id
                  ? "bg-white/[0.08] text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-300",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/20 bg-brand/[0.07] text-brand">
            <Cpu className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-[19px] font-semibold leading-none text-white tabular-nums">
                {currentCpu.toFixed(1).replace(".", ",")}%
              </span>
              <span className="text-[9.5px] text-slate-500">media flota</span>
            </div>
            <p className="mt-1 text-[9.5px] text-slate-500">CPU · {fleetSeries.cpu.length} muestras</p>
          </div>
        </div>

        <div className="h-8 w-px bg-white/[0.06]" />

        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet/20 bg-violet/[0.07] text-violet">
            <MemoryStick className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-[19px] font-semibold leading-none text-white tabular-nums">
                {currentMemory.toFixed(1).replace(".", ",")}%
              </span>
              <span className="text-[9.5px] text-slate-500">media flota</span>
            </div>
            <p className="mt-1 text-[9.5px] text-slate-500">Memoria · {fleetSeries.memory.length} muestras</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-3 text-[9.5px] text-slate-500">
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

      <div className="mt-4">
        <AreaChart
          series={[
            { name: "CPU", color: "#5EEBFF", data: view.cpu },
            { name: "Memoria", color: "#A78BFA", data: view.memory },
          ]}
          height={214}
          max={100}
          xLabels={axisLabels(timeframe)}
          pointLabels={pointLabels(timeframe, view.cpu.length)}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-white/[0.06] border-t border-white/[0.06] pt-3">
        {[
          { label: "Media CPU", value: stats.avg },
          { label: "Pico CPU", value: stats.max },
          { label: "Mínimo CPU", value: stats.min },
        ].map((stat) => (
          <div key={stat.label} className="px-3 first:pl-0 last:pr-0">
            <p className="text-[9.5px] uppercase tracking-wider text-slate-600">
              {stat.label}
            </p>
            <p className="mt-1 font-mono text-[12px] font-medium text-slate-300 tabular-nums">
              {stat.value.toFixed(1).replace(".", ",")}%
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
