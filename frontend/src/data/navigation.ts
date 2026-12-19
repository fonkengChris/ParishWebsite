import type { Sacrament } from '../types';

/**
 * The site's menu, grouped by what visitors come to do. One definition feeds the
 * desktop header (and, in later phases, the phone menu and the footer), so a page
 * is added to the menus in one place. Only link to pages that exist.
 */
export interface NavLink {
  to: string;
  label: string;
  /** Opens in a new tab (an outside site). */
  external?: boolean;
}

export interface NavGroup {
  id: 'worship' | 'sacraments' | 'life' | 'about';
  label: string;
  blurb: string;
  links: NavLink[];
  more: NavLink[];
  /** A shorter list for the full-screen phone/tablet menu; defaults to links + more. */
  menuLinks?: NavLink[];
  /** Paths (without hash) that count as "inside" this group, for the active state. */
  matches: string[];
}

/** "Holy Matrimony" → "holy-matrimony"; the sacrament's address under /sacraments. */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const SACRAMENTS_PATH = '/sacraments';
export const FORMATION_PATH = '/parish-services';

interface NavOptions {
  sacraments: Sacrament[];
  dioceseName?: string;
  dioceseUrl?: string;
}

export function buildNavGroups({ sacraments, dioceseName, dioceseUrl }: NavOptions): NavGroup[] {
  const sacramentLinks: NavLink[] = sacraments
    .filter((s) => s.isActive !== false && s.name)
    .slice(0, 7)
    .map((s) => ({ to: `${SACRAMENTS_PATH}/${slugify(s.name)}`, label: s.name }));

  return [
    {
      id: 'worship',
      label: 'Worship',
      blurb: "Mass, Confession and prayer through the Church's year.",
      links: [
        { to: '/mass-schedule', label: 'Mass schedule' },
        { to: '/confession', label: 'Confession' },
        { to: '/benediction', label: 'Benediction & Adoration' },
        { to: '/order-of-the-mass', label: 'Order of the Mass' },
        { to: '/prayers', label: 'Prayers' },
      ],
      more: [
        { to: '/calendar', label: 'Liturgical calendar' },
        { to: '/sermons', label: 'Sermons' },
      ],
      matches: ['/mass-schedule', '/confession', '/benediction', '/order-of-the-mass', '/prayers', '/sermons', '/calendar'],
    },
    {
      id: 'sacraments',
      label: 'Sacraments',
      blurb: 'How to prepare, who to speak to, and what to bring.',
      links: sacramentLinks.length ? sacramentLinks : [{ to: SACRAMENTS_PATH, label: 'The sacraments' }],
      more: [
        ...(sacramentLinks.length ? [{ to: SACRAMENTS_PATH, label: 'All sacraments' }] : []),
        { to: FORMATION_PATH, label: 'Formation & parish services' },
      ],
      // Every sacrament by name is too long a list on a phone; the landing page lists them all.
      menuLinks: [
        { to: SACRAMENTS_PATH, label: 'The sacraments' },
        { to: FORMATION_PATH, label: 'Formation & parish services' },
      ],
      matches: [SACRAMENTS_PATH, FORMATION_PATH],
    },
    {
      id: 'life',
      label: 'Parish Life',
      blurb: 'News, gatherings and the groups that keep the parish alive.',
      links: [
        { to: '/announcements', label: 'Announcements' },
        { to: '/events', label: 'Events' },
        { to: '/parish-life', label: 'Apostolates' },
        { to: '/about-us#gallery', label: 'Gallery' },
      ],
      more: [],
      matches: ['/announcements', '/events', '/parish-life'],
    },
    {
      id: 'about',
      label: 'About',
      blurb: 'Who we are, where to find us, and how to reach the office.',
      links: [
        { to: '/visit', label: 'Plan your visit' },
        { to: '/about-us', label: 'Our parish' },
        { to: '/clergy', label: 'Clergy & staff' },
        { to: '/contact', label: 'Contact us' },
        { to: '/safeguarding', label: 'Safeguarding' },
        { to: '/privacy-policy', label: 'Privacy' },
      ],
      more: dioceseUrl ? [{ to: dioceseUrl, label: dioceseName || 'The Diocese', external: true }] : [],
      matches: ['/visit', '/clergy', '/about-us', '/parish-info', '/contact', '/safeguarding', '/privacy-policy', '/accessibility'],
    },
  ];
}
