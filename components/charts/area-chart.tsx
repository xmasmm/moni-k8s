"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { areaPath, smoothPath, toPoints } from "@/lib/chart";

export interface ChartSeries {
  name: string;
  color: string;
  data: number[];
}

export function AreaChart({
  series,
  height = 240,
  max: maxProp,
  suffix = "%",
  xLabels,
  pointLabels,
  className,
}: {
  series: ChartSeries[];
  height?: number;
  max?: number;
  suffix?: string;
  xLabels?: string[];
  pointLabels?: string[];
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const length = series[0]?.data.length ?? 0;
  const plotHeight = Math.max(80, height - 30);

  const max = useMemo(() => {
    if (maxProp) return maxProp;
    const highest = Math.max(...series.flatMap((s) => s.data), 1);
    return Math.min(100, Math.ceil((highest + 4) / 10) * 10);
  }, [maxProp, series]);

  const grid = useMemo(
    () => [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(max * ratio)),
    [max],
  );

  if (length < 2) return null;

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setHover(Math.min(length - 1, Math.max(0, Math.round(ratio * (length - 1)))));
  };

  const hoverX = hover === null ? 0 : (hover / (length - 1)) * 100;
  const tooltipLeft = Math.min(82, Math.max(18, hoverX));

  return (
    <div className={cn("select-none", className)}>
      <div className="flex gap-2">
        <div
          className="relative flex-1"
          style={{ height: plotHeight }}
          onMouseMove={handleMove}
          onMouseLeave={() => setHover(null)}
        >
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {grid.map((value, index) => (
              <div
                key={`${value}-${index}`}
                className={cn(
                  "h-px w-full",
                  index === grid.length - 1
                    ? "bg-white/[0.09]"
                    : "bg-white/[0.045]",
                )}
              />
            ))}
          </div>

          <svg
            key={`${series.length}-${length}-${max}`}
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              {series.map((item, index) => (
                <linearGradient
                  key={`${item.name}-${index}`}
                  id={`area-fill-${index}-${item.color.replace(/[^a-z0-9]/gi, "")}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={item.color} stopOpacity="0.24" />
                  <stop offset="75%" stopColor={item.color} stopOpacity="0.03" />
                  <stop offset="100%" stopColor={item.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>

            {series.map((item, index) => {
              const points = toPoints(item.data, 1000, 100, 0, max);
              const line = smoothPath(points);
              return (
                <g key={item.name}>
                  <path
                    d={areaPath(line, 1000, 100)}
                    fill={`url(#area-fill-${index}-${item.color.replace(/[^a-z0-9]/gi, "")})`}
                    stroke="none"
                  />
                  <path
                    d={line}
                    fill="none"
                    stroke={item.color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>

          {hover !== null && (
            <>
              <div
                className="pointer-events-none absolute top-0 h-full w-px bg-white/20"
                style={{ left: `${hoverX}%` }}
              />
              {series.map((item) => {
                const value = item.data[hover];
                return (
                  <span
                    key={item.name}
                    className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0A101B]"
                    style={{
                      left: `${hoverX}%`,
                      top: `${100 - (value / max) * 100}%`,
                      background: item.color,
                      boxShadow: `0 0 10px ${item.color}99`,
                    }}
                  />
                );
              })}
              <div
                className="pointer-events-none absolute top-2 z-10 w-40 -translate-x-1/2 rounded-xl border border-white/10 bg-[#0B1220]/95 p-3 shadow-2xl backdrop-blur-lg"
                style={{ left: `${tooltipLeft}%` }}
              >
                <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  {pointLabels?.[hover] ?? `Punto ${hover + 1}`}
                </div>
                <div className="space-y-1.5">
                  {series.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-slate-400">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono text-[11px] font-medium tabular-nums text-ink">
                        {item.data[hover].toFixed(1).replace(".", ",")}
                        {suffix}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div
          className="relative w-8 shrink-0"
          style={{ height: plotHeight }}
          aria-hidden="true"
        >
          {grid.map((value, index) => (
            <span
              key={`${value}-label-${index}`}
              className="absolute right-0 -translate-y-1/2 font-mono text-[10px] tabular-nums text-slate-600"
              style={{ top: `${(index / (grid.length - 1)) * 100}%` }}
            >
              {value}
            </span>
          ))}
        </div>
      </div>

      {xLabels && (
        <div className="mt-2 flex justify-between pr-10 text-[10px] text-slate-600">
          {xLabels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      )}
    </div>
  );
}
