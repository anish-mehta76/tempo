import { describe, expect, it } from 'vitest';
import { MIN_EASE, RELEARN_DELAY, START_EASE, buildQueue, schedule } from '../src/core/srs';
import { DAY, MINUTE } from '../src/core/dates';
import type { Card, CardState } from '../src/core/types';

const NOW = new Date(2026, 0, 5, 9, 0).getTime();
const card = (id: string): Card => ({ id, deckId: 'd', front: id, back: id, createdAt: 0 });

describe('schedule', () => {
  it('new card graded good is due in 1 day with starting ease', () => {
    const s = schedule(undefined, 'c', 'good', NOW);
    expect(s).toMatchObject({ cardId: 'c', ease: START_EASE, intervalDays: 1, reps: 1, lapses: 0, lastReviewedAt: NOW });
    expect(s.due).toBe(NOW + DAY);
  });

  it('first intervals per grade', () => {
    expect(schedule(undefined, 'c', 'hard', NOW).intervalDays).toBe(1);
    expect(schedule(undefined, 'c', 'easy', NOW).intervalDays).toBe(4);
    expect(schedule(undefined, 'c', 'easy', NOW).ease).toBeCloseTo(2.65);
    expect(schedule(undefined, 'c', 'hard', NOW).ease).toBeCloseTo(2.35);
  });

  it('good grows the interval by the ease factor', () => {
    let s = schedule(undefined, 'c', 'good', NOW); // 1
    s = schedule(s, 'c', 'good', s.due); // round(1*2.5)=3
    expect(s.intervalDays).toBe(3);
    s = schedule(s, 'c', 'good', s.due); // round(3*2.5)=8
    expect(s.intervalDays).toBe(8);
    expect(s.reps).toBe(3);
  });

  it('hard grows slowly, easy grows fastest', () => {
    const base: CardState = { cardId: 'c', ease: 2.5, intervalDays: 10, reps: 3, lapses: 0, due: NOW };
    const hard = schedule(base, 'c', 'hard', NOW).intervalDays;
    const good = schedule(base, 'c', 'good', NOW).intervalDays;
    const easy = schedule(base, 'c', 'easy', NOW).intervalDays;
    expect(hard).toBe(12);
    expect(good).toBe(25);
    expect(easy).toBe(Math.round(10 * 2.65 * 1.3));
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });

  it('again is a lapse: interval reset, due in 10 minutes', () => {
    const base: CardState = { cardId: 'c', ease: 2.5, intervalDays: 20, reps: 4, lapses: 1, due: NOW };
    const s = schedule(base, 'c', 'again', NOW);
    expect(s).toMatchObject({ intervalDays: 0, reps: 0, lapses: 2, ease: 2.3 });
    expect(s.due).toBe(NOW + RELEARN_DELAY);
    expect(RELEARN_DELAY).toBe(10 * MINUTE);
    // relearning: next good is 1 day
    expect(schedule(s, 'c', 'good', s.due).intervalDays).toBe(1);
  });

  it('again on a brand-new card is not counted as a lapse', () => {
    expect(schedule(undefined, 'c', 'again', NOW).lapses).toBe(0);
  });

  it('ease never drops below the 1.3 floor', () => {
    let s: CardState | undefined;
    for (let i = 0; i < 20; i++) s = schedule(s, 'c', i % 2 ? 'again' : 'hard', NOW);
    expect(s!.ease).toBe(MIN_EASE);
  });

  it('good with ease at floor still grows by at least one day', () => {
    const base: CardState = { cardId: 'c', ease: 1.3, intervalDays: 1, reps: 1, lapses: 3, due: NOW };
    expect(schedule(base, 'c', 'good', NOW).intervalDays).toBe(2);
  });
});

describe('buildQueue', () => {
  const st = (cardId: string, due: number): CardState => ({ cardId, ease: 2.5, intervalDays: 1, reps: 1, lapses: 0, due });

  it('orders due (most overdue first), then new, then soonest-not-due', () => {
    const cards = ['a', 'b', 'c', 'd', 'e', 'f'].map(card);
    const states = [st('a', NOW + 2 * DAY), st('b', NOW - DAY), st('c', NOW - 3 * DAY), st('d', NOW + DAY)];
    const q = buildQueue(cards, states, NOW, 6).map((i) => i.card.id);
    expect(q).toEqual(['c', 'b', 'e', 'f', 'd', 'a']);
  });

  it('counts a card due exactly now as due', () => {
    const q = buildQueue([card('n'), card('x')], [st('x', NOW)], NOW, 2);
    expect(q.map((i) => i.card.id)).toEqual(['x', 'n']);
    expect(q[0].state?.cardId).toBe('x');
    expect(q[1].state).toBeUndefined();
  });

  it('truncates to count with no duplicates when the deck is large enough', () => {
    const cards = Array.from({ length: 30 }, (_, i) => card(`c${i}`));
    const q = buildQueue(cards, new Map(), NOW, 10);
    expect(q).toHaveLength(10);
    expect(new Set(q.map((i) => i.card.id)).size).toBe(10);
  });

  it('fills from not-yet-due cards when nothing is due or new', () => {
    const cards = ['a', 'b', 'c'].map(card);
    const states = [st('a', NOW + 3 * DAY), st('b', NOW + DAY), st('c', NOW + 2 * DAY)];
    expect(buildQueue(cards, states, NOW, 2).map((i) => i.card.id)).toEqual(['b', 'c']);
  });

  it('repeats cards only when the deck is smaller than count', () => {
    const q = buildQueue(['a', 'b', 'c'].map(card), [], NOW, 7).map((i) => i.card.id);
    expect(q).toEqual(['a', 'b', 'c', 'a', 'b', 'c', 'a']);
  });

  it('handles empty decks and zero counts', () => {
    expect(buildQueue([], [], NOW, 10)).toEqual([]);
    expect(buildQueue([card('a')], [], NOW, 0)).toEqual([]);
  });
});
