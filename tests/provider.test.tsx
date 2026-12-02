import { describe, expect, it } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { TempoProvider } from '../src/app/TempoProvider';
import { useTempo } from '../src/app/api';
import { createMemoryStorage } from '../src/core/storage';

function setup() {
  const storage = createMemoryStorage();
  const wrapper = ({ children }: { children: ReactNode }) => <TempoProvider storage={storage}>{children}</TempoProvider>;
  return { storage, ...renderHook(() => useTempo(), { wrapper }) };
}

describe('TempoProvider (real core)', () => {
  it('seeds the MCAT deck and starts locked', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.decks.length).toBe(1);
    expect(result.current.cardCount(result.current.decks[0].id)).toBeGreaterThanOrEqual(55);
    expect(result.current.gate.kind).toBe('locked');
  });

  it('runs the full loop: session → grade → unlock, and persists', async () => {
    const { result, storage } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(() => result.current.updateSettings({ cardsPerSession: 3, minutesEarned: 5 }));

    let queue: Awaited<ReturnType<typeof result.current.startSession>>['queue'] = [];
    await act(async () => { ({ queue } = await result.current.startSession('Instagram')); });
    expect(queue).toHaveLength(3);
    expect(new Set(queue.map((q) => q.card.id)).size).toBe(3);
    expect(result.current.gate.kind).toBe('in-session');

    for (const item of queue) {
      await act(async () => { await result.current.gradeCard(item.card.id, 'good'); });
    }
    expect(result.current.activeSession?.cardsCompleted).toBe(3);
    expect(result.current.today.cardsCompleted).toBe(3);

    let until = 0;
    await act(async () => { until = (await result.current.completeSession()).until; });
    expect(result.current.gate.kind).toBe('unlocked');
    expect(until - Date.now()).toBeGreaterThan(4 * 60_000);
    expect(result.current.today.sessionsCompleted).toBe(1);
    expect((await storage.getGate()).kind).toBe('unlocked');
  });

  it('anti-farm: a second session prefers new cards; repeats earn no score', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(() => result.current.updateSettings({ cardsPerSession: 2 }));
    let first: string[] = [];
    await act(async () => {
      const { queue } = await result.current.startSession();
      first = queue.map((q) => q.card.id);
      for (const id of first) await result.current.gradeCard(id, 'good');
      await result.current.completeSession();
    });
    await act(async () => {
      const { queue } = await result.current.startSession();
      expect(queue.some((q) => first.includes(q.card.id))).toBe(false);
      // Grading an already-counted card earns no score.
      const r = await result.current.gradeCard(first[0], 'good');
      expect(r.counted).toBe(false);
    });
  });

  it('abandoning relocks', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => { await result.current.startSession(); });
    await act(() => result.current.abandonSession());
    expect(result.current.gate.kind).toBe('locked');
  });
});
