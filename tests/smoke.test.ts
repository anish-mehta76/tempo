import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, GRADES } from '../src/core/types';

describe('contract', () => {
  it('has sane defaults', () => {
    expect(DEFAULT_SETTINGS.cardsPerSession).toBe(10);
    expect(DEFAULT_SETTINGS.minutesEarned).toBe(15);
    expect(DEFAULT_SETTINGS.joinLocalBoard).toBe(false);
    expect(GRADES).toEqual(['again', 'hard', 'good', 'easy']);
  });
});
