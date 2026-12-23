import { Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Mark and name of the application, for the page headers. */
export function Brand() {
  const { t } = useTranslation();
  return (
    <>
      <span
        aria-hidden="true"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-primary text-white"
      >
        <Award className="size-5" />
      </span>
      <span>{t('app.name')}</span>
    </>
  );
}
