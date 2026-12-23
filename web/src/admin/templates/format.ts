import type { Language } from '@/i18n/language';
import { formatNumber } from '@/lib/format';

/** File size in B / kB / MB for the active locale. */
export function formatBytes(bytes: number, language: Language): string {
  const num = (value: number) => formatNumber(value, language, { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${num(bytes)} ${language === 'az' ? 'bayt' : 'byte'}`;
  if (bytes < 1024 * 1024) return `${num(bytes / 1024)} kB`;
  return `${num(bytes / (1024 * 1024))} MB`;
}
