import { Ban, CircleCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components';

/** Certificate status as colour, icon and text. */
export function CertificateStatusBadge({ status }: { status: 'active' | 'revoked' }) {
  const { t } = useTranslation('admin');
  const active = status === 'active';
  return (
    <Badge tone={active ? 'success' : 'danger'} icon={active ? CircleCheck : Ban}>
      {t(`certificates.status.${status}`)}
    </Badge>
  );
}
