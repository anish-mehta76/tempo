/** Shared motion presets. Every animation uses these — no ad-hoc values in components.
 *  Springs keep overshoot under ~3%: calm, never bouncy. */
import type { Transition } from 'motion/react';

export const calm: Transition = { type: 'spring', stiffness: 120, damping: 20 };
export const snappy: Transition = { type: 'spring', stiffness: 300, damping: 30 };
export const gentle: Transition = { type: 'spring', stiffness: 80, damping: 20 };

export const ease = {
  standard: [0.2, 0, 0, 1] as const,
  out: [0.16, 1, 0.3, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

export const duration = {
  fast: 0.16,
  base: 0.28,
  slow: 0.6,
  /** One breath: 4s in, 4s out. */
  breathIn: 4,
  breathOut: 4,
  /** Ambient gradient drift loop. */
  ambient: 24,
  /** Unlock ring closing. */
  ringClose: 1.6,
} as const;

export const breath = {
  cycle: duration.breathIn + duration.breathOut,
  scaleMin: 0.72,
  scaleMax: 1.12,
} as const;

/** Screen-to-screen transition: fade + slight rise. */
export const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: duration.base, ease: ease.out },
};

/** Card flip (3D Y-rotation). */
export const flip: Transition = { type: 'spring', stiffness: 160, damping: 22 };

/** Use with motion's useReducedMotion(): collapse any transition to an instant one. */
export const instant: Transition = { duration: 0 };
export const maybe = (reduced: boolean | null, t: Transition): Transition => (reduced ? instant : t);
