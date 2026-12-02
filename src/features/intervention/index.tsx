import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import { Button, GradientBackdrop, PageTransition, Screen } from '../../design/components';
import { breath, calm, duration, ease, maybe } from '../../design/motion';
import { formatRemaining, minutesLeft } from '../unlock/format';
import { useTargetApp } from './useTargetApp';
import './intervention.css';

type Breath = 'in' | 'out';
/** Show the quiet "Skip" after this long (seconds). */
const SKIP_AFTER = duration.breathIn / 2;

/** Signature moment 1: a breathing gradient, then "Earn your time". */
export default function InterventionScreen() {
  const api = useTempo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const target = useTargetApp();
  const unlocked = api.gate.kind === 'unlocked' ? api.gate.window : undefined;

  const [step, setStep] = useState(0); // 0 = breathe in, 1 = breathe out, 2 = done
  const [canSkip, setCanSkip] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = step >= 2 || !!unlocked;
  const phase: Breath = step % 2 === 0 ? 'in' : 'out';

  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setStep((s) => s + 1), (phase === 'in' ? duration.breathIn : duration.breathOut) * 1000);
    return () => clearTimeout(t);
  }, [step, ready, phase]);

  useEffect(() => {
    const t = setTimeout(() => setCanSkip(true), SKIP_AFTER * 1000);
    return () => clearTimeout(t);
  }, []);

  const begin = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await api.startSession(target.name);
      navigate(routes.review);
    } finally {
      setBusy(false);
    }
  };

  const notNow = async () => {
    if (api.activeSession) await api.abandonSession();
    navigate(routes.today);
  };

  const continueToApp = () => {
    if (!unlocked) return;
    // Re-sync the Shortcuts bridge with what's actually left, not the full original window.
    api.handOffUnlock({ ...unlocked, minutes: minutesLeft(unlocked.until - api.now) });
  };

  /** "Continue to app" only works through the iOS Shortcuts bridge. */
  const canHandOff = api.settings.shortcutsEnabled;
  const resuming = (api.activeSession?.cardsCompleted ?? 0) > 0;
  const fade = maybe(reduced, { duration: duration.slow, ease: ease.inOut });
  const rise = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: reduced ? { duration: duration.fast } : { ...calm, delay },
  });

  return (
    <PageTransition className="t-accent-dusk intervene">
      <GradientBackdrop />
      <Screen bare className="intervene__screen">
        <div className="intervene__top">
          <AnimatePresence>
            {!ready && canSkip && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>Skip</Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="intervene__stage" aria-hidden>
          <motion.div
            className="intervene__blob"
            initial={false}
            animate={
              reduced
                ? { scale: 1 }
                : { scale: [breath.scaleMin, breath.scaleMax, breath.scaleMin] }
            }
            transition={
              reduced
                ? { duration: 0 }
                : { duration: breath.cycle, times: [0, duration.breathIn / breath.cycle, 1], ease: ease.inOut, repeat: Infinity }
            }
          />
          <div className="intervene__blob-core" />
        </div>

        <div className="intervene__center">
          <AnimatePresence initial={false}>
            {!ready ? (
              <motion.div key="breath" className="intervene__breath" exit={{ opacity: 0 }} transition={fade}>
                <AnimatePresence initial={false}>
                  <motion.p
                    key={step}
                    className="intervene__breath-text"
                    aria-live="polite"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fade}
                  >
                    {phase === 'in' ? 'Breathe in…' : 'Breathe out…'}
                  </motion.p>
                </AnimatePresence>
              </motion.div>
            ) : unlocked ? (
              <motion.div key="unlocked" className="intervene__copy" {...rise(0)}>
                <p className="eyebrow">Unlocked</p>
                <p className="intervene__time">{formatRemaining(unlocked.until - api.now)}</p>
                <p className="intervene__sub">left for {unlocked.targetApp ?? target.label}</p>
              </motion.div>
            ) : (
              <motion.div key="earn" className="intervene__copy" {...rise(0)}>
                <h1 className="intervene__title">Earn your time</h1>
                <p className="intervene__sub">
                  {api.requirement.cardsPerSession} cards to {target.label}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="intervene__actions">
          <AnimatePresence>
            {ready && (
              <motion.div key={unlocked ? 'u' : 'l'} className="intervene__buttons" {...rise(reduced ? 0 : duration.slow)}>
                {unlocked ? (
                  <>
                    {canHandOff && (
                      <Button variant="accent" block onClick={continueToApp}>
                        Continue to {unlocked.targetApp ?? target.name ?? 'your app'}
                      </Button>
                    )}
                    <Button variant={canHandOff ? 'secondary' : 'accent'} block onClick={begin} disabled={busy}>
                      Keep studying
                    </Button>
                    <Button variant="ghost" block onClick={() => navigate(routes.today)}>Back to Today</Button>
                  </>
                ) : (
                  <>
                    <Button variant="accent" block onClick={begin} disabled={busy}>
                      {resuming ? 'Continue' : 'Begin'}
                    </Button>
                    <Button variant="ghost" block onClick={notNow}>Not now</Button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Screen>
    </PageTransition>
  );
}
