import { describe, expect, it } from 'vitest';
import { createIdbStorage, createMemoryStorage, type TempoStorage } from '../src/core/storage';
import { DEFAULT_SETTINGS, type Card, type CardState, type Deck, type Review, type Session } from '../src/core/types';

let dbCounter = 0;
const backends: Array<[string, () => TempoStorage]> = [
  ['memory', () => createMemoryStorage()],
  ['indexeddb', () => createIdbStorage(`tempo-test-${dbCounter++}`)],
];

const deck = (id: string): Deck => ({ id, name: id, exam: 'MCAT', createdAt: 1 });
const card = (id: string, deckId: string): Card => ({ id, deckId, front: `${id}?`, back: `${id}!`, createdAt: 1 });
const state = (cardId: string): CardState => ({ cardId, ease: 2.5, intervalDays: 1, reps: 1, lapses: 0, due: 100 });
const review = (id: string, at: number): Review => ({ id, cardId: 'c', deckId: 'd', sessionId: 's', grade: 'good', reviewedAt: at, counted: true });
const session = (id: string, at: number): Session => ({ id, startedAt: at, cardsRequired: 10, cardsCompleted: 0, minutesEarned: 0, status: 'active' });

describe.each(backends)('%s storage', (_name, make) => {
  it('returns defaults, and merges saved settings over defaults', async () => {
    const s = make();
    expect(await s.getSettings()).toEqual(DEFAULT_SETTINGS);
    await s.saveSettings({ ...DEFAULT_SETTINGS, displayName: 'Ana', cardsPerSession: 5 });
    expect(await s.getSettings()).toMatchObject({ displayName: 'Ana', cardsPerSession: 5, minutesEarned: 15 });
  });

  it('fills in settings fields added after data was saved', async () => {
    const s = make();
    const { shortcutsEnabled: _omit, ...old } = DEFAULT_SETTINGS;
    await s.saveSettings(old as typeof DEFAULT_SETTINGS);
    expect((await s.getSettings()).shortcutsEnabled).toBe(false);
  });

  it('upserts decks and cards', async () => {
    const s = make();
    await s.saveDeck(deck('d1'));
    await s.saveDeck({ ...deck('d1'), name: 'Renamed' });
    await s.saveDeck(deck('d2'));
    expect((await s.listDecks()).map((d) => d.name)).toEqual(['Renamed', 'd2']);

    await s.saveCards([card('a', 'd1'), card('b', 'd1'), card('c', 'd2')]);
    await s.saveCards([{ ...card('a', 'd1'), front: 'edited' }]);
    expect(await s.listCards()).toHaveLength(3);
    expect((await s.listCards('d1')).map((c) => c.front)).toEqual(['edited', 'b?']);
  });

  it('deleteDeck removes its cards, their states and its active flag', async () => {
    const s = make();
    await s.saveDeck(deck('d1'));
    await s.saveDeck(deck('d2'));
    await s.saveCards([card('a', 'd1'), card('b', 'd2')]);
    await s.saveCardState(state('a'));
    await s.saveCardState(state('b'));
    await s.saveSettings({ ...DEFAULT_SETTINGS, activeDeckIds: ['d1', 'd2'] });
    await s.deleteDeck('d1');
    expect((await s.listDecks()).map((d) => d.id)).toEqual(['d2']);
    expect((await s.listCards()).map((c) => c.id)).toEqual(['b']);
    expect((await s.listCardStates()).map((x) => x.cardId)).toEqual(['b']);
    expect((await s.getSettings()).activeDeckIds).toEqual(['d2']);
  });

  it('deleteCard removes the card and its state', async () => {
    const s = make();
    await s.saveCards([card('a', 'd1'), card('b', 'd1')]);
    await s.saveCardState(state('a'));
    await s.saveCardState({ ...state('a'), reps: 2 });
    expect(await s.listCardStates()).toEqual([{ ...state('a'), reps: 2 }]);
    await s.deleteCard('a');
    expect((await s.listCards()).map((c) => c.id)).toEqual(['b']);
    expect(await s.listCardStates()).toEqual([]);
  });

  it('filters reviews and sessions by [from, to)', async () => {
    const s = make();
    await Promise.all([s.addReview(review('r1', 10)), s.addReview(review('r2', 20)), s.addReview(review('r3', 30))]);
    expect((await s.listReviews()).map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
    expect((await s.listReviews({ from: 10, to: 30 })).map((r) => r.id)).toEqual(['r1', 'r2']);

    await s.saveSession(session('s1', 5));
    await s.saveSession(session('s2', 50));
    await s.saveSession({ ...session('s1', 5), status: 'completed' });
    expect((await s.getSession('s1'))?.status).toBe('completed');
    expect(await s.getSession('nope')).toBeUndefined();
    expect((await s.listSessions({ from: 0, to: 10 })).map((x) => x.id)).toEqual(['s1']);
  });

  it('persists the gate, defaulting to locked', async () => {
    const s = make();
    expect(await s.getGate()).toEqual({ kind: 'locked' });
    await s.saveGate({ kind: 'in-session', sessionId: 's1', startedAt: 3 });
    expect(await s.getGate()).toEqual({ kind: 'in-session', sessionId: 's1', startedAt: 3 });
  });

  it('concurrent writes do not lose updates', async () => {
    const s = make();
    await Promise.all(Array.from({ length: 20 }, (_, i) => s.saveCards([card(`c${i}`, 'd')])));
    expect(await s.listCards()).toHaveLength(20);
  });

  it('clearAll wipes everything', async () => {
    const s = make();
    await s.saveDeck(deck('d1'));
    await s.saveSettings({ ...DEFAULT_SETTINGS, onboarded: true });
    await s.clearAll();
    expect(await s.listDecks()).toEqual([]);
    expect(await s.getSettings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('IndexedDB persistence', () => {
  it('a second instance on the same database sees saved data', async () => {
    const name = `tempo-test-persist-${dbCounter++}`;
    await createIdbStorage(name).saveDeck(deck('kept'));
    expect((await createIdbStorage(name).listDecks()).map((d) => d.id)).toEqual(['kept']);
  });
});

describe('memory storage isolation', () => {
  it('returned objects are copies', async () => {
    const s = createMemoryStorage();
    await s.saveDeck(deck('d1'));
    const [d] = await s.listDecks();
    d.name = 'mutated';
    expect((await s.listDecks())[0].name).toBe('d1');
  });
});
