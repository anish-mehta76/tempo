import type { HTMLAttributes } from 'react';

/** Page container with safe-area padding. `bare` = no tab bar below. */
export function Screen({ bare, className = '', ...rest }: HTMLAttributes<HTMLElement> & { bare?: boolean }) {
  return <main className={`t-screen ${bare ? 't-screen--bare' : ''} ${className}`} {...rest} />;
}
