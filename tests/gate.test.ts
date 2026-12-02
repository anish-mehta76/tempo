import { describe, expect, it } from 'vitest';
import {
  LOCKED, effectiveRequirement, gateReducer, isUnlocked, makeUnlockWindow, remainingMs, scheduleMatches,
} from '../src/core/gate';
import { MINUTE } from '../src/core/dates';
import { DEFAULT_SETTINGS, type GateState, type RestrictionSchedule, type Settings } from '../src/core/types';

const T0 = new Date(2026, 0, 5, 9, 0).getTime(); // Monday 09:00 local
const win = (sessionId = 's1', at = T0, minutes = 15) => makeUnlockWindow({ id: sessionId, targetApp: 'Instagram' }, minutes, at);

describe('gateReducer', () => {
  it('locked → in-session → unlocked → locked', () => {
    let g: GateState = LOCKED;
    g = gateReducer(g, { type: 'START_SESSION', sessionId: 's1', at: T0 });
    expect(g).toEqual({ kind: 'in-session', sessionId: 's1', startedAt: T0 });
    const w = win('s1', T0 + MINUTE);
    g = gateReducer(g, { type: 'COMPLETE_SESSION', window: w });
    expect(g).toEqual({ kind: 'unlocked', window: w });
    expect(w.until).toBe(T0 + 16 * MINUTE);
    g = gateReducer(g, { type: 'TICK', at: w.until - 1 });
    expect(g.kind).toBe('unlocked');
    g = gateReducer(g, { type: 'TICK', at: w.until });
    expect(g).toEqual(LOCKED);
  });

  it('abandon returns to locked', () => {
    const g = gateReducer({ kind: 'in-session', sessionId: 's1', startedAt: T0 }, { type: 'ABANDON_SESSION', at: T0 + 5 });
    expect(g).toEqual(LOCKED);
  });

  it('abandon / complete / tick are no-ops where they do not apply', () => {
    expect(gateReducer(LOCKED, { type: 'ABANDON_SESSION', at: T0 })).toBe(LOCKED);
    expect(gateReducer(LOCKED, { type: 'COMPLETE_SESSION', window: win() })).toBe(LOCKED);
    expect(gateReducer(LOCKED, { type: 'TICK', at: T0 })).toBe(LOCKED);
    const unlocked: GateState = { kind: 'unlocked', window: win() };
    expect(gateReducer(unlocked, { type: 'ABANDON_SESSION', at: T0 })).toBe(unlocked);
    const inSession: GateState = { kind: 'in-session', sessionId: 's1', startedAt: T0 };
    expect(gateReducer(inSession, { type: 'TICK', at: T0 + 999 * MINUTE })).toBe(inSession);
  });

  it('ignores a completion for a different session', () => {
    const inSession: GateState = { kind: 'in-session', sessionId: 's1', startedAt: T0 };
    expect(gateReducer(inSession, { type: 'COMPLETE_SESSION', window: win('other') })).toBe(inSession);
  });

  it('allows starting a session while unlocked, keeping the open window to resume', () => {
    const g = gateReducer({ kind: 'unlocked', window: win() }, { type: 'START_SESSION', sessionId: 's2', at: T0 + MINUTE });
    expect(g).toEqual({ kind: 'in-session', sessionId: 's2', startedAt: T0 + MINUTE, resume: win() });
  });

  it('does not keep an already-expired window', () => {
    const g = gateReducer({ kind: 'unlocked', window: win() }, { type: 'START_SESSION', sessionId: 's2', at: T0 + 15 * MINUTE });
    expect(g).toEqual({ kind: 'in-session', sessionId: 's2', startedAt: T0 + 15 * MINUTE });
  });

  it('studying while unlocked never costs earned time', () => {
    // 15 min earned at T0; at T0+5 (10 min left) study again and earn 15 more → 25 min left.
    let g: GateState = { kind: 'unlocked', window: win() };
    g = gateReducer(g, { type: 'START_SESSION', sessionId: 's2', at: T0 + 5 * MINUTE });
    const abandoned = gateReducer(g, { type: 'ABANDON_SESSION', at: T0 + 6 * MINUTE });
    expect(abandoned).toEqual({ kind: 'unlocked', window: win() });
    g = gateReducer(g, { type: 'COMPLETE_SESSION', window: win('s2', T0 + 5 * MINUTE) });
    expect(remainingMs(g, T0 + 5 * MINUTE)).toBe(25 * MINUTE);
  });

  it('abandoning after the resumed window expired locks', () => {
    let g: GateState = { kind: 'unlocked', window: win() };
    g = gateReducer(g, { type: 'START_SESSION', sessionId: 's2', at: T0 + 5 * MINUTE });
    expect(gateReducer(g, { type: 'ABANDON_SESSION', at: T0 + 20 * MINUTE })).toBe(LOCKED);
  });

  it('starting the same session again resumes it; a new id replaces it', () => {
    const inSession: GateState = { kind: 'in-session', sessionId: 's1', startedAt: T0 };
    expect(gateReducer(inSession, { type: 'START_SESSION', sessionId: 's1', at: T0 + 9 })).toBe(inSession);
    expect(gateReducer(inSession, { type: 'START_SESSION', sessionId: 's2', at: T0 + 9 })).toEqual({
      kind: 'in-session', sessionId: 's2', startedAt: T0 + 9,
    });
  });
});

describe('isUnlocked / remainingMs', () => {
  const g: GateState = { kind: 'unlocked', window: win('s1', T0, 15) };
  it('is open until exactly `until`', () => {
    expect(isUnlocked(g, T0)).toBe(true);
    expect(isUnlocked(g, T0 + 15 * MINUTE - 1)).toBe(true);
    expect(isUnlocked(g, T0 + 15 * MINUTE)).toBe(false);
    expect(isUnlocked(LOCKED, T0)).toBe(false);
  });
  it('counts down and clamps at zero', () => {
    expect(remainingMs(g, T0)).toBe(15 * MINUTE);
    expect(remainingMs(g, T0 + 14 * MINUTE)).toBe(MINUTE);
    expect(remainingMs(g, T0 + 20 * MINUTE)).toBe(0);
    expect(remainingMs(LOCKED, T0)).toBe(0);
  });
});

describe('effectiveRequirement', () => {
  const sched = (over: Partial<RestrictionSchedule>): RestrictionSchedule => ({
    id: 'x', label: 'x', days: [0, 1, 2, 3, 4, 5, 6], startMinute: 0, endMinute: 0,
    cardsPerSession: 20, minutesEarned: 5, enabled: true, ...over,
  });
  const at = (day: number, h: number, m = 0) => new Date(2026, 0, 4 + day, h, m).getTime(); // Jan 4 2026 = Sunday
  const settings = (schedules: RestrictionSchedule[]): Settings => ({ ...DEFAULT_SETTINGS, schedules });

  it('falls back to settings defaults', () => {
    expect(effectiveRequirement(settings([]), at(1, 12))).toEqual({ cardsPerSession: 10, minutesEarned: 15 });
  });

  it('applies a same-day window on listed days only, end exclusive', () => {
    const s = settings([sched({ id: 'work', days: [1, 2, 3, 4, 5], startMinute: 9 * 60, endMinute: 17 * 60 })]);
    expect(effectiveRequirement(s, at(1, 9)).scheduleId).toBe('work');
    expect(effectiveRequirement(s, at(1, 16, 59)).cardsPerSession).toBe(20);
    expect(effectiveRequirement(s, at(1, 17)).scheduleId).toBeUndefined();
    expect(effectiveRequirement(s, at(1, 8, 59)).scheduleId).toBeUndefined();
    expect(effectiveRequirement(s, at(0, 12)).scheduleId).toBeUndefined(); // Sunday
  });

  it('handles windows crossing midnight', () => {
    // Friday 22:00 → Saturday 02:00
    const night = sched({ id: 'night', days: [5], startMinute: 22 * 60, endMinute: 2 * 60, cardsPerSession: 30 });
    const s = settings([night]);
    expect(effectiveRequirement(s, at(5, 21, 59)).scheduleId).toBeUndefined();
    expect(effectiveRequirement(s, at(5, 22)).scheduleId).toBe('night');
    expect(effectiveRequirement(s, at(5, 23, 59)).scheduleId).toBe('night');
    expect(effectiveRequirement(s, at(6, 0, 30)).scheduleId).toBe('night'); // Saturday early
    expect(effectiveRequirement(s, at(6, 2)).scheduleId).toBeUndefined();
    expect(effectiveRequirement(s, at(5, 1)).scheduleId).toBeUndefined(); // Friday early: belongs to Thursday
    expect(effectiveRequirement(s, at(6, 23)).scheduleId).toBeUndefined();
  });

  it('wraps Saturday night into Sunday morning', () => {
    const night = sched({ days: [6], startMinute: 23 * 60, endMinute: 60 });
    expect(scheduleMatches(night, 0, 30)).toBe(true);
    expect(scheduleMatches(night, 1, 30)).toBe(false);
  });

  it('start == end covers the whole listed day', () => {
    const allDay = sched({ days: [3], startMinute: 0, endMinute: 0 });
    expect(scheduleMatches(allDay, 3, 0)).toBe(true);
    expect(scheduleMatches(allDay, 3, 1439)).toBe(true);
    expect(scheduleMatches(allDay, 4, 0)).toBe(false);
  });

  it('uses the first enabled match and skips disabled schedules', () => {
    const s = settings([
      sched({ id: 'off', enabled: false, cardsPerSession: 99 }),
      sched({ id: 'first', cardsPerSession: 12, minutesEarned: 8 }),
      sched({ id: 'second', cardsPerSession: 40 }),
    ]);
    expect(effectiveRequirement(s, at(2, 10))).toEqual({ cardsPerSession: 12, minutesEarned: 8, scheduleId: 'first' });
  });
});
