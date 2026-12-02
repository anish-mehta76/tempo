import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import { Button, GradientBackdrop, Screen, Surface } from '../../design/components';
import { calm, maybe, pageTransition } from '../../design/motion';
import { newId } from '../../core/ids';
import type { Card, Deck, ID } from '../../core/types';
import { ActiveSwitch } from './ActiveSwitch';
import { ImportSheet } from './ImportSheet';
import type { ImportResult } from '../../core/import/text';
import './decks.css';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function DecksScreen() {
  const tempo = useTempo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);

  const active = new Set(tempo.settings.activeDeckIds);
  const decks = [...tempo.decks].sort((a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name));
  const totalActiveCards = decks.filter((d) => active.has(d.id)).reduce((n, d) => n + tempo.cardCount(d.id), 0);

  const toggle = (id: ID) => {
    const next = active.has(id) ? tempo.settings.activeDeckIds.filter((x) => x !== id) : [...tempo.settings.activeDeckIds, id];
    void tempo.updateSettings({ activeDeckIds: next });
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    const deck: Deck = { id: newId('deck'), name: trimmed, exam: tempo.settings.exam, createdAt: Date.now() };
    try {
      await tempo.saveDeck(deck);
      await tempo.updateSettings({ activeDeckIds: [...tempo.settings.activeDeckIds, deck.id] });
      setName('');
      setCreating(false);
      navigate(routes.deck(deck.id));
    } finally {
      setBusy(false);
    }
  };

  const importDeck = async (deckName: string, result: ImportResult) => {
    const now = Date.now();
    const deck: Deck = { id: newId('deck'), name: deckName, exam: tempo.settings.exam, createdAt: now };
    const cards: Card[] = result.cards.map((c, i) => ({
      id: newId('card'), deckId: deck.id, front: c.front, back: c.back, createdAt: now + i,
      ...(c.tags?.length ? { tags: c.tags } : {}),
    }));
    await tempo.saveDeck(deck);
    await tempo.saveCards(cards);
    await tempo.updateSettings({ activeDeckIds: [...tempo.settings.activeDeckIds, deck.id] });
    setImporting(false);
    navigate(routes.deck(deck.id));
  };

  return (
    <Screen className="decks">
      <GradientBackdrop />
      <motion.div {...pageTransition} transition={maybe(reduced, pageTransition.transition)}>
        <header className="decks__header">
          <span className="eyebrow">Library</span>
          <div className="decks__header-row">
            <h1>Decks</h1>
            {!creating && (
              <div className="decks__header-actions">
                <Button variant="ghost" size="sm" onClick={() => setImporting(true)}>Import</Button>
                <Button variant="secondary" size="sm" onClick={() => setCreating(true)}>New deck</Button>
              </div>
            )}
          </div>
          <p className="decks__subtitle">
            {plural(totalActiveCards, 'card')} in rotation. Sessions draw from active decks.
          </p>
        </header>

        <AnimatePresence initial={false}>
          {creating && (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={maybe(reduced, calm)}
            >
              <Surface className="decks__panel">
                <form onSubmit={create} className="decks__form">
                  <label className="decks__field">
                    <span className="decks__label">Deck name</span>
                    <input
                      className="decks__input"
                      autoFocus
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Amino acids"
                      maxLength={80}
                    />
                  </label>
                  <div className="decks__actions">
                    <Button variant="ghost" size="sm" onClick={() => { setCreating(false); setName(''); }}>Cancel</Button>
                    <Button variant="accent" size="sm" type="submit" disabled={!name.trim() || busy}>Create</Button>
                  </div>
                </form>
              </Surface>
            </motion.div>
          )}
        </AnimatePresence>

        {decks.length === 0 ? (
          <Surface>
            <p className="decks__empty">No decks yet. Create one to start adding cards.</p>
          </Surface>
        ) : (
          <Surface>
            <ul className="decks__list">
              {decks.map((deck) => {
                const count = tempo.cardCount(deck.id);
                return (
                  <li key={deck.id} className="decks__row">
                    <button type="button" className="decks__row-main" onClick={() => navigate(routes.deck(deck.id))}>
                      <span className="decks__row-title">{deck.name}</span>
                      <span className="decks__row-meta">
                        {plural(count, 'card')} · {deck.exam}{deck.isSeed ? ' · Starter' : ''}
                      </span>
                    </button>
                    <ActiveSwitch
                      checked={active.has(deck.id)}
                      label={`Use ${deck.name} in sessions`}
                      onChange={() => toggle(deck.id)}
                    />
                  </li>
                );
              })}
            </ul>
          </Surface>
        )}
      </motion.div>
      <ImportSheet open={importing} onClose={() => setImporting(false)} onImport={importDeck} />
    </Screen>
  );
}
