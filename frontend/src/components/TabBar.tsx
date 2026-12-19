import { Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

/**
 * The phone's bottom tab bar: the four places people go most, plus the full menu.
 * Phones only (below `md`); tablets and desktops use the header. Layout pads the
 * page by the bar's height so it never covers the footer.
 */
const icon = (path: ReactNode) => (
  <svg
    className="w-6 h-6"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {path}
  </svg>
);

const TABS: { to: string; label: string; match: (path: string) => boolean; icon: ReactNode }[] = [
  {
    to: '/',
    label: 'Home',
    match: (p) => p === '/',
    icon: icon(<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />),
  },
  {
    to: '/mass-schedule',
    label: 'Mass',
    match: (p) => p === '/mass-schedule' || p === '/confession' || p === '/benediction',
    icon: icon(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
  },
  {
    to: '/events',
    label: 'Events',
    match: (p) => p === '/events' || p.startsWith('/announcements'),
    icon: icon(
      <>
        <rect x="4" y="5.5" width="16" height="15" rx="2" />
        <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
      </>
    ),
  },
  {
    to: '/prayers',
    label: 'Pray',
    match: (p) => p.startsWith('/prayers') || p === '/order-of-the-mass',
    icon: icon(<path d="M12 3.5v17M6.5 9h11" />),
  },
];

export default function TabBar({ menuOpen, onMenu }: { menuOpen: boolean; onMenu: () => void }) {
  const { pathname } = useLocation();
  const item =
    'flex-1 flex flex-col items-center justify-center gap-1 text-[0.68rem] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 rounded-lg';

  return (
    <nav
      aria-label="Quick links"
      className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-white/95 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)]"
    >
      <div className="h-16 flex items-stretch px-1">
        {TABS.map((tab) => {
          const active = !menuOpen && tab.match(pathname);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`${item} ${active ? 'text-primary-700' : 'text-ink-soft hover:text-ink'}`}
            >
              {tab.icon}
              {tab.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMenu}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          className={`${item} ${menuOpen ? 'text-primary-700' : 'text-ink-soft hover:text-ink'}`}
        >
          {icon(<path d="M4 7h16M4 12h16M4 17h16" />)}
          Menu
        </button>
      </div>
    </nav>
  );
}
