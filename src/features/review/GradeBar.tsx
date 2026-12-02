import { GRADES, type Grade } from '../../core/types';

const LABELS: Record<Grade, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

/** Again / Hard / Good / Easy. Keys 1–4 are handled by the review screen. */
export function GradeBar({ onGrade, disabled }: { onGrade: (g: Grade) => void; disabled?: boolean }) {
  return (
    <div className="grade-bar" role="group" aria-label="How well did you know it?">
      {GRADES.map((g, i) => (
        <button
          key={g}
          type="button"
          className={`grade-bar__btn grade-bar__btn--${g}`}
          onClick={() => onGrade(g)}
          disabled={disabled}
          aria-keyshortcuts={String(i + 1)}
        >
          <span className="grade-bar__label">{LABELS[g]}</span>
          <span className="grade-bar__key" aria-hidden>{i + 1}</span>
        </button>
      ))}
    </div>
  );
}
