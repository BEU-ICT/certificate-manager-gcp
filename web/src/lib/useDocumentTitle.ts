import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Sets the tab title to `<title> · <application name>` in the current language. With `null` the
 * title is left alone, for a layout whose page sets its own.
 */
export function useDocumentTitle(title: string | null): void {
  const { t } = useTranslation('common');
  const app = t('app.name');
  useEffect(() => {
    if (title !== null) document.title = `${title} · ${app}`;
  }, [title, app]);
}
