import type { KeyboardEvent, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { duration, ease, flip, maybe } from '../motion';

export interface FlipCardProps {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  /** Called on tap, Enter or Space. */
  onFlip?: () => void;
  /** Plain-text version of the back, announced via aria-live when revealed. */
  backText?: string;
  /** Accessible label while the front is showing. */
  revealLabel?: string;
  className?: string;
}

/** Album-art-sized card (--card-review-size). Tap / Enter / Space to flip with a 3D Y rotation.
 *  Reduced motion: faces cross-fade instead of rotating. */
export function FlipCard({
  front,
  back,
  flipped,
  onFlip,
  backText,
  revealLabel = 'Show answer',
  className = '',
}: FlipCardProps) {
  const reduced = useReducedMotion();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); // also tells global shortcuts this key was handled
      onFlip?.();
    }
  };

  const fade = maybe(reduced, { duration: duration.base, ease: ease.standard });
  return (
    <div
      className={`t-flipcard ${className}`}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={flipped ? undefined : revealLabel}
      onClick={onFlip}
      onKeyDown={onKeyDown}
    >
      {reduced ? (
        <div className="t-flipcard__inner">
          <motion.div className="t-flipcard__face" initial={false} animate={{ opacity: flipped ? 0 : 1 }} transition={fade} aria-hidden={flipped}>
            {front}
          </motion.div>
          <motion.div className="t-flipcard__face t-flipcard__face--back-flat" initial={false} animate={{ opacity: flipped ? 1 : 0 }} transition={fade} aria-hidden={!flipped}>
            {back}
          </motion.div>
        </div>
      ) : (
        <motion.div className="t-flipcard__inner t-flipcard__inner--3d" initial={false} animate={{ rotateY: flipped ? 180 : 0 }} transition={flip}>
          <div className="t-flipcard__face" aria-hidden={flipped}>{front}</div>
          <div className="t-flipcard__face t-flipcard__face--back" aria-hidden={!flipped}>{back}</div>
        </motion.div>
      )}
      <span className="t-visually-hidden" aria-live="polite">{flipped ? (backText ?? '') : ''}</span>
    </div>
  );
}
