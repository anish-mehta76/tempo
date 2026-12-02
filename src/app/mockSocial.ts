/** Social leaderboards — MOCK DATA until a backend exists. All names are fictional and the UI
 *  labels every board "Preview · sample data". The user's own row uses their real Tempo Score. */
import type { Leaderboard, LeaderboardEntry, Settings } from '../core/types';

const rank = (entries: Omit<LeaderboardEntry, 'rank'>[]): LeaderboardEntry[] =>
  [...entries].sort((a, b) => b.score - a.score).map((e, i) => ({ ...e, rank: i + 1 }));

const SAMPLE_SCHOOLS: Omit<LeaderboardEntry, 'rank'>[] = [
  { id: 'u-northbrook', name: 'Northbrook University', subtitle: '412 students', score: 92.4 },
  { id: 'u-halden', name: 'Halden College', subtitle: '238 students', score: 89.1 },
  { id: 'u-westmere', name: 'Westmere University', subtitle: '511 students', score: 86.7 },
  { id: 'u-larkspur', name: 'Larkspur Institute', subtitle: '174 students', score: 83.2 },
  { id: 'u-ashford', name: 'Ashford State', subtitle: '650 students', score: 79.8 },
];

const SAMPLE_FRIENDS: Omit<LeaderboardEntry, 'rank'>[] = [
  { id: 'f-sam', name: 'Sam', subtitle: 'MCAT · 9-day streak', score: 84 },
  { id: 'f-priya', name: 'Priya', subtitle: 'MCAT · 4-day streak', score: 77 },
  { id: 'f-theo', name: 'Theo', subtitle: 'DAT · 2-day streak', score: 61 },
  { id: 'f-ines', name: 'Inès', subtitle: 'GRE · 6-day streak', score: 70 },
];

export function mockLeaderboards(settings: Settings, yourScore: number): Leaderboard[] {
  const you = { id: 'you', name: settings.displayName || 'You', score: yourScore, isYou: true };
  const schools = settings.university
    ? [...SAMPLE_SCHOOLS, { id: 'u-yours', name: settings.university, subtitle: 'Your school', score: Math.max(60, yourScore), isYou: true }]
    : SAMPLE_SCHOOLS;
  return [
    { scope: 'university', title: 'Universities this week', isMock: true, entries: rank(schools) },
    { scope: 'friends', title: 'The Circle', isMock: true, entries: rank([you, ...SAMPLE_FRIENDS]) },
  ];
}
