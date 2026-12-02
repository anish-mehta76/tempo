// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { zstdCompressSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import JSZip from 'jszip';
import {
  clozeCards, detectQuizletSeparators, htmlToText, parseAnkiText, parseCsv, parseDelimited, parseQuizlet, parseText,
} from '../src/core/import/text';
import { ankiNotesToCards } from '../src/core/import/anki';
import { readApkg } from '../src/features/decks/import/apkg';

const WASM = fileURLToPath(new URL('../node_modules/sql.js/dist/sql-wasm.wasm', import.meta.url));

describe('htmlToText', () => {
  it('strips markup, keeps breaks, decodes entities, drops media', () => {
    expect(htmlToText('<b>Na<sup>+</sup></b>&nbsp;&amp; K<sup>+</sup><br>pump [sound:a.mp3]<img src="x.png">'))
      .toBe('Na^+ & K^+\npump [image]');
    expect(htmlToText('<div>one</div><div>two</div>')).toBe('one\ntwo');
    expect(htmlToText('&#956; &#x3bb; &Delta; &bogus;')).toBe('μ λ Δ &bogus;');
  });
});

describe('cloze', () => {
  it('makes one card per cloze number, with hints', () => {
    const cards = clozeCards('{{c1::Insulin}} lowers {{c2::glucose::sugar}}', 'Pancreas');
    expect(cards).toEqual([
      { front: '[…] lowers glucose', back: 'Insulin lowers glucose\n\nPancreas' },
      { front: 'Insulin lowers [sugar]', back: 'Insulin lowers glucose\n\nPancreas' },
    ]);
  });
});

describe('parseDelimited', () => {
  it('handles quotes, escaped quotes and embedded separators/newlines', () => {
    expect(parseDelimited('a,"b, c"\n"say ""hi""","line1\nline2"', ',')).toEqual([
      ['a', 'b, c'], ['say "hi"', 'line1\nline2'],
    ]);
  });
});

describe('Quizlet', () => {
  it('parses the default export (tab / new line)', () => {
    const r = parseQuizlet('mitochondria\tATP via oxidative phosphorylation\nribosome\tprotein synthesis\n');
    expect(r.cards).toEqual([
      { front: 'mitochondria', back: 'ATP via oxidative phosphorylation' },
      { front: 'ribosome', back: 'protein synthesis' },
    ]);
  });

  it('detects comma + semicolon exports and only splits on the first separator', () => {
    const text = 'Km,substrate conc. at ½ Vmax, roughly;Vmax,max rate';
    expect(detectQuizletSeparators(text)).toEqual({ field: ',', row: ';' });
    expect(parseQuizlet(text).cards).toEqual([
      { front: 'Km', back: 'substrate conc. at ½ Vmax, roughly' },
      { front: 'Vmax', back: 'max rate' },
    ]);
  });

  it('keeps quotes literally, skips empty and duplicate rows, honors explicit separators', () => {
    const r = parseQuizlet('"A" term - its def\nno separator here\nB - b\nB - b', { field: 'dash', row: 'newline' });
    expect(r.cards).toEqual([{ front: '"A" term', back: 'its def' }, { front: 'B', back: 'b' }]);
    expect(r.skipped).toBe(2);
  });

  it('warns when nothing parses', () => {
    expect(parseQuizlet('just words').warnings.length).toBe(1);
  });
});

describe('Anki plain text', () => {
  it('reads headers, HTML, quoted fields, tags and cloze', () => {
    const txt = [
      '#separator:tab', '#html:true', '#notetype column:1', '#tags column:4',
      'Basic\tWhat is <i>Km</i>?\t"Substrate conc.<br>at ½ Vmax"\tbiochem enzymes',
      'Cloze\t{{c1::Glycolysis}} happens in the cytosol\t\tmetabolism',
    ].join('\n');
    const r = parseAnkiText(txt);
    expect(r.cards).toEqual([
      { front: 'What is Km?', back: 'Substrate conc.\nat ½ Vmax', tags: ['biochem', 'enzymes'] },
      { front: '[…] happens in the cytosol', back: 'Glycolysis happens in the cytosol', tags: ['metabolism'] },
    ]);
  });

  it('is auto-detected by parseText', () => {
    expect(parseText('#separator:comma\nfront,back').cards).toEqual([{ front: 'front', back: 'back' }]);
  });
});

describe('CSV', () => {
  it('skips a header row and joins extra columns into the back', () => {
    expect(parseCsv('Front,Back,Notes\nATP,energy currency,"made in, mitochondria"').cards).toEqual([
      { front: 'ATP', back: 'energy currency\nmade in, mitochondria' },
    ]);
  });
  it('detects tabs and semicolons', () => {
    expect(parseCsv('a\tb').cards).toEqual([{ front: 'a', back: 'b' }]);
    expect(parseCsv('a;b').cards).toEqual([{ front: 'a', back: 'b' }]);
  });
});

describe('ankiNotesToCards', () => {
  it('names the deck after the most common non-Default deck and ignores the upgrade placeholder', () => {
    const r = ankiNotesToCards([
      { flds: 'Q1\u001fA1', tags: '', deck: 'MCAT::Bio' },
      { flds: 'Q2\u001fA2', tags: ' t ', deck: 'MCAT::Bio' },
      { flds: 'Q3\u001fA3', tags: '', deck: 'Default' },
      { flds: 'Please update to the latest Anki version, then import the .colpkg/.apkg file again.\u001f', tags: '' },
    ]);
    expect(r.name).toBe('MCAT › Bio');
    expect(r.cards.map((c) => c.front)).toEqual(['Q1', 'Q2', 'Q3']);
    expect(r.cards[1].tags).toEqual(['t']);
  });
});

/* ---------- .apkg round trips: build real Anki packages with sql.js + jszip ---------- */

async function legacyCollection(): Promise<Uint8Array> {
  const SQL = await initSqlJs({ locateFile: () => WASM });
  const db = new SQL.Database();
  db.run(`CREATE TABLE col (id integer primary key, decks text);
          CREATE TABLE notes (id integer primary key, guid text, mid integer, mod integer, usn integer, tags text, flds text, sfld text, csum integer, flags integer, data text);
          CREATE TABLE cards (id integer primary key, nid integer, did integer, ord integer);`);
  db.run('INSERT INTO col VALUES (1, ?)', [JSON.stringify({ 1: { name: 'Default' }, 42: { name: 'Physics::Optics' } })]);
  db.run("INSERT INTO notes (id, tags, flds) VALUES (1, ' optics ', 'Snell''s law?\u001fn<sub>1</sub>sin θ<sub>1</sub> = n<sub>2</sub>sin θ<sub>2</sub>')");
  db.run("INSERT INTO notes (id, tags, flds) VALUES (2, '', 'Light bends toward the normal when entering a {{c1::denser}} medium\u001f')");
  db.run('INSERT INTO cards VALUES (10, 1, 42, 0), (11, 2, 42, 0)');
  const bytes = db.export();
  db.close();
  return bytes;
}

async function schema18Collection(): Promise<Uint8Array> {
  const SQL = await initSqlJs({ locateFile: () => WASM });
  const db = new SQL.Database();
  db.run(`CREATE TABLE col (id integer primary key);
          CREATE TABLE decks (id integer primary key, name text);
          CREATE TABLE notes (id integer primary key, tags text, flds text);
          CREATE TABLE cards (id integer primary key, nid integer, did integer, ord integer);`);
  db.run("INSERT INTO decks VALUES (7, 'Chem\u001fAcids')");
  db.run("INSERT INTO notes VALUES (1, '', 'pKa of acetic acid?\u001f≈ 4.76')");
  db.run('INSERT INTO cards VALUES (1, 1, 7, 0)');
  const bytes = db.export();
  db.close();
  return bytes;
}

async function zipped(files: Record<string, Uint8Array | string>) {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) zip.file(name, data);
  return zip.generateAsync({ type: 'uint8array' });
}

describe('readApkg', () => {
  it('reads a legacy .apkg (collection.anki2)', async () => {
    const r = await readApkg(await zipped({ 'collection.anki2': await legacyCollection(), media: '{}' }), { wasmUrl: WASM });
    expect(r.name).toBe('Physics › Optics');
    expect(r.cards).toEqual([
      { front: 'Snell\'s law?', back: 'n1sin θ1 = n2sin θ2', tags: ['optics'] },
      { front: 'Light bends toward the normal when entering a […] medium', back: 'Light bends toward the normal when entering a denser medium' },
    ]);
  });

  it('prefers the zstd-compressed collection.anki21b in new-format exports', async () => {
    const placeholder = await legacyCollection();
    const pkg = await zipped({
      'collection.anki2': placeholder,
      'collection.anki21b': new Uint8Array(zstdCompressSync(await schema18Collection())),
    });
    const r = await readApkg(pkg, { wasmUrl: WASM });
    expect(r.name).toBe('Chem › Acids');
    expect(r.cards).toEqual([{ front: 'pKa of acetic acid?', back: '≈ 4.76' }]);
  });

  it('rejects files that are not Anki packages', async () => {
    await expect(readApkg(new TextEncoder().encode('nope'), { wasmUrl: WASM })).rejects.toThrow(/valid Anki package/);
    await expect(readApkg(await zipped({ 'readme.txt': 'hi' }), { wasmUrl: WASM })).rejects.toThrow(/No Anki collection/);
  });
});
