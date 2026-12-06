import type { LucideIcon } from "lucide-react";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils";

const tones = {
  brand: {
    box: "border-brand/20 bg-brand/[0.08] text-brand",
    spark: "#5EEBFF",
  },
  violet: {
    box: "border-violet/20 bg-violet/[0.08] text-violet",
    spark: "#A78BFA",
  },
  mint: {
    box: "border-mint/20 bg-mint/[0.08] text-mint",
    spark: "#34D399",
  },
  amber: {
    box: "border-amber/20 bg-amber/[0.08] text-amber",
    spark: "#FBBF24",
  },
  rose: {
    box: "border-rose/20 bg-rose/[0.08] text-rose",
    spark: "#FB7185",
  },
};

export function KpiCard({
  label,
  value,
  suffix,
  icon: Icon,
  tone = "brand",
  meta,
  metaTone = "muted",
  spark,
}: {
  label: string;
  value: string;
  suffix?: string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  meta?: string;
  metaTone?: "muted" | "mint" | "amber" | "rose";
  spark?: number[];
}) {
  const palette = tones[tone];
  const metaClass = {
    muted: "text-slate-500",
    mint: "text-mint/90",
    amber: "text-amber/90",
    rose: "text-rose/90",
  }[metaTone];

  return (
    <div className="panel panel-hover group overflow-hidden p-4 sm:p-[18px]">
      <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-current opacity-[0.04] blur-2xl" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label truncate">{label}</p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-[26px] font-semibold leading-none tracking-tight text-white tabular-nums">
              {value}
            </span>
            {suffix && (
              <span className="text-[13px] font-medium text-slate-500">{suffix}</span>
            )}
          </div>
        </div>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            palette.box,
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-3">
        <p className={cn("flex items-center gap-1.5 text-[10.5px]", metaClass)}>
          {meta && (
            <span
              className={cn(
                "h-1 w-1 shrink-0 rounded-full",
                metaTone === "mint"
                  ? "bg-mint"
                  : metaTone === "amber"
                    ? "bg-amber"
                    : metaTone === "rose"
                      ? "bg-rose"
                      : "bg-slate-500",
              )}
            />
          )}
          {meta}
        </p>
        {spark && (
          <Sparkline
            data={spark}
            color={palette.spark}
            width={96}
            height={30}
            className="h-[30px] w-24 shrink-0 opacity-80 transition group-hover:opacity-100"
          />
        )}
      </div>
    </div>
  );
}
