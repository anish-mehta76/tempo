/** Reads Anki .apkg/.colpkg packages in the browser: zip → (zstd) SQLite → note rows.
 *  Heavy deps (jszip, sql.js wasm, fzstd) load only when an Anki file is actually imported. */
import { ankiNotesToCards, type AnkiNoteRow } from '../../../core/import/anki';
import type { ImportResult } from '../../../core/import/text';
import type { Database, SqlJsStatic } from 'sql.js';

let sqlPromise: Promise<SqlJsStatic> | undefined;
function loadSql(locateWasm?: string) {
  sqlPromise ??= (async () => {
    const [{ default: initSqlJs }, wasm] = await Promise.all([
      import('sql.js'),
      locateWasm ? Promise.resolve({ default: locateWasm }) : import('sql.js/dist/sql-wasm.wasm?url'),
    ]);
    return initSqlJs({ locateFile: () => wasm.default });
  })();
  return sqlPromise;
}

const ZSTD_MAGIC = [0x28, 0xb5, 0x2f, 0xfd];
const isZstd = (b: Uint8Array) => ZSTD_MAGIC.every((m, i) => b[i] === m);

/** Newest format first: anki21b (zstd, schema 18) > anki21 > anki2 (legacy; in new exports it
 *  only holds an "update Anki" placeholder). */
const COLLECTIONS = ['collection.anki21b', 'collection.anki21', 'collection.anki2'];

export class AnkiImportError extends Error {}

export async function readApkg(data: ArrayBuffer | Uint8Array, opts: { wasmUrl?: string } = {}): Promise<ImportResult> {
  const { default: JSZip } = await import('jszip');
  let zip: InstanceType<typeof JSZip>;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new AnkiImportError('That file isn’t a valid Anki package.');
  }
  const entry = COLLECTIONS.map((n) => zip.file(n)).find(Boolean);
  if (!entry) throw new AnkiImportError('No Anki collection found in that file.');
  let bytes = await entry.async('uint8array');
  if (isZstd(bytes)) {
    const { decompress } = await import('fzstd');
    bytes = decompress(bytes);
  }
  const SQL = await loadSql(opts.wasmUrl);
  let db: Database;
  try {
    db = new SQL.Database(bytes);
  } catch {
    throw new AnkiImportError('Couldn’t read the Anki collection.');
  }
  try {
    return ankiNotesToCards(readNotes(db));
  } finally {
    db.close();
  }
}

function rows<T>(db: Database, sql: string): T[] {
  const res = db.exec(sql)[0];
  if (!res) return [];
  return res.values.map((v) => Object.fromEntries(res.columns.map((c, i) => [c, v[i]])) as T);
}

function readNotes(db: Database): AnkiNoteRow[] {
  const tables = new Set(rows<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type='table'").map((r) => r.name));
  if (!tables.has('notes')) throw new AnkiImportError('Couldn’t read the Anki collection.');

  // Deck names: schema 18 has a `decks` table; older collections keep JSON in col.decks.
  const deckNames = new Map<string, string>();
  if (tables.has('decks')) {
    for (const d of rows<{ id: number; name: string }>(db, 'SELECT id, name FROM decks')) deckNames.set(String(d.id), d.name);
  } else {
    const json = rows<{ decks: string }>(db, 'SELECT decks FROM col')[0]?.decks;
    try {
      for (const [id, d] of Object.entries(JSON.parse(json ?? '{}') as Record<string, { name?: string }>)) {
        if (d.name) deckNames.set(id, d.name);
      }
    } catch { /* deck names are optional */ }
  }

  const noteDeck = new Map<string, string>();
  if (tables.has('cards')) {
    for (const c of rows<{ nid: number; did: number }>(db, 'SELECT nid, did FROM cards ORDER BY ord')) {
      const k = String(c.nid);
      if (!noteDeck.has(k)) noteDeck.set(k, deckNames.get(String(c.did)) ?? '');
    }
  }
  return rows<{ id: number; flds: string; tags: string }>(db, 'SELECT id, flds, tags FROM notes ORDER BY id').map((n) => ({
    flds: n.flds ?? '', tags: n.tags ?? '', deck: noteDeck.get(String(n.id)) || undefined,
  }));
}
