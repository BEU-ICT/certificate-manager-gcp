import { useEffect, useState, type ReactNode } from 'react';
import {
  Award,
  Building2,
  CalendarDays,
  CircleUser,
  FileUp,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Button } from '@/components';
import { Brand } from '@/components/Brand';
import { cx } from '@/components/cx';
import { useDocumentTitle } from '@/lib/useDocumentTitle';
import { ADMIN_NAV, currentNavKey } from './admin-nav';

const NAV_ICONS: Record<(typeof ADMIN_NAV)[number]['key'], LucideIcon> = {
  dashboard: LayoutDashboard,
  organizations: Building2,
  events: CalendarDays,
  templates: LayoutTemplate,
  certificates: Award,
  import: FileUp,
};

export interface AdminLayoutProps {
  /** Signed-in user's email; provided by the auth layer (BEU-ICT/certificate-manager#292). */
  userEmail?: string | undefined;
  onSignOut?: () => void;
  /** Slot for the language switcher component supplied by the i18n task (BEU-ICT/certificate-manager#258). */
  languageSwitcher?: ReactNode;
}

/**
 * Admin shell: top bar (name, language) and a side bar with the navigation and the account. Below
 * `md` the side bar is a menu that opens over the page.
 */
export function AdminLayout({ userEmail, onSignOut, languageSwitcher }: AdminLayoutProps) {
  const { t } = useTranslation();
  const currentKey = currentNavKey(useLocation().pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  useDocumentTitle(currentKey ? t(`layout.nav.${currentKey}`) : null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-surface-muted text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2"
      >
        {t('layout.skipToContent')}
      </a>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface px-4">
        <button
          type="button"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-line md:hidden"
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          aria-label={menuOpen ? t('layout.closeMenu') : t('layout.openMenu')}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? (
            <X aria-hidden="true" className="size-5" />
          ) : (
            <Menu aria-hidden="true" className="size-5" />
          )}
        </button>
        <Link
          to="/admin"
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-control font-semibold leading-tight max-sm:[&>span:first-child]:hidden"
        >
          <Brand />
        </Link>
        {languageSwitcher ? <div className="ml-auto shrink-0">{languageSwitcher}</div> : null}
      </header>
      <div className="flex min-w-0 flex-1">
        {menuOpen ? (
          <div
            aria-hidden="true"
            className="fixed inset-0 top-16 z-10 bg-ink/40 md:hidden"
            onClick={() => setMenuOpen(false)}
          />
        ) : null}
        <div
          id="admin-sidebar"
          className={cx(
            'shrink-0 flex-col justify-between gap-4 overflow-y-auto border-line bg-surface p-3',
            'max-md:fixed max-md:inset-x-0 max-md:top-16 max-md:z-20 max-md:max-h-[calc(100dvh-4rem)] max-md:shadow-overlay',
            'md:sticky md:top-16 md:flex md:h-[calc(100dvh-4rem)] md:w-56 md:border-r',
            menuOpen ? 'flex' : 'hidden',
          )}
        >
          <nav aria-label={t('layout.admin.navLabel')}>
            <ul className="flex flex-col gap-1">
              {ADMIN_NAV.map((item) => {
                const Icon = NAV_ICONS[item.key];
                return (
                  <li key={item.key}>
                    <Link
                      to={item.to}
                      aria-current={item.key === currentKey ? 'page' : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cx(
                        'flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-base font-medium',
                        item.key === currentKey
                          ? 'bg-primary-soft text-primary'
                          : 'text-ink hover:bg-surface-muted',
                      )}
                    >
                      <Icon aria-hidden="true" className="size-5 shrink-0" />
                      {t(`layout.nav.${item.key}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            {userEmail ? (
              <p className="flex items-start gap-2 px-1 text-sm text-ink-muted">
                <CircleUser aria-hidden="true" className="size-5 shrink-0" />
                <span className="min-w-0 break-words">
                  {t('layout.admin.signedInAs', { email: userEmail })}
                </span>
              </p>
            ) : null}
            <Button variant="secondary" icon={LogOut} onClick={onSignOut} disabled={!onSignOut}>
              {t('layout.admin.signOut')}
            </Button>
          </div>
        </div>
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
