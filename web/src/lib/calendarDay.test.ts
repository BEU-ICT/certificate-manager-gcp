import { describe, expect, it } from 'vitest';
import { calendarDay, dayEnd, dayStart } from '@/lib/calendarDay';

describe('calendarDay', () => {
  it('changes at midnight in Baku, not in UTC', () => {
    expect(calendarDay(new Date('2026-12-22T19:59:59.999Z'))).toBe('2026-12-22');
    expect(calendarDay(new Date('2026-12-22T20:00:00.000Z'))).toBe('2026-12-23');
    expect(calendarDay(new Date('2026-12-23T00:00:00.000Z'))).toBe('2026-12-23');
  });
});

describe('dayStart and dayEnd', () => {
  it('bound the Baku day, the end being exclusive', () => {
    expect(dayStart('2026-12-23')).toBe('2026-12-22T20:00:00.000Z');
    expect(dayEnd('2026-12-23')).toBe('2026-12-23T20:00:00.000Z');
    expect(dayEnd('2026-12-31')).toBe('2026-12-31T20:00:00.000Z');
  });
  it('leave an impossible day unchanged', () => {
    expect(dayStart('2026-02-31')).toBe('2026-02-31');
    expect(dayEnd('2026-13-01')).toBe('2026-13-01');
  });
});
