/** The contract between screens and the app's data layer.
 *  Screens read everything through useTempo(); they never import storage directly.
 *  Phase 0–1: MockTempoProvider (in-memory). Phase 2: real provider backed by src/core. */
import { createContext, useContext } from 'react';
import type {
  Card, DayStat, Deck, GateState, Grade, ID, Leaderboard, ReviewItem, ScoreBreakdown,
  Session, Settings, UnlockWindow,
} from '../core/types';

export interface TempoApi {
  ready: boolean;
  /** Current time, updated about once a second (drives countdowns). */
  now: number;

  settings: Settings;
  updateSettings(patch: Partial<Settings>): Promise<void>;

  gate: GateState;

  /* Progress */
  today: DayStat;
  /** Most recent last, 30 days including today. */
  history: DayStat[];
  streak: number;
  score: ScoreBreakdown;
  totalMinutesEarned: number;

  /* Review flow */
  /** Effective requirement right now (schedules applied). */
  requirement: { cardsPerSession: number; minutesEarned: number };
  activeSession?: Session;
  /** Starts (or resumes) a session and returns its card queue. */
  startSession(targetApp?: string): Promise<{ session: Session; queue: ReviewItem[] }>;
  gradeCard(cardId: ID, grade: Grade): Promise<{ counted: boolean; session: Session }>;
  completeSession(): Promise<UnlockWindow>;
  abandonSession(): Promise<void>;
  /** Hand off to the iOS "Tempo Unlock" shortcut (no-op when shortcuts are disabled). */
  handOffUnlock(window: UnlockWindow): void;

  /* Decks */
  decks: Deck[];
  cardCount(deckId: ID): number;
  listCards(deckId: ID): Promise<Card[]>;
  saveDeck(deck: Deck): Promise<void>;
  deleteDeck(id: ID): Promise<void>;
  saveCard(card: Card): Promise<void>;
  /** Batch save (imports). */
  saveCards(cards: Card[]): Promise<void>;
  deleteCard(id: ID): Promise<void>;

  /* Social — always mock data, labeled "Preview" in the UI. */
  leaderboards: Leaderboard[];

  resetAll(): Promise<void>;
}

export const TempoContext = createContext<TempoApi | null>(null);

export function useTempo(): TempoApi {
  const api = useContext(TempoContext);
  if (!api) throw new Error('useTempo() must be used inside a Tempo provider');
  return api;
}
