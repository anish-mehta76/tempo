import { describe, expect, it } from 'vitest';
import { formatCountdown, formatMinutes, goalLine, lockLine } from '../../src/features/dashboard/format';
import { daysLabel, minuteToTime, timeToMinute, toggleDay } from '../../src/features/settings/schedule';
import { rank, sampleLocalBoard } from '../../src/features/social/sampleData';

describe('dashboard format', () => {
  it('formats countdowns', () => {
    expect(formatCountdown(14 * 60_000 + 32_000)).toBe('14:32');
    expect(formatCountdown(3_909_000)).toBe('1:05:09');
    expect(formatCountdown(-5)).toBe('0:00');
  });
  it('formats minutes', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(450)).toBe('7 h 30 min');
    expect(formatMinutes(120)).toBe('2 h');
  });
  it('describes the lock state', () => {
    const now = 1_000_000;
    expect(lockLine({ kind: 'locked' }, now)).toBe('Locked');
    const window = { sessionId: 's', startedAt: now, until: now + 872_000, minutes: 15 };
    expect(lockLine({ kind: 'unlocked', window }, now)).toBe('Unlocked · 14:32 left');
    expect(lockLine({ kind: 'unlocked', window }, now + 900_000)).toBe('Locked');
  });
  it('never uses guilt language', () => {
    for (const [d, t] of [[0, 40], [10, 40], [35, 40], [40, 40], [60, 40]]) {
      expect(goalLine(d, t)).not.toMatch(/behind|fail|missed|only|lazy/i);
    }
  });
});

describe('schedule helpers', () => {
  it('round-trips times', () => {
    expect(minuteToTime(570)).toBe('09:30');
    expect(timeToMinute('09:30')).toBe(570);
    expect(timeToMinute('25:00')).toBeUndefined();
    expect(timeToMinute('')).toBeUndefined();
  });
  it('labels days', () => {
    expect(daysLabel([1, 2, 3, 4, 5])).toBe('Weekdays');
    expect(daysLabel([6, 0])).toBe('Weekends');
    expect(daysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(daysLabel([1, 3])).toBe('Mon, Wed');
  });
  it('toggles days', () => {
    expect(toggleDay([1, 3], 2)).toEqual([1, 2, 3]);
    expect(toggleDay([1, 3], 3)).toEqual([1]);
  });
});

describe('social sample data', () => {
  it('ranks by score', () => {
    const r = rank([{ id: 'a', name: 'A', score: 1, rank: 9 }, { id: 'b', name: 'B', score: 5, rank: 9 }]);
    expect(r.map((e) => [e.id, e.rank])).toEqual([['b', 1], ['a', 2]]);
  });
  it('local sample is mock and includes you', () => {
    const b = sampleLocalBoard('Lakeport', 70);
    expect(b.isMock).toBe(true);
    expect(b.entries.filter((e) => e.isYou)).toHaveLength(1);
  });
});
