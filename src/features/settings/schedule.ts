/** Display + editing helpers for RestrictionSchedule. Pure functions. */
import type { RestrictionSchedule } from '../../core/types';

export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** 540 → "09:00" (value for <input type="time">). */
export function minuteToTime(minute: number): string {
  const m = ((Math.round(minute) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "09:30" → 570. Returns undefined for anything unparseable. */
export function timeToMinute(value: string): number | undefined {
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return undefined;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return undefined;
  return h * 60 + m;
}

/** 540 → "9:00 AM" in the user's locale. */
export function formatMinute(minute: number): string {
  const d = new Date(2000, 0, 1, Math.floor(minute / 60), minute % 60);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** [1,2,3,4,5] → "Weekdays"; [0,6] → "Weekends"; all → "Every day"; else "Mon, Wed". */
export function daysLabel(days: number[]): string {
  const set = [...new Set(days)].sort((a, b) => a - b);
  if (set.length === 0) return 'No days';
  if (set.length === 7) return 'Every day';
  if (set.join() === '1,2,3,4,5') return 'Weekdays';
  if (set.join() === '0,6') return 'Weekends';
  return set.map((d) => DAY_SHORT[d]).join(', ');
}

export function scheduleSummary(s: RestrictionSchedule): string {
  const overnight = s.endMinute <= s.startMinute ? ' (overnight)' : '';
  return `${daysLabel(s.days)} · ${formatMinute(s.startMinute)}–${formatMinute(s.endMinute)}${overnight} · ${s.cardsPerSession} cards → ${s.minutesEarned} min`;
}

export function toggleDay(days: number[], day: number): number[] {
  return days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b);
}

export function newSchedule(defaults: { cardsPerSession: number; minutesEarned: number }, id: string): RestrictionSchedule {
  return {
    id,
    label: 'Focus hours',
    days: [1, 2, 3, 4, 5],
    startMinute: 9 * 60,
    endMinute: 17 * 60,
    cardsPerSession: defaults.cardsPerSession,
    minutesEarned: defaults.minutesEarned,
    enabled: true,
  };
}

export function makeId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `sch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
