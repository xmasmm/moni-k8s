import type {
  AlertSeverity,
  AlertStatus,
  ClusterStatus,
  WorkloadStatus,
} from "./types";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatNumber(value: number) {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatMemory(mi: number) {
  if (mi >= 1024) {
    return `${(mi / 1024).toFixed(1).replace(".", ",")} GiB`;
  }
  return `${formatNumber(mi)} MiB`;
}

export function formatCpu(millicores: number) {
  if (millicores >= 1000) {
    return `${(millicores / 1000).toFixed(1).replace(".", ",")} cores`;
  }
  return `${formatNumber(millicores)}m`;
}

export function formatCurrency(value: number) {
  return `$${formatNumber(value)}`;
}

export function percent(value: number) {
  return `${value.toFixed(1).replace(".", ",")}%`;
}

export function formatPercent(value: number) {
  const text = Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
  return `${text}%`;
}

export function usageTone(value: number) {
  if (value >= 85) return "rose";
  if (value >= 70) return "amber";
  return "mint";
}

export function usageText(value: number) {
  if (value >= 85) return "text-rose";
  if (value >= 70) return "text-amber";
  return "text-mint";
}

export function usageBar(value: number) {
  if (value >= 85) return "bg-gradient-to-r from-rose/80 to-rose";
  if (value >= 70) return "bg-gradient-to-r from-amber/70 to-amber";
  return "bg-gradient-to-r from-mint/70 to-mint";
}

export function usageHex(value: number) {
  if (value >= 85) return "#FB7185";
  if (value >= 70) return "#FBBF24";
  return "#34D399";
}

export const clusterStatusMeta: Record<
  ClusterStatus,
  { label: string; dot: string; text: string; chip: string; glow: string }
> = {
  healthy: {
    label: "Saludable",
    dot: "bg-mint",
    text: "text-mint",
    chip: "border-mint/20 bg-mint/10 text-mint",
    glow: "shadow-[0_0_12px_rgba(52,211,153,0.45)]",
  },
  warning: {
    label: "Atención",
    dot: "bg-amber",
    text: "text-amber",
    chip: "border-amber/20 bg-amber/10 text-amber",
    glow: "shadow-[0_0_12px_rgba(251,191,36,0.45)]",
  },
  critical: {
    label: "Crítico",
    dot: "bg-rose",
    text: "text-rose",
    chip: "border-rose/20 bg-rose/10 text-rose",
    glow: "shadow-[0_0_12px_rgba(251,113,133,0.45)]",
  },
};

export const workloadStatusMeta: Record<
  WorkloadStatus,
  { label: string; chip: string; dot: string }
> = {
  Running: {
    label: "Running",
    chip: "border-mint/20 bg-mint/10 text-mint",
    dot: "bg-mint",
  },
  CrashLoopBackOff: {
    label: "CrashLoopBackOff",
    chip: "border-rose/20 bg-rose/10 text-rose",
    dot: "bg-rose",
  },
  ImagePullBackOff: {
    label: "ImagePullBackOff",
    chip: "border-rose/20 bg-rose/10 text-rose",
    dot: "bg-rose",
  },
  Pending: {
    label: "Pending",
    chip: "border-amber/20 bg-amber/10 text-amber",
    dot: "bg-amber",
  },
  Completed: {
    label: "Completed",
    chip: "border-sky/20 bg-sky/10 text-sky",
    dot: "bg-sky",
  },
  Degraded: {
    label: "Degraded",
    chip: "border-amber/20 bg-amber/10 text-amber",
    dot: "bg-amber",
  },
};

export const severityMeta: Record<
  AlertSeverity,
  { label: string; chip: string; dot: string; icon: string }
> = {
  critical: {
    label: "Crítica",
    chip: "border-rose/25 bg-rose/10 text-rose",
    dot: "bg-rose",
    icon: "text-rose",
  },
  warning: {
    label: "Aviso",
    chip: "border-amber/25 bg-amber/10 text-amber",
    dot: "bg-amber",
    icon: "text-amber",
  },
  info: {
    label: "Info",
    chip: "border-sky/25 bg-sky/10 text-sky",
    dot: "bg-sky",
    icon: "text-sky",
  },
};

export const alertStatusMeta: Record<AlertStatus, { label: string; chip: string }> = {
  open: {
    label: "Abierta",
    chip: "border-rose/20 bg-rose/10 text-rose",
  },
  acknowledged: {
    label: "Reconocida",
    chip: "border-amber/20 bg-amber/10 text-amber",
  },
  resolved: {
    label: "Resuelta",
    chip: "border-mint/20 bg-mint/10 text-mint",
  },
};

export function providerColor(provider: string) {
  switch (provider) {
    case "AKS":
      return "text-sky border-sky/20 bg-sky/10";
    case "EKS":
      return "text-amber border-amber/20 bg-amber/10";
    case "GKE":
      return "text-violet border-violet/20 bg-violet/10";
    default:
      return "text-muted border-white/10 bg-white/5";
  }
}

export function healthScore(value: number) {
  return value.toFixed(2).replace(".", ",");
}
