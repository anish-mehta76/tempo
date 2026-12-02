/** Local-calendar helpers. Pure TypeScript (uses the standard `Date` object only, no DOM).
 *  "Local" means the device's current time zone; DST transitions are handled by `Date`. */
import type { DayKey, Millis } from './types';

export const MINUTE: Millis = 60_000;
export const HOUR: Millis = 60 * MINUTE;
export const DAY: Millis = 24 * HOUR;

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day of `t` as 'YYYY-MM-DD'. */
export function dayKey(t: Millis): DayKey {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight at the start of the day containing `t`. */
export function startOfDay(t: Millis): Millis {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Same local wall-clock time `n` calendar days later (DST-safe). */
export function addDays(t: Millis, n: number): Millis {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

/** Local weekday (0 = Sunday … 6 = Saturday) and minutes since local midnight. */
export function localDayMinute(t: Millis): { weekday: number; minute: number } {
  const d = new Date(t);
  return { weekday: d.getDay(), minute: d.getHours() * 60 + d.getMinutes() };
}

/** The last `count` local day keys ending with the day of `now`, oldest first. */
export function lastDayKeys(count: number, now: Millis): DayKey[] {
  const out: DayKey[] = [];
  const noonToday = startOfDay(now) + 12 * HOUR; // noon avoids DST edge cases
  for (let i = count - 1; i >= 0; i--) out.push(dayKey(addDays(noonToday, -i)));
  return out;
}
