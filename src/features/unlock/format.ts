/** "14:32" style countdown for an unlock window. Pure; no DOM. */
export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Whole minutes left, rounded up (for re-syncing the Shortcuts bridge). */
export const minutesLeft = (ms: number) => Math.max(0, Math.ceil(ms / 60_000));
