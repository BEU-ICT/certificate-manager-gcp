import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from './cx';

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Label of the value in the card layout below `md`; defaults to a plain text `header`. */
  label?: string;
  cell: (row: T) => ReactNode;
  /** Extra classes for the th/td, e.g. `text-right`. */
  className?: string;
}

export interface TableProps<T> {
  columns: readonly Column<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  /** Visible-to-AT table name. */
  caption: string;
  /** Tailwind max-height utility for the scroll container (sticky header needs a bound). */
  maxHeightClass?: string;
  className?: string;
  /** Optional row activation (mouse); keep a real link or button in the row for keyboard users. */
  onRowClick?: (row: T) => void;
}

/**
 * Data table with a sticky header. The wrapper scrolls on both axes and is keyboard focusable, so a
 * wide table never makes the whole page scroll horizontally. Below `md` every row is a card: the
 * first column is its title and the others are `label: value` lines. The roles are explicit because
 * browsers drop the table semantics of elements whose `display` is changed.
 */
export function Table<T>({
  columns,
  rows,
  getRowKey,
  caption,
  maxHeightClass = 'md:max-h-[70vh]',
  className,
  onRowClick,
}: TableProps<T>) {
  const { t } = useTranslation();
  return (
    <div
      role="region"
      aria-label={`${t('ui.table.scrollRegion')}: ${caption}`}
      tabIndex={0}
      className={cx(
        'relative max-w-full overflow-auto rounded-card md:border md:border-line md:bg-surface',
        maxHeightClass,
        className,
      )}
    >
      <table role="table" className="w-full border-collapse text-left text-sm max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="max-md:sr-only">
          <tr role="row">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                role="columnheader"
                className={cx(
                  'sticky top-0 z-10 border-b border-line whitespace-nowrap bg-surface-muted px-3 py-3 font-semibold text-ink',
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-md:flex max-md:flex-col max-md:gap-3">
          {rows.map((row) => (
            <tr
              key={getRowKey(row)}
              role="row"
              className={cx(
                'border-line max-md:block max-md:rounded-card max-md:border max-md:bg-surface max-md:p-4',
                'md:border-b md:last:border-b-0',
                onRowClick && 'cursor-pointer hover:bg-surface-muted',
              )}
              onClick={
                onRowClick
                  ? (event) => {
                      if ((event.target as HTMLElement).closest('a,button')) return;
                      onRowClick(row);
                    }
                  : undefined
              }
            >
              {columns.map((c, index) => (
                <td
                  key={c.key}
                  role="cell"
                  data-label={c.label ?? (typeof c.header === 'string' ? c.header : undefined)}
                  className={cx(
                    'break-words text-ink md:px-3 md:py-3',
                    index === 0
                      ? 'max-md:block max-md:pb-2 max-md:text-base max-md:font-semibold'
                      : 'max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:py-1 max-md:text-right ' +
                          'max-md:data-label:before:shrink-0 max-md:data-label:before:font-medium ' +
                          'max-md:data-label:before:text-ink-muted max-md:data-label:before:content-[attr(data-label)]',
                    c.className,
                  )}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
