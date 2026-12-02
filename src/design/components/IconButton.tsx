import type { ButtonHTMLAttributes } from 'react';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required accessible name. */
  label: string;
  icon?: 'close' | 'back';
}

const paths = {
  close: 'M6 6 L18 18 M18 6 L6 18',
  back: 'M15 5 L8 12 L15 19',
};

/** Round translucent icon button (close ×, back ‹). */
export function IconButton({ label, icon = 'close', className = '', children, ...rest }: IconButtonProps) {
  return (
    <button type="button" className={`t-icon-button ${className}`} aria-label={label} title={label} {...rest}>
      {children ?? (
        <svg viewBox="0 0 24 24" aria-hidden className="t-icon-button__icon">
          <path d={paths[icon]} />
        </svg>
      )}
    </button>
  );
}
