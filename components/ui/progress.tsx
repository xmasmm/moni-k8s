import { cn, usageBar } from "@/lib/utils";

export function Progress({
  value,
  className,
  barClassName,
  tone,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  tone?: "brand" | "violet" | "mint" | "auto";
}) {
  const auto = tone === "auto" || !tone;
  const toneClass =
    tone === "brand"
      ? "bg-gradient-to-r from-brand/70 to-brand"
      : tone === "violet"
        ? "bg-gradient-to-r from-violet/70 to-violet"
        : tone === "mint"
          ? "bg-gradient-to-r from-mint/70 to-mint"
          : usageBar(value);

  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700 ease-out",
          auto ? toneClass : barClassName ?? toneClass,
        )}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
