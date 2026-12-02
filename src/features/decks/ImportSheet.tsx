import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button } from '../../design/components';
import { calm, duration, maybe } from '../../design/motion';
import { parseCsv, parseQuizlet, parseText, type ImportResult } from '../../core/import/text';

type Source = 'anki' | 'quizlet' | 'csv';
type FieldChoice = 'auto' | 'tab' | 'comma' | 'dash';
type RowChoice = 'auto' | 'newline' | 'semicolon';

const SOURCES: { id: Source; label: string }[] = [
  { id: 'anki', label: 'Anki' },
  { id: 'quizlet', label: 'Quizlet' },
  { id: 'csv', label: 'CSV' },
];

interface Props {
  open: boolean;
  onClose(): void;
  /** Creates the deck + cards; returns when saved. */
  onImport(name: string, result: ImportResult): Promise<void>;
}

const baseName = (file: string) => file.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
const plural = (n: number, w: string) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;

export function ImportSheet({ open, onClose, onImport }: Props) {
  const reduced = useReducedMotion();
  const [source, setSource] = useState<Source>('anki');
  const [text, setText] = useState('');
  const [fieldSep, setFieldSep] = useState<FieldChoice>('auto');
  const [rowSep, setRowSep] = useState<RowChoice>('auto');
  const [fileResult, setFileResult] = useState<ImportResult>();
  const [fileName, setFileName] = useState('');
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setText(''); setFileResult(undefined); setFileName(''); setName(''); setNameTouched(false); setError(undefined);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const switchSource = (s: Source) => {
    setSource(s); setText(''); setFileResult(undefined); setFileName(''); setError(undefined);
    if (!nameTouched) setName('');
  };

  // Pasted text is parsed live; files are parsed once on pick.
  const pasted = useMemo<ImportResult | undefined>(() => {
    if (fileResult || !text.trim()) return undefined;
    if (source === 'quizlet') {
      return parseQuizlet(text, {
        field: fieldSep === 'auto' ? undefined : fieldSep,
        row: rowSep === 'auto' ? undefined : rowSep,
      });
    }
    return source === 'csv' ? parseCsv(text) : parseText(text);
  }, [text, source, fieldSep, rowSep, fileResult]);

  const result = fileResult ?? pasted;
  const suggested = result?.name || (fileName ? baseName(fileName) : source === 'quizlet' ? 'Quizlet set' : '');
  const deckName = nameTouched ? name : suggested;

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(undefined); setFileResult(undefined); setText(''); setFileName(file.name); setReading(true);
    try {
      if (/\.(apkg|colpkg)$/i.test(file.name)) {
        const { readApkg } = await import('./import/apkg');
        setFileResult(await readApkg(await file.arrayBuffer()));
      } else {
        const content = await file.text();
        setFileResult(source === 'csv' ? parseCsv(content, /\.tsv$/i.test(file.name) ? '\t' : undefined) : parseText(content, file.name));
      }
    } catch (err) {
      setFileName('');
      setError(err instanceof Error && err.message ? err.message : 'Couldn’t read that file.');
    } finally {
      setReading(false);
    }
  };

  const canImport = !!result?.cards.length && deckName.trim() !== '' && !saving && !reading;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canImport || !result) return;
    setSaving(true);
    try {
      await onImport(deckName.trim(), result);
    } catch {
      setError('Couldn’t save the deck. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const accept = source === 'anki' ? '.apkg,.colpkg,.txt' : source === 'csv' ? '.csv,.tsv,.txt' : '.txt';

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
            aria-label="Import a deck"
            className="decks__sheet import"
            onSubmit={submit}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={maybe(reduced, calm)}
          >
            <span className="decks__grabber" aria-hidden />
            <h3>Import a deck</h3>

            <div className="import__segments" role="tablist" aria-label="Import from">
              {SOURCES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={source === s.id}
                  className={`import__segment${source === s.id ? ' is-active' : ''}`}
                  onClick={() => switchSource(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {source === 'anki' && (
              <p className="import__help">
                In Anki, choose <b>File → Export</b>, pick <b>Anki Deck Package (.apkg)</b>, and choose that file here.
                A plain-text export (.txt) works too. Images and audio aren’t imported.
              </p>
            )}
            {source === 'quizlet' && (
              <p className="import__help">
                Open your set on quizlet.com, then choose <b>⋯ → Export</b> and <b>Copy text</b>. Paste it below.
              </p>
            )}
            {source === 'csv' && (
              <p className="import__help">
                One card per row: front in the first column, back in the second. Commas, tabs or semicolons.
              </p>
            )}

            {source !== 'quizlet' && (
              <>
                <input ref={fileInput} type="file" accept={accept} className="t-visually-hidden" onChange={pickFile} tabIndex={-1} aria-hidden />
                <Button variant="secondary" block onClick={() => fileInput.current?.click()} disabled={reading}>
                  {reading ? 'Reading…' : fileName || (source === 'anki' ? 'Choose an Anki file' : 'Choose a file')}
                </Button>
              </>
            )}

            {source !== 'anki' && !fileResult && (
              <label className="decks__field">
                <span className="decks__label">{source === 'quizlet' ? 'Exported text' : 'Or paste rows'}</span>
                <textarea
                  className="decks__textarea import__paste"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={source === 'quizlet' ? 'term\tdefinition' : 'front,back'}
                  spellCheck={false}
                />
              </label>
            )}

            {source === 'quizlet' && (
              <div className="import__seps">
                <label className="decks__field">
                  <span className="decks__label">Between term and definition</span>
                  <select className="decks__input" value={fieldSep} onChange={(e) => setFieldSep(e.target.value as FieldChoice)}>
                    <option value="auto">Detect</option>
                    <option value="tab">Tab</option>
                    <option value="comma">Comma</option>
                    <option value="dash">Dash ( - )</option>
                  </select>
                </label>
                <label className="decks__field">
                  <span className="decks__label">Between cards</span>
                  <select className="decks__input" value={rowSep} onChange={(e) => setRowSep(e.target.value as RowChoice)}>
                    <option value="auto">Detect</option>
                    <option value="newline">New line</option>
                    <option value="semicolon">Semicolon</option>
                  </select>
                </label>
              </div>
            )}

            {error && <p className="import__error" role="alert">{error}</p>}

            {result && (
              <div className="import__preview" aria-live="polite">
                <p className="import__count">
                  {result.cards.length ? `${plural(result.cards.length, 'card')} ready` : 'No cards found'}
                  {result.skipped > 0 && <span className="import__skipped"> · {plural(result.skipped, 'row')} skipped</span>}
                </p>
                {result.warnings.map((w) => <p key={w} className="import__warning">{w}</p>)}
                {result.cards.slice(0, 3).map((c, i) => (
                  <div key={i} className="import__sample">
                    <p className="import__sample-front">{c.front}</p>
                    <p className="import__sample-back">{c.back}</p>
                  </div>
                ))}
              </div>
            )}

            {!!result?.cards.length && (
              <label className="decks__field">
                <span className="decks__label">Deck name</span>
                <input
                  className="decks__input"
                  value={deckName}
                  onChange={(e) => { setNameTouched(true); setName(e.target.value); }}
                  maxLength={80}
                />
              </label>
            )}

            <div className="import__actions">
              <Button type="submit" variant="accent" block disabled={!canImport}>
                {saving ? 'Importing…' : result?.cards.length ? `Import ${plural(result.cards.length, 'card')}` : 'Import'}
              </Button>
              <Button variant="ghost" block onClick={onClose}>Cancel</Button>
            </div>
          </motion.form>
        </>
      )}
    </AnimatePresence>
  );
}
