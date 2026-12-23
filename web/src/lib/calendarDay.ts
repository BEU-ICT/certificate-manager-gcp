/**
 * Time zone that decides which calendar day an instant belongs to. The PDF renders its dates in the
 * same zone (`TEMPLATE_TIMEZONE` in api/src/modules/pdf/formatters.ts), so the app and the
 * certificate always agree. Baku has been UTC+4 without DST since 2016.
 */
export const APP_TIME_ZONE = 'Asia/Baku';
const APP_UTC_OFFSET = '+04:00';
const DAY_MS = 86_400_000;

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: APP_TIME_ZONE,
});

/** Calendar day of `date` in Baku, `YYYY-MM-DD`; `calendarDay()` is today. */
export function calendarDay(date: Date = new Date()): string {
  const parts = dayFormat.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year').padStart(4, '0')}-${get('month')}-${get('day')}`;
}

function dayBoundary(day: string, offsetMs: number): string {
  const start = new Date(`${day}T00:00:00${APP_UTC_OFFSET}`);
  // Not a real day (`2026-02-31`): passed on as it is, so the API rejects it.
  if (Number.isNaN(start.getTime()) || calendarDay(start) !== day) return day;
  return new Date(start.getTime() + offsetMs).toISOString();
}

/** First instant of a `YYYY-MM-DD` day in Baku, as an ISO date-time. */
export function dayStart(day: string): string {
  return dayBoundary(day, 0);
}

/** First instant after a `YYYY-MM-DD` day in Baku (an exclusive upper bound), as an ISO date-time. */
export function dayEnd(day: string): string {
  return dayBoundary(day, DAY_MS);
}
