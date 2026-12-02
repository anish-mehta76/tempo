/** SM-2-lite spaced repetition. Pure TypeScript, deterministic (time is passed in).
 *
 *  Rules
 *  - Ease starts at 2.5 and never drops below 1.3.
 *  - again: lapse. Ease −0.20, interval reset to 0, reps reset, due again in 10 minutes.
 *           (A lapse is only counted for a card that had been learned, i.e. reps > 0.)
 *  - hard:  ease −0.15, interval × 1.2 (first review: 1 day).
 *  - good:  ease unchanged, interval × ease (first review: 1 day).
 *  - easy:  ease +0.15, interval × ease × 1.3 (first review: 4 days).
 *  - good/easy on a learned card always grow the interval by at least one day. */
import type { Card, CardState, Grade, ID, Millis, ReviewItem } from './types';
import { DAY, MINUTE } from './dates';

export const START_EASE = 2.5;
export const MIN_EASE = 1.3;
export const RELEARN_DELAY: Millis = 10 * MINUTE;
export const HARD_MULTIPLIER = 1.2;
export const EASY_BONUS = 1.3;

const EASE_DELTA: Record<Grade, number> = { again: -0.2, hard: -0.15, good: 0, easy: 0.15 };
const FIRST_INTERVAL: Record<Exclude<Grade, 'again'>, number> = { hard: 1, good: 1, easy: 4 };

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Initial state for a card that has never been reviewed. */
export function newCardState(cardId: ID, now: Millis): CardState {
  return { cardId, ease: START_EASE, intervalDays: 0, reps: 0, lapses: 0, due: now };
}

/** Returns the next scheduling state after grading a card. `state` undefined = new card. */
export function schedule(state: CardState | undefined, cardId: ID, grade: Grade, now: Millis): CardState {
  const prev = state ?? newCardState(cardId, now);
  const ease = round2(Math.max(MIN_EASE, prev.ease + EASE_DELTA[grade]));

  if (grade === 'again') {
    return {
      cardId,
      ease,
      intervalDays: 0,
      reps: 0,
      lapses: prev.lapses + (prev.reps > 0 ? 1 : 0),
      due: now + RELEARN_DELAY,
      lastReviewedAt: now,
    };
  }

  let intervalDays: number;
  if (prev.reps === 0 || prev.intervalDays <= 0) {
    intervalDays = FIRST_INTERVAL[grade];
  } else if (grade === 'hard') {
    intervalDays = Math.max(1, Math.round(prev.intervalDays * HARD_MULTIPLIER));
  } else if (grade === 'good') {
    intervalDays = Math.max(prev.intervalDays + 1, Math.round(prev.intervalDays * ease));
  } else {
    intervalDays = Math.max(prev.intervalDays + 1, Math.round(prev.intervalDays * ease * EASY_BONUS));
  }

  return {
    cardId,
    ease,
    intervalDays,
    reps: prev.reps + 1,
    lapses: prev.lapses,
    due: now + intervalDays * DAY,
    lastReviewedAt: now,
  };
}

export type CardStates = ReadonlyMap<ID, CardState> | readonly CardState[];

function toMap(states: CardStates): ReadonlyMap<ID, CardState> {
  if (states instanceof Map) return states;
  return new Map((states as readonly CardState[]).map((s) => [s.cardId, s]));
}

/** Orders cards for a session:
 *  1. due cards (due ≤ now), most overdue first;
 *  2. new cards (no state), in the given card order;
 *  3. not-yet-due cards, soonest first — so a session can always be filled.
 *  A card appears at most once, unless the deck has fewer cards than `count`,
 *  in which case the ordered list repeats until `count` is reached. */
export function buildQueue(cards: readonly Card[], states: CardStates, now: Millis, count: number): ReviewItem[] {
  if (count <= 0 || cards.length === 0) return [];
  const byId = toMap(states);

  const due: ReviewItem[] = [];
  const fresh: ReviewItem[] = [];
  const later: ReviewItem[] = [];
  const seen = new Set<ID>();
  for (const card of cards) {
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    const state = byId.get(card.id);
    if (!state) fresh.push({ card });
    else if (state.due <= now) due.push({ card, state });
    else later.push({ card, state });
  }
  const byDue = (a: ReviewItem, b: ReviewItem) => a.state!.due - b.state!.due;
  due.sort(byDue);
  later.sort(byDue);

  const ordered = [...due, ...fresh, ...later];
  const queue: ReviewItem[] = [];
  for (let i = 0; queue.length < count; i++) queue.push(ordered[i % ordered.length]);
  return queue;
}
