import { Link } from 'react-router-dom';
import type { Announcement, Event } from '../../types';

/**
 * "Happening soon" (the next few events, with a date block) beside "Notices"
 * (the latest announcements, titles only). Both link through to their pages.
 */
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { day: 'numeric' });
const month = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short' });
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

const linkCls =
  'text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';
const cardFocus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

export default function HappeningSoon({ events, notices }: { events: Event[]; notices: Announcement[] }) {
  const next = events.slice(0, 3);
  const latest = notices.slice(0, 3);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
      <div className="grid lg:grid-cols-[1fr_minmax(0,24rem)] gap-10 lg:gap-12">
        {/* ---- Events ---- */}
        <div aria-labelledby="soon-heading">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 id="soon-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.25rem] leading-tight">
              Happening soon
            </h2>
            <Link to="/events" className={linkCls}>
              Calendar <span aria-hidden="true">→</span>
            </Link>
          </div>
          {next.length === 0 ? (
            <p className="bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
              No events are planned just now. Please check back soon.
            </p>
          ) : (
            <ul className="grid sm:grid-cols-3 gap-4">
              {next.map((event) => (
                <li key={event._id} className="flex">
                  <Link
                    to="/events"
                    className={`group w-full flex sm:flex-col bg-white border border-line rounded-2xl shadow-card overflow-hidden hover:border-primary-600 card-lift ${cardFocus}`}
                  >
                    <span className="lit-soft-panel !border-0 flex-shrink-0 flex flex-col justify-center sm:justify-start w-20 sm:w-auto px-4 py-4 text-primary-900 text-center sm:text-left">
                      <span className="block font-serif font-semibold text-3xl leading-none">{day(event.startDate)}</span>
                      <span className="block mt-1 text-[0.62rem] tracking-[0.16em] uppercase font-bold">
                        {month(event.startDate)}
                      </span>
                    </span>
                    <span className="block p-4 sm:p-5 min-w-0">
                      <span className="block font-serif font-semibold text-lg text-ink leading-snug group-hover:text-primary-800">
                        {event.title}
                      </span>
                      <span className="block mt-1 text-sm text-ink-soft">
                        {[when(event.startDate), event.location].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ---- Notices ---- */}
        <div aria-labelledby="notices-heading">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 id="notices-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.25rem] leading-tight">
              Notices
            </h2>
            <Link to="/announcements" className={linkCls}>
              All notices <span aria-hidden="true">→</span>
            </Link>
          </div>
          {latest.length === 0 ? (
            <p className="bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">No notices this week.</p>
          ) : (
            <ul className="bg-white border border-line rounded-2xl shadow-card divide-y divide-line overflow-hidden">
              {latest.map((notice) => (
                <li key={notice._id}>
                  <Link
                    to={`/announcements/${notice._id}`}
                    className={`block px-5 py-4 hover:bg-ivory-2/60 ${cardFocus} focus-visible:ring-inset focus-visible:ring-offset-0`}
                  >
                    <span className="block font-semibold text-ink leading-snug">{notice.title}</span>
                    <span className="block mt-0.5 text-xs font-bold text-primary-700">
                      {new Date(notice.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
