import type { HTMLAttributes } from 'react';

/** Translucent elevated surface (blurred glass). */
export function Surface({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`t-surface ${className}`} {...rest} />;
}
