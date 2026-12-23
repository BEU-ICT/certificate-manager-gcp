import { matchPath } from 'react-router-dom';

export const ADMIN_NAV = [
  { to: '/admin', key: 'dashboard', end: true },
  { to: '/admin/organizations', key: 'organizations', end: false },
  { to: '/admin/events', key: 'events', end: false },
  { to: '/admin/templates', key: 'templates', end: false },
  { to: '/admin/certificates', key: 'certificates', end: false },
  { to: '/admin/certificates/import', key: 'import', end: false },
] as const;

/** The one entry to highlight: the most specific match, as Import lives below Certificates. */
export function currentNavKey(pathname: string) {
  return ADMIN_NAV.filter((item) => matchPath({ path: item.to, end: item.end }, pathname)).sort(
    (a, b) => b.to.length - a.to.length,
  )[0]?.key;
}
