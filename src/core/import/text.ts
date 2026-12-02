/** Text-based deck import: Quizlet exports, Anki plain-text exports, CSV/TSV.
 *  Pure TypeScript (no DOM) so it ports to Swift. */

export interface ImportedCard {
  front: string;
  back: string;
  tags?: string[];
}

export interface ImportResult {
  /** Suggested deck name, when the source carries one. */
  name?: string;
  cards: ImportedCard[];
  /** Rows dropped (empty side, unreadable, duplicate). */
  skipped: number;
  warnings: string[];
}

/** Hard cap so a huge file can't freeze the app. */
export const MAX_IMPORT_CARDS = 10_000;

/* ------------------------------------------------------------------ HTML → text */

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', times: '×', divide: '÷',
  deg: '°', plusmn: '±', micro: 'µ', middot: '·', rarr: '→', larr: '←', harr: '↔',
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', mu: 'μ', pi: 'π', sigma: 'σ',
  lambda: 'λ', theta: 'θ', omega: 'ω', Omega: 'Ω', le: '≤', ge: '≥', ne: '≠', asymp: '≈',
  sup2: '²', sup3: '³', frac12: '½',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return NAMED[e] ?? NAMED[e.toLowerCase()] ?? m;
  });
}

/** Flashcard HTML (Anki fields) → plain text. Keeps line breaks, drops media and markup. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/\[sound:[^\]]*\]/gi, '')
      .replace(/<img[^>]*>/gi, '[image]')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(div|p|li|tr|h[1-6])>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<sup[^>]*>/gi, '^')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/ /g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/* ------------------------------------------------------------------ Cloze */

const CLOZE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;

export const hasCloze = (s: string) => /\{\{c\d+::/.test(s);

/** One card per cloze number: that deletion blanked (with its hint), the others shown. */
export function clozeCards(text: string, extra = ''): ImportedCard[] {
  const nums = [...new Set([...text.matchAll(CLOZE)].map((m) => Number(m[1])))].sort((a, b) => a - b);
  const reveal = text.replace(CLOZE, (_m, _n, answer: string) => answer);
  const back = extra ? `${reveal}\n\n${extra}` : reveal;
  return nums.map((n) => ({
    front: text.replace(CLOZE, (_m, num: string, answer: string, hint?: string) =>
      Number(num) === n ? `[${hint ? hint : '…'}]` : answer),
    back,
  }));
}

/* ------------------------------------------------------------------ Delimited parsing */

/** Splits delimited text into rows of fields. Honors "quoted" fields (with "" escapes and
 *  embedded separators/newlines) when `quotes` is on — needed for CSV and Anki exports. */
export function parseDelimited(text: string, fieldSep: string, rowSep = '\n', quotes = true): string[][] {
  const src = text.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let i = 0;
  let quoted = false;
  let atFieldStart = true;
  const at = (sep: string) => sep !== '' && src.startsWith(sep, i);
  while (i < src.length) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 2; continue; }
        quoted = false; i += 1; continue;
      }
      field += ch; i += 1; continue;
    }
    if (quotes && atFieldStart && ch === '"') { quoted = true; atFieldStart = false; i += 1; continue; }
    if (at(fieldSep)) { row.push(field); field = ''; i += fieldSep.length; atFieldStart = true; continue; }
    if (at(rowSep)) { row.push(field); rows.push(row); row = []; field = ''; i += rowSep.length; atFieldStart = true; continue; }
    field += ch; i += 1; atFieldStart = false;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function toCards(rows: string[][], opts: { html?: boolean; skipCols?: number[]; tagsCol?: number } = {}): ImportResult {
  const seen = new Set<string>();
  const cards: ImportedCard[] = [];
  let skipped = 0;
  const clean = (s: string) => (opts.html ? htmlToText(s) : s.trim());
  for (const raw of rows) {
    if (raw.every((f) => !f.trim())) continue; // blank line
    const fields = raw.filter((_, i) => !opts.skipCols?.includes(i) && i !== opts.tagsCol);
    const tags = opts.tagsCol !== undefined ? raw[opts.tagsCol]?.trim().split(/\s+/).filter(Boolean) : undefined;
    const front0 = clean(fields[0] ?? '');
    const back0 = clean(fields.slice(1).filter((f) => f.trim()).join('\n'));
    const made = hasCloze(front0) ? clozeCards(front0, back0) : [{ front: front0, back: back0 }];
    for (const c of made) {
      const key = `${c.front}\u0000${c.back}`;
      if (!c.front || !c.back || seen.has(key)) { skipped += 1; continue; }
      seen.add(key);
      cards.push(tags?.length ? { ...c, tags } : c);
    }
  }
  return cap({ cards, skipped, warnings: [] });
}

function cap(r: ImportResult): ImportResult {
  if (r.cards.length <= MAX_IMPORT_CARDS) return r;
  return {
    ...r,
    skipped: r.skipped + r.cards.length - MAX_IMPORT_CARDS,
    cards: r.cards.slice(0, MAX_IMPORT_CARDS),
    warnings: [...r.warnings, `Only the first ${MAX_IMPORT_CARDS.toLocaleString()} cards were imported.`],
  };
}

/* ------------------------------------------------------------------ Quizlet */

export type FieldSep = 'tab' | 'comma' | 'dash' | string;
export type RowSep = 'newline' | 'semicolon' | string;

const FIELD_SEPS: Record<string, string> = { tab: '\t', comma: ',', dash: ' - ' };
const ROW_SEPS: Record<string, string> = { newline: '\n', semicolon: ';' };

/** Guess Quizlet's "between term and definition" and "between rows" separators. */
export function detectQuizletSeparators(text: string): { field: string; row: string } {
  const t = text.replace(/\r\n?/g, '\n').trim();
  const lines = t.split('\n').filter(Boolean);
  const share = (sep: string) => lines.filter((l) => l.includes(sep)).length / Math.max(1, lines.length);
  // A single long line with many ';' is Quizlet's semicolon row format.
  const row = lines.length <= 1 && (t.match(/;/g)?.length ?? 0) >= 1 ? ';' : '\n';
  const units = row === ';' ? t.split(';') : lines;
  const has = (sep: string) => units.filter((u) => u.includes(sep)).length / Math.max(1, units.length);
  let field = ',';
  if ((row === '\n' ? share('\t') : has('\t')) >= 0.5) field = '\t';
  else if ((row === '\n' ? share(' - ') : has(' - ')) >= 0.5) field = ' - ';
  return { field, row };
}

/** Parse text copied from Quizlet's Export dialog (default: Tab between term/definition,
 *  new line between rows). Quizlet exports are not quoted, so quotes are kept literally;
 *  only the first separator on each row splits term from definition. */
export function parseQuizlet(text: string, sep?: { field?: FieldSep; row?: RowSep }): ImportResult {
  const auto = detectQuizletSeparators(text);
  const field = sep?.field ? FIELD_SEPS[sep.field] ?? sep.field : auto.field;
  const row = sep?.row ? ROW_SEPS[sep.row] ?? sep.row : auto.row;
  const rows = text.replace(/\r\n?/g, '\n').split(row).map((r) => {
    const i = r.indexOf(field);
    return i < 0 ? [r] : [r.slice(0, i), r.slice(i + field.length)];
  });
  const result = toCards(rows);
  if (!result.cards.length && text.trim()) {
    result.warnings.push('Couldn’t find any term/definition pairs. Check the separators.');
  }
  return result;
}

/* ------------------------------------------------------------------ Anki plain text */

const ANKI_SEPS: Record<string, string> = {
  tab: '\t', comma: ',', semicolon: ';', pipe: '|', space: ' ', colon: ':',
};

/** Anki "Notes in Plain Text" export (.txt): tab-separated, optional `#key:value` header lines
 *  (separator, html, notetype/deck/tags columns), HTML fields, cloze notes. */
export function parseAnkiText(text: string): ImportResult {
  const lines = text.replace(/\r\n?/g, '\n').replace(/^﻿/, '').split('\n');
  const header: Record<string, string> = {};
  let start = 0;
  while (start < lines.length && lines[start].startsWith('#')) {
    const m = /^#([a-z ]+):(.*)$/i.exec(lines[start]);
    if (m) header[m[1].trim().toLowerCase()] = m[2].trim();
    start += 1;
  }
  const sepName = header.separator?.toLowerCase();
  const sep = sepName ? ANKI_SEPS[sepName] ?? header.separator : '\t';
  const col = (k: string) => (header[k] ? Number(header[k]) - 1 : undefined);
  const skipCols = [col('notetype column'), col('deck column'), col('guid column')].filter((n): n is number => n !== undefined);
  const html = header.html ? header.html === 'true' : true;
  const rows = parseDelimited(lines.slice(start).join('\n'), sep);
  return toCards(rows, { html, skipCols, tagsCol: col('tags column') });
}

/* ------------------------------------------------------------------ CSV / TSV */

/** Generic spreadsheet export. First column = front, the rest = back. A header row whose first
 *  cell is "front"/"term"/"question" is skipped. */
export function parseCsv(text: string, delimiter?: string): ImportResult {
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const d = delimiter ?? (first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',');
  const rows = parseDelimited(text, d);
  if (rows.length && /^(front|term|question|word|prompt)$/i.test(rows[0][0]?.trim() ?? '')) rows.shift();
  return toCards(rows);
}

/* ------------------------------------------------------------------ Sniffing */

export type TextFormat = 'anki-text' | 'csv' | 'quizlet';

/** Best guess for pasted/uploaded text. */
export function detectTextFormat(text: string, fileName = ''): TextFormat {
  if (/^#(separator|html|notetype|deck|columns|tags)/im.test(text.slice(0, 500))) return 'anki-text';
  if (/\.(csv|tsv)$/i.test(fileName)) return 'csv';
  if (/\.txt$/i.test(fileName) && /<(br|div|b|i|span)\b/i.test(text)) return 'anki-text';
  return 'quizlet';
}

export function parseText(text: string, fileName = ''): ImportResult {
  switch (detectTextFormat(text, fileName)) {
    case 'anki-text': return parseAnkiText(text);
    case 'csv': return parseCsv(text, /\.tsv$/i.test(fileName) ? '\t' : undefined);
    default: return parseQuizlet(text);
  }
}
