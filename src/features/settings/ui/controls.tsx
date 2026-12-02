/** Shell UI kit: small controls shared by onboarding, dashboard, social and settings.
 *  Lives here (not src/design/components) because Agent C owns only feature folders.
 *  Candidates to promote into the design system during integration. */
import { motion, useReducedMotion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GradientBackdrop } from '../../../design/components';
import { maybe, pageTransition, snappy } from '../../../design/motion';
import './controls.css';

export type Accent = 'ember' | 'dusk' | 'tide';

/** Screen root: one accent, ambient backdrop, and the shared page transition. */
export function ShellPage({ accent, children, className = '' }: { accent: Accent; children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <div className={`sh-accent-${accent} ${className}`}>
      <GradientBackdrop />
      <motion.div
        initial={reduced ? false : pageTransition.initial}
        animate={pageTransition.animate}
        exit={reduced ? undefined : pageTransition.exit}
        transition={maybe(reduced, pageTransition.transition)}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode }) {
  return (
    <header className="sh-header">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="sh-header__title">{title}</h1>
      {subtitle && <p className="text-secondary">{subtitle}</p>}
    </header>
  );
}

export function ListGroup({ header, footer, children }: { header?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="sh-group">
      {header && <h2 className="sh-group__header eyebrow">{header}</h2>}
      <div className="sh-group__body">{children}</div>
      {footer && <p className="sh-group__footer">{footer}</p>}
    </section>
  );
}

interface RowProps {
  label: ReactNode;
  detail?: ReactNode;
  value?: ReactNode;
  children?: ReactNode;
  onClick?: () => void;
  to?: string;
  href?: string;
  danger?: boolean;
  chevron?: boolean;
}

export function Row({ label, detail, value, children, onClick, to, href, danger, chevron }: RowProps) {
  const inner = (
    <>
      <span className="sh-row__main">
        <span className="sh-row__label">{label}</span>
        {detail && <span className="sh-row__detail">{detail}</span>}
      </span>
      {value !== undefined && <span className="sh-row__value">{value}</span>}
      {children}
      {(chevron || to) && <span className="sh-row__chevron" aria-hidden>›</span>}
    </>
  );
  const cls = `sh-row${onClick || to || href ? ' sh-row--button' : ''}${danger ? ' sh-row--danger' : ''}`;
  if (to) return <Link className={cls} to={to}>{inner}</Link>;
  if (href) return <a className={cls} href={href} target="_blank" rel="noreferrer">{inner}</a>;
  if (onClick) return <button type="button" className={cls} onClick={onClick}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label}
      className="sh-toggle" onClick={() => onChange(!checked)}
    >
      <span className="sh-toggle__knob" />
    </button>
  );
}

/** A full row whose whole surface flips the toggle. */
export function ToggleRow({ label, detail, checked, onChange }: { label: string; detail?: ReactNode; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <Row label={label} detail={detail}>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </Row>
  );
}

interface StepperProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  label: string;
  format?: (v: number) => string;
}

export function Stepper({ value, min, max, step = 1, onChange, label, format = String }: StepperProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <span className="sh-stepper" role="group" aria-label={label}>
      <button type="button" className="sh-stepper__btn" aria-label={`Decrease ${label}`}
        disabled={value <= min} onClick={() => onChange(clamp(value - step))}>−</button>
      <span className="sh-stepper__value" aria-live="polite">{format(value)}</span>
      <button type="button" className="sh-stepper__btn" aria-label={`Increase ${label}`}
        disabled={value >= max} onClick={() => onChange(clamp(value + step))}>+</button>
    </span>
  );
}

export function StepperRow(props: StepperProps & { detail?: ReactNode }) {
  const { detail, ...stepper } = props;
  return (
    <Row label={props.label} detail={detail}>
      <Stepper {...stepper} />
    </Row>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const reduced = useReducedMotion();
  const id = useId();
  return (
    <div className="sh-segmented" role="tablist" aria-label={label}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={selected}
            className="sh-segmented__option" onClick={() => onChange(o.value)}>
            {selected && (
              <motion.span layoutId={`seg-${id}`} className="sh-segmented__pill" transition={maybe(reduced, snappy)} />
            )}
            <span className="sh-segmented__label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Clearly labels mock social data until a backend exists. */
export function PreviewLabel({ children = 'Preview · sample data' }: { children?: ReactNode }) {
  return <span className="sh-preview">{children}</span>;
}
