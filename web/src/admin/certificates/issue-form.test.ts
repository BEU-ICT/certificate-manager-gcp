import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate } from '@/lib/format';
import { defaultValues, toRequestBody } from './issue-form';

afterEach(() => vi.useRealTimers());

describe('issue date after midnight in Baku', () => {
  // 02:12 on 23 December in Baku, still 22 December in UTC.
  const now = new Date('2026-12-22T22:12:35.000Z');

  it('defaults to today in Baku and is shown as that day once issued', () => {
    vi.useFakeTimers({ now });
    const values = defaultValues();
    expect(values.issuedDate).toBe('2026-12-23');
    const { issuedAt } = toRequestBody(values, now);
    expect(issuedAt).toBe(now.toISOString());
    expect(formatDate(issuedAt ?? '', 'az')).toBe('23.12.2026');
  });

  it('sends another day as noon UTC, the same day in Baku', () => {
    const { issuedAt } = toRequestBody({ ...defaultValues(), issuedDate: '2026-12-22' }, now);
    expect(issuedAt).toBe('2026-12-22T12:00:00.000Z');
    expect(formatDate(issuedAt ?? '', 'az')).toBe('22.12.2026');
  });
});
