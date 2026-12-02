import { useEffect, useId, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type Transition } from 'motion/react';
import { calm, duration, ease, maybe } from '../motion';

/** Geometry is in viewBox units (0..100). Stroke width is --ring-stroke-units (viewBox units) so
 *  pathLength-based dashes stay correct; non-scaling-stroke breaks pathLength in Chromium. */
const VIEW = 100;
const R = 46;
const C = VIEW / 2;
const L = 2 * Math.PI * R; // arc length = circumference of the closed ring
const SEGMENTS = 96;

/** A constant-length arc that curls from a flat line (k=0) into a closed circle (k=1).
 *  The arc's midpoint stays anchored at the top of the ring. */
export function curlPath(k: number): string {
  const kk = Math.min(1, Math.max(0, k));
  const top = C - R;
  const pts: string[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const s = (i / SEGMENTS - 0.5) * L; // arc-length position, centered on the top
    let x: number;
    let y: number;
    if (kk < 1e-4) {
      x = C + s;
      y = top;
    } else {
      const rad = L / (2 * Math.PI * kk);
      const phi = s / rad;
      x = C + rad * Math.sin(phi);
      y = top + rad * (1 - Math.cos(phi));
    }
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`);
  }
  return pts.join(' ');
}

export interface ProgressRingProps {
  /** Fraction of the ring that is stroked, 0..1. */
  value?: number;
  /** 0 = flat line (like ProgressLine), 1 = closed ring. Animates when it changes. */
  curl?: number;
  /** Curl to start from on mount, e.g. 0 to play "line → ring" on arrival. */
  initialCurl?: number;
  /** Transition for curl changes. Defaults to a slow ease with no overshoot. */
  curlTransition?: Transition;
  /** Accessible name. Omit to treat the ring as decorative. */
  label?: string;
  /** Centered content, e.g. a big numeral. */
  children?: ReactNode;
  className?: string;
}

/** SVG ring that can animate from a straight line into a closing ring (sized by --ring-size).
 *  Strokes with the screen's accent gradient. Reduced motion: snaps to the final shape. */
export function ProgressRing({
  value = 1,
  curl = 1,
  initialCurl,
  curlTransition,
  label,
  children,
  className = '',
}: ProgressRingProps) {
  const reduced = useReducedMotion();
  const gid = `t-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const k = useMotionValue(reduced ? curl : (initialCurl ?? curl));
  const d = useTransform(k, curlPath);
  const trackOpacity = useTransform(k, [0.8, 1], [0, 1]);

  useEffect(() => {
    const controls = animate(k, curl, maybe(reduced, curlTransition ?? { duration: duration.ringClose, ease: ease.inOut }));
    return () => controls.stop();
  }, [curl, reduced, curlTransition, k]);

  const v = Math.min(1, Math.max(0, value));
  const a11y = label
    ? { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(v * 100) }
    : {};
  return (
    <div className={`t-ring ${className}`} {...a11y}>
      <svg className="t-ring__svg" viewBox={`0 0 ${VIEW} ${VIEW}`} aria-hidden>
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={VIEW} y2={VIEW}>
            <stop offset="0" className="t-ring__stop-from" />
            <stop offset="1" className="t-ring__stop-to" />
          </linearGradient>
        </defs>
        <motion.circle
          className="t-ring__track"
          cx={C}
          cy={C}
          r={R}
          style={{ opacity: trackOpacity }}
        />
        <motion.path
          className="t-ring__arc"
          d={d}
          stroke={`url(#${gid})`}
          initial={false}
          animate={{ pathLength: v }}
          transition={maybe(reduced, calm)}
        />
      </svg>
      {children != null && <div className="t-ring__content">{children}</div>}
    </div>
  );
}
