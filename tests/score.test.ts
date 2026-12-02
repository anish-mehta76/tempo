import { describe, expect, it } from 'vitest';
import {
  SCORE_WEIGHTS, countReview, dayStats, goalCredit, isCounted, streak, tempoScore, totalMinutesEarned,
} from '../src/core/score';
import { addDays, dayKey } from '../src/core/dates';
import { DEFAULT_SETTINGS, type DayStat, type Review, type Session, type Settings } from '../src/core/types';

const NOW = new Date(2026, 0, 10, 15, 0).getTime();
const settings: Settings = { ...DEFAULT_SETTINGS, dailyCardTarget: 40, cardsPerSession: 10 };
let n = 0;
const review = (cardId: string, at: number, counted = true): Review => ({
  id: `r${n++}`, cardId, deckId: 'd', sessionId: 's', grade: 'good', reviewedAt: at, counted,
});
const session = (at: number, status: Session['status'] = 'completed', minutes = 15): Session => ({
  id: `s${n++}`, startedAt: at - 60_000, endedAt: at, cardsRequired: 10, cardsCompleted: 10, minutesEarned: minutes, status,
});
const day = (cards: number, sessions = Math.floor(cards / 10), target = 40): DayStat => ({
  day: '', cardsCompleted: cards, sessionsCompleted: sessions, minutesEarned: sessions * 15, goalMet: cards >= target,
});

describe('anti-farm', () => {
  it('same card twice on the same day counts once', () => {
    const reviews: Review[] = [];
    const first = countReview(reviews, { id: 'a', cardId: 'c1', deckId: 'd', sessionId: 's', grade: 'good', reviewedAt: NOW });
    expect(first.counted).toBe(true);
    reviews.push(first);
    const again = countReview(reviews, { id: 'b', cardId: 'c1', deckId: 'd', sessionId: 's', grade: 'easy', reviewedAt: NOW + 3_600_000 });
    expect(again.counted).toBe(false);
    expect(isCounted(reviews, 'c2', NOW)).toBe(true);
  });

  it('the next day counts again', () => {
    const reviews = [review('c1', NOW)];
    expect(isCounted(reviews, 'c1', addDays(NOW, 1))).toBe(true);
  });

  it('uses local calendar days, not 24h windows', () => {
    const lateNight = new Date(2026, 0, 10, 23, 50).getTime();
    const justAfterMidnight = new Date(2026, 0, 11, 0, 5).getTime();
    expect(isCounted([review('c1', lateNight)], 'c1', justAfterMidnight)).toBe(true);
  });

  it('an uncounted earlier review does not block', () => {
    expect(isCounted([review('c1', NOW, false)], 'c1', NOW)).toBe(true);
  });
});

describe('dayStats', () => {
  it('buckets counted reviews and completed sessions by local day, oldest first', () => {
    const yesterday = addDays(NOW, -1);
    const reviews = [
      review('a', NOW), review('b', NOW), review('a', NOW, false),
      review('a', yesterday), review('x', addDays(NOW, -30)),
    ];
    const sessions = [session(NOW), session(yesterday), session(NOW, 'abandoned'), session(NOW, 'active')];
    const stats = dayStats(reviews, sessions, { dailyCardTarget: 2 }, 3, NOW);
    expect(stats.map((s) => s.day)).toEqual([dayKey(addDays(NOW, -2)), dayKey(yesterday), dayKey(NOW)]);
    expect(stats[2]).toEqual({ day: dayKey(NOW), cardsCompleted: 2, sessionsCompleted: 1, minutesEarned: 15, goalMet: true });
    expect(stats[1]).toMatchObject({ cardsCompleted: 1, sessionsCompleted: 1, goalMet: false });
    expect(stats[0]).toMatchObject({ cardsCompleted: 0, sessionsCompleted: 0, goalMet: false });
  });

  it('totalMinutesEarned counts only completed sessions', () => {
    expect(totalMinutesEarned([session(NOW), session(NOW, 'abandoned'), session(NOW, 'completed', 5)])).toBe(20);
  });
});

describe('streak (consecutive goal-met days)', () => {
  it('today not yet met does not break the streak', () => {
    expect(streak([day(40), day(40), day(40), day(5)])).toBe(3);
  });
  it('today met extends it', () => {
    expect(streak([day(40), day(40), day(40), day(40)])).toBe(4);
  });
  it('a missed past day breaks it', () => {
    expect(streak([day(40), day(0), day(40), day(10)])).toBe(1);
    expect(streak([day(40), day(40), day(0), day(10)])).toBe(0);
  });
  it('empty history is zero', () => {
    expect(streak([])).toBe(0);
  });
});

describe('tempoScore', () => {
  it('is 0 with no activity and stays within 0–100', () => {
    expect(tempoScore(Array.from({ length: 8 }, () => day(0)), settings).total).toBe(0);
    const max = tempoScore(Array.from({ length: 30 }, () => day(10_000, 50)), settings);
    expect(max.total).toBeLessThanOrEqual(100);
    expect(max.total).toBeGreaterThan(95);
  });

  it('meeting the goal every day scores high', () => {
    const s = tempoScore(Array.from({ length: 14 }, () => day(40, 4)), settings);
    expect(s.consistency).toBe(SCORE_WEIGHTS.consistency);
    expect(s.sessions).toBe(SCORE_WEIGHTS.sessions);
    expect(s.streakBonus).toBe(SCORE_WEIGHTS.streakBonus);
    expect(s.goals).toBe(36);
    expect(s.total).toBe(96);
  });

  it('volume beyond the target has strongly diminishing returns', () => {
    expect(goalCredit(40, 40)).toBeCloseTo(0.9);
    expect(goalCredit(80, 40) - goalCredit(40, 40)).toBeLessThan(0.07);
    expect(goalCredit(400, 40)).toBeLessThan(1);
    expect(goalCredit(20, 40)).toBeCloseTo(0.45);
    const steady = tempoScore(Array.from({ length: 8 }, () => day(40, 4)), settings).total;
    const farmed = tempoScore(Array.from({ length: 8 }, () => day(400, 40)), settings).total;
    expect(farmed - steady).toBeLessThan(5);
  });

  it('consistency beats cramming the same volume into one day', () => {
    const steady = [day(0), ...Array.from({ length: 7 }, () => day(40, 4))];
    const cram = [day(0), day(280, 28), ...Array.from({ length: 6 }, () => day(0))];
    expect(tempoScore(steady, settings).total).toBeGreaterThan(tempoScore(cram, settings).total * 2);
  });

  it('an unfinished today never lowers the score', () => {
    const past = Array.from({ length: 7 }, () => day(40, 4));
    const morning = tempoScore([...past, day(0, 0)], settings);
    const lastNight = tempoScore([day(0), ...past], settings);
    expect(morning.total).toBe(lastNight.total);
  });

  it('pads short histories with empty days', () => {
    const s = tempoScore([day(40, 4)], settings);
    expect(s.consistency).toBeCloseTo(30 / 7, 1);
    expect(s.total).toBeGreaterThan(0);
  });
});
