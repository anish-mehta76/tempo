import { motion, useReducedMotion } from 'motion/react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import type { DayStat } from '../../core/types';
import { Button, Screen, Surface } from '../../design/components';
import { calm, gentle, maybe } from '../../design/motion';
import { ListGroup, PageHeader, Row, ShellPage } from '../settings/ui/controls';
import { formatMinutes, goalLine, greeting, lockLine } from './format';
import './dashboard.css';

export default function TodayScreen() {
  const t = useTempo();
  const navigate = useNavigate();

  if (t.ready && !t.settings.onboarded) return <Navigate to={routes.onboarding} replace />;

  const target = t.settings.dailyCardTarget;
  const done = t.today.cardsCompleted;
  const progress = target > 0 ? Math.min(1, done / target) : 0;
  const unlocked = t.gate.kind === 'unlocked' && t.gate.window.until > t.now;
  const resuming = !!t.activeSession;
  const dateLabel = new Date(t.now).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <ShellPage accent="ember">
      <Screen className="dash">
        <PageHeader eyebrow={`${greeting(t.now)} · ${dateLabel}`} title="Today" />

        <Surface className="dash-hero">
          <div className="dash-hero__top">
            <div className="dash-art" aria-hidden>
              <Ring progress={progress} />
              <span className="dash-art__count">{done}</span>
            </div>
            <div className="dash-hero__meta">
              <p className="eyebrow">Now playing</p>
              <h2 className="dash-hero__title">Daily goal</h2>
              <p className="text-secondary">{t.settings.exam} · {target} cards</p>
            </div>
          </div>

          <Scrubber progress={progress} left={`${done}`} right={`${target}`} label={`${done} of ${target} cards today`} />
          <p className="dash-hero__line">{goalLine(done, target)}</p>

          <div className="dash-hero__lock">
            <span className={`dash-dot${unlocked ? ' is-on' : ''}`} aria-hidden />
            <span aria-live="polite">{lockLine(t.gate, t.now)}</span>
          </div>

          <Button block variant="accent" onClick={() => navigate(resuming || t.gate.kind === 'unlocked' ? routes.review : routes.intervene)}>
            {resuming ? 'Resume session' : 'Study now'}
          </Button>
          <p className="dash-hero__hint text-footnote text-secondary">
            {t.requirement.cardsPerSession} cards earns {t.requirement.minutesEarned} minutes
          </p>
        </Surface>

        <ListGroup header="Your rhythm">
          <Row label="Streak" detail={t.streak > 0 ? 'Days in a row with a session' : 'Today is a good day to start one'}
            value={t.streak === 1 ? '1 day' : `${t.streak} days`} />
          <Row label="Time earned today" detail={`${formatMinutes(t.totalMinutesEarned)} all time`}
            value={formatMinutes(t.today.minutesEarned)} />
          <Row label="Tempo Score" detail="This week · rewards consistency, not volume"
            value={<span className="dash-score">{Math.round(t.score.total)}</span>} />
        </ListGroup>

        <ListGroup header="Last 30 days" footer={historyFooter(t.history)}>
          <History days={t.history} target={target} />
        </ListGroup>
      </Screen>
    </ShellPage>
  );
}

function historyFooter(days: DayStat[]): string {
  const active = days.filter((d) => d.cardsCompleted > 0).length;
  const met = days.filter((d) => d.goalMet).length;
  if (active === 0) return 'Your history will fill in as you study.';
  return `Active ${active} of ${days.length} days · goal met on ${met}`;
}

function Ring({ progress }: { progress: number }) {
  const reduced = useReducedMotion();
  return (
    <svg className="dash-ring" viewBox="0 0 100 100">
      <circle className="dash-ring__track" cx="50" cy="50" r="44" />
      <motion.circle
        className="dash-ring__value" cx="50" cy="50" r="44"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: Math.max(progress, 0.001) }}
        transition={maybe(reduced, gentle)}
      />
    </svg>
  );
}

function Scrubber({ progress, left, right, label }: { progress: number; left: string; right: string; label: string }) {
  const reduced = useReducedMotion();
  return (
    <div className="dash-scrub">
      <div className="dash-scrub__track" role="progressbar" aria-label={label}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <motion.div className="dash-scrub__fill" initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: progress }} transition={maybe(reduced, calm)} />
      </div>
      <div className="dash-scrub__labels text-footnote text-secondary" aria-hidden>
        <span>{left}</span><span>{right}</span>
      </div>
    </div>
  );
}

function History({ days, target }: { days: DayStat[]; target: number }) {
  const reduced = useReducedMotion();
  const max = Math.max(target, ...days.map((d) => d.cardsCompleted), 1);
  return (
    <div className="dash-history" role="img"
      aria-label={`Cards per day over the last ${days.length} days`}>
      {days.map((d, i) => {
        const h = d.cardsCompleted / max;
        const isToday = i === days.length - 1;
        return (
          <div key={d.day} className="dash-history__col" title={`${d.day}: ${d.cardsCompleted} cards`}>
            <motion.span
              className={`dash-history__bar${d.goalMet ? ' is-met' : ''}${d.cardsCompleted === 0 ? ' is-empty' : ''}${isToday ? ' is-today' : ''}`}
              initial={reduced ? false : { scaleY: 0 }}
              animate={{ scaleY: d.cardsCompleted === 0 ? 1 : Math.max(h, 0.06) }}
              transition={maybe(reduced, calm)}
            />
          </div>
        );
      })}
    </div>
  );
}
