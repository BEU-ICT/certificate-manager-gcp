import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, CopyPlus, Eye, File, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { isApiError } from '@/api';
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  EmptyState,
  ErrorState,
  iconLinkClass,
  Skeleton,
  Spinner,
} from '@/components';
import { errorMessage } from '@/i18n/errors';
import { DEFAULT_LANGUAGE, isLanguage } from '@/i18n/language';
import { certificateTypeLabel } from '@/lib/certificateTypes';
import { formatDate, formatNumber } from '@/lib/format';
import { useTemplate } from './api';
import { CopyButton } from './CopyButton';
import { CopyTemplateDialog } from './CopyTemplateDialog';
import { formatBytes } from './format';
import { PreviewDialog } from './PreviewDialog';

const card = 'rounded-card border border-line bg-surface p-4';

const ConfigViewer = lazy(() => import('./ConfigViewer'));

/** `/admin/templates/:reference`: summary, config, files and actions of one template version. */
export default function TemplateDetailPage() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;
  const { reference = '' } = useParams();
  const query = useTemplate(reference);
  const [copying, setCopying] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const { data } = query;

  const back = (
    <Link to="/admin/templates" className={iconLinkClass}>
      <ArrowLeft aria-hidden="true" className="size-5" />
      {t('templates.detail.back')}
    </Link>
  );

  if (query.isError && isApiError(query.error) && query.error.status === 404) {
    return (
      <section aria-labelledby="page-title" className="flex flex-col gap-4">
        <h1 id="page-title" className="text-2xl font-semibold">
          {t('templates.detail.notFoundTitle')}
        </h1>
        <EmptyState description={t('templates.detail.notFoundBody')} action={back} />
      </section>
    );
  }
  if (query.isError) {
    return (
      <section aria-labelledby="page-title" className="flex flex-col gap-4">
        <h1 id="page-title" className="text-2xl font-semibold">
          {t('templates.detail.title')}
        </h1>
        <ErrorState
          message={errorMessage(t, isApiError(query.error) ? query.error.code : undefined)}
          requestId={isApiError(query.error) ? query.error.requestId : undefined}
          onRetry={() => void query.refetch()}
        />
        {back}
      </section>
    );
  }
  if (!data) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-2">
        <span className="sr-only">{t('templates.detail.loading')}</span>
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const summary: [string, React.ReactNode][] = [
    [t('templates.fields.organization'), data.organizationSlug],
    [t('templates.fields.event'), data.eventSlug],
    [t('templates.fields.type'), certificateTypeLabel(t, data.type)],
    [
      t('templates.columns.version'),
      <span key="v" className="inline-flex items-center gap-2">
        <Badge>{`v${data.version}`}</Badge>
        {data.isLatest ? <Badge tone="success">{t('templates.latest')}</Badge> : null}
      </span>,
    ],
    [t('templates.columns.createdAt'), formatDate(data.createdAt, language)],
    [t('templates.detail.certificateCount'), formatNumber(data.certificateCount, language)],
  ];

  return (
    <section aria-labelledby="page-title" className="flex flex-col gap-6">
      <div>{back}</div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 id="page-title" className="flex items-center gap-1 text-2xl font-semibold">
          <span className="break-all font-mono">{data.reference}</span>
          <CopyButton
            value={data.reference}
            label={t('templates.copyReference', { reference: data.reference })}
          />
        </h1>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/templates/new?from=${encodeURIComponent(data.reference)}`}
            className={buttonClass('secondary')}
          >
            <Upload aria-hidden="true" className="size-5 shrink-0" />
            {t('templates.detail.newVersion')}
          </Link>
          <Button variant="secondary" icon={CopyPlus} onClick={() => setCopying(true)}>
            {t('templates.detail.copy')}
          </Button>
          <Button icon={Eye} onClick={() => setPreviewing(true)}>
            {t('templates.detail.preview')}
          </Button>
        </div>
      </div>
      <Alert tone="info">{t('templates.immutable')}</Alert>

      <section aria-labelledby="summary-title" className={card}>
        <h2 id="summary-title" className="mb-2 text-lg font-semibold">
          {t('templates.detail.summary')}
        </h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
          {summary.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="font-medium text-ink-muted">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="config-title" className={card}>
        <h2 id="config-title" className="mb-2 text-lg font-semibold">
          {t('templates.detail.config')}
        </h2>
        <Button
          variant="secondary"
          icon={showConfig ? ChevronUp : ChevronDown}
          aria-expanded={showConfig}
          aria-controls="config-body"
          onClick={() => setShowConfig((v) => !v)}
        >
          {showConfig ? t('templates.detail.hideConfig') : t('templates.detail.showConfig')}
        </Button>
        <div id="config-body" className="mt-2">
          {showConfig ? (
            <Suspense fallback={<Spinner />}>
              <ConfigViewer config={data.config} />
            </Suspense>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="files-title" className={card}>
        <h2 id="files-title" className="mb-2 text-lg font-semibold">
          {t('templates.detail.files')}
        </h2>
        {data.files.length === 0 ? (
          <p className="text-ink-muted">{t('templates.detail.noFiles')}</p>
        ) : (
          <ul className="divide-y divide-line rounded-control border border-line">
            {data.files.map((f) => (
              <li key={f.path} className="flex items-center gap-3 px-4 py-2">
                <File aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
                <code className="min-w-0 flex-1 break-all text-sm">{f.path}</code>
                <span className="whitespace-nowrap text-ink-muted">
                  {formatBytes(f.size, language)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {previewing ? (
        <PreviewDialog reference={data.reference} onClose={() => setPreviewing(false)} />
      ) : null}
      {copying ? <CopyTemplateDialog template={data} onClose={() => setCopying(false)} /> : null}
    </section>
  );
}
