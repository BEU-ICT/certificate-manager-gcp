import { cx } from './cx';

export type ButtonVariant =
  'primary' | 'secondary' | 'danger' | 'dangerOutline' | 'ghost' | 'dangerGhost';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover border border-transparent',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-muted',
  danger: 'bg-danger text-white hover:bg-danger-hover border border-transparent',
  dangerOutline: 'bg-surface text-danger border border-danger hover:bg-danger-soft',
  ghost: 'bg-transparent text-primary border border-transparent hover:bg-primary-soft',
  dangerGhost: 'bg-transparent text-danger border border-transparent hover:bg-danger-soft',
};

/** Look of a button; shared by `Button` and by links that are styled as buttons. */
export function buttonClass(variant: ButtonVariant = 'primary', className?: string): string {
  return cx(
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-base ' +
      'font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
    variants[variant],
    className,
  );
}

/** Look of a text link with a leading icon, for example "Back to …". */
export const iconLinkClass =
  'inline-flex min-h-11 items-center gap-1.5 rounded-control font-medium text-primary underline-offset-4 hover:underline';
