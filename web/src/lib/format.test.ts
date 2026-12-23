import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatDateLong, formatDateTime, formatNumber } from '@/lib/format';

describe('formatDate', () => {
  it('renders dd.MM.yyyy for az', () => {
    expect(formatDate('2026-11-04T10:15:30.000Z', 'az')).toBe('04.11.2026');
  });
  it('renders a locale-appropriate date for en', () => {
    expect(formatDate('2026-11-04T10:15:30.000Z', 'en')).toBe('Nov 4, 2026');
  });
  it('uses the calendar day in Baku by default and honours a time zone', () => {
    expect(formatDate('2026-12-22T22:12:35.000Z', 'az')).toBe('23.12.2026');
    expect(formatDate('2026-12-22T22:12:35.000Z', 'en')).toBe('Dec 23, 2026');
    expect(formatDate('2026-12-22T22:12:35.000Z', 'az', 'UTC')).toBe('22.12.2026');
  });
});

describe('formatNumber', () => {
  it('uses the locale separators', () => {
    expect(formatNumber(1234567.5, 'az')).toBe('1.234.567,5');
    expect(formatNumber(1234567.5, 'en')).toBe('1,234,567.5');
    expect(formatNumber(1000, 'az')).toBe('1.000');
    expect(formatNumber(999, 'az')).toBe('999');
  });
});

describe('formatDateLong', () => {
  it('renders the long style in the active language', () => {
    expect(formatDateLong('2026-11-04T10:15:30.000Z', 'en')).toBe('November 4, 2026');
    expect(formatDateLong('2026-11-04T10:15:30.000Z', 'az')).toBe('4 noyabr 2026');
  });
  it('uses the calendar day in Baku by default', () => {
    expect(formatDateLong('2026-12-22T22:12:35.000Z', 'az')).toBe('23 dekabr 2026');
    expect(formatDateLong('2026-12-22T22:12:35.000Z', 'en')).toBe('December 23, 2026');
  });
  it('names every month in az', () => {
    const names = Array.from({ length: 12 }, (_, month) =>
      formatDateLong(Date.UTC(2026, month, 1), 'az'),
    );
    expect(names).toEqual([
      '1 yanvar 2026',
      '1 fevral 2026',
      '1 mart 2026',
      '1 aprel 2026',
      '1 may 2026',
      '1 iyun 2026',
      '1 iyul 2026',
      '1 avqust 2026',
      '1 sentyabr 2026',
      '1 oktyabr 2026',
      '1 noyabr 2026',
      '1 dekabr 2026',
    ]);
  });
});

describe('formatDateTime', () => {
  it('renders dd.MM.yyyy HH:mm for az', () => {
    expect(formatDateTime('2026-11-04T10:15:30.000Z', 'az', 'Asia/Baku')).toBe('04.11.2026 14:15');
    expect(formatDateTime('2026-11-04T20:05:00.000Z', 'az', 'Asia/Baku')).toBe('05.11.2026 00:05');
  });
  it('renders a locale-appropriate date and time for en', () => {
    expect(formatDateTime('2026-11-04T10:15:30.000Z', 'en', 'UTC')).toMatch(
      /^Nov 4, 2026, 10:15\sAM$/,
    );
  });
});

describe('az dates in a browser without Azerbaijani date data (Chromium)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('never asks Intl.DateTimeFormat for az', () => {
    const spy = vi.spyOn(Intl, 'DateTimeFormat');
    formatDate('2026-11-04T10:15:30.000Z', 'az');
    formatDateLong('2026-11-04T10:15:30.000Z', 'az');
    formatDateTime('2026-11-04T10:15:30.000Z', 'az');
    expect(spy).toHaveBeenCalledTimes(3);
    for (const [locale] of spy.mock.calls) expect(locale).toBe('en-GB');
  });
});

describe('az numbers in a browser without Azerbaijani number data (Chromium)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('never asks Intl.NumberFormat for az', () => {
    const spy = vi.spyOn(Intl, 'NumberFormat');
    formatNumber(1234.5, 'az');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toBe('de');
  });
});
