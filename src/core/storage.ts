/** Storage adapter. The interface is the contract; Phase 1 (Agent A) supplies the IndexedDB
 *  implementation (idb-keyval). A Supabase adapter can implement the same interface later. */
import type {
  Card, CardState, Deck, GateState, ID, Millis, Review, Session, Settings,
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
