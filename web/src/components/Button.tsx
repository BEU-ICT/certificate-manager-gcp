import type { ButtonHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { buttonClass, type ButtonVariant } from './button-class';
import { Spinner } from './Spinner';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Decorative icon before the label; the spinner takes its place while loading. */
  icon?: LucideIcon;
  /** Shows a spinner and blocks interaction while keeping the button focusable-state consistent. */
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  icon: Icon,
  loading = false,
  type = 'button',
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, className)}
      {...rest}
    >
      {loading ? (
        <Spinner />
      ) : Icon ? (
        <Icon aria-hidden="true" className="size-5 shrink-0" />
      ) : null}
      {children}
    </button>
  );
}
