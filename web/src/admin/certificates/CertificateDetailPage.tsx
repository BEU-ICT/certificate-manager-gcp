import { useContext, type ReactNode } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  User,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { isApiError } from '@/api';
import { Badge, buttonClass, EmptyState, ErrorState, iconLinkClass, Skeleton } from '@/components';
import { errorMessage } from '@/i18n/errors';
import { DEFAULT_LANGUAGE, isLanguage } from '@/i18n/language';
import { certificateTypeLabel } from '@/lib/certificateTypes';
import { isCertificateId } from '@/lib/certificateId';
import { formatDate, formatNumber } from '@/lib/format';
import { AdminSessionContext } from '../session-context';
import { useCertificate } from './api';
import { emailErrorMessage } from './email-error';
import { CertificateStatusBadge } from './CertificateStatusBadge';
import { EmailStatusBadge } from './EmailStatusBadge';
import { MaskedEmail } from './MaskedEmail';
import { ResendEmail } from './ResendEmail';
import { RevokeCertificate } from './RevokeCertificate';
import { PublicLinkCard } from './PublicLinkCard';

function Section({
  id,
  title,
  icon: Icon,
  children,
}: {
  id: string;
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="rounded-card border border-line bg-surface p-4">
      <h2 id={id} className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Icon aria-hidden="true" className="size-5 text-primary" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Fields({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_minmax(0,1fr)]">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="font-medium text-ink-muted">{term}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** `/admin/certificates/:id`: every field of one certificate and its actions. */
export default function CertificateDetailPage() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;
  const { id = '' } = useParams();
  const wellFormed = isCertificateId(id);
  const query = useCertificate(id, wellFormed);
  const { data } = query;
  const session = useContext(AdminSessionContext);

  const back = (
    <Link to="/admin/certificates" className={iconLinkClass}>
      <ArrowLeft aria-hidden="true" className="size-5" />
      {t('certificates.detail.back')}
    </Link>
  );

  if (!wellFormed || (query.isError && isApiError(query.error) && query.error.status === 404)) {
    return (
      <section aria-labelledby="page-title" className="flex flex-col gap-4">
        <h1 id="page-title" className="text-2xl font-semibold">
          {t('certificates.detail.notFoundTitle')}
        </h1>
        <EmptyState description={t('certificates.detail.notFoundBody')} action={back} />
      </section>
    );
  }
  if (query.isError) {
    return (
      <section aria-labelledby="page-title" className="flex flex-col gap-4">
        <h1 id="page-title" className="text-2xl font-semibold">
          {t('certificates.detail.title')}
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
        <span className="sr-only">{t('certificates.detail.loading')}</span>
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const none = t('certificates.detail.notAvailable');
  const date = (value: string | null) => (value ? formatDate(value, language) : none);
  const revoked = data.status === 'revoked';
  // The API stores the user id only; the one address known here is that of the signed-in admin.
  const createdBy =
    session?.uid === data.createdBy ? (
      t('certificates.detail.createdByYou', { email: session.email })
    ) : (
      <code className="wrap-anywhere text-sm">{data.createdBy}</code>
    );
  // The public route is `c/:id` (web/src/router.tsx); built here rather than taken from `publicUrl`
  // so the link always points at the origin the admin is using.
  const publicPath = `/c/${encodeURIComponent(data.id)}`;
  const publicUrl = `${window.location.origin}${publicPath}`;

  return (
    <section aria-labelledby="page-title" className="flex flex-col gap-6">
      <div>{back}</div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1
            id="page-title"
            tabIndex={-1}
            className="break-words text-2xl font-semibold outline-none"
          >
            {data.ownerName}
          </h1>
          <CertificateStatusBadge status={data.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass('secondary')}
          >
            <ExternalLink aria-hidden="true" className="size-5 shrink-0" />
            {t('certificates.detail.openPublic')}
            <span className="sr-only"> ({t('certificates.detail.newTab')})</span>
          </a>
          <RevokeCertificate id={data.id} showButton={!revoked} />
          <ResendEmail id={data.id} email={data.email} showButton={!revoked} />
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Section id="recipient-title" icon={User} title={t('certificates.detail.recipient')}>
            <Fields
              rows={[
                [t('certificates.detail.fields.name'), data.ownerName],
                [
                  t('certificates.detail.fields.email'),
                  data.email ? (
                    <MaskedEmail email={data.email} />
                  ) : (
                    <span className="text-ink-muted">
                      {t('certificates.detail.fields.noEmail')}
                    </span>
                  ),
                ],
                [t('certificates.detail.fields.subject'), data.subject],
                [
                  t('certificates.detail.fields.skills'),
                  data.skills.length > 0 ? (
                    <ul className="flex flex-wrap gap-1">
                      {data.skills.map((skill) => (
                        <li key={skill}>
                          <Badge>{skill}</Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-ink-muted">
                      {t('certificates.detail.fields.noSkills')}
                    </span>
                  ),
                ],
              ]}
            />
          </Section>

          <Section id="issuance-title" icon={Award} title={t('certificates.detail.issuance')}>
            <Fields
              rows={[
                [t('certificates.detail.fields.organization'), data.organizationName],
                [t('certificates.detail.fields.event'), data.eventName],
                [t('certificates.detail.fields.type'), certificateTypeLabel(t, data.type)],
                [
                  t('certificates.detail.fields.template'),
                  <Link
                    key="tpl"
                    to={`/admin/templates/${encodeURIComponent(data.templateId)}`}
                    className="wrap-anywhere font-mono text-primary underline"
                  >
                    {data.templateId}
                  </Link>,
                ],
                [t('certificates.detail.fields.issuedAt'), date(data.issuedAt)],
                [t('certificates.detail.fields.createdAt'), date(data.createdAt)],
                [t('certificates.detail.fields.createdBy'), createdBy],
                [
                  t('certificates.detail.fields.id'),
                  <code key="id" className="wrap-anywhere">
                    {data.id}
                  </code>,
                ],
              ]}
            />
          </Section>
          <Section id="pdf-title" icon={FileText} title={t('certificates.detail.pdf')}>
            <Fields
              rows={[
                [
                  t('certificates.detail.fields.pdfGenerated'),
                  data.pdfGeneratedAt ? t('certificates.detail.yes') : t('certificates.detail.no'),
                ],
                [t('certificates.detail.fields.pdfGeneratedAt'), date(data.pdfGeneratedAt)],
                [
                  t('certificates.detail.fields.pdfLink'),
                  data.pdfUrl ? (
                    <a
                      href={data.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      {t('certificates.detail.openPdf')}
                    </a>
                  ) : (
                    none
                  ),
                ],
              ]}
            />
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Section id="status-title" icon={Activity} title={t('certificates.detail.status')}>
            <Fields
              rows={[
                [
                  t('certificates.detail.status'),
                  <CertificateStatusBadge key="s" status={data.status} />,
                ],
                ...(revoked
                  ? ([
                      [t('certificates.detail.fields.revokedAt'), date(data.revokedAt)],
                      [
                        t('certificates.detail.fields.revokeReason'),
                        data.revokeReason ?? (
                          <span className="text-ink-muted">
                            {t('certificates.detail.fields.noReason')}
                          </span>
                        ),
                      ],
                    ] as [string, ReactNode][])
                  : []),
              ]}
            />
          </Section>

          <Section id="email-title" icon={Mail} title={t('certificates.detail.email')}>
            <Fields
              rows={[
                [
                  t('certificates.detail.fields.emailStatus'),
                  <EmailStatusBadge key="e" status={data.emailStatus} />,
                ],
                [
                  t('certificates.detail.fields.emailAttempts'),
                  formatNumber(data.emailAttempts, language),
                ],
                [
                  t('certificates.detail.fields.emailLastError'),
                  data.emailLastError ? emailErrorMessage(t, data.emailLastError) : none,
                ],
                [t('certificates.detail.fields.emailSentAt'), date(data.emailSentAt)],
              ]}
            />
          </Section>
          <Section id="public-title" icon={Globe} title={t('certificates.detail.publicLink')}>
            <PublicLinkCard url={publicUrl} fileName={`certificate-${data.id}.png`} />
          </Section>
        </div>
      </div>
    </section>
  );
}
