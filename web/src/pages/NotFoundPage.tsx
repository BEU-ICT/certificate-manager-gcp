import { FileQuestion, House } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { buttonClass } from '@/components';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export function NotFoundPage() {
  const { t } = useTranslation('common');
  useDocumentTitle(t('notFound.title'));
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-card border border-line bg-surface px-4 py-10 text-center text-ink">
      <FileQuestion aria-hidden="true" className="size-12 text-ink-muted" />
      <h1 className="text-2xl font-semibold">{t('notFound.title')}</h1>
      <p className="text-ink-muted">{t('notFound.body')}</p>
      <Link to="/" className={buttonClass('secondary', 'mt-2')}>
        <House aria-hidden="true" className="size-5" />
        {t('notFound.home')}
      </Link>
    </div>
  );
}
