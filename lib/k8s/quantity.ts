const QUANTITY_RE =
  /^([+-]?(?:\d+\.?\d*|\.\d+))(?:[eE]([+-]?\d+)|(n|u|m|k|K|M|G|T|P|E|Ki|Mi|Gi|Ti|Pi|Ei))?$/;

const SUFFIX: Record<string, number> = {
  n: 1e-9,
  u: 1e-6,
  m: 1e-3,
  k: 1e3,
  K: 1e3,
  M: 1e6,
  G: 1e9,
  T: 1e12,
  P: 1e15,
  E: 1e18,
  Ki: 1024,
  Mi: 1024 ** 2,
  Gi: 1024 ** 3,
  Ti: 1024 ** 4,
  Pi: 1024 ** 5,
  Ei: 1024 ** 6,
};

/**
 * Parses a Kubernetes resource quantity into base units (cores, bytes...).
 * Unknown values return 0 so the aggregation degrades gracefully.
 */
export function parseQuantity(
  value: string | number | undefined | null,
): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (!value) return 0;

  const match = QUANTITY_RE.exec(value.trim());
  if (!match) return 0;

  const base = Number.parseFloat(match[1]);
  if (!Number.isFinite(base)) return 0;

  if (match[2]) {
    const exponent = Number.parseInt(match[2], 10);
    return base * 10 ** exponent;
  }

  const suffix = match[3] ?? "";
  return base * (SUFFIX[suffix] ?? 1);
}

export function toCpuMillicores(
  value: string | number | undefined | null,
): number {
  return Math.round(parseQuantity(value) * 1000);
}

export function toMemoryMiB(
  value: string | number | undefined | null,
): number {
  return Math.round(parseQuantity(value) / (1024 * 1024));
}
