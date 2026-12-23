import type { ReactNode } from 'react';
import { Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router-dom';
import { Brand } from '@/components/Brand';

export interface PublicLayoutProps {
  /** Slot for the language switcher component supplied by the i18n task (BEU-ICT/certificate-manager#258). */
  languageSwitcher?: ReactNode;
}

/** Public-facing shell: minimal header (name and language switcher) and a footer. */
export function PublicLayout({ languageSwitcher }: PublicLayoutProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-surface-muted text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2"
      >
        {t('layout.skipToContent')}
      </a>
      <header className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-2 rounded-control font-semibold leading-tight"
          >
            <Brand />
          </Link>
          {languageSwitcher ? <div>{languageSwitcher}</div> : null}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t print:hidden border-line bg-surface">
        <p className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4 text-sm text-ink-muted">
          <Mail aria-hidden="true" className="size-4 shrink-0" />
          {t('layout.footer.contact')}
        </p>
      </footer>
    </div>
  );
}
