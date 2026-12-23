import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/components/cx';
import { setLanguage } from '@/i18n';
import { SUPPORTED_LANGUAGES, isLanguage } from '@/i18n/language';

// Endonyms are intentionally not translated: users must find their own language.
const NAMES = { az: 'Azərbaycanca', en: 'English' } as const;

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation('common');
  const value = i18n.resolvedLanguage ?? 'az';
  return (
    <label className={cx('relative inline-flex items-center gap-2', className)}>
      <Globe
        aria-hidden="true"
        className="pointer-events-none absolute left-3 size-5 text-ink-muted"
      />
      <span className="sr-only">{t('language.label')}</span>
      <select
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          if (isLanguage(next)) void setLanguage(next);
        }}
        className="min-h-11 rounded-control border border-line bg-surface py-2 pl-10 pr-2 text-sm text-ink"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang} value={lang} lang={lang}>
            {NAMES[lang]}
          </option>
        ))}
      </select>
    </label>
  );
}
