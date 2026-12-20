import { Link } from 'react-router-dom';
import type { SaintDay } from '../../types';

/**
 * "The Church's year": the next few feasts (with their liturgical colour) beside
 * "Pray & learn" — today's readings, the Bible, the Catechism and the prayers page.
 * The outside links are the parish's own choices from Site Content.
 */
export interface PrayLink {
  title: string;
  body: string;
  href: string;
  external: boolean;
}

interface ChurchYearProps {
  feasts: SaintDay[];
  colors: Record<string, { hex?: string; color?: string } | undefined>;
  heading: string;
  subhead: string;
  links: PrayLink[];
}

const TYPE_LABEL: Record<string, string> = { feast: 'Feast', memorial: 'Memorial', saint: 'Saint' };

const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

export default function ChurchYear({ feasts, colors, heading, subhead, links }: ChurchYearProps) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-14">
        {/* ---- Upcoming feasts ---- */}
        <div aria-labelledby="feasts-heading">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">The Church&rsquo;s year</p>
          <div className="flex items-end justify-between gap-4 mt-2 mb-6">
            <h2 id="feasts-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.25rem] leading-tight">
              Upcoming feasts
            </h2>
            <Link
              to="/calendar"
              className="text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Full calendar <span aria-hidden="true">→</span>
            </Link>
          </div>
          {feasts.length === 0 ? (
            <p className="bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
              The calendar of feasts will appear here.
            </p>
          ) : (
            <ol className="bg-white border border-line rounded-2xl shadow-card divide-y divide-line overflow-hidden">
              {feasts.map((feast) => {
                const color = colors[feast.date];
                const first = feast.saints[0];
                return (
                  <li key={feast.date} className="flex items-center gap-4 px-5 py-4">
                    <span
                      className="flex-shrink-0 w-3.5 h-3.5 rounded-full ring-1 ring-ink/30"
                      style={{ backgroundColor: color?.hex || 'var(--color-primary-600)' }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif font-semibold text-ink leading-snug">
                        {feast.saints.map((s) => s.name).join(' & ')}
                      </span>
                      <span className="block mt-0.5 text-xs text-ink-soft">
                        <time dateTime={feast.date}>
                          {new Date(`${feast.date}T12:00:00`).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </time>
                        {first && TYPE_LABEL[first.type] && ` · ${TYPE_LABEL[first.type]}`}
                        {color?.color && <span className="sr-only">, liturgical colour {color.color}</span>}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* ---- Pray & learn ---- */}
        <div aria-labelledby="pray-heading">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">Pray &amp; learn</p>
          <h2 id="pray-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.25rem] mt-2 leading-tight">
            {heading}
          </h2>
          {subhead && <p className="mt-2 mb-6 text-ink-soft">{subhead}</p>}
          <ul className="grid sm:grid-cols-2 gap-3">
            {links.map((link) => {
              const cls = `group flex h-full flex-col bg-white border border-line rounded-2xl shadow-card p-5 hover:border-primary-600 card-lift ${focus}`;
              const inner = (
                <>
                  <span className="font-serif font-semibold text-lg text-ink group-hover:text-primary-800">
                    {link.title}
                    {link.external && <span aria-hidden="true">{' '}↗</span>}
                  </span>
                  <span className="mt-1 text-sm text-ink-soft leading-relaxed">{link.body}</span>
                  {link.external && <span className="sr-only"> (opens in a new tab)</span>}
                </>
              );
              return (
                <li key={link.title}>
                  {link.external ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
                      {inner}
                    </a>
                  ) : (
                    <Link to={link.href} className={cls}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
