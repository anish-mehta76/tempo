/** Tempo domain types. Pure TypeScript — no React, no DOM. Ports 1:1 to Swift.
 *  All timestamps are Unix epoch milliseconds. Calendar days are local 'YYYY-MM-DD' strings. */

export type ID = string;
export type Millis = number;
export type DayKey = string; // 'YYYY-MM-DD' (local time)

export type Exam = 'MCAT' | 'LSAT' | 'DAT' | 'GRE' | 'USMLE' | 'Other';

/* ------------------------------------------------------------------ Content */

export interface Deck {
  id: ID;
  name: string;
  description?: string;
  exam: Exam;
  createdAt: Millis;
  /** True for the bundled original seed deck. */
  isSeed?: boolean;
}

export interface Card {
  id: ID;
  deckId: ID;
  front: string;
  back: string;
  tags?: string[];
  createdAt: Millis;
}

/* ------------------------------------------------------------------ Scheduling (SRS) */

export type Grade = 'again' | 'hard' | 'good' | 'easy';
export const GRADES: readonly Grade[] = ['again', 'hard', 'good', 'easy'];

/** Per-card spaced-repetition state (SM-2-lite). Absent = new card. */
export interface CardState {
  cardId: ID;
  /** Ease factor, starts 2.5, floor 1.3. */
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  due: Millis;
  lastReviewedAt?: Millis;
}

/** A card queued for review, with its current state (undefined when new). */
export interface ReviewItem {
  card: Card;
  state?: CardState;
}

export interface Review {
  id: ID;
  cardId: ID;
  deckId: ID;
  sessionId: ID;
  grade: Grade;
  reviewedAt: Millis;
  /** False when anti-farm rules discarded it (same card already counted today). */
  counted: boolean;
}

/* ------------------------------------------------------------------ Sessions & gate */

export interface Session {
  id: ID;
  startedAt: Millis;
  endedAt?: Millis;
  /** The app the user was trying to open, e.g. 'Instagram'. */
  targetApp?: string;
  cardsRequired: number;
  /** Counted reviews only. */
  cardsCompleted: number;
  minutesEarned: number;
  status: 'active' | 'completed' | 'abandoned';
}

export interface UnlockWindow {
  sessionId: ID;
  startedAt: Millis;
  until: Millis;
  minutes: number;
  targetApp?: string;
}

/** Lock state machine: locked → in-session → unlocked(until) → locked. */
export type GateState =
  | { kind: 'locked' }
  /** `resume`: the unlock window that was still open when this session started. Abandoning
   *  returns to it; completing extends it rather than replacing it. */
  | { kind: 'in-session'; sessionId: ID; startedAt: Millis; resume?: UnlockWindow }
  | { kind: 'unlocked'; window: UnlockWindow };

export type GateEvent =
  | { type: 'START_SESSION'; sessionId: ID; at: Millis }
  | { type: 'COMPLETE_SESSION'; window: UnlockWindow }
  | { type: 'ABANDON_SESSION'; at: Millis }
  | { type: 'TICK'; at: Millis };

/* ------------------------------------------------------------------ Settings */

/** Different requirements for different times of day. Minutes are minutes since local midnight. */
export interface RestrictionSchedule {
  id: ID;
  label: string;
  /** 0 = Sunday … 6 = Saturday. */
  days: number[];
  startMinute: number;
  endMinute: number;
  cardsPerSession: number;
  minutesEarned: number;
  enabled: boolean;
}

/** Coarse, opt-in regions only (city/metro). Never precise location. */
export interface Region {
  id: ID;
  name: string; // e.g. 'Baltimore'
}

export interface Settings {
  onboarded: boolean;
  displayName: string;
  exam: Exam;
  /** Default requirement when no schedule applies. */
  cardsPerSession: number;
  minutesEarned: number;
  dailyCardTarget: number;
  restrictedApps: string[];
  schedules: RestrictionSchedule[];
  activeDeckIds: ID[];
  university?: string;
  region?: Region;
  /** Social: opt-ins, all off by default. */
  shareWithFriends: boolean;
  joinUniversityBoard: boolean;
  joinLocalBoard: boolean;
  /** Use the iOS Shortcuts bridge after a session completes. */
  shortcutsEnabled: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  displayName: 'You',
  exam: 'MCAT',
  cardsPerSession: 10,
  minutesEarned: 15,
  dailyCardTarget: 40,
  restrictedApps: ['Instagram'],
  schedules: [],
  activeDeckIds: [],
  shareWithFriends: false,
  joinUniversityBoard: false,
  joinLocalBoard: false,
  shortcutsEnabled: false,
};

export const SUPPORTED_APPS = ['Instagram', 'TikTok', 'Reddit', 'X', 'YouTube', 'Snapchat'] as const;

/* ------------------------------------------------------------------ Progress & score */

export interface DayStat {
  day: DayKey;
  /** Counted (anti-farm filtered) reviews. */
  cardsCompleted: number;
  sessionsCompleted: number;
  minutesEarned: number;
  goalMet: boolean;
}

export interface ScoreBreakdown {
  /** 0–100, weekly Tempo Score. */
  total: number;
  goals: number;
  consistency: number;
  sessions: number;
  streakBonus: number;
}

/* ------------------------------------------------------------------ Social (mock until a backend exists) */

export type LeaderboardScope = 'university' | 'friends' | 'local';

export interface LeaderboardEntry {
  id: ID;
  name: string;
  subtitle?: string;
  score: number;
  rank: number;
  isYou?: boolean;
}

export interface Leaderboard {
  scope: LeaderboardScope;
  title: string;
  entries: LeaderboardEntry[];
  /** Always true until a real backend exists — UI must label it "Preview". */
  isMock: true;
}

/** Injected clock so logic is testable and deterministic. */
export type Clock = () => Millis;
