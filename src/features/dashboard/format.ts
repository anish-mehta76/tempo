/** Display formatting for the Today screen. Pure functions, easy to test. */
import type { GateState } from '../../core/types';

/** 872000 → "14:32"; over an hour → "1:05:09". */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** 45 → "45 min", 450 → "7 h 30 min", 120 → "2 h". */
export function formatMinutes(min: number): string {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function lockLine(gate: GateState, now: number): string {
  switch (gate.kind) {
    case 'unlocked': {
      const left = gate.window.until - now;
      return left > 0 ? `Unlocked · ${formatCountdown(left)} left` : 'Locked';
    }
    case 'in-session':
      return 'Session in progress';
    default:
      return 'Locked';
  }
}

export function greeting(now: number): string {
  const h = new Date(now).getHours();
  if (h < 5) return 'Late night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Encouraging line for today's progress. Never guilt. */
export function goalLine(done: number, target: number): string {
  if (target <= 0) return `${done} cards today`;
  if (done >= target) return done > target ? 'Goal reached. Everything now is a bonus.' : 'Goal reached. Nicely done.';
  if (done === 0) return 'A fresh start. One short session gets you going.';
  const left = target - done;
  if (done / target >= 0.75) return `Almost there: ${left} to go.`;
  return `${left} cards to today’s goal.`;
}
