import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import { GRADES, type Grade, type ReviewItem, type Session } from '../../core/types';
import { Button, FlipCard, GradientBackdrop, IconButton, PageTransition, ProgressLine, Screen } from '../../design/components';
import { calm, duration, ease, maybe } from '../../design/motion';
import { GradeBar } from './GradeBar';
import './review.css';

/** Local motion preset (candidate for motion.ts): how a finished card leaves and the next arrives. */
const cardSwap = { offset: 32, scale: 0.96 } as const;
/** How long the "doesn't count" note stays (seconds). */
const NOTICE_FOR = duration.breathIn * 0.6;

/** Signature moment 2: one card centered like album art, a thin scrubber on top. */
export default function ReviewScreen() {
  const api = useTempo();
  const apiRef = useRef(api);
  apiRef.current = api;
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [session, setSession] = useState<Session | undefined>(api.activeSession);
  const [queue, setQueue] = useState<ReviewItem[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(false);
  const [error, setError] = useState<string>();
  const [empty, setEmpty] = useState(false);
  const started = useRef(false);
  const finishing = useRef(false);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    await apiRef.current.completeSession();
    navigate(routes.unlock, { replace: true });
  }, [navigate]);

  // Start (or resume) a session on mount.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const a = apiRef.current;
    a.startSession(a.activeSession?.targetApp)
      .then(({ session: s, queue: q }) => {
        setSession(s);
        setQueue(q);
        setIndex(0);
        if (s.cardsCompleted >= s.cardsRequired) void finish();
        else if (q.length === 0) setEmpty(true);
      })
      .catch(() => setError('Couldn’t start a session.'));
  }, [finish]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(false), NOTICE_FOR * 1000);
    return () => clearTimeout(t);
  }, [notice]);

  const item = queue[index];

  const grade = useCallback(async (g: Grade) => {
    if (!item || !flipped || busy || finishing.current) return;
    setBusy(true);
    try {
      const res = await apiRef.current.gradeCard(item.card.id, g);
      setSession(res.session);
      if (!res.counted) setNotice(true);
      if (res.session.cardsCompleted >= res.session.cardsRequired) {
        await finish();
        return;
      }
      setFlipped(false);
      if (index + 1 < queue.length) {
        setIndex(index + 1);
      } else {
        // Queue ran dry before the requirement was met (e.g. uncounted repeats): fetch more.
        const more = await apiRef.current.startSession(res.session.targetApp);
        setQueue(more.queue);
        setIndex(0);
      }
    } catch {
      setError('Couldn’t save that review.');
    } finally {
      setBusy(false);
    }
  }, [item, flipped, busy, index, queue.length, finish]);

  const toggle = useCallback(() => { if (item && !busy) setFlipped((f) => !f); }, [item, busy]);

  // Keyboard: Space flips, 1–4 grade.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('button, input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === ' ') { e.preventDefault(); toggle(); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= GRADES.length && flipped) { e.preventDefault(); void grade(GRADES[n - 1]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, grade, flipped]);

  const close = async () => {
    await apiRef.current.abandonSession();
    navigate(routes.today);
  };

  const required = session?.cardsRequired ?? api.requirement.cardsPerSession;
  const done = session?.cardsCompleted ?? 0;
  const position = Math.min(done + 1, required);
  const fade = maybe(reduced, { duration: duration.base, ease: ease.standard });

  return (
    <PageTransition className="t-accent-tide review">
      <GradientBackdrop />
      <Screen bare className="review__screen">
        <header className="review__header">
          <ProgressLine value={required ? done / required : 0} label="Session progress" valueText={`${done} of ${required} cards`} />
          <div className="review__bar">
            <IconButton label="End session" icon="close" onClick={close} />
            <p className="review__count">
              <span className="review__count-num">{position}</span> of {required}
              {session?.targetApp && <span className="review__count-app"> · {session.targetApp}</span>}
            </p>
            <span className="review__bar-spacer" aria-hidden />
          </div>
        </header>

        <div className="review__stage">
          {error ? (
            <p className="review__error" role="alert">{error}</p>
          ) : empty ? (
            <div className="review__empty">
              <p className="review__error">No cards to study yet.</p>
              <Button variant="secondary" onClick={async () => { await apiRef.current.abandonSession(); navigate(routes.decks); }}>
                Add or import a deck
              </Button>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {item && (
                <motion.div
                  key={`${index}-${item.card.id}-${queue.length}`}
                  className="review__card"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, x: cardSwap.offset, scale: cardSwap.scale }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: -cardSwap.offset, scale: cardSwap.scale }}
                  transition={reduced ? fade : calm}
                >
                  <FlipCard
                    flipped={flipped}
                    onFlip={toggle}
                    backText={item.card.back}
                    front={
                      <>
                        <span className="eyebrow">Question</span>
                        <p className="review__front">{item.card.front}</p>
                      </>
                    }
                    back={
                      <>
                        <span className="review__back-q">{item.card.front}</span>
                        <p className="review__back">{item.card.back}</p>
                      </>
                    }
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        <footer className="review__footer">
          <AnimatePresence>
            {notice && (
              <motion.p
                className="review__notice"
                role="status"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                Already reviewed today — doesn’t count
              </motion.p>
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false}>
            {flipped && item ? (
              <motion.div
                key="grades"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: cardSwap.offset / 2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={reduced ? fade : calm}
              >
                <GradeBar onGrade={grade} disabled={busy} />
              </motion.div>
            ) : (
              <motion.p
                key="hint"
                className="review__hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: item ? 1 : 0 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                Tap the card to reveal
              </motion.p>
            )}
          </AnimatePresence>
        </footer>
      </Screen>
    </PageTransition>
  );
}
