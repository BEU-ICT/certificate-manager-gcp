import { Clock, MailCheck, Minus, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, type BadgeTone } from '@/components';

export type EmailStatus = 'pending' | 'sent' | 'failed' | 'skipped';

const TONE: Record<EmailStatus, BadgeTone> = {
  pending: 'warning',
  sent: 'success',
  failed: 'danger',
  skipped: 'neutral',
};

const ICONS: Record<EmailStatus, LucideIcon> = {
  pending: Clock,
  sent: MailCheck,
  failed: TriangleAlert,
  skipped: Minus,
};

/** E-mail status as colour, icon and text, so the state is never conveyed by colour alone. */
export function EmailStatusBadge({ status }: { status: EmailStatus }) {
  const { t } = useTranslation('admin');
  return (
    <Badge tone={TONE[status]} icon={ICONS[status]}>
      {t(`certificates.emailStatus.${status}`)}
    </Badge>
  );
}
