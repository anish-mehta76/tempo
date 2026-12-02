import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import { SUPPORTED_APPS, type Exam, type Settings } from '../../core/types';
import { Button, Screen } from '../../design/components';
import { calm, maybe, pageTransition } from '../../design/motion';
import { ListGroup, Row, ShellPage, StepperRow, ToggleRow } from '../settings/ui/controls';
import { InstallSteps, ShortcutsGuide } from './SetupGuide';
import './onboarding.css';

const EXAMS: { value: Exam; detail: string }[] = [
  { value: 'MCAT', detail: 'Medical College Admission Test' },
  { value: 'LSAT', detail: 'Law School Admission Test' },
  { value: 'DAT', detail: 'Dental Admission Test' },
  { value: 'GRE', detail: 'Graduate Record Examinations' },
  { value: 'USMLE', detail: 'Medical licensing exams' },
  { value: 'Other', detail: 'Bring your own cards' },
];

const STEPS = ['welcome', 'exam', 'apps', 'rules', 'community', 'install', 'done'] as const;
type Step = (typeof STEPS)[number];

/** The settings onboarding edits, kept as a draft and saved as the user moves forward. */
type Draft = Pick<Settings,
  'exam' | 'restrictedApps' | 'cardsPerSession' | 'minutesEarned' | 'dailyCardTarget' |
  'university' | 'region' | 'shareWithFriends' | 'joinUniversityBoard' | 'joinLocalBoard' | 'shortcutsEnabled'>;

const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default function OnboardingScreen() {
  const { settings, updateSettings } = useTempo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft>(() => ({
    exam: settings.exam,
    restrictedApps: settings.restrictedApps,
    cardsPerSession: settings.cardsPerSession,
    minutesEarned: settings.minutesEarned,
    dailyCardTarget: settings.dailyCardTarget,
    university: settings.university,
    region: settings.region,
    shareWithFriends: settings.shareWithFriends,
    joinUniversityBoard: settings.joinUniversityBoard,
    joinLocalBoard: settings.joinLocalBoard,
    shortcutsEnabled: settings.shortcutsEnabled,
  }));
  const step: Step = STEPS[index];
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const persist = async () => {
    const university = draft.university?.trim() || undefined;
    const regionName = draft.region?.name.trim();
    const region = draft.joinLocalBoard && regionName ? { id: slug(regionName), name: regionName } : undefined;
    await updateSettings({ ...draft, university, region, joinLocalBoard: draft.joinLocalBoard && !!region });
  };

  const next = async () => {
    if (index > 0) await persist();
    setIndex((i) => Math.min(i + 1, STEPS.length - 1));
  };
  const back = () => setIndex((i) => Math.max(i - 1, 0));
  const finish = async () => {
    await persist();
    await updateSettings({ onboarded: true });
    navigate(routes.today, { replace: true });
  };

  const canContinue = step !== 'apps' || draft.restrictedApps.length > 0;
  const firstApp = draft.restrictedApps[0] ?? 'your apps';

  return (
    <ShellPage accent="dusk">
      <Screen bare className="ob">
        <div className="ob-top">
          {index > 0 && step !== 'done' ? (
            <button type="button" className="ob-back" onClick={back}>Back</button>
          ) : <span />}
          <div className="ob-progress" aria-label={`Step ${index + 1} of ${STEPS.length}`}>
            {STEPS.map((s, i) => (
              <span key={s} className="ob-progress__seg">
                <motion.span
                  className="ob-progress__fill"
                  initial={false}
                  animate={{ scaleX: i <= index ? 1 : 0 }}
                  transition={maybe(reduced, calm)}
                />
              </span>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={step}
            className="ob-page"
            initial={reduced ? false : pageTransition.initial}
            animate={pageTransition.animate}
            exit={reduced ? undefined : pageTransition.exit}
            transition={maybe(reduced, pageTransition.transition)}
          >
            {step === 'welcome' && (
              <div className="ob-welcome">
                <div className="ob-welcome__art" aria-hidden />
                <p className="eyebrow">Tempo</p>
                <h1 className="ob-hero">Find your rhythm.<br />Make your time count.</h1>
                <p className="text-secondary">
                  When you reach for a distracting app, Tempo offers a short set of flashcards first.
                  Finish them and the time is yours.
                </p>
              </div>
            )}

            {step === 'exam' && (
              <>
                <Title title="What are you studying for?" subtitle="We’ll start you with a matching deck. You can add your own anytime." />
                <div role="radiogroup" aria-label="Exam">
                  <ListGroup>
                    {EXAMS.map((e) => (
                      <Row key={e.value} label={e.value} detail={e.detail} onClick={() => set({ exam: e.value })}>
                        <Check on={draft.exam === e.value} label={e.value} />
                      </Row>
                    ))}
                  </ListGroup>
                </div>
              </>
            )}

            {step === 'apps' && (
              <>
                <Title title="Which apps pull you in?" subtitle="Opening these will start a short session first. Pick at least one." />
                <ListGroup footer="You can change this anytime in Settings.">
                  {SUPPORTED_APPS.map((app) => {
                    const on = draft.restrictedApps.includes(app);
                    return (
                      <ToggleRow key={app} label={app} checked={on}
                        onChange={(v) => set({ restrictedApps: v ? [...draft.restrictedApps, app] : draft.restrictedApps.filter((a) => a !== app) })} />
                    );
                  })}
                </ListGroup>
              </>
            )}

            {step === 'rules' && (
              <>
                <Title title="Set your rhythm" subtitle={`${draft.cardsPerSession} cards earns ${draft.minutesEarned} minutes of ${firstApp}.`} />
                <ListGroup footer="Schedules for different times of day live in Settings.">
                  <StepperRow label="Cards per session" value={draft.cardsPerSession} min={1} max={50}
                    onChange={(v) => set({ cardsPerSession: v })} />
                  <StepperRow label="Minutes earned" value={draft.minutesEarned} min={5} max={60} step={5}
                    onChange={(v) => set({ minutesEarned: v })} />
                  <StepperRow label="Daily card goal" value={draft.dailyCardTarget} min={10} max={300} step={10}
                    onChange={(v) => set({ dailyCardTarget: v })} />
                </ListGroup>
              </>
            )}

            {step === 'community' && (
              <>
                <Title title="Study alongside others" subtitle="Optional. Everything here is off unless you turn it on." />
                <ListGroup header="University">
                  <input className="sh-field" type="text" placeholder="Your university (optional)" aria-label="University"
                    value={draft.university ?? ''} onChange={(e) => set({ university: e.target.value })} autoComplete="organization" />
                </ListGroup>
                <ListGroup header="Sharing" footer="Local boards use only the city or metro name you type. Tempo never asks for your location.">
                  <ToggleRow label="Share with friends" detail="Your score in The Circle." checked={draft.shareWithFriends}
                    onChange={(v) => set({ shareWithFriends: v })} />
                  <ToggleRow label="University board" detail="Count toward your school’s weekly ranking." checked={draft.joinUniversityBoard}
                    onChange={(v) => set({ joinUniversityBoard: v })} />
                  <ToggleRow label="Local board" detail="Compare with people in your area." checked={draft.joinLocalBoard}
                    onChange={(v) => set({ joinLocalBoard: v })} />
                  {draft.joinLocalBoard && (
                    <input className="sh-field" type="text" placeholder="City or metro, e.g. Lakeport" aria-label="City or metro"
                      value={draft.region?.name ?? ''} onChange={(e) => set({ region: { id: slug(e.target.value), name: e.target.value } })} />
                  )}
                </ListGroup>
              </>
            )}

            {step === 'install' && (
              <>
                <Title title="Put Tempo on your iPhone" subtitle="Install it, then let Shortcuts open Tempo when a restricted app launches." />
                <InstallSteps />
                <ShortcutsGuide />
                <ListGroup>
                  <ToggleRow label="I’ve set up Shortcuts" detail="Tempo will hand earned minutes to “Tempo Unlock”."
                    checked={draft.shortcutsEnabled} onChange={(v) => set({ shortcutsEnabled: v })} />
                </ListGroup>
              </>
            )}

            {step === 'done' && (
              <div className="ob-welcome">
                <div className="ob-welcome__art" aria-hidden />
                <h1 className="ob-hero">You’re all set.</h1>
                <p className="text-secondary">
                  {draft.cardsPerSession} cards earns {draft.minutesEarned} minutes. Your daily goal is {draft.dailyCardTarget} cards.
                  Small sessions, every day.
                </p>
              </div>
            )}
          </motion.section>
        </AnimatePresence>

        <div className="ob-actions">
          {step === 'welcome' && <Button block onClick={next}>Get started</Button>}
          {step !== 'welcome' && step !== 'done' && (
            <Button block onClick={next} disabled={!canContinue}>Continue</Button>
          )}
          {step === 'install' && <Button block variant="ghost" onClick={next}>Skip for now</Button>}
          {step === 'done' && <Button block variant="accent" onClick={finish}>Start</Button>}
        </div>
      </Screen>
    </ShellPage>
  );
}

function Title({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="ob-title">
      <h1>{title}</h1>
      {subtitle && <p className="text-secondary">{subtitle}</p>}
    </header>
  );
}

function Check({ on, label }: { on: boolean; label: string }) {
  return <span role="radio" aria-checked={on} aria-label={label} className={`ob-radio${on ? ' is-on' : ''}`} />;
}
