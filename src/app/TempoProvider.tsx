/** Real TempoApi backed by src/core (SRS, gate, score) and IndexedDB storage. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TempoContext, type TempoApi } from './api';
import { mockLeaderboards } from './mockSocial';
import { unlockShortcutUrl } from '../core/bridge';
import { dayKey, startOfDay, DAY } from '../core/dates';
import { gateReducer, effectiveRequirement, LOCKED, makeUnlockWindow } from '../core/gate';
import { newId } from '../core/ids';
import { countReview, dayStats, streak as streakOf, tempoScore, totalMinutesEarned } from '../core/score';
import { seedIfEmpty } from '../core/seed/mcat';
import { buildQueue, schedule } from '../core/srs';
import { createIdbStorage, type TempoStorage } from '../core/storage';
import {
  DEFAULT_SETTINGS,
  type Card, type CardState, type Deck, type GateEvent, type GateState, type ID, type Review,
  type Session, type Settings,
} from '../core/types';

const HISTORY_DAYS = 30;

interface Data {
  settings: Settings;
  decks: Deck[];
  cards: Card[];
  states: Map<ID, CardState>;
  reviews: Review[];
  sessions: Session[];
  gate: GateState;
}

const EMPTY: Data = {
  settings: DEFAULT_SETTINGS, decks: [], cards: [], states: new Map(), reviews: [], sessions: [], gate: LOCKED,
};

async function load(storage: TempoStorage, now: number): Promise<Data> {
  await seedIfEmpty(storage, now);
  const from = startOfDay(now) - (HISTORY_DAYS + 7) * DAY;
  const [settings, decks, cards, states, reviews, sessions, gate] = await Promise.all([
    storage.getSettings(), storage.listDecks(), storage.listCards(), storage.listCardStates(),
    storage.listReviews({ from, to: Number.MAX_SAFE_INTEGER }), storage.listSessions(), storage.getGate(),
  ]);
  return {
    settings, decks, cards, states: new Map(states.map((s) => [s.cardId, s])), reviews, sessions,
    gate: gateReducer(gate, { type: 'TICK', at: now }),
  };
}

export function TempoProvider({ children, storage: injected }: { children: ReactNode; storage?: TempoStorage }) {
  const storage = useMemo(() => injected ?? createIdbStorage(), [injected]);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [data, setData] = useState<Data>(EMPTY);
  /** Latest data for async actions (avoids stale closures between awaits). */
  const ref = useRef(data);
  const commit = useCallback((next: Data) => { ref.current = next; setData(next); }, []);

  useEffect(() => {
    let alive = true;
    load(storage, Date.now()).then((d) => { if (alive) { commit(d); setReady(true); } });
    return () => { alive = false; };
  }, [storage, commit]);

  const dispatchGate = useCallback(async (event: GateEvent) => {
    const gate = gateReducer(ref.current.gate, event);
    if (gate === ref.current.gate) return gate;
    commit({ ...ref.current, gate });
    await storage.saveGate(gate);
    return gate;
  }, [storage, commit]);

  // Clock: drives countdowns and relocks when the window ends.
  useEffect(() => {
    const t = setInterval(() => {
      const at = Date.now();
      setNow(at);
      const g = ref.current.gate;
      if (g.kind === 'unlocked' && at >= g.window.until) void dispatchGate({ type: 'TICK', at });
    }, 1000);
    return () => clearInterval(t);
  }, [dispatchGate]);

  const day = dayKey(now);
  const derived = useMemo(() => {
    const history = dayStats(data.reviews, data.sessions, data.settings, HISTORY_DAYS, Date.now());
    return {
      history,
      today: history[history.length - 1],
      streak: streakOf(history),
      score: tempoScore(history, data.settings),
      totalMinutesEarned: totalMinutesEarned(data.sessions),
    };
    // `day` re-buckets stats at midnight.
  }, [data.reviews, data.sessions, data.settings, day]); // eslint-disable-line react-hooks/exhaustive-deps

  const api = useMemo<TempoApi>(() => {
    const { settings, gate, decks, cards } = data;
    const requirement = effectiveRequirement(settings, now);
    const activeSession = gate.kind === 'in-session'
      ? data.sessions.find((s) => s.id === gate.sessionId && s.status === 'active')
      : undefined;

    const saveSession = async (session: Session) => {
      const d = ref.current;
      commit({ ...d, sessions: [...d.sessions.filter((s) => s.id !== session.id), session] });
      await storage.saveSession(session);
    };

    return {
      ready, now, settings, gate, requirement, activeSession, decks,
      ...derived,

      async updateSettings(patch) {
        const next = { ...ref.current.settings, ...patch };
        commit({ ...ref.current, settings: next });
        await storage.saveSettings(next);
      },

      async startSession(targetApp) {
        const at = Date.now();
        const d = ref.current;
        const req = effectiveRequirement(d.settings, at);
        const g = d.gate;
        // Resume the session in progress, if any.
        let session = g.kind === 'in-session'
          ? d.sessions.find((s) => s.id === g.sessionId && s.status === 'active')
          : undefined;
        if (!session) {
          session = {
            id: newId('s'), startedAt: at, targetApp, cardsRequired: req.cardsPerSession,
            cardsCompleted: 0, minutesEarned: 0, status: 'active',
          };
          await saveSession(session);
          await dispatchGate({ type: 'START_SESSION', sessionId: session.id, at });
        }
        // Queue: active decks; skip cards already graded this session; prefer cards not yet counted today.
        const active = new Set(ref.current.settings.activeDeckIds);
        const all = ref.current.cards;
        const deckCards = all.filter((c) => active.has(c.deckId));
        const base = deckCards.length ? deckCards : all;
        const sid = session.id;
        const inSession = new Set(ref.current.reviews.filter((r) => r.sessionId === sid).map((r) => r.cardId));
        const today0 = startOfDay(at);
        const countedToday = new Set(ref.current.reviews.filter((r) => r.counted && r.reviewedAt >= today0).map((r) => r.cardId));
        const need = Math.max(1, session.cardsRequired - session.cardsCompleted);
        const pool = base.filter((c) => !inSession.has(c.id));
        const fresh = pool.filter((c) => !countedToday.has(c.id));
        const source = fresh.length >= need ? fresh : pool.length ? pool : base;
        const queue = buildQueue(source, ref.current.states, at, Math.min(need, source.length));
        return { session, queue };
      },

      async gradeCard(cardId, grade) {
        const at = Date.now();
        const d = ref.current;
        if (d.gate.kind !== 'in-session') throw new Error('No active session');
        const sid = d.gate.sessionId;
        const session = d.sessions.find((s) => s.id === sid);
        const card = d.cards.find((c) => c.id === cardId);
        if (!session || !card) throw new Error('Unknown session or card');

        const state = schedule(d.states.get(cardId), cardId, grade, at);
        const review = countReview(d.reviews, { id: newId('r'), cardId, deckId: card.deckId, sessionId: sid, grade, reviewedAt: at });
        // Session progress: each distinct card once per session. Score credit: anti-farm `counted`.
        const firstInSession = !d.reviews.some((r) => r.sessionId === sid && r.cardId === cardId);
        const nextSession = firstInSession ? { ...session, cardsCompleted: session.cardsCompleted + 1 } : session;

        const states = new Map(d.states).set(cardId, state);
        commit({
          ...d, states, reviews: [...d.reviews, review],
          sessions: d.sessions.map((s) => (s.id === sid ? nextSession : s)),
        });
        await Promise.all([storage.saveCardState(state), storage.addReview(review), storage.saveSession(nextSession)]);
        return { counted: review.counted, session: nextSession };
      },

      async completeSession() {
        const at = Date.now();
        const d = ref.current;
        if (d.gate.kind !== 'in-session') throw new Error('No active session');
        const sid = d.gate.sessionId;
        const session = d.sessions.find((s) => s.id === sid)!;
        const req = effectiveRequirement(d.settings, session.startedAt);
        const done: Session = { ...session, status: 'completed', endedAt: at, minutesEarned: req.minutesEarned };
        await saveSession(done);
        const window = makeUnlockWindow(done, req.minutesEarned, at);
        await dispatchGate({ type: 'COMPLETE_SESSION', window });
        return window;
      },

      async abandonSession() {
        const d = ref.current;
        if (d.gate.kind !== 'in-session') return;
        const sid = d.gate.sessionId;
        const session = d.sessions.find((s) => s.id === sid);
        if (session) await saveSession({ ...session, status: 'abandoned', endedAt: Date.now() });
        await dispatchGate({ type: 'ABANDON_SESSION', at: Date.now() });
      },

      handOffUnlock(window) {
        if (!ref.current.settings.shortcutsEnabled) return;
        window.minutes > 0 && (globalThis.location.href = unlockShortcutUrl(window.minutes, window.targetApp));
      },

      cardCount: (deckId) => cards.filter((c) => c.deckId === deckId).length,
      async listCards(deckId) { return ref.current.cards.filter((c) => c.deckId === deckId); },
      async saveDeck(deck) {
        const d = ref.current;
        commit({ ...d, decks: [...d.decks.filter((x) => x.id !== deck.id), deck] });
        await storage.saveDeck(deck);
      },
      async deleteDeck(id) {
        await storage.deleteDeck(id);
        const d = ref.current;
        const gone = new Set(d.cards.filter((c) => c.deckId === id).map((c) => c.id));
        const states = new Map([...d.states].filter(([k]) => !gone.has(k)));
        commit({
          ...d, states, decks: d.decks.filter((x) => x.id !== id), cards: d.cards.filter((c) => c.deckId !== id),
          settings: { ...d.settings, activeDeckIds: d.settings.activeDeckIds.filter((x) => x !== id) },
        });
      },
      async saveCard(card) {
        const d = ref.current;
        commit({ ...d, cards: [...d.cards.filter((x) => x.id !== card.id), card] });
        await storage.saveCards([card]);
      },
      async saveCards(batch) {
        const d = ref.current;
        const ids = new Set(batch.map((c) => c.id));
        commit({ ...d, cards: [...d.cards.filter((x) => !ids.has(x.id)), ...batch] });
        await storage.saveCards(batch);
      },
      async deleteCard(id) {
        const d = ref.current;
        const states = new Map(d.states);
        states.delete(id);
        commit({ ...d, states, cards: d.cards.filter((c) => c.id !== id) });
        await storage.deleteCard(id);
      },

      leaderboards: mockLeaderboards(settings, derived.score.total),

      async resetAll() {
        await storage.clearAll();
        commit(await load(storage, Date.now()));
      },
    };
  }, [ready, now, data, derived, storage, commit, dispatchGate]);

  return <TempoContext.Provider value={api}>{children}</TempoContext.Provider>;
}
