import { cn } from "@/lib/utils";
import { areaPath, smoothPath, toPoints } from "@/lib/chart";

export function Sparkline({
  data,
  color = "#5EEBFF",
  width = 120,
  height = 36,
  fill = true,
  className,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
}) {
  if (data.length < 2) return null;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const paddedMax = max + (max - min) * 0.12;
  const paddedMin = Math.max(0, min - (max - min) * 0.12);
  const points = toPoints(data, width, height - 2, paddedMin, paddedMax).map(
    ([x, y]) => [x, y + 1] as [number, number],
  );
  const line = smoothPath(points);
  const id = `spark-${color.replace(/[^a-z0-9]/gi, "")}-${data.length}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("overflow-visible", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && (
        <path d={areaPath(line, width, height)} fill={`url(#${id})`} stroke="none" />
      )}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
