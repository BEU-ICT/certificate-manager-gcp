import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatBytes } from './format';

describe('formatBytes', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses Azerbaijani separators and units for az', () => {
    expect(formatBytes(512, 'az')).toBe('512 bayt');
    expect(formatBytes(1536, 'az')).toBe('1,5 kB');
    expect(formatBytes(1023.9 * 1024, 'az')).toBe('1.023,9 kB');
    expect(formatBytes(2.25 * 1024 * 1024, 'az')).toBe('2,3 MB');
  });

  it('keeps the English format for en', () => {
    expect(formatBytes(512, 'en')).toBe('512 byte');
    expect(formatBytes(1536, 'en')).toBe('1.5 kB');
    expect(formatBytes(1023.9 * 1024, 'en')).toBe('1,023.9 kB');
    expect(formatBytes(2.25 * 1024 * 1024, 'en')).toBe('2.3 MB');
  });

  it('never asks Intl.NumberFormat for az, which Chromium has no data for', () => {
    const spy = vi.spyOn(Intl, 'NumberFormat');
    formatBytes(1536, 'az');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toBe('de');
  });
});
