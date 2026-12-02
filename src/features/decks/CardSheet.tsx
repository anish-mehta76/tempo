import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button } from '../../design/components';
import { calm, duration, maybe } from '../../design/motion';
import type { Card } from '../../core/types';

interface Props {
  open: boolean;
  /** Undefined = creating a new card. */
  card?: Card;
  onSave(front: string, back: string): Promise<void>;
  onDelete(card: Card): Promise<void>;
  onClose(): void;
}

/** Bottom sheet for adding or editing a card. */
export function CardSheet({ open, card, onSave, onDelete, onClose }: Props) {
  const reduced = useReducedMotion();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFront(card?.front ?? '');
    setBack(card?.back ?? '');
    setConfirming(false);
  }, [open, card]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const valid = front.trim() !== '' && back.trim() !== '';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try { await onSave(front.trim(), back.trim()); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!card || busy) return;
    setBusy(true);
    try { await onDelete(card); } finally { setBusy(false); }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="decks__scrim"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={maybe(reduced, { duration: duration.base })}
          />
          <motion.form
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={card ? 'Edit card' : 'New card'}
            className="decks__sheet"
            onSubmit={submit}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={maybe(reduced, calm)}
          >
            <span className="decks__grabber" aria-hidden />
            <h3>{card ? 'Edit card' : 'New card'}</h3>
            <label className="decks__field">
              <span className="decks__label">Front</span>
              <textarea
                className="decks__textarea"
                autoFocus
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Question or prompt"
              />
            </label>
            <label className="decks__field">
              <span className="decks__label">Back</span>
              <textarea
                className="decks__textarea"
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Answer"
              />
            </label>
            <div className="decks__actions decks__actions--split">
              {card ? (
                confirming ? (
                  <Button variant="secondary" size="sm" className="decks__danger" onClick={remove} disabled={busy}>
                    Confirm delete
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" className="decks__danger" onClick={() => setConfirming(true)}>
                    Delete
                  </Button>
                )
              ) : <span />}
              <div className="decks__actions">
                <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
                <Button variant="accent" size="sm" type="submit" disabled={!valid || busy}>
                  {card ? 'Save' : 'Add card'}
                </Button>
              </div>
            </div>
          </motion.form>
        </>
      )}
    </AnimatePresence>
  );
}
