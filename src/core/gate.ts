/** Lock state machine: locked → in-session → unlocked(until) → locked.
 *  Pure reducer + helpers. Time is always passed in. */
import type {
  GateEvent, GateState, ID, Millis, RestrictionSchedule, Session, Settings, UnlockWindow,
} from './types';
import { MINUTE, localDayMinute } from './dates';

export const LOCKED: GateState = { kind: 'locked' };

/** Transitions:
 *  - START_SESSION: locked | unlocked → in-session. Starting while unlocked is allowed (earn more
 *    time); the old window is replaced by the new session. If a session is already in progress, the
 *    same id is a no-op (resume) and a different id replaces it.
 *  - COMPLETE_SESSION: in-session → unlocked(window), only if window.sessionId matches the active
 *    session. Otherwise ignored (a completion can't be forged from another state).
 *  - ABANDON_SESSION: in-session → locked. Ignored elsewhere.
 *  - TICK: unlocked → locked once `at >= window.until` (exactly at `until` is locked). */
export function gateReducer(state: GateState, event: GateEvent): GateState {
  switch (event.type) {
    case 'START_SESSION':
      if (state.kind === 'in-session' && state.sessionId === event.sessionId) return state;
      return { kind: 'in-session', sessionId: event.sessionId, startedAt: event.at };
    case 'COMPLETE_SESSION':
      if (state.kind !== 'in-session' || state.sessionId !== event.window.sessionId) return state;
      return { kind: 'unlocked', window: event.window };
    case 'ABANDON_SESSION':
      return state.kind === 'in-session' ? LOCKED : state;
    case 'TICK':
      return state.kind === 'unlocked' && event.at >= state.window.until ? LOCKED : state;
    default:
      return state;
  }
}

/** True while an unlock window is open at `now` (until is exclusive). */
export function isUnlocked(gate: GateState, now: Millis): boolean {
  return gate.kind === 'unlocked' && now < gate.window.until;
}

/** Milliseconds left in the unlock window (0 when not unlocked). */
export function remainingMs(gate: GateState, now: Millis): Millis {
  return gate.kind === 'unlocked' ? Math.max(0, gate.window.until - now) : 0;
}

/** Builds the unlock window granted by completing `session` at `now`. */
export function makeUnlockWindow(
  session: Pick<Session, 'id' | 'targetApp'>,
  minutes: number,
  now: Millis,
): UnlockWindow {
  return { sessionId: session.id, startedAt: now, until: now + minutes * MINUTE, minutes, targetApp: session.targetApp };
}

/* ------------------------------------------------------------------ Schedules */

export interface Requirement {
  cardsPerSession: number;
  minutesEarned: number;
  /** The schedule that produced this requirement, if any. */
  scheduleId?: ID;
}

/** Does `schedule` cover local weekday/minute?
 *  - start < end: same-day window [start, end).
 *  - start > end: crosses midnight. Covers [start, 24:00) on a listed day and [00:00, end) on the
 *    day after a listed day (the window "belongs" to the day it starts on).
 *  - start == end: the whole listed day. */
export function scheduleMatches(schedule: RestrictionSchedule, weekday: number, minute: number): boolean {
  const { startMinute: s, endMinute: e, days } = schedule;
  if (s === e) return days.includes(weekday);
  if (s < e) return days.includes(weekday) && minute >= s && minute < e;
  const yesterday = (weekday + 6) % 7;
  return (days.includes(weekday) && minute >= s) || (days.includes(yesterday) && minute < e);
}

/** The requirement in force at `now`: the first enabled schedule that matches the local
 *  day/minute, else the settings defaults. */
export function effectiveRequirement(settings: Settings, now: Millis): Requirement {
  const { weekday, minute } = localDayMinute(now);
  const match = settings.schedules.find((s) => s.enabled && scheduleMatches(s, weekday, minute));
  if (match) return { cardsPerSession: match.cardsPerSession, minutesEarned: match.minutesEarned, scheduleId: match.id };
  return { cardsPerSession: settings.cardsPerSession, minutesEarned: settings.minutesEarned };
}
