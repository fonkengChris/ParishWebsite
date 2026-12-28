import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Map from '../components/Map';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';
import { fillParishTokens } from '../data/defaultSiteContent';
import { useParishSchedule } from '../hooks/useParishData';
import { directionsUrl, telHref } from '../utils/directions';
import { formatTime, ofType, weekdayMass } from '../utils/schedule';
import type { MassSchedule } from '../types';

/**
 * "I'm new": everything a first-time visitor needs on one page — when to come, how to
 * find the church, what happens at Mass, and how to join the parish. The words are the
 * parish's own (Site Content → I'm new page); times, address and phone come from the
 * schedule and Parish Settings, and anything not set is simply left out.
 */
const eyebrow = 'text-xs tracking-[0.2em] uppercase font-bold text-primary-700';
const h2 = 'font-serif font-medium text-ink text-3xl md:text-[2.4rem] leading-tight mt-2';
const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';
const primaryBtn = `inline-flex items-center px-6 py-3.5 rounded-lg font-semibold text-white bg-primary-600 hover:bg-primary-700 ${focus}`;
const secondaryBtn = `inline-flex items-center px-6 py-3.5 rounded-lg font-semibold text-ink bg-white border border-line hover:border-primary-600 ${focus}`;

function TimeList({ entries }: { entries: MassSchedule[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {entries.map((e) => (
        <li key={e._id} className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-serif font-semibold text-xl text-ink">{formatTime(e.time)}</span>
          {e.description && <span className="text-sm text-ink-soft">{e.description}</span>}
        </li>
      ))}
    </ul>
  );
}

export default function Visit() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const { entries, stations } = useParishSchedule();
  const visit = content.visit;
  const t = (s: string) => fillParishTokens(s, parish);

  const sunday = ofType(entries, 'Mass', 'sunday');
  const saturday = ofType(entries, 'Mass', 'saturday');
  const weekday = weekdayMass(entries);
  const confession = ofType(entries, 'Confession')[0];
  const directions = directionsUrl(parish);
  const phone = parish.contact.phone?.trim();
  const hasMap = Boolean(parish.coordinates?.lat || parish.coordinates?.lng);
  const place = [parish.contact.address || parish.neighbourhood, parish.city].filter(Boolean).join(', ');
  const region = [parish.region, parish.country].filter(Boolean).join(', ');
  const expect = visit.expect.filter((item) => item.title.trim() || item.body.trim());

  return (
    <Layout>
      {/* ============ HERO ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12 lg:pt-20 lg:pb-16">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          <div>
            <p className={eyebrow}>New here?</p>
            <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">
              {t(visit.heading) || 'Your first visit'}
            </h1>
            {visit.intro && <p className="mt-6 text-lg text-ink-soft max-w-[52ch]">{t(visit.intro)}</p>}
            <div className="mt-8 flex flex-wrap gap-3.5">
              <a href="#when" className={primaryBtn}>
                When to come
              </a>
              {directions && (
                <a href={directions} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
                  Get directions<span className="sr-only"> (opens a map in a new tab)</span>
                </a>
              )}
            </div>
          </div>
          <div className="hidden lg:block">
            <div className="arch-frame aspect-[4/5] max-w-[380px] ml-auto bg-ivory-2">
              {parish.assets.heroUrl && (
                <img
                  src={parish.assets.heroUrl}
                  alt={`${parish.name} church`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============ WHEN TO COME ============ */}
      <section id="when" aria-labelledby="when-heading" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-7">
          <div>
            <p className={eyebrow}>When to come</p>
            <h2 id="when-heading" className={h2}>
              Join us for Mass
            </h2>
          </div>
          <Link to="/mass-schedule" className={`text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focus}`}>
            {stations.length > 1 ? 'Full schedule & mission stations' : 'Full schedule'} <span aria-hidden="true">→</span>
          </Link>
        </div>

        {entries.length === 0 ? (
          <p className="bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
            Mass times will appear here.{' '}
            <Link to="/mass-schedule" className="font-semibold text-primary-800 hover:underline">
              See the Mass schedule
            </Link>
            .
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sunday.length > 0 && (
              <div className="bg-ink text-ivory rounded-2xl p-6">
                <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-stone-ivory">Sunday</p>
                <ul className="mt-3 space-y-2">
                  {sunday.map((e) => (
                    <li key={e._id} className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-serif font-semibold text-xl">{formatTime(e.time)}</span>
                      {e.description && <span className="text-sm text-stone-ivory/80">{e.description}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {saturday.length > 0 && (
              <div className="bg-white border border-line rounded-2xl shadow-card p-6">
                <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700">Saturday</p>
                <TimeList entries={saturday} />
              </div>
            )}
            {weekday && (
              <div className="bg-white border border-line rounded-2xl shadow-card p-6">
                <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700">{weekday.label}</p>
                <p className="mt-3 font-serif font-semibold text-xl text-ink">{weekday.time}</p>
              </div>
            )}
            <div className="lit-soft-panel rounded-2xl p-6">
              <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700">Confession</p>
              <p className="mt-3 font-serif font-semibold text-xl text-ink">
                {confession
                  ? `${confession.dayOfWeek.charAt(0).toUpperCase()}${confession.dayOfWeek.slice(1)}, ${formatTime(confession.time)}`
                  : 'By appointment'}
              </p>
              <p className="mt-1 text-sm text-ink-soft">Or ask a priest after Mass.</p>
            </div>
          </div>
        )}
      </section>

      {/* ============ FINDING US ============ */}
      <section aria-labelledby="find-heading" className="bg-ivory-2 border-y border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          <div>
            <p className={eyebrow}>Finding us</p>
            <h2 id="find-heading" className={h2}>
              Getting here
            </h2>
            {(place || region) && (
              <address className="not-italic mt-6 text-lg text-ink leading-relaxed">
                <span className="block font-semibold">{parish.name}</span>
                {place && <span className="block">{place}</span>}
                {region && <span className="block text-ink-soft">{region}</span>}
              </address>
            )}
            {visit.parking && <p className="mt-5 text-ink-soft leading-relaxed whitespace-pre-line">{t(visit.parking)}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              {directions && (
                <a href={directions} target="_blank" rel="noopener noreferrer" className={primaryBtn}>
                  Get directions<span className="sr-only"> (opens a map in a new tab)</span>
                </a>
              )}
              {phone ? (
                <a href={telHref(phone)} className={secondaryBtn}>
                  Call {phone}
                </a>
              ) : (
                <Link to="/contact" className={secondaryBtn}>
                  Contact the office
                </Link>
              )}
            </div>
          </div>
          {hasMap ? (
            <div className="rounded-2xl overflow-hidden border border-line bg-white">
              <Map height="340px" />
            </div>
          ) : parish.assets.heroUrl ? (
            <div className="hidden lg:block arch-frame aspect-[4/3] max-w-[460px] ml-auto">
              <img
                src={parish.assets.heroUrl}
                alt=""
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* ============ WHAT TO EXPECT ============ */}
      {expect.length > 0 && (
        <section aria-labelledby="expect-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="max-w-2xl">
            <p className={eyebrow}>At Mass</p>
            <h2 id="expect-heading" className={h2}>
              What to expect
            </h2>
          </div>
          <ol className="mt-8 grid md:grid-cols-2 gap-4">
            {expect.map((item, i) => (
              <li key={i} className="flex gap-5 bg-white border border-line rounded-2xl shadow-card p-6">
                <span className="font-serif text-3xl leading-none text-primary-700 w-7 flex-shrink-0" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  {item.title && <span className="block font-serif font-semibold text-xl text-ink">{t(item.title)}</span>}
                  {item.body && <span className="block mt-1.5 text-ink-soft leading-relaxed">{t(item.body)}</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-ink-soft">
            Would you like to follow along?{' '}
            <Link to="/order-of-the-mass" className="font-semibold text-primary-800 hover:underline underline-offset-2">
              The Order of the Mass
            </Link>{' '}
            has every prayer and response.
          </p>
        </section>
      )}

      {/* ============ JOINING THE PARISH ============ */}
      <section aria-labelledby="join-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="lit-soft-panel rounded-3xl px-6 py-10 sm:px-10 md:px-14 md:py-14 grid lg:grid-cols-[1.2fr_0.8fr] gap-10 items-center">
          <div>
            <p className={eyebrow}>Make it home</p>
            <h2 id="join-heading" className={h2}>
              Joining the parish
            </h2>
            {visit.joining && <p className="mt-4 text-ink-soft leading-relaxed max-w-[56ch]">{t(visit.joining)}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/contact" className={primaryBtn}>
                Contact the parish office
              </Link>
              {phone && (
                <a href={telHref(phone)} className={secondaryBtn}>
                  Call {phone}
                </a>
              )}
            </div>
          </div>
          <ul className="grid gap-3">
            {[
              { to: '/parish-services', title: 'Formation & catechesis', body: 'For children and adults, including anyone preparing to join the Church.' },
              { to: '/sacraments', title: 'The sacraments', body: 'Baptism, Confirmation, marriage and more.' },
              { to: '/parish-life', title: 'Get involved', body: 'Groups and apostolates to pray, serve and grow with.' },
            ].map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={`group block bg-white border border-line rounded-2xl shadow-card px-5 py-4 hover:border-primary-600 card-lift ${focus}`}
                >
                  <span className="block font-serif font-semibold text-lg text-ink group-hover:text-primary-800">
                    {item.title} <span aria-hidden="true">→</span>
                  </span>
                  <span className="block text-sm text-ink-soft">{item.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Layout>
  );
}
