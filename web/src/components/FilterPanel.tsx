import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from './cx';

/**
 * Filter fields of a list. On a phone they start folded behind a button that says how many are
 * active, so the list itself is in view; from the `md` breakpoint they are always shown.
 */
export function FilterPanel({
  activeCount,
  className,
  children,
}: {
  activeCount: number;
  /** Grid columns of the fields. */
  className?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="rounded-card border border-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-12 w-full items-center gap-2 rounded-card px-4 font-medium text-ink md:hidden"
      >
        <SlidersHorizontal aria-hidden="true" className="size-5 text-ink-muted" />
        {activeCount > 0 ? t('ui.filters.active', { n: activeCount }) : t('ui.filters.title')}
        <ChevronDown
          aria-hidden="true"
          className={cx('ml-auto size-5 transition-transform', open && 'rotate-180')}
        />
      </button>
      <div
        id={id}
        className={cx('gap-4 p-4 max-md:pt-1 md:grid', open ? 'grid' : 'hidden', className)}
      >
        {children}
      </div>
    </div>
  );
}
