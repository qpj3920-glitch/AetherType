import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-jade text-[#04140f] shadow-[0_12px_32px_-16px_rgba(94,227,179,0.9)] hover:bg-[#7bf0c8] active:bg-[#4fd3a2]',
  secondary:
    'border border-line-2 bg-elevated/80 text-text hover:border-[#4d4d6e] hover:bg-raised',
  ghost: 'text-muted hover:bg-white/5 hover:text-text',
  danger: 'border border-coral/40 bg-coral/10 text-coral hover:bg-coral/15',
  gold: 'border border-gold/40 bg-gold/5 text-gold hover:bg-gold/10',
};

const SIZES: Record<Size, string> = {
  sm: 'min-h-10 px-3.5 text-[0.82rem]',
  md: 'min-h-11 px-5 text-sm',
  lg: 'min-h-13 px-6 text-[0.95rem]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  leftIcon,
  rightIcon,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition duration-150 ease-out active:translate-y-px disabled:translate-y-0 disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}
