import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import type { UnlockWindow } from '../../core/types';
import { Button, GradientBackdrop, PageTransition, ProgressRing, Screen } from '../../design/components';
import { duration, ease } from '../../design/motion';
import { formatRemaining, minutesLeft } from './format';
import './unlock.css';

/** Signature moment 3: the progress line curls into a closing ring, the light warms,
 *  "15 minutes earned". Like finishing an album. Understated. */
export default function UnlockScreen() {
  const api = useTempo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  // Keep the window after the gate relocks, so the screen doesn't jump when time runs out.
  const live = api.gate.kind === 'unlocked' ? api.gate.window : undefined;
  const [win, setWin] = useState<UnlockWindow | undefined>(live);
  useEffect(() => { if (live) setWin(live); }, [live]);

  // The ring closes first; then the light warms and the numeral arrives.
  const [warm, setWarm] = useState(!!reduced);
  useEffect(() => {
    if (reduced) { setWarm(true); return; }
    const t = setTimeout(() => setWarm(true), duration.ringClose * 1000);
    return () => clearTimeout(t);
  }, [reduced]);

  const remaining = win ? Math.max(0, win.until - api.now) : 0;
  const total = win ? win.until - win.startedAt : 1;
  const expired = !!win && remaining <= 0;
  const app = win?.targetApp ?? api.settings.restrictedApps[0];

  const reveal = (delay: number) => ({
    initial: { opacity: 0 },
    animate: warm ? { opacity: 1 } : { opacity: 0 },
    transition: reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.out, delay },
  });

  const open = () => {
    if (!win || expired) return;
    api.handOffUnlock({ ...win, minutes: minutesLeft(remaining) });
  };

  return (
    <PageTransition className="unlock">
      <div className="t-accent-tide" aria-hidden><GradientBackdrop /></div>
      <motion.div
        className="t-accent-ember unlock__warm"
        aria-hidden
        initial={{ opacity: reduced ? 1 : 0 }}
        animate={{ opacity: warm ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : { duration: duration.ringClose, ease: ease.inOut }}
      >
        <GradientBackdrop />
      </motion.div>

      <Screen bare className={`unlock__screen ${warm ? 't-accent-ember' : 't-accent-tide'}`}>
        {win ? (
          <>
            <div className="unlock__center">
              <ProgressRing
                className="unlock__ring"
                initialCurl={0}
                curl={1}
                value={warm ? remaining / total : 1}
              >
                <motion.p className="unlock__numeral" {...reveal(0)}>{win.minutes}</motion.p>
              </ProgressRing>
              <motion.div className="unlock__copy" {...reveal(duration.base)}>
                <h1 className="unlock__title">minutes earned</h1>
                <p className="unlock__remaining" aria-live="off">
                  {expired ? 'Time’s up' : `${formatRemaining(remaining)} left${app ? ` · ${app}` : ''}`}
                </p>
              </motion.div>
            </div>

            <motion.div className="unlock__actions" {...reveal(duration.slow)}>
              {!expired && api.settings.shortcutsEnabled && (
                <Button variant="primary" block onClick={open}>
                  {app ? `Open ${app}` : 'Open your app'}
                </Button>
              )}
              <Button variant={api.settings.shortcutsEnabled && !expired ? 'secondary' : 'primary'} block onClick={() => navigate(routes.review)}>
                Keep studying
              </Button>
              <Button variant="ghost" block onClick={() => navigate(routes.today)}>Back to Today</Button>
            </motion.div>
          </>
        ) : (
          <div className="unlock__center">
            <p className="unlock__empty">Nothing unlocked right now.</p>
            <Button variant="secondary" onClick={() => navigate(routes.today)}>Back to Today</Button>
          </div>
        )}
      </Screen>
    </PageTransition>
  );
}
