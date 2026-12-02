import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useTempo } from '../../app/api';
import type { Leaderboard, LeaderboardEntry, LeaderboardScope, Settings } from '../../core/types';
import { Button, Screen, Surface } from '../../design/components';
import { calm, maybe, pageTransition } from '../../design/motion';
import { PageHeader, PreviewLabel, Segmented, ShellPage } from '../settings/ui/controls';
import { rank, sampleLocalBoard } from './sampleData';
import './social.css';

const TABS: { value: LeaderboardScope; label: string }[] = [
  { value: 'university', label: 'University' },
  { value: 'friends', label: 'Circle' },
  { value: 'local', label: 'Local' },
];

/** Which opt-in controls whether you appear on each board. */
const OPT_IN: Record<LeaderboardScope, keyof Pick<Settings, 'joinUniversityBoard' | 'shareWithFriends' | 'joinLocalBoard'>> = {
  university: 'joinUniversityBoard',
  friends: 'shareWithFriends',
  local: 'joinLocalBoard',
};

const scoreText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export default function SocialScreen() {
  const t = useTempo();
  const reduced = useReducedMotion();
  const [scope, setScope] = useState<LeaderboardScope>('university');
  const joined = t.settings[OPT_IN[scope]];

  return (
    <ShellPage accent="tide">
      <Screen className="soc">
        <PageHeader eyebrow={<PreviewLabel />} title="Social" subtitle="Weekly Tempo Score. Fresh start every Sunday." />
        <Segmented label="Leaderboard" options={TABS} value={scope} onChange={setScope} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scope}
            className="soc-panel"
            initial={reduced ? false : pageTransition.initial}
            animate={pageTransition.animate}
            exit={reduced ? undefined : pageTransition.exit}
            transition={maybe(reduced, pageTransition.transition)}
          >
            {scope === 'local' && !t.settings.joinLocalBoard
              ? <LocalOptIn onJoin={(name) => t.updateSettings({ joinLocalBoard: true, region: { id: slug(name), name } })} />
              : <Board board={boardFor(scope, t.leaderboards, t.settings, t.score.total)} joined={joined}
                  onJoin={() => t.updateSettings({ [OPT_IN[scope]]: true })} scope={scope} university={t.settings.university} />}
          </motion.div>
        </AnimatePresence>

        <p className="soc-footnote text-footnote text-tertiary">
          Social is a preview. Names and scores are sample data until accounts exist. Nothing you do here is shared.
        </p>
      </Screen>
    </ShellPage>
  );
}

const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function boardFor(scope: LeaderboardScope, boards: Leaderboard[], settings: Settings, yourScore: number): Leaderboard | undefined {
  const found = boards.find((b) => b.scope === scope);
  const board = found ?? (scope === 'local' && settings.region ? sampleLocalBoard(settings.region.name, yourScore) : undefined);
  if (!board) return undefined;
  // Respect the opt-in: if you haven't joined, you don't appear.
  return settings[OPT_IN[scope]] ? board : { ...board, entries: rank(board.entries.filter((e) => !e.isYou)) };
}

function Board({ board, joined, onJoin, scope, university }: {
  board?: Leaderboard; joined: boolean; onJoin: () => void; scope: LeaderboardScope; university?: string;
}) {
  if (!board || board.entries.length === 0) {
    return (
      <Surface className="soc-card">
        <p className="text-secondary">No rankings here yet. They’ll appear once people join.</p>
      </Surface>
    );
  }
  return (
    <>
      <div className="soc-board-head">
        <h2 className="soc-board-title">{board.title}</h2>
        <PreviewLabel />
      </div>
      <Surface className="soc-list">
        <ol className="soc-rows">
          {board.entries.map((e, i) => <RankRow key={e.id} entry={e} index={i} />)}
        </ol>
      </Surface>
      {scope === 'university' && university && joined && (
        <p className="soc-note text-footnote text-secondary">You’re counting toward {university}. Rankings use per-student averages, so school size doesn’t matter.</p>
      )}
      {!joined && (
        <Surface className="soc-card soc-card--row">
          <p className="text-secondary text-subhead">
            {scope === 'friends' ? 'Your score isn’t shared with friends.' : 'You’re not on this board.'} It’s off unless you turn it on.
          </p>
          <Button size="sm" variant="secondary" onClick={onJoin}>{scope === 'friends' ? 'Share' : 'Join'}</Button>
        </Surface>
      )}
    </>
  );
}

function RankRow({ entry, index }: { entry: LeaderboardEntry; index: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.li
      className={`soc-row${entry.isYou ? ' is-you' : ''}`}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={maybe(reduced, { ...calm, delay: index * 0.04 })}
    >
      <span className="soc-row__rank">{entry.rank}</span>
      <span className="soc-row__name">
        <span>{entry.name}</span>
        {entry.subtitle && <span className="soc-row__sub">{entry.subtitle}</span>}
      </span>
      <span className="soc-row__score">{scoreText(entry.score)}</span>
    </motion.li>
  );
}

function LocalOptIn({ onJoin }: { onJoin: (regionName: string) => void }) {
  const [name, setName] = useState('');
  const trimmed = name.trim();
  return (
    <Surface className="soc-card soc-optin">
      <h2 className="soc-board-title">Local boards</h2>
      <p className="text-secondary">
        Compare your week with people nearby. Tempo uses only the city or metro name you type. It never asks for your location and never shows where you are.
      </p>
      <input className="sh-field soc-input" type="text" placeholder="City or metro, e.g. Lakeport" aria-label="City or metro"
        value={name} onChange={(e) => setName(e.target.value)} />
      <Button block variant="secondary" disabled={!trimmed} onClick={() => onJoin(trimmed)}>Join local board</Button>
      <p className="text-footnote text-tertiary">You can leave anytime in Settings.</p>
    </Surface>
  );
}
