/** In-memory mock of TempoApi for building screens before src/core is wired in (Phase 2).
 *  Data here is illustrative only. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { TempoContext, type TempoApi } from './api';
import {
  DEFAULT_SETTINGS,
  type Card, type DayStat, type Deck, type GateState, type Leaderboard, type Session, type Settings,
} from '../core/types';

const DAY = 86_400_000;
const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const mockDeck: Deck = { id: 'mock-deck', name: 'MCAT Essentials (sample)', exam: 'MCAT', createdAt: 0, isSeed: true };
const mockCards: Card[] = [
  ['Which organelle produces most of a cell’s ATP?', 'The mitochondrion, via oxidative phosphorylation.'],
  ['What does a competitive inhibitor change: Km or Vmax?', 'It raises apparent Km; Vmax is unchanged.'],
  ['pH of a buffer when [A⁻] = [HA]?', 'pH = pKa.'],
  ['Which hormone lowers blood glucose?', 'Insulin.'],
  ['Unit of electrical resistance?', 'The ohm (Ω).'],
  ['Where is bile produced, and where is it stored?', 'Produced in the liver, stored in the gallbladder.'],
].map(([front, back], i) => ({ id: `mock-${i}`, deckId: mockDeck.id, front, back, createdAt: 0 }));

const mockLeaderboards: Leaderboard[] = [
  {
    scope: 'university', title: 'Universities this week', isMock: true,
    entries: [
      { id: 'u1', name: 'Northbrook University', score: 92.4, rank: 1 },
      { id: 'u2', name: 'Halden College', score: 89.1, rank: 2 },
      { id: 'u3', name: 'Westmere University', score: 86.7, rank: 3 },
    ],
  },
  {
    scope: 'friends', title: 'The Circle', isMock: true,
    entries: [
      { id: 'me', name: 'You', score: 81, rank: 1, isYou: true },
      { id: 'f1', name: 'Sam', score: 77, rank: 2 },
      { id: 'f2', name: 'Priya', score: 70, rank: 3 },
    ],
  },
];

export function MockTempoProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now());
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS, onboarded: true });
  const [gate, setGate] = useState<GateState>({ kind: 'locked' });
  const [session, setSession] = useState<Session | undefined>();
  const [decks, setDecks] = useState<Deck[]>([mockDeck]);
  const [cards, setCards] = useState<Card[]>(mockCards);
  const [todayCards, setTodayCards] = useState(14);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (gate.kind === 'unlocked' && now >= gate.window.until) setGate({ kind: 'locked' });
  }, [gate, now]);

  const api = useMemo<TempoApi>(() => {
    const today: DayStat = {
      day: dayKey(now), cardsCompleted: todayCards, sessionsCompleted: Math.floor(todayCards / 10),
      minutesEarned: Math.floor(todayCards / 10) * 15, goalMet: todayCards >= settings.dailyCardTarget,
    };
    const history: DayStat[] = Array.from({ length: 30 }, (_, i) => {
      if (i === 29) return today;
      const n = [0, 10, 20, 30, 40, 50][(i * 7) % 6];
      return { day: dayKey(now - (29 - i) * DAY), cardsCompleted: n, sessionsCompleted: n / 10, minutesEarned: (n / 10) * 15, goalMet: n >= 40 };
    });
    const requirement = { cardsPerSession: settings.cardsPerSession, minutesEarned: settings.minutesEarned };
    return {
      ready: true, now, settings, gate, today, history, streak: 6,
      score: { total: 78, goals: 30, consistency: 28, sessions: 14, streakBonus: 6 },
      totalMinutesEarned: history.reduce((s, d) => s + d.minutesEarned, 0),
      requirement,
      activeSession: session,
      async updateSettings(patch) { setSettings((s) => ({ ...s, ...patch })); },
      async startSession(targetApp) {
        const s: Session = session ?? {
          id: `s-${Date.now()}`, startedAt: Date.now(), targetApp, cardsRequired: requirement.cardsPerSession,
          cardsCompleted: 0, minutesEarned: 0, status: 'active',
        };
        setSession(s);
        setGate({ kind: 'in-session', sessionId: s.id, startedAt: s.startedAt });
        const queue = Array.from({ length: s.cardsRequired }, (_, i) => ({ card: cards[i % cards.length] }));
        return { session: s, queue };
      },
      async gradeCard() {
        if (!session) throw new Error('no active session');
        const next = { ...session, cardsCompleted: session.cardsCompleted + 1 };
        setSession(next);
        setTodayCards((n) => n + 1);
        return { counted: true, session: next };
      },
      async completeSession() {
        const start = Date.now();
        const window = { sessionId: session?.id ?? 'mock', startedAt: start, until: start + requirement.minutesEarned * 60_000, minutes: requirement.minutesEarned, targetApp: session?.targetApp };
        setSession(undefined);
        setGate({ kind: 'unlocked', window });
        return window;
      },
      async abandonSession() { setSession(undefined); setGate({ kind: 'locked' }); },
      handOffUnlock(window) { console.info('[mock] would run Tempo Unlock shortcut with', window.minutes, 'minutes'); },
      decks,
      cardCount: (id) => cards.filter((c) => c.deckId === id).length,
      async listCards(id) { return cards.filter((c) => c.deckId === id); },
      async saveDeck(d) { setDecks((ds) => [...ds.filter((x) => x.id !== d.id), d]); },
      async deleteDeck(id) { setDecks((ds) => ds.filter((x) => x.id !== id)); setCards((cs) => cs.filter((c) => c.deckId !== id)); },
      async saveCard(c) { setCards((cs) => [...cs.filter((x) => x.id !== c.id), c]); },
      async saveCards(batch) { const ids = new Set(batch.map((c) => c.id)); setCards((cs) => [...cs.filter((x) => !ids.has(x.id)), ...batch]); },
      async deleteCard(id) { setCards((cs) => cs.filter((c) => c.id !== id)); },
      leaderboards: mockLeaderboards,
      async resetAll() { setSettings({ ...DEFAULT_SETTINGS }); setTodayCards(0); },
    };
  }, [now, settings, gate, session, decks, cards, todayCards]);

  return <TempoContext.Provider value={api}>{children}</TempoContext.Provider>;
}
