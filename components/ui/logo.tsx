import Link from "next/link";

export function Logo({
  compact = false,
  href = "/",
}: {
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link href={href} className="group flex items-center gap-3">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B1420] shadow-[0_0_24px_-8px_rgba(94,235,255,0.55)] transition group-hover:border-brand/30">
        <svg viewBox="0 0 32 32" className="h-[22px] w-[22px]" fill="none">
          <defs>
            <linearGradient id="logo-line" x1="4" y1="8" x2="28" y2="24" gradientUnits="userSpaceOnUse">
              <stop stopColor="#5EEBFF" />
              <stop offset="1" stopColor="#A78BFA" />
            </linearGradient>
          </defs>
          <path
            d="M4 20h5l2.6-8 3.8 14 2.8-10 2.2 4H28"
            stroke="url(#logo-line)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_8px_rgba(94,235,255,0.9)]" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[16px] font-semibold tracking-tight text-ink">
            Kube<span className="text-brand">Pulse</span>
          </span>
          <span className="mt-1 text-[8.5px] font-semibold uppercase tracking-[0.26em] text-slate-500">
            Fleet intelligence
          </span>
        </span>
      )}
    </Link>
  );
}
