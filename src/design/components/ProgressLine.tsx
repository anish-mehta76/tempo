import { motion, useReducedMotion } from 'motion/react';
import { calm, maybe } from '../motion';

export interface ProgressLineProps {
  /** 0..1 */
  value: number;
  /** Accessible name, e.g. "Session progress". */
  label?: string;
  /** Optional human value text, e.g. "3 of 10 cards". */
  valueText?: string;
  className?: string;
}

/** Thin top scrubber that fills like a song progress bar. Uses the screen's accent gradient. */
export function ProgressLine({ value, label = 'Progress', valueText, className = '' }: ProgressLineProps) {
  const reduced = useReducedMotion();
  const v = Math.min(1, Math.max(0, value));
  return (
    <div
      className={`t-progress-line ${className}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-valuetext={valueText}
    >
      <motion.div
        className="t-progress-line__fill"
        initial={false}
        animate={{ scaleX: v }}
        transition={maybe(reduced, calm)}
      />
    </div>
  );
}
