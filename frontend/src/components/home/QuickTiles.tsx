import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { MassSchedule } from '../../types';
import { formatTime, ofType } from '../../utils/schedule';

/**
 * The four big tiles under the season band: the things a visitor most often comes for.
 * On phones the fourth is Directions rather than Give, since Give is in the phone header.
 */
const icon = (path: ReactNode) => (
  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);

const DAY_PLURAL: Record<string, string> = {
  sunday: 'Sundays', monday: 'Mondays', tuesday: 'Tuesdays', wednesday: 'Wednesdays',
  thursday: 'Thursdays', friday: 'Fridays', saturday: 'Saturdays',
};

interface Tile {
  key: string;
  title: string;
  body: string;
  icon: ReactNode;
  to: string;
  external?: boolean;
  tone: 'dark' | 'plain' | 'soft';
  className?: string;
}

export default function QuickTiles({ schedule, directions }: { schedule: MassSchedule[]; directions: string | null }) {
  const confession = ofType(schedule, 'Confession')[0];

  const tiles: Tile[] = [
    {
      key: 'new',
      title: "I'm new",
      body: 'Start here',
      icon: icon(<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />),
      to: '/visit',
      tone: 'dark',
    },
    {
      key: 'confession',
      title: 'Confession',
      body: confession ? `${DAY_PLURAL[confession.dayOfWeek] ?? confession.dayOfWeek} ${formatTime(confession.time)}` : 'By appointment',
      icon: icon(<path d="M12 3.5v17M7 8.5h10" />),
      to: '/confession',
      tone: 'plain',
    },
    {
      key: 'sacraments',
      title: 'Sacraments',
      body: 'Baptism, marriage & more',
      icon: icon(<path d="M12 3.5c3 3.6 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.5-6.4 5.5-10z" />),
      to: '/sacraments',
      tone: 'plain',
    },
    {
      key: 'give',
      title: 'Give',
      body: 'Support the mission',
      icon: icon(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />),
      to: '/donations',
      tone: 'soft',
      className: directions ? 'hidden md:flex' : undefined,
    },
  ];
  if (directions) {
    tiles.push({
      key: 'directions',
      title: 'Directions',
      body: 'Find the church',
      icon: icon(
        <>
          <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11z" />
          <circle cx="12" cy="10" r="2.3" />
        </>
      ),
      to: directions,
      external: true,
      tone: 'soft',
      className: 'flex md:hidden',
    });
  }

  const toneClass = {
    dark: 'bg-ink text-ivory border-ink hover:bg-stone shadow-card card-lift',
    plain: 'bg-white text-ink border-line hover:border-primary-600 shadow-card card-lift',
    soft: 'lit-soft-panel text-primary-900 hover:border-primary-600 shadow-card card-lift',
  };
  const base =
    'flex flex-col justify-between min-h-[8.5rem] md:min-h-[13rem] rounded-2xl border p-5 md:p-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

  return (
    <section aria-label="Quick links" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-16">
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {tiles.map((tile) => {
          const inner = (
            <>
              <span className={tile.tone === 'dark' ? 'text-ivory' : 'text-primary-700'}>{tile.icon}</span>
              <span className="mt-6">
                <span className="block font-serif font-semibold text-xl md:text-2xl leading-tight">{tile.title}</span>
                <span className={`block mt-1 text-sm ${tile.tone === 'dark' ? 'text-stone-ivory/80' : 'text-ink-soft'}`}>
                  {tile.body}
                </span>
              </span>
            </>
          );
          const className = `${base} ${toneClass[tile.tone]}`;
          return (
            <li key={tile.key} className={tile.className ?? 'flex'}>
              {tile.external ? (
                <a href={tile.to} target="_blank" rel="noopener noreferrer" className={`${className} w-full`}>
                  {inner}
                  <span className="sr-only"> (opens a map in a new tab)</span>
                </a>
              ) : (
                <Link to={tile.to} className={`${className} w-full`}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
