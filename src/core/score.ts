/** Progress, streaks and the weekly Tempo Score. Pure TypeScript; time is passed in.
 *
 *  Anti-farm rule: a review only counts if the same card has not already been counted on the same
 *  local day. Re-reviewing a card later that day is recorded (for the SRS) but earns nothing.
 *
 *  Streak definition: consecutive local days on which the daily card goal was met
 *  (counted cards ≥ settings.dailyCardTarget). Today not being met yet does not break it.
 *
 *  Tempo Score (0–100, rolling 7 days):
 *    goals        40  daily goal progress, averaged over 7 days. Meeting the goal is worth 90% of a
 *                     day's credit; volume beyond it earns at most the remaining 10%, with
 *                     exponentially diminishing returns (2× goal ≈ 96%, 5× ≈ 99.8%).
 *    consistency  30  share of the 7 days that were active (≥1 completed session, or at least one
 *                     session's worth of counted cards).
 *    sessions     20  completed sessions per day, capped at the number needed to reach the goal.
 *    streakBonus  10  streak length, capped at 7 days.
 *  The current day can only help: the score is the better of "last 7 days including today" and
 *  "the 7 days before today", so an unfinished morning never drags the number down. */
import type { DayKey, DayStat, ID, Millis, Review, ScoreBreakdown, Session, Settings } from './types';
import { dayKey, lastDayKeys } from './dates';

/* ------------------------------------------------------------------ Anti-farm */

/** True if a review of `cardId` at `now` should count, i.e. no counted review of the same card
 *  exists on the same local day. */
export function isCounted(reviews: readonly Review[], cardId: ID, now: Millis): boolean {
  const today = dayKey(now);
  return !reviews.some((r) => r.counted && r.cardId === cardId && dayKey(r.reviewedAt) === today);
}

/** Stamps `counted` on a new review using the anti-farm rule against prior `reviews`. */
export function countReview(reviews: readonly Review[], review: Omit<Review, 'counted'>): Review {
  return { ...review, counted: isCounted(reviews, review.cardId, review.reviewedAt) };
}

/* ------------------------------------------------------------------ Daily stats */

function emptyDay(day: DayKey): DayStat {
  return { day, cardsCompleted: 0, sessionsCompleted: 0, minutesEarned: 0, goalMet: false };
}

/** One DayStat per local day for the last `days` days ending today, oldest first.
 *  Cards = counted reviews. Sessions/minutes = completed sessions, bucketed by when they ended. */
export function dayStats(
  reviews: readonly Review[],
  sessions: readonly Session[],
  settings: Pick<Settings, 'dailyCardTarget'>,
  days: number,
  now: Millis,
): DayStat[] {
  const keys = lastDayKeys(days, now);
  const byDay = new Map<DayKey, DayStat>(keys.map((k) => [k, emptyDay(k)]));
  for (const r of reviews) {
    if (!r.counted) continue;
    const stat = byDay.get(dayKey(r.reviewedAt));
    if (stat) stat.cardsCompleted += 1;
  }
  for (const s of sessions) {
    if (s.status !== 'completed') continue;
    const stat = byDay.get(dayKey(s.endedAt ?? s.startedAt));
    if (!stat) continue;
    stat.sessionsCompleted += 1;
    stat.minutesEarned += s.minutesEarned;
  }
  const target = Math.max(1, settings.dailyCardTarget);
  for (const stat of byDay.values()) stat.goalMet = stat.cardsCompleted >= target;
  return keys.map((k) => byDay.get(k)!);
}

/** Consecutive goal-met days ending today (or yesterday, if today isn't met yet).
 *  `stats` must be oldest first and end with today. */
export function streak(stats: readonly DayStat[]): number {
  let i = stats.length - 1;
  if (i >= 0 && !stats[i].goalMet) i -= 1; // today still in progress
  let n = 0;
  for (; i >= 0 && stats[i].goalMet; i--) n += 1;
  return n;
}

/** Total minutes earned from completed sessions. */
export function totalMinutesEarned(sessions: readonly Session[]): number {
  return sessions.reduce((sum, s) => sum + (s.status === 'completed' ? s.minutesEarned : 0), 0);
}

/* ------------------------------------------------------------------ Tempo Score */

export const SCORE_WEIGHTS = { goals: 40, consistency: 30, sessions: 20, streakBonus: 10 } as const;
const WEEK = 7;
const GOAL_SHARE = 0.9;

/** Credit for one day's goal progress, 0–1. Linear up to the target (0.9), then strongly
 *  diminishing: the last 0.1 approaches asymptotically. */
export function goalCredit(cards: number, target: number): number {
  const r = Math.max(0, cards) / Math.max(1, target);
  if (r <= 1) return GOAL_SHARE * r;
  return GOAL_SHARE + (1 - GOAL_SHARE) * (1 - Math.exp(-(r - 1)));
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function scoreWindow(week: readonly DayStat[], settings: Settings, streakDays: number): ScoreBreakdown {
  const target = Math.max(1, settings.dailyCardTarget);
  const perSession = Math.max(1, settings.cardsPerSession);
  const sessionsNeeded = Math.max(1, Math.ceil(target / perSession));

  let goalSum = 0;
  let activeDays = 0;
  let sessionSum = 0;
  for (const d of week) {
    goalSum += goalCredit(d.cardsCompleted, target);
    if (d.sessionsCompleted > 0 || d.cardsCompleted >= Math.min(perSession, target)) activeDays += 1;
    sessionSum += Math.min(1, d.sessionsCompleted / sessionsNeeded);
  }

  const goals = round1((SCORE_WEIGHTS.goals * goalSum) / WEEK);
  const consistency = round1((SCORE_WEIGHTS.consistency * activeDays) / WEEK);
  const sessions = round1((SCORE_WEIGHTS.sessions * sessionSum) / WEEK);
  const streakBonus = round1((SCORE_WEIGHTS.streakBonus * Math.min(streakDays, WEEK)) / WEEK);
  const total = Math.min(100, round1(goals + consistency + sessions + streakBonus));
  return { total, goals, consistency, sessions, streakBonus };
}

/** Weekly Tempo Score from daily history (oldest first, ending today — e.g. `dayStats(…, 8+, now)`).
 *  Missing days count as empty. */
export function tempoScore(history: readonly DayStat[], settings: Settings): ScoreBreakdown {
  const pad = (days: readonly DayStat[]): DayStat[] =>
    days.length >= WEEK ? days.slice(-WEEK) : [...Array.from({ length: WEEK - days.length }, () => emptyDay('')), ...days];
  const s = streak(history);
  const withToday = scoreWindow(pad(history), settings, s);
  if (history.length === 0) return withToday;
  const withoutToday = scoreWindow(pad(history.slice(0, -1)), settings, s);
  return withToday.total >= withoutToday.total ? withToday : withoutToday;
}
