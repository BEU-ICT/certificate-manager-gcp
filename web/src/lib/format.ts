import type { Language } from '@/i18n/language';
import { APP_TIME_ZONE } from '@/lib/calendarDay';

type DateInput = Date | string | number;

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value);
}

const AZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avqust',
  'sentyabr',
  'oktyabr',
  'noyabr',
  'dekabr',
] as const;

/**
 * Date parts for `az`. Chromium accepts the `az` locale but ships no Azerbaijani date data
 * (`2026 M11 4`), so `az` dates are assembled here instead of by `Intl.DateTimeFormat('az')`.
 * `timeZone` undefined means the browser's zone.
 */
function azParts(value: DateInput, timeZone: string | undefined) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(toDate(value));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return {
    day: get('day'),
    month: get('month'),
    year: get('year'),
    time: `${get('hour')}:${get('minute')}`,
  };
}

/**
 * Date only. `az` renders dd.MM.yyyy (04.11.2026), `en` uses the medium style (Nov 4, 2026).
 * The calendar day is taken in Baku, as on the PDF, unless `timeZone` says otherwise.
 */
export function formatDate(value: DateInput, language: Language, timeZone = APP_TIME_ZONE): string {
  if (language === 'az') {
    const { day, month, year } = azParts(value, timeZone);
    return `${day}.${month}.${year}`;
  }
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone }).format(toDate(value));
}

/**
 * Date and time (`04.11.2026 14:15`, `Nov 4, 2026, 2:15 PM`), in the browser's time zone unless
 * `timeZone` says otherwise.
 */
export function formatDateTime(value: DateInput, language: Language, timeZone?: string): string {
  if (language === 'az') {
    const { day, month, year, time } = azParts(value, timeZone);
    return `${day}.${month}.${year} ${time}`;
  }
  return new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(toDate(value));
}

/**
 * `1.234,5` for `az`, `1,234.5` for `en`. Chromium has no Azerbaijani number data either and would
 * print the English separators, so `az` borrows German, whose separators are the same.
 */
export function formatNumber(
  value: number,
  language: Language,
  options?: Pick<Intl.NumberFormatOptions, 'maximumFractionDigits'>,
): string {
  return new Intl.NumberFormat(language === 'az' ? 'de' : language, options).format(value);
}

/** Long date (`4 noyabr 2026`, `November 4, 2026`), calendar day in Baku unless `timeZone` says otherwise. */
export function formatDateLong(
  value: DateInput,
  language: Language,
  timeZone = APP_TIME_ZONE,
): string {
  if (language === 'az') {
    const { day, month, year } = azParts(value, timeZone);
    return `${Number(day)} ${AZ_MONTHS[Number(month) - 1]} ${year}`;
  }
  return new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone }).format(toDate(value));
}
