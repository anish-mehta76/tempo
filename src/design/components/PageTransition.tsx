import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { duration, ease, pageTransition } from '../motion';

/** Wraps a route's content with the shared pageTransition (fade + slight rise).
 *  Must be rendered inside the router's AnimatePresence to get exit animations.
 *  Reduced motion: a short cross-fade with no movement. */
export function PageTransition({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const props = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: duration.fast, ease: ease.standard } }
    : pageTransition;
  return (
    <motion.div className={`t-page ${className}`} {...props}>
      {children}
    </motion.div>
  );
}
