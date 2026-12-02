/** Storage adapter. The interface is the contract; `createIdbStorage()` is the IndexedDB
 *  implementation (idb-keyval) and `createMemoryStorage()` is an in-memory one for tests.
 *  A Supabase adapter can implement the same interface later.
 *
 *  Both implementations share one collection-per-key layout over a tiny key-value interface,
 *  so behaviour is identical. Fine for a single user's local data (thousands of reviews). */
import { createStore, del, get, set, clear as idbClear } from 'idb-keyval';
import {
  DEFAULT_SETTINGS,
  type Card, type CardState, type Deck, type GateState, type ID, type Millis, type Review, type Session, type Settings,
} from './types';

export interface TimeRange { from: Millis; to: Millis }

export interface TempoStorage {
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;

  listDecks(): Promise<Deck[]>;
  saveDeck(deck: Deck): Promise<void>;
  /** Also deletes the deck's cards and their states. */
  deleteDeck(id: ID): Promise<void>;

  listCards(deckId?: ID): Promise<Card[]>;
  saveCards(cards: Card[]): Promise<void>;
  deleteCard(id: ID): Promise<void>;

  listCardStates(): Promise<CardState[]>;
  saveCardState(state: CardState): Promise<void>;

  addReview(review: Review): Promise<void>;
  listReviews(range?: TimeRange): Promise<Review[]>;

  saveSession(session: Session): Promise<void>;
  getSession(id: ID): Promise<Session | undefined>;
  listSessions(range?: TimeRange): Promise<Session[]>;

  getGate(): Promise<GateState>;
  saveGate(gate: GateState): Promise<void>;

  /** Wipes everything (Settings → Reset). */
  clearAll(): Promise<void>;
}

/* ------------------------------------------------------------------ Key-value backend */

/** Minimal async key-value store the adapter is built on. */
export interface KeyValue {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  del(key: string): Promise<void>;
  clear(): Promise<void>;
}

const K = {
  settings: 'settings',
  decks: 'decks',
  cards: 'cards',
  states: 'cardStates',
  reviews: 'reviews',
  sessions: 'sessions',
  gate: 'gate',
} as const;

const inRange = (t: Millis, range?: TimeRange) => !range || (t >= range.from && t < range.to);

/** Upserts `items` into `list` by id, preserving order of existing items. */
function upsert<T, K>(list: T[], items: readonly T[], key: (t: T) => K): T[] {
  const index = new Map(list.map((t, i) => [key(t), i]));
  const out = list.slice();
  for (const item of items) {
    const i = index.get(key(item));
    if (i === undefined) {
      index.set(key(item), out.length);
      out.push(item);
    } else out[i] = item;
  }
  return out;
}

/** Builds a TempoStorage on any KeyValue backend. All operations run one at a time, in call order,
 *  so read-modify-write updates never interleave and reads always see earlier writes. */
export function createKvStorage(kv: KeyValue): TempoStorage {
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = chain.then(fn, fn);
    chain = run.catch(() => undefined);
    return run;
  };
  const list = async <T>(key: string): Promise<T[]> => (await kv.get<T[]>(key)) ?? [];
  const modify = <T>(key: string, fn: (items: T[]) => T[]) =>
    serial(async () => { await kv.set(key, fn(await list<T>(key))); });

  return {
    getSettings: () =>
      serial(async () => ({ ...DEFAULT_SETTINGS, ...((await kv.get<Partial<Settings>>(K.settings)) ?? {}) })),
    saveSettings: (settings) => serial(() => kv.set(K.settings, settings)),

    listDecks: () => serial(() => list<Deck>(K.decks)),
    saveDeck: (deck) => modify<Deck>(K.decks, (ds) => upsert(ds, [deck], (d) => d.id)),
    deleteDeck: (id) =>
      serial(async () => {
        const cards = await list<Card>(K.cards);
        const doomed = new Set(cards.filter((c) => c.deckId === id).map((c) => c.id));
        await kv.set(K.decks, (await list<Deck>(K.decks)).filter((d) => d.id !== id));
        await kv.set(K.cards, cards.filter((c) => c.deckId !== id));
        await kv.set(K.states, (await list<CardState>(K.states)).filter((s) => !doomed.has(s.cardId)));
        const settings = await kv.get<Settings>(K.settings);
        if (settings?.activeDeckIds?.includes(id)) {
          await kv.set(K.settings, { ...settings, activeDeckIds: settings.activeDeckIds.filter((d) => d !== id) });
        }
      }),

    listCards: (deckId) =>
      serial(async () => {
        const cards = await list<Card>(K.cards);
        return deckId === undefined ? cards : cards.filter((c) => c.deckId === deckId);
      }),
    saveCards: (cards) => modify<Card>(K.cards, (cs) => upsert(cs, cards, (c) => c.id)),
    deleteCard: (id) =>
      serial(async () => {
        await kv.set(K.cards, (await list<Card>(K.cards)).filter((c) => c.id !== id));
        await kv.set(K.states, (await list<CardState>(K.states)).filter((s) => s.cardId !== id));
      }),

    listCardStates: () => serial(() => list<CardState>(K.states)),
    saveCardState: (state) => modify<CardState>(K.states, (ss) => upsert(ss, [state], (s) => s.cardId)),

    addReview: (review) => modify<Review>(K.reviews, (rs) => upsert(rs, [review], (r) => r.id)),
    listReviews: (range) =>
      serial(async () => (await list<Review>(K.reviews)).filter((r) => inRange(r.reviewedAt, range))),

    saveSession: (session) => modify<Session>(K.sessions, (ss) => upsert(ss, [session], (s) => s.id)),
    getSession: (id) => serial(async () => (await list<Session>(K.sessions)).find((s) => s.id === id)),
    listSessions: (range) =>
      serial(async () => (await list<Session>(K.sessions)).filter((s) => inRange(s.startedAt, range))),

    getGate: () => serial(async (): Promise<GateState> => (await kv.get<GateState>(K.gate)) ?? { kind: 'locked' }),
    saveGate: (gate) => serial(() => kv.set(K.gate, gate)),

    clearAll: () => serial(() => kv.clear()),
  };
}

/* ------------------------------------------------------------------ Implementations */

/** IndexedDB storage (database 'tempo', object store 'kv'). */
export function createIdbStorage(dbName = 'tempo', storeName = 'kv'): TempoStorage {
  const store = createStore(dbName, storeName);
  return createKvStorage({
    get: (key) => get(key, store),
    set: (key, value) => set(key, value, store),
    del: (key) => del(key, store),
    clear: () => idbClear(store),
  });
}

/** In-memory storage (tests, previews). Values are deep-copied so callers can't mutate stored data. */
export function createMemoryStorage(): TempoStorage {
  const map = new Map<string, string>();
  return createKvStorage({
    async get<T>(key: string) {
      const raw = map.get(key);
      return raw === undefined ? undefined : (JSON.parse(raw) as T);
    },
    async set(key, value) { map.set(key, JSON.stringify(value)); },
    async del(key) { map.delete(key); },
    async clear() { map.clear(); },
  });
}
