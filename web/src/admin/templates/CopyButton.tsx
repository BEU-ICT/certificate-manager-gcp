import { useState } from 'react';
import { Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, useToast } from '@/components';

/** Icon button that copies `value` to the clipboard; reports the result in a toast. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function copy() {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(value);
      toast.show(t('templates.copied'), 'success');
    } catch {
      toast.show(t('templates.copyFailed'), 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      variant="ghost"
      icon={Copy}
      className="shrink-0 px-2"
      aria-label={label}
      title={label}
      disabled={busy}
      onClick={() => void copy()}
    />
  );
}
