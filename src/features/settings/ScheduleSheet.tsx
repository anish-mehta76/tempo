/** Bottom sheet for adding/editing a RestrictionSchedule. Local to Settings. */
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { RestrictionSchedule } from '../../core/types';
import { Button } from '../../design/components';
import { calm, maybe } from '../../design/motion';
import { ListGroup, Row, StepperRow, ToggleRow } from './ui/controls';
import { DAY_LETTERS, minuteToTime, timeToMinute, toggleDay } from './schedule';

interface Props {
  initial: RestrictionSchedule;
  isNew: boolean;
  onSave: (s: RestrictionSchedule) => void;
  onDelete: () => void;
  onClose: () => void;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function ScheduleSheet({ initial, isNew, onSave, onDelete, onClose }: Props) {
  const reduced = useReducedMotion();
  const [s, setS] = useState(initial);
  const set = (patch: Partial<RestrictionSchedule>) => setS((x) => ({ ...x, ...patch }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const valid = s.label.trim().length > 0 && s.days.length > 0 && s.startMinute !== s.endMinute;

  return (
    <>
      <motion.div className="set-scrim" onClick={onClose}
        initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={maybe(reduced, calm)} />
      <motion.div
        className="set-sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'New schedule' : 'Edit schedule'}
        initial={reduced ? false : { y: '100%' }} animate={{ y: 0 }} exit={reduced ? { opacity: 0 } : { y: '100%' }}
        transition={maybe(reduced, calm)}
      >
        <div className="set-sheet__bar">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <h2 className="set-sheet__title">{isNew ? 'New schedule' : 'Edit schedule'}</h2>
          <Button variant="primary" size="sm" disabled={!valid} onClick={() => onSave({ ...s, label: s.label.trim() })}>Save</Button>
        </div>

        <div className="set-sheet__body">
          <ListGroup>
            <input className="sh-field" type="text" aria-label="Schedule name" placeholder="Name, e.g. Mornings"
              value={s.label} onChange={(e) => set({ label: e.target.value })} />
          </ListGroup>

          <ListGroup header="When" footer={s.endMinute < s.startMinute ? 'Ends the next morning.' : undefined}>
            <div className="set-days" role="group" aria-label="Days">
              {DAY_LETTERS.map((d, i) => {
                const on = s.days.includes(i);
                return (
                  <button key={i} type="button" className={`set-day${on ? ' is-on' : ''}`} aria-pressed={on}
                    aria-label={DAY_NAMES[i]} onClick={() => set({ days: toggleDay(s.days, i) })}>{d}</button>
                );
              })}
            </div>
            <Row label="Starts">
              <input className="sh-time" type="time" aria-label="Start time" value={minuteToTime(s.startMinute)}
                onChange={(e) => { const m = timeToMinute(e.target.value); if (m !== undefined) set({ startMinute: m }); }} />
            </Row>
            <Row label="Ends">
              <input className="sh-time" type="time" aria-label="End time" value={minuteToTime(s.endMinute)}
                onChange={(e) => { const m = timeToMinute(e.target.value); if (m !== undefined) set({ endMinute: m }); }} />
            </Row>
          </ListGroup>

          <ListGroup header="Requirement" footer={`${s.cardsPerSession} cards earns ${s.minutesEarned} minutes during this time.`}>
            <StepperRow label="Cards per session" value={s.cardsPerSession} min={1} max={50}
              onChange={(v) => set({ cardsPerSession: v })} />
            <StepperRow label="Minutes earned" value={s.minutesEarned} min={5} max={60} step={5}
              onChange={(v) => set({ minutesEarned: v })} />
            <ToggleRow label="Enabled" checked={s.enabled} onChange={(v) => set({ enabled: v })} />
          </ListGroup>

          {!isNew && (
            <ListGroup>
              <Row label="Delete schedule" danger onClick={onDelete} />
            </ListGroup>
          )}
        </div>
      </motion.div>
    </>
  );
}
