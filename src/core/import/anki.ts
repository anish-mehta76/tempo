/** Anki collection → cards. Pure: takes rows already read from the collection's SQLite
 *  database (the browser layer does unzip/decompress/SQL). */
import { clozeCards, hasCloze, htmlToText, MAX_IMPORT_CARDS, type ImportedCard, type ImportResult } from './text';

export interface AnkiNoteRow {
  /** Fields joined by U+001F, as stored in `notes.flds`. */
  flds: string;
  /** Space-separated, as stored in `notes.tags`. */
  tags: string;
  /** Deck of the note's first card, if known. Hierarchy as "Parent::Child" or U+001F-joined. */
  deck?: string;
}

/** Anki ships this placeholder note inside legacy `collection.anki2` of new-format exports. */
const UPGRADE_NOTICE = /please update to the latest anki version/i;

export const prettyDeckName = (name: string) => name.split(/::|\u001f/).map((s) => s.trim()).filter(Boolean).join(' › ');

export function ankiNotesToCards(notes: readonly AnkiNoteRow[]): ImportResult {
  const seen = new Set<string>();
  const cards: ImportedCard[] = [];
  const decks = new Map<string, number>();
  let skipped = 0;

  for (const note of notes) {
    const fields = note.flds.split('\u001f').map(htmlToText);
    const tags = note.tags.trim().split(/\s+/).filter(Boolean);
    const [first = '', ...rest] = fields;
    const others = rest.filter(Boolean);
    const made = hasCloze(note.flds.split('\u001f')[0] ?? '')
      ? clozeCards(first, others.join('\n'))
      : [{ front: first, back: others.join('\n') }];
    for (const c of made) {
      const key = `${c.front}\u0000${c.back}`;
      if (!c.front || !c.back || seen.has(key) || UPGRADE_NOTICE.test(c.front + c.back)) { skipped += 1; continue; }
      seen.add(key);
      cards.push(tags.length ? { ...c, tags } : c);
    }
    if (note.deck) decks.set(note.deck, (decks.get(note.deck) ?? 0) + 1);
  }

  // Name the deck after the most common Anki deck, minus Anki's built-in "Default".
  const top = [...decks.entries()].filter(([d]) => d !== 'Default').sort((a, b) => b[1] - a[1])[0]?.[0];
  const warnings: string[] = [];
  if (cards.length > MAX_IMPORT_CARDS) {
    skipped += cards.length - MAX_IMPORT_CARDS;
    cards.length = MAX_IMPORT_CARDS;
    warnings.push(`Only the first ${MAX_IMPORT_CARDS.toLocaleString()} cards were imported.`);
  }
  if (notes.length && !cards.length) warnings.push('This collection has no notes with both a front and a back.');
  return { name: top ? prettyDeckName(top) : undefined, cards, skipped, warnings };
}
