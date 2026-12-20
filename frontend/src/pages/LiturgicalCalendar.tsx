import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { liturgicalCalendarAPI } from '../services/api';
import type { LiturgicalCalendarDay, LiturgicalCalendarMonth } from '../types';

/**
 * The liturgical calendar (/calendar?month=YYYY-MM): each day's colour and the feasts,
 * memorials and Sundays of the month. A month grid on larger screens, a list on phones.
 * The colours are the same engine that recolours the site, including admin overrides.
 */
const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

const LEGEND: { name: string; hex: string; label: string }[] = [
  { name: 'green', hex: '#0d7a3d', label: 'Ordinary Time' },
  { name: 'purple', hex: '#7c2d9a', label: 'Advent & Lent' },
  { name: 'white', hex: '#ffffff', label: 'Feasts of the Lord, Mary & the saints' },
  { name: 'red', hex: '#c41e3a', label: 'Martyrs, the Passion & Pentecost' },
  { name: 'rose', hex: '#c2185b', label: 'Gaudete & Laetare Sundays' },
];
const COLOUR_NAME: Record<string, string> = { purple: 'violet' };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAIN_TYPES = ['solemnity', 'feast', 'memorial', 'saint', 'day'];
const KIND: Record<string, string> = { solemnity: 'Solemnity', feast: 'Feast', memorial: 'Memorial' };

const pad = (n: number) => String(n).padStart(2, '0');
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const monthTitle = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};
const validMonth = (m: string | null) => (m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : null);

/** What a day is called: its feast or memorial, else (on Sundays) the Sunday's name. */
function describe(day: LiturgicalCalendarDay) {
  const main = day.celebrations.filter((c) => MAIN_TYPES.includes(c.type));
  const optional = day.celebrations.filter((c) => c.type === 'optional');
  const title = main.length ? main.map((c) => c.name).join(' & ') : day.isSunday ? day.label : '';
  const kind = KIND[main[0]?.type] ?? '';
  return { title, kind, optional: optional.map((c) => c.name) };
}

function Swatch({ hex, name, size = 'w-3.5 h-3.5' }: { hex: string; name: string; size?: string }) {
  return (
    <span
      className={`inline-block flex-shrink-0 rounded-full ring-1 ring-ink/30 ${size}`}
      style={{ backgroundColor: hex }}
      role="img"
      aria-label={`${COLOUR_NAME[name] ?? name} vestments`}
    />
  );
}

export default function LiturgicalCalendar() {
  const [params, setParams] = useSearchParams();
  const month = validMonth(params.get('month')) ?? thisMonth();
  const [data, setData] = useState<LiturgicalCalendarMonth | null>(null);
  const [error, setError] = useState(false);
  const today = todayISO();

  useEffect(() => {
    let alive = true;
    setError(false);
    liturgicalCalendarAPI
      .getMonth(month)
      .then((d) => alive && setData(d))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [month]);

  const go = (m: string) => setParams(m === thisMonth() ? {} : { month: m });
  const days = data?.month === month ? data.days : null;
  // Monday-first grid: blanks before the 1st
  const lead = days ? (days[0].weekday + 6) % 7 : 0;
  const cells: (LiturgicalCalendarDay | null)[] = days ? [...Array(lead).fill(null), ...days] : [];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const seasons = days ? [...new Set(days.map((d) => d.seasonName))] : [];
  // Gold only ever comes from an admin override, so it's listed only in months that use it.
  const legend = days?.some((d) => d.color.name === 'gold')
    ? [...LEGEND, { name: 'gold', hex: '#b8860b', label: 'Great solemnities, in place of white' }]
    : LEGEND;

  const segBtn = `inline-flex items-center gap-1.5 h-11 px-4 text-sm font-semibold motion-safe:transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500`;

  return (
    <Layout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 lg:pt-20">
        <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">The Church&rsquo;s year</p>
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">
          Liturgical calendar
        </h1>
        <p className="mt-5 text-lg text-ink-soft max-w-[58ch]">
          The seasons, feasts and memorials of the month, and the colour the priest wears each day.
        </p>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-soft" aria-label="What the colours mean">
          {legend.map((c) => (
            <li key={c.name} className="flex items-center gap-2">
              <Swatch hex={c.hex} name={c.name} />
              <span>
                <span className="font-semibold text-ink capitalize">{COLOUR_NAME[c.name] ?? c.name}</span> · {c.label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="month-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4 py-5 border-y border-line">
          <div>
            <h2 id="month-heading" className="font-serif font-medium text-ink text-3xl md:text-4xl" aria-live="polite">
              {monthTitle(month)}
            </h2>
            {seasons.length > 0 && <p className="mt-1 text-sm text-ink-soft">{seasons.join(' · ')}</p>}
          </div>
          {/* Joined Previous | This month | Next control; "This month" is filled while it's showing */}
          <div role="group" aria-label="Change month" className="inline-flex items-stretch rounded-lg border border-line bg-white shadow-sm overflow-hidden">
            <button type="button" onClick={() => go(shiftMonth(month, -1))} className={`${segBtn} text-ink hover:bg-ivory-2`} aria-label={`Previous month, ${monthTitle(shiftMonth(month, -1))}`}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
              <span className="hidden sm:inline">Previous</span>
            </button>
            <button
              type="button"
              onClick={() => go(thisMonth())}
              aria-pressed={month === thisMonth()}
              className={`${segBtn} border-x border-line ${month === thisMonth() ? 'bg-ink text-ivory border-ink' : 'text-ink hover:bg-ivory-2'}`}
            >
              This month
            </button>
            <button type="button" onClick={() => go(shiftMonth(month, 1))} className={`${segBtn} text-ink hover:bg-ivory-2`} aria-label={`Next month, ${monthTitle(shiftMonth(month, 1))}`}>
              <span className="hidden sm:inline">Next</span>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>

        {error ? (
          <p className="mt-8 bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
            The calendar couldn&rsquo;t be loaded just now. Please try again in a moment.
          </p>
        ) : !days ? (
          <p className="mt-8 text-center text-ink-soft py-10" role="status">
            Loading the calendar…
          </p>
        ) : (
          <>
            {/* ---- Tablet and desktop: the month as a grid ---- */}
            <table className="hidden md:table mt-6 w-full table-fixed border-separate border-spacing-1.5">
              <caption className="sr-only">Liturgical calendar for {monthTitle(month)}</caption>
              <thead>
                <tr>
                  {WEEKDAYS.map((w) => (
                    <th key={w} scope="col" className="pb-1 text-left text-[0.66rem] tracking-[0.16em] uppercase font-bold text-ink-soft">
                      {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week, i) => (
                  <tr key={i}>
                    {week.map((day, j) => {
                      if (!day) return <td key={j} aria-hidden="true" />;
                      const { title, kind, optional } = describe(day);
                      const isToday = day.date === today;
                      return (
                        <td
                          key={day.date}
                          aria-current={isToday ? 'date' : undefined}
                          className={`align-top h-32 rounded-xl border p-2.5 ${isToday ? 'border-2 border-primary-600 bg-white' : day.isSunday ? 'bg-ivory-2 border-line' : 'bg-white border-line'}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`font-serif text-lg leading-none ${day.isSunday ? 'font-semibold text-ink' : 'text-ink'}`}>
                              {Number(day.date.slice(8))}
                            </span>
                            <Swatch hex={day.color.hex} name={day.color.name} size="w-3 h-3" />
                          </div>
                          {isToday && <p className="mt-1 text-[0.58rem] tracking-[0.14em] uppercase font-bold text-primary-700">Today</p>}
                          {title && <p className="mt-1.5 text-[0.8rem] font-semibold text-ink leading-snug line-clamp-3">{title}</p>}
                          {kind && <p className="text-[0.68rem] text-ink-soft">{kind}</p>}
                          {optional.length > 0 && (
                            <p className="mt-1 text-[0.7rem] text-ink-soft leading-snug line-clamp-2">
                              <span className="sr-only">Optional memorial: </span>
                              {optional.join(', ')}
                            </p>
                          )}
                          {day.colorReason && <p className="mt-1 text-[0.68rem] italic text-primary-800 line-clamp-2">{day.colorReason}</p>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* ---- Phones: one row per day ---- */}
            <ol className="md:hidden mt-6 bg-white border border-line rounded-2xl shadow-card divide-y divide-line overflow-hidden">
              {days.map((day) => {
                const { title, kind, optional } = describe(day);
                const isToday = day.date === today;
                const date = new Date(`${day.date}T12:00:00`);
                return (
                  <li key={day.date} aria-current={isToday ? 'date' : undefined} className={`flex gap-4 px-4 py-3 ${isToday ? 'lit-soft-panel' : day.isSunday ? 'bg-ivory-2/60' : ''}`}>
                    <span className="w-11 flex-shrink-0 text-center">
                      <span className="block text-[0.6rem] tracking-[0.14em] uppercase font-bold text-ink-soft">
                        {date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className={`block font-serif text-xl leading-tight ${day.isSunday ? 'font-semibold' : ''} text-ink`}>{date.getDate()}</span>
                    </span>
                    <span className="flex-1 min-w-0 pt-0.5">
                      <span className="flex items-center gap-2">
                        <Swatch hex={day.color.hex} name={day.color.name} size="w-3 h-3" />
                        <span className={`text-sm leading-snug ${title ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
                          {title || day.label}
                          {isToday && <span className="ml-1.5 text-[0.6rem] tracking-[0.14em] uppercase font-bold text-primary-700">Today</span>}
                        </span>
                      </span>
                      {(kind || optional.length > 0) && (
                        <span className="block mt-0.5 pl-5 text-xs text-ink-soft">
                          {[kind, optional.length ? `Optional: ${optional.join(', ')}` : ''].filter(Boolean).join(' · ')}
                        </span>
                      )}
                      {day.colorReason && <span className="block mt-0.5 pl-5 text-xs italic text-primary-800">{day.colorReason}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}

        <p className="mt-8 text-sm text-ink-soft">
          Looking for parish events rather than feasts?{' '}
          <Link to="/events" className={`font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focus}`}>
            See what&rsquo;s on
          </Link>
          .
        </p>
      </section>
    </Layout>
  );
}
