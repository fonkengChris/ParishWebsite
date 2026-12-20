import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { NavGroup } from '../data/navigation';
import type { User } from '../types';
import MenuLink, { focusRing } from './MenuLink';
import { telHref } from '../utils/directions';

/**
 * The full-screen menu for phones and tablets (below `lg`), opened from the tab bar
 * or the tablet header. It's a modal dialog: focus moves in and is kept inside, Escape
 * closes it, the page behind doesn't scroll, and focus returns to whatever opened it.
 */
interface SiteMenuProps {
  open: boolean;
  onClose: () => void;
  groups: NavGroup[];
  phone?: string;
  user: User | null;
  userName: string;
  isAdmin: boolean;
  showSignIn: boolean;
  onLogout: () => void;
}

export default function SiteMenu({
  open,
  onClose,
  groups,
  phone,
  user,
  userName,
  isAdmin,
  showSignIn,
  onLogout,
}: SiteMenuProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const tel = phone ? telHref(phone) : '';
  const pageLink = `block py-2.5 font-serif text-[1.35rem] leading-tight text-ink hover:text-primary-700 rounded ${focusRing}`;
  const smallLink = `block py-2 text-base text-ink-soft hover:text-ink rounded ${focusRing}`;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-menu-title"
      className="lg:hidden fixed inset-0 z-[70] bg-ivory flex flex-col"
    >
      <div className="flex items-center justify-between h-16 px-4 sm:px-6 border-b border-line flex-shrink-0">
        <h2 id="site-menu-title" className="font-serif text-lg font-semibold text-ink">
          Menu
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className={`w-11 h-11 rounded-full border border-line bg-white flex items-center justify-center text-ink hover:border-ink-soft ${focusRing}`}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5">
        <form
          role="search"
          className="max-w-2xl mx-auto mb-6"
          onSubmit={(e) => {
            e.preventDefault();
            const q = query.trim();
            onClose();
            setQuery('');
            navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
          }}
        >
          <label htmlFor="menu-search" className="block text-xs font-semibold text-ink-soft mb-1.5">
            Search the site
          </label>
          <input
            id="menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Baptism, Confession, parking…"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={100}
            className="w-full h-12 px-5 rounded-full border border-line bg-white text-base text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200"
          />
        </form>
        <div className="max-w-2xl mx-auto sm:grid sm:grid-cols-2 sm:gap-x-10">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`menu-${group.id}`} className="mb-6">
              <h3
                id={`menu-${group.id}`}
                className="text-[0.66rem] tracking-[0.2em] uppercase font-bold text-primary-700 mb-1"
              >
                {group.label}
              </h3>
              <ul className="divide-y divide-line">
                {(group.menuLinks ?? [...group.links, ...group.more]).map((link) => (
                  <li key={link.to}>
                    <MenuLink link={link} onClick={onClose} className={pageLink} />
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {(user || showSignIn) && (
            <section aria-labelledby="menu-account" className="mb-6">
              <h3 id="menu-account" className="text-[0.66rem] tracking-[0.2em] uppercase font-bold text-ink-soft mb-1">
                {user ? `Signed in as ${userName}` : 'Account'}
              </h3>
              {user ? (
                <ul>
                  {isAdmin && (
                    <li>
                      <Link to="/admin/dashboard" onClick={onClose} className={smallLink}>
                        Dashboard
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link to="/profile" onClick={onClose} className={smallLink}>
                      View profile
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile/edit" onClick={onClose} className={smallLink}>
                      Edit profile
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile/change-password" onClick={onClose} className={smallLink}>
                      Change password
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLogout();
                      }}
                      className={`${smallLink} w-full text-left text-red-700 hover:text-red-800`}
                    >
                      Log out
                    </button>
                  </li>
                </ul>
              ) : (
                <Link to="/login" onClick={onClose} className={smallLink}>
                  Sign in
                </Link>
              )}
            </section>
          )}
        </div>
      </div>

      <div className="flex-shrink-0 border-t border-line px-4 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-ivory">
        <div className="max-w-2xl mx-auto grid grid-cols-2 gap-3">
          <Link
            to="/donations"
            onClick={onClose}
            className={`flex items-center justify-center h-12 rounded-full bg-primary-600 text-white font-semibold hover:bg-primary-700 ${focusRing}`}
          >
            Give online
          </Link>
          {tel ? (
            <a
              href={tel}
              className={`flex items-center justify-center h-12 rounded-full border border-ink text-ink font-semibold hover:bg-white ${focusRing}`}
            >
              Call the parish
            </a>
          ) : (
            <Link
              to="/contact"
              onClick={onClose}
              className={`flex items-center justify-center h-12 rounded-full border border-ink text-ink font-semibold hover:bg-white ${focusRing}`}
            >
              Contact us
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
