import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { EmptyState, Loading } from '../components/ui/States';
import { card, focusRing, h2, smallEyebrow, textLink } from '../components/ui/styles';
import { useParish } from '../contexts/ParishContext';
import { eventsAPI } from '../services/api';
import { cache, CACHE_KEYS } from '../utils/cache';
import { downloadEvent } from '../utils/ics';
import { useResourceHashScroll } from '../utils/resourceHashScroll';
import type { Event } from '../types';

/**
 * Events (Admin → Events): what's coming up, by month, and what has happened. An event is
 * "coming up" until its end (or start) date has passed. Each can open to its full description
 * and be added to the visitor's own calendar.
 */
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const time = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** "Thursday, December 24 · 5:00 PM – 7:00 PM", or "December 26 – December 28" for several days. */
function when(e: Event) {
  const start = new Date(e.startDate);
  const end = e.endDate ? new Date(e.endDate) : null;
  if (end && !sameDay(start, end)) {
    const opts: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', { ...opts, year: start.getFullYear() !== end.getFullYear() ? 'numeric' : undefined })}`;
  }
  const day = start.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return `${day} · ${time(start)}${end && end.getTime() !== start.getTime() ? ` – ${time(end)}` : ''}`;
}

function EventItem({ event, past, parishName, place }: { event: Event; past?: boolean; parishName: string; place: string }) {
  const [open, setOpen] = useState(() => window.location.hash === `#resource-${event._id}`);
  const [imageOk, setImageOk] = useState(true);
  const start = new Date(event.startDate);
  const long = (event.description ?? '').length > 220;
  const action = `inline-flex items-center gap-2 text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focusRing}`;

  return (
    <li id={`resource-${event._id}`} className={`${card} overflow-hidden scroll-mt-28 ${past ? 'opacity-90' : ''}`}>
      <article aria-labelledby={`event-${event._id}`} className="flex flex-col sm:flex-row">
        <div className={`flex sm:flex-col items-center sm:items-start gap-3 sm:gap-0 sm:w-28 flex-shrink-0 px-5 py-4 sm:py-5 ${past ? 'bg-ivory-2' : 'lit-soft-panel !rounded-none !border-0'} text-primary-900`}>
          <span className="font-serif font-semibold text-3xl sm:text-4xl leading-none">{start.getDate()}</span>
          <span className="text-[0.62rem] tracking-[0.16em] uppercase font-bold">
            {start.toLocaleDateString('en-US', { month: 'short' })}
            <span className="sm:block"> {start.toLocaleDateString('en-US', { weekday: 'short' })}</span>
          </span>
        </div>
        <div className="flex-1 min-w-0 p-5 sm:p-6">
          {event.isSeasonalService && <p className={smallEyebrow}>Special service</p>}
          <h3 id={`event-${event._id}`} className="font-serif font-semibold text-xl sm:text-2xl text-ink leading-snug">
            {event.title}
          </h3>
          <p className="mt-1.5 text-sm text-ink-soft">
            {when(event)}
            {event.location && ` · ${event.location}`}
          </p>
          {event.description && (
            <p id={`event-text-${event._id}`} className={`mt-3 text-ink leading-relaxed whitespace-pre-line max-w-[64ch] ${long && !open ? 'line-clamp-3' : ''}`}>
              {event.description}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            {long && (
              <button type="button" aria-expanded={open} aria-controls={`event-text-${event._id}`} onClick={() => setOpen(!open)} className={action}>
                {open ? 'Show less' : 'Read more'}
              </button>
            )}
            {!past && (
              <button
                type="button"
                aria-label={`Add ${event.title} to your calendar`}
                onClick={() => downloadEvent(event, parishName, place)}
                className={action}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="4" y="5.5" width="16" height="15" rx="2" />
                  <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M12 13v5M9.5 15.5h5" />
                </svg>
                Add to calendar
              </button>
            )}
          </div>
        </div>
        {event.image && imageOk && (
          <img
            src={event.image}
            alt=""
            loading="lazy"
            onError={() => setImageOk(false)}
            className="sm:w-48 h-44 sm:h-auto object-cover flex-shrink-0 order-first sm:order-none"
          />
        )}
      </article>
    </li>
  );
}

export default function Events() {
  const { parish } = useParish();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [pastShown, setPastShown] = useState(6);

  useEffect(() => {
    const cached = cache.get<Event[]>(CACHE_KEYS.EVENTS);
    if (cached) {
      setEvents(cached);
      setLoading(false);
      return;
    }
    eventsAPI
      .getAll()
      .then((data) => {
        setEvents(data);
        cache.set(CACHE_KEYS.EVENTS, data, 5 * 60 * 1000);
      })
      .catch((error) => console.error('Error fetching events:', error))
      .finally(() => setLoading(false));
  }, []);

  useResourceHashScroll(loading);

  const { upcoming, past } = useMemo(() => {
    const today = startOfToday().getTime();
    const ends = (e: Event) => new Date(e.endDate || e.startDate).getTime();
    const byStart = (a: Event, b: Event) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    return {
      upcoming: events.filter((e) => ends(e) >= today).sort(byStart),
      past: events.filter((e) => ends(e) < today).sort((a, b) => byStart(b, a)),
    };
  }, [events]);

  // Upcoming events under month headings
  const months = useMemo(() => {
    const groups = new Map<string, Event[]>();
    upcoming.forEach((e) => {
      const key = new Date(e.startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      groups.set(key, [...(groups.get(key) ?? []), e]);
    });
    return [...groups.entries()];
  }, [upcoming]);

  // A link to a past event further down the list should still find it
  useEffect(() => {
    const id = window.location.hash.replace('#resource-', '');
    const i = past.findIndex((e) => e._id === id);
    if (i >= pastShown) setPastShown(i + 1);
  }, [past, pastShown]);

  const place = [parish.name, parish.city].filter(Boolean).join(', ');

  return (
    <Layout>
      <PageHeader eyebrow="Parish life" title="Events" intro="Celebrations, gatherings and special services in the parish." />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[1fr_18rem] gap-10 lg:gap-14 items-start">
        <div className="min-w-0 space-y-14">
          {loading ? (
            <Loading label="Loading events…" />
          ) : upcoming.length === 0 ? (
            <EmptyState title="No events are planned just now">Please check back soon, or see the latest notices.</EmptyState>
          ) : (
            months.map(([month, list]) => (
              <section key={month} aria-labelledby={`m-${month.replace(/\s/g, '-')}`}>
                <h2 id={`m-${month.replace(/\s/g, '-')}`} className={h2}>
                  {month}
                </h2>
                <ul className="mt-5 space-y-4">
                  {list.map((e) => (
                    <EventItem key={e._id} event={e} parishName={parish.name} place={place} />
                  ))}
                </ul>
              </section>
            ))
          )}

          {!loading && past.length > 0 && (
            <section aria-labelledby="past-heading">
              <h2 id="past-heading" className="font-serif font-medium text-ink text-2xl md:text-3xl">
                Past events
              </h2>
              <ul className="mt-5 space-y-4">
                {past.slice(0, pastShown).map((e) => (
                  <EventItem key={e._id} event={e} past parishName={parish.name} place={place} />
                ))}
              </ul>
              {past.length > pastShown && (
                <button
                  type="button"
                  onClick={() => setPastShown((n) => n + 6)}
                  className={`mt-5 px-5 py-2.5 rounded-full border border-line bg-white text-sm font-semibold text-ink hover:border-primary-600 ${focusRing}`}
                >
                  Show more past events
                </button>
              )}
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 space-y-4">
          <div className={`${card} p-6`}>
            <p className={smallEyebrow}>Also</p>
            <ul className="mt-3 divide-y divide-line">
              {[
                { to: '/announcements', label: 'Notices' },
                { to: '/mass-schedule', label: 'Mass schedule' },
                { to: '/calendar', label: 'Feasts & seasons' },
                { to: '/parish-life', label: 'Apostolates & groups' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={`block py-2.5 font-serif text-lg text-ink hover:text-primary-800 rounded ${focusRing}`}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-ink-soft px-1">
            Organising something for the parish?{' '}
            <Link to="/contact" className={textLink}>
              Tell the office
            </Link>
            .
          </p>
        </aside>
      </div>
    </Layout>
  );
}
