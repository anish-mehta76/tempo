import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'sm';
  block?: boolean;
}

export function Button({ variant = 'primary', size = 'md', block, className = '', ...rest }: ButtonProps) {
  const cls = ['t-button', `t-button--${variant}`, size === 'sm' && 't-button--sm', block && 't-button--block', className]
    .filter(Boolean).join(' ');
  return <button type="button" className={cls} {...rest} />;
}
