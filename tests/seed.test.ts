import { describe, expect, it } from 'vitest';
import { MCAT_SEED_DECK_ID, mcatSeedCards, mcatSeedDeck, seedIfEmpty } from '../src/core/seed/mcat';
import { createMemoryStorage } from '../src/core/storage';

describe('MCAT seed deck', () => {
  const cards = mcatSeedCards(1000);

  it('has at least 55 cards with unique ids and fronts', () => {
    expect(cards.length).toBeGreaterThanOrEqual(55);
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    expect(new Set(cards.map((c) => c.front)).size).toBe(cards.length);
  });

  it('has no empty fronts or backs and belongs to the seed deck', () => {
    for (const c of cards) {
      expect(c.front.trim()).not.toBe('');
      expect(c.back.trim()).not.toBe('');
      expect(c.deckId).toBe(MCAT_SEED_DECK_ID);
      expect(c.tags?.length).toBe(1);
    }
  });

  it('covers every MCAT subject area', () => {
    const tags = new Set(cards.flatMap((c) => c.tags ?? []));
    expect([...tags].sort()).toEqual(
      ['Biochemistry', 'Biology', 'General Chemistry', 'Organic Chemistry', 'Physics', 'Psychology & Sociology'],
    );
  });

  it('is marked as the seed deck', () => {
    expect(mcatSeedDeck(1)).toMatchObject({ id: MCAT_SEED_DECK_ID, exam: 'MCAT', isSeed: true });
  });
});

describe('seedIfEmpty', () => {
  it('installs once and activates the deck', async () => {
    const s = createMemoryStorage();
    expect(await seedIfEmpty(s, 1000)).toBe(true);
    expect(await seedIfEmpty(s, 2000)).toBe(false);
    expect(await s.listDecks()).toHaveLength(1);
    expect((await s.listCards(MCAT_SEED_DECK_ID)).length).toBe(mcatSeedCards(0).length);
    expect((await s.getSettings()).activeDeckIds).toEqual([MCAT_SEED_DECK_ID]);
  });

  it('does nothing when the user already has a deck', async () => {
    const s = createMemoryStorage();
    await s.saveDeck({ id: 'mine', name: 'Mine', exam: 'MCAT', createdAt: 0 });
    expect(await seedIfEmpty(s)).toBe(false);
    expect(await s.listCards()).toEqual([]);
  });
});
