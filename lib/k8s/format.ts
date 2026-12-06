/**
 * Compact, kubectl-like age ("12s", "4m", "3h", "6d"). Pass a shared `now`
 * so a whole table stays consistent between renders.
 */
export function formatAge(
  iso: string | null | undefined,
  now: number = Date.now(),
): string {
  if (!iso) return "—";

  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return "—";

  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;

  return `${Math.floor(months / 12)}y`;
}
