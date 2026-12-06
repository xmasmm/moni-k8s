export type Point = [number, number];

export function toPoints(
  data: number[],
  width: number,
  height: number,
  min = 0,
  max = 100,
): Point[] {
  const safeMax = max === min ? min + 1 : max;
  return data.map((value, index) => [
    (index / Math.max(1, data.length - 1)) * width,
    height - ((value - min) / (safeMax - min)) * height,
  ]);
}

export function smoothPath(points: Point[], tension = 0.18) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0][0]},${points[0][1]}`;

  return points.reduce((path, point, index, all) => {
    if (index === 0) return `M ${point[0]},${point[1]}`;
    const previous = all[index - 1];
    const dx = (point[0] - previous[0]) * tension;
    return `${path} C ${previous[0] + dx},${previous[1]} ${point[0] - dx},${point[1]} ${point[0]},${point[1]}`;
  }, "");
}

export function areaPath(line: string, width: number, height: number) {
  if (!line) return "";
  const first = line.match(/M\s*([\d.]+),([\d.]+)/);
  if (!first) return "";
  return `${line} L ${width},${height} L ${first[1]},${height} Z`;
}

export function resample(data: number[], points: number) {
  if (data.length === 0) return [];
  if (data.length === points) return data;
  return Array.from({ length: points }, (_, i) => {
    const position = (i / (points - 1)) * (data.length - 1);
    const lower = Math.floor(position);
    const upper = Math.min(data.length - 1, lower + 1);
    const t = position - lower;
    return data[lower] * (1 - t) + data[upper] * t;
  });
}
