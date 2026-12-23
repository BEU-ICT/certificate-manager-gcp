import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { isApiError } from '@/api';
import { Alert, Button, Dialog, iconLinkClass, useToast } from '@/components';
import { errorMessage } from '@/i18n/errors';
import { inUseCounts, useDeleteOrganization, type InUseCounts, type Organization } from './api';

export function DeleteOrganizationDialog({
  organization,
  onClose,
}: {
  organization: Organization;
  onClose: () => void;
}) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const remove = useDeleteOrganization();
  const [blocked, setBlocked] = useState<InUseCounts | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function confirm() {
    setFailure(null);
    try {
      await remove.mutateAsync(organization.id);
      toast.show(t('organizations.toast.deleted', { name: organization.name }), 'success');
      onClose();
    } catch (error) {
      const counts = inUseCounts(error);
      if (counts) setBlocked(counts);
      else setFailure(errorMessage(t, isApiError(error) ? error.code : undefined));
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('organizations.delete.title')}
      actions={
        blocked ? (
          <Button variant="secondary" onClick={onClose} data-autofocus>
            {t('organizations.close')}
          </Button>
        ) : (
          <>
            {/* Initial focus on the safe action. */}
            <Button variant="secondary" onClick={onClose} data-autofocus>
              {t('organizations.cancel')}
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              loading={remove.isPending}
              onClick={() => void confirm()}
            >
              {t('organizations.delete.confirm')}
            </Button>
          </>
        )
      }
    >
      {failure ? (
        <Alert tone="danger" role="alert" className="mb-3">
          {failure}
        </Alert>
      ) : null}
      {blocked ? (
        <div role="alert">
          <p>{t('organizations.delete.blocked', { name: organization.name })}</p>
          <ul className="mt-1 list-disc ps-6">
            {blocked.events > 0 ? (
              <li>
                <Link
                  to={`/admin/events?organizationId=${encodeURIComponent(organization.id)}`}
                  className={iconLinkClass}
                >
                  {t('organizations.delete.events', { count: blocked.events })}
                </Link>
              </li>
            ) : null}
            {blocked.templates > 0 ? (
              <li>
                <Link
                  to={`/admin/templates?organizationId=${encodeURIComponent(organization.id)}`}
                  className={iconLinkClass}
                >
                  {t('organizations.delete.templates', { count: blocked.templates })}
                </Link>
              </li>
            ) : null}
            {blocked.certificates > 0 ? (
              <li>
                <Link
                  to={`/admin/certificates?organizationId=${encodeURIComponent(organization.id)}`}
                  className={iconLinkClass}
                >
                  {t('organizations.delete.certificates', { count: blocked.certificates })}
                </Link>
              </li>
            ) : null}
          </ul>
          <p className="mt-3 text-ink-muted">
            {blocked.templates > 0 || blocked.certificates > 0
              ? t('organizations.delete.permanent')
              : t('organizations.delete.hint')}
          </p>
        </div>
      ) : (
        <p>{t('organizations.delete.message', { name: organization.name })}</p>
      )}
    </Dialog>
  );
}
