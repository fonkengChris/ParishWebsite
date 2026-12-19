import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useParish } from '../contexts/ParishContext';
import { DEFAULT_PARISH_CONFIG } from '../data/defaultParishConfig';
import { DEFAULT_BISHOP, getLeaders } from '../data/churchLeadership';
import { buildNavGroups, type NavLink } from '../data/navigation';
import { useSacraments } from '../hooks/useParishData';
import { directionsUrl, telHref } from '../utils/directions';
import type { ChurchLeader, ParishConfig } from '../types';
import { LogoMark } from './Logo';
import MenuLink from './MenuLink';

const darkFocus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink';

/** "Pope Leo XIV and Most Rev. Michael Miabesue Bibi, Bishop of Buea" */
function communionLine(leaders: ChurchLeader[]): string {
  const [pope, ...bishops] = leaders;
  const named = bishops
    .filter((b) => b.name && b.name !== DEFAULT_BISHOP.name)
    .map((b) => (b.title ? `${b.name}, ${b.title}` : b.name));
  const others = named.length ? named : ['our diocesan bishop'];
  const all = [pope.name, ...others];
  return all.length === 2 ? all.join(' and ') : `${all.slice(0, -1).join('; ')}; and ${all[all.length - 1]}`;
}

// ---- Social links ------------------------------------------------------------------------
const glyph = (children: ReactNode) => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const SOCIAL: { key: keyof ParishConfig['social']; label: string; icon: ReactNode; href: (v: string) => string }[] = [
  {
    key: 'facebook',
    label: 'Facebook',
    icon: glyph(<path d="M14.5 8H16V4.5h-2.2C11.6 4.5 10.5 5.9 10.5 8v2H8.5v3.5h2v7h3.5v-7h2.2l.4-3.5H14V8.6c0-.4.2-.6.5-.6z" />),
    href: (v) => v,
  },
  {
    key: 'youtube',
    label: 'YouTube',
    icon: glyph(
      <>
        <rect x="3" y="6" width="18" height="12" rx="3.5" />
        <path d="M10.5 9.5v5l4-2.5z" />
      </>
    ),
    href: (v) => v,
  },
  {
    key: 'instagram',
    label: 'Instagram',
    icon: glyph(
      <>
        <rect x="4" y="4" width="16" height="16" rx="4.5" />
        <circle cx="12" cy="12" r="3.5" />
        <path d="M16.8 7.2h.01" />
      </>
    ),
    href: (v) => v,
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    icon: glyph(<path d="M20 11.5a8 8 0 0 1-11.8 7L4 19.8l1.3-4A8 8 0 1 1 20 11.5z" />),
    // A WhatsApp number becomes a chat link; a full URL (a channel or group) is used as is.
    href: (v) => (/^https?:/.test(v) ? v : `https://wa.me/${v.replace(/\D/g, '')}`),
  },
  {
    key: 'twitter',
    label: 'X',
    icon: glyph(<path d="M5 4.5l14 15M19 4.5l-14 15" />),
    href: (v) => v,
  },
];

export default function Footer() {
  const { parish } = useParish();
  const sacraments = useSacraments();
  const year = new Date().getFullYear();

  const diocese = parish.diocese !== DEFAULT_PARISH_CONFIG.diocese ? parish.diocese : '';
  const phone = parish.contact.phone?.trim();
  const email = parish.contact.email?.trim();
  const hours = parish.contact.officeHours.filter(Boolean);
  const directions = directionsUrl(parish);
  const placeLine = parish.contact.address || [parish.neighbourhood, parish.city].filter(Boolean).join(', ');
  const regionLine = [parish.region, parish.country].filter(Boolean).join(', ');
  const socials = SOCIAL.filter((s) => parish.social?.[s.key]?.trim());

  // Same groups as the header menus, trimmed to a footer's length.
  const columns = useMemo(() => {
    const groups = buildNavGroups({ sacraments, dioceseName: parish.diocese, dioceseUrl: parish.dioceseUrl });
    return groups.map((g) => {
      let links: NavLink[] = [...g.links.slice(0, 5), ...g.more];
      if (g.id === 'sacraments') links = [...g.links.slice(0, 5), ...g.more.slice(0, 1)];
      if (g.id === 'about') {
        const outside = links.filter((l) => l.external);
        // Safeguarding and Privacy sit in the bottom bar, so the column doesn't repeat them.
        const inside = links.filter((l) => !l.external && !['/privacy-policy', '/safeguarding'].includes(l.to));
        links = [...inside, { to: '/donations', label: 'Give online' }, ...outside];
      }
      return { id: g.id, label: g.label, links };
    });
  }, [sacraments, parish.diocese, parish.dioceseUrl]);

  const linkClass = `text-stone-ivory/80 hover:text-white rounded ${darkFocus}`;

  return (
    <footer className="bg-ink text-stone-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div className="grid gap-12 lg:grid-cols-12 pb-10 border-b border-white/10">
          {/* ---- The parish: where it is and how to reach it ---- */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <LogoMark size={44} tone="dark" className="flex-shrink-0" />
              <h2 className="font-serif text-2xl text-white leading-tight">{parish.name}</h2>
            </div>

            <address className="not-italic mt-5 space-y-1.5 text-sm text-stone-soft leading-relaxed">
              {(placeLine || regionLine) && (
                <p>{[placeLine, regionLine].filter(Boolean).join(' · ')}</p>
              )}
              {(phone || email) && (
                <p>
                  {phone && (
                    <a href={telHref(phone)} className={linkClass}>
                      {phone}
                    </a>
                  )}
                  {phone && email && <span aria-hidden="true"> · </span>}
                  {email && (
                    <a href={`mailto:${email}`} className={linkClass}>
                      {email}
                    </a>
                  )}
                </p>
              )}
              {hours.length > 0 && <p>Office: {hours.join(' · ')}</p>}
            </address>

            {directions && (
              <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/25 text-sm font-semibold text-white hover:border-white/60 ${darkFocus}`}
              >
                Get directions
                <span className="sr-only"> (opens a map in a new tab)</span>
              </a>
            )}
          </div>

          {/* ---- Link columns: the header's menus (tablet and up; phones have the menu) ---- */}
          <nav aria-label="Footer" className="hidden md:grid lg:col-span-8 grid-cols-4 gap-8">
            {columns.map((col) => (
              <div key={col.id}>
                <h3 className="text-[0.64rem] tracking-[0.2em] uppercase font-bold text-gold mb-4">{col.label}</h3>
                <ul className="space-y-2.5 text-sm">
                  {col.links.map((link) => (
                    <li key={link.to}>
                      <MenuLink link={link} className={linkClass} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* ---- In communion with the Holy Father and the local bishop ---- */}
        <p className="pt-8 text-sm text-stone-soft leading-relaxed">
          <span className="font-serif text-gold mr-2" aria-hidden="true">
            ✝
          </span>
          In communion with {communionLine(getLeaders(parish))}.
        </p>

        {/* ---- Bottom bar ---- */}
        {/* md:pr-16 keeps the staff sign-in clear of the chat bubble fixed in the corner */}
        <div className="mt-6 pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-5 text-sm md:pr-16">
          <p className="text-stone-soft">
            &copy; {year} {parish.name}
            {diocese && ` · ${diocese}`}
          </p>

          {socials.length > 0 && (
            <ul className="flex items-center gap-2.5" aria-label="The parish online">
              {socials.map((s) => (
                <li key={s.key}>
                  <a
                    href={s.href(parish.social[s.key]!.trim())}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.label} (opens in a new tab)`}
                    className={`flex items-center justify-center w-10 h-10 rounded-full border border-white/20 text-stone-ivory/80 hover:text-white hover:border-white/50 ${darkFocus}`}
                  >
                    {s.icon}
                  </a>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center gap-5">
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {[
                { to: '/safeguarding', label: 'Safeguarding' },
                { to: '/privacy-policy', label: 'Privacy' },
                { to: '/accessibility', label: 'Accessibility' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={`${linkClass} underline underline-offset-2 decoration-white/30`}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            {/* Accounts are for parish staff; the Navbar only offers sign-in where parishioners can register */}
            <Link
              to="/login"
              aria-label="Staff sign in"
              title="Staff sign in"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-ivory/30 bg-white/5 text-xs font-bold tracking-wider text-stone-ivory/80 hover:border-primary-400 hover:bg-primary-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-stone transition-colors duration-200"
            >
              <span aria-hidden="true">SL</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
