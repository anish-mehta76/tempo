import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import { Button, GradientBackdrop, Screen, Surface } from '../../design/components';
import { calm, maybe, pageTransition } from '../../design/motion';
import { newId } from '../../core/ids';
import type { Card, Deck } from '../../core/types';
import { ActiveSwitch } from './ActiveSwitch';
import { CardSheet } from './CardSheet';
import './decks.css';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Editing target: an existing card, or `'new'` for a blank one. */
type Editing = Card | 'new' | null;

export default function DeckDetailScreen() {
  const { deckId = '' } = useParams();
  const tempo = useTempo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const deck = tempo.decks.find((d) => d.id === deckId);

  const [cards, setCards] = useState<Card[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The api object changes every tick; keep the latest listCards without refetching each second.
  const listCards = useRef(tempo.listCards);
  listCards.current = tempo.listCards;
  const reload = useCallback(async () => {
    const list = await listCards.current(deckId);
    setCards([...list].sort((a, b) => a.createdAt - b.createdAt));
  }, [deckId]);

  const count = tempo.cardCount(deckId);
  useEffect(() => { void reload(); }, [reload, count]);

  if (!deck) {
    return (
      <Screen className="decks">
        <GradientBackdrop />
        <button type="button" className="decks__back" onClick={() => navigate(routes.decks)}>‹ Decks</button>
        <h1>Deck not found</h1>
        <p className="decks__subtitle">It may have been deleted.</p>
      </Screen>
    );
  }

  const active = tempo.settings.activeDeckIds.includes(deck.id);
  const toggleActive = () =>
    void tempo.updateSettings({
      activeDeckIds: active
        ? tempo.settings.activeDeckIds.filter((id) => id !== deck.id)
        : [...tempo.settings.activeDeckIds, deck.id],
    });

  const rename = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const next: Deck = { ...deck, name: trimmed };
    await tempo.saveDeck(next);
    setRenaming(false);
  };

  const removeDeck = async () => {
    await tempo.deleteDeck(deck.id);
    navigate(routes.decks, { replace: true });
  };

  const saveCard = async (front: string, back: string) => {
    const card: Card = editing && editing !== 'new'
      ? { ...editing, front, back }
      : { id: newId('card'), deckId: deck.id, front, back, createdAt: Date.now() };
    await tempo.saveCard(card);
    setEditing(null);
    await reload();
  };

  const removeCard = async (card: Card) => {
    await tempo.deleteCard(card.id);
    setEditing(null);
    await reload();
  };

  const shown = cards ?? [];
  const reveal = { initial: { opacity: 0, y: -8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: maybe(reduced, calm) };

  return (
    <Screen className="decks">
      <GradientBackdrop />
      <motion.div {...pageTransition} transition={maybe(reduced, pageTransition.transition)}>
        <button type="button" className="decks__back" onClick={() => navigate(routes.decks)}>‹ Decks</button>

        <header className="decks__header">
          <span className="eyebrow">{deck.exam}{deck.isSeed ? ' · Starter deck' : ''}</span>
          {renaming ? (
            <form onSubmit={rename} className="decks__form decks__form--flush">
              <input
                className="decks__input"
                aria-label="Deck name"
                autoFocus
                value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="decks__actions">
                <Button variant="ghost" size="sm" onClick={() => setRenaming(false)}>Cancel</Button>
                <Button variant="accent" size="sm" type="submit" disabled={!name.trim()}>Save</Button>
              </div>
            </form>
          ) : (
            <div className="decks__header-row">
              <h1>{deck.name}</h1>
              <ActiveSwitch checked={active} label="Use this deck in sessions" onChange={toggleActive} />
            </div>
          )}
          <p className="decks__subtitle">
            {plural(count, 'card')} · {active ? 'In rotation' : 'Paused'}
          </p>
          {deck.description && <p className="decks__subtitle">{deck.description}</p>}
        </header>

        <div className="decks__actions decks__actions--split">
          {!renaming && (
            <Button variant="ghost" size="sm" onClick={() => { setName(deck.name); setRenaming(true); }}>Rename</Button>
          )}
          <Button variant="accent" size="sm" onClick={() => setEditing('new')}>Add card</Button>
        </div>

        <h3 className="decks__section-title">Cards</h3>
        <Surface>
          {cards !== null && shown.length === 0 ? (
            <p className="decks__empty">No cards yet. Add your first one.</p>
          ) : (
            <ul className="decks__list">
              {shown.map((card) => (
                <li key={card.id}>
                  <button type="button" className="decks__card" onClick={() => setEditing(card)}>
                    <p className="decks__card-front">{card.front}</p>
                    <p className="decks__card-back">{card.back}</p>
                    {card.tags && card.tags.length > 0 && <p className="decks__card-tag">{card.tags.join(' · ')}</p>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Surface>

        <div className="decks__danger-zone">
          <AnimatePresence initial={false} mode="wait">
            {confirmDelete ? (
              <motion.div key="confirm" {...reveal} className="decks__confirm-wrap">
                <Surface className="decks__confirm">
                  <p>Delete “{deck.name}” and its {plural(count, 'card')}? Review history for these cards is lost. This can’t be undone.</p>
                  <div className="decks__actions">
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Keep deck</Button>
                    <Button variant="secondary" size="sm" className="decks__danger" onClick={removeDeck}>Delete deck</Button>
                  </div>
                </Surface>
              </motion.div>
            ) : (
              <motion.div key="ask" {...reveal}>
                <Button variant="ghost" size="sm" className="decks__danger" onClick={() => setConfirmDelete(true)}>
                  Delete deck
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <CardSheet
        open={editing !== null}
        card={editing && editing !== 'new' ? editing : undefined}
        onSave={saveCard}
        onDelete={removeCard}
        onClose={() => setEditing(null)}
      />
    </Screen>
  );
}
