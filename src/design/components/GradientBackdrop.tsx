import { motion, useReducedMotion } from 'motion/react';
import { duration } from '../motion';

/** Slow ambient gradient behind a screen. Uses the screen's --accent-from / --accent-to. */
export function GradientBackdrop() {
  const reduced = useReducedMotion();
  const drift = (dx: number, dy: number) =>
    reduced ? {} : {
      animate: { x: [0, dx, 0], y: [0, dy, 0] },
      transition: { duration: duration.ambient, repeat: Infinity, ease: 'easeInOut' as const },
    };
  return (
    <div className="t-backdrop" aria-hidden>
      <motion.div className="t-backdrop__blob t-backdrop__blob--a" {...drift(60, 40)} />
      <motion.div className="t-backdrop__blob t-backdrop__blob--b" {...drift(-50, -30)} />
    </div>
  );
}
