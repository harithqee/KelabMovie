import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { PlayIcon, SpinnerIcon } from './Icons';

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
  loading?: boolean;
  /** Leading icon. Primary buttons default to a play icon; pass null for none. */
  icon?: ReactNode | null;
}

const variants: Record<Variant, string> = {
  primary: 'bg-text-primary text-surface-base hover:bg-text-primary/80 active:bg-text-primary/70',
  secondary: 'bg-text-secondary/50 text-text-primary hover:bg-text-secondary/35 active:bg-text-secondary/25',
  ghost: 'border border-text-secondary bg-transparent text-text-primary hover:bg-text-primary/10 active:bg-text-primary/20',
  accent: 'bg-accent-strong text-text-primary hover:bg-accent-strong/85 active:bg-accent-strong/70',
};

const sizes = {
  sm: 'min-h-10 px-5 py-2 text-xs',
  md: 'min-h-11 px-7 py-3 text-sm',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, icon, disabled, className = '', children, type = 'button', ...rest },
  ref,
) {
  const shownIcon = loading ? <SpinnerIcon /> : icon === undefined ? (variant === 'primary' ? <PlayIcon /> : null) : icon;
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-sm font-bold transition-colors duration-instant motion-safe:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {shownIcon}
      {children}
    </button>
  );
});

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

/** Round icon-only button. `label` becomes the accessible name. */
export function IconButton({ label, children, className = '', type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-text-primary/60 bg-surface-base/70 text-text-primary transition-colors duration-instant hover:border-text-primary hover:bg-surface-strong active:bg-text-primary/20 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
