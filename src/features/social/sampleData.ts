/** Fallback sample board for the Local tab, used only when the data layer has no 'local'
 *  leaderboard yet. Names are fictional. Always shown under a "Preview · sample data" label. */
import type { Leaderboard, LeaderboardEntry } from '../../core/types';

const SAMPLE_LOCAL: Omit<LeaderboardEntry, 'rank'>[] = [
  { id: 'l1', name: 'Mira T.', score: 88 },
  { id: 'l2', name: 'Oren K.', score: 84 },
  { id: 'l3', name: 'Lucía V.', score: 79 },
  { id: 'l4', name: 'Dev A.', score: 73 },
  { id: 'l5', name: 'Hana S.', score: 66 },
  { id: 'l6', name: 'Jonah P.', score: 58 },
];

export function sampleLocalBoard(regionName: string, yourScore: number): Leaderboard {
  return {
    scope: 'local',
    title: regionName,
    isMock: true,
    entries: rank([...SAMPLE_LOCAL.map((e) => ({ ...e, rank: 0 })), { id: 'you', name: 'You', score: yourScore, rank: 0, isYou: true }]),
  };
}

/** Sort by score (desc) and assign 1-based ranks. Ties share the order they came in. */
export function rank(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => b.score - a.score).map((e, i) => ({ ...e, rank: i + 1 }));
}
