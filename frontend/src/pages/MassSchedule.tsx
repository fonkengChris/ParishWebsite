import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import FilterChips from '../components/ui/FilterChips';
import { EmptyState, Loading } from '../components/ui/States';
import { card, focusRing, h2, smallEyebrow, textLink } from '../components/ui/styles';
import { massScheduleAPI } from '../services/api';
import { useParishSchedule, useUpcomingEvents } from '../hooks/useParishData';
import { WEEK_DAYS, entryLabel, formatTime, parseTime, type WeekDay } from '../utils/schedule';
import type { MassSchedule, MissionStation } from '../types';

/**
 * Mass schedule (/mass-schedule?station=…): every active station's week, the parish church
 * first, with Mass, Confession and Adoration in time order. The season's special services
 * (Events marked "seasonal service") are listed below.
 */
const DAY: Record<WeekDay, string> = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};
// Sunday first: it's the day most people are looking for
const ORDER: WeekDay[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** A description that only restates the type ("Confessions", "Vigil Mass") adds nothing. */
const repeats = (description: string, what: string) => {
  const norm = (s: string) => s.trim().toLowerCase().replace(/s$/, '').replace(/ mass$/, '');
  return norm(description) === norm(what) || norm(description) === 'mass';
};

const stationOf = (s: MassSchedule) =>
  typeof s.missionStation === 'object' && s.missionStation !== null ? s.missionStation._id : s.missionStation;

function StationWeek({ station, entries, isChurch }: { station: MissionStation; entries: MassSchedule[]; isChurch: boolean }) {
  const today = WEEK_DAYS[new Date().getDay()];
  const days = ORDER.map((day) => ({
    day,
    items: entries
      .filter((e) => e.dayOfWeek === day)
      .sort((a, b) => (parseTime(a.time) ?? 0) - (parseTime(b.time) ?? 0)),
  })).filter((d) => d.items.length > 0);

  return (
    <article aria-labelledby={`station-${station._id}`} className={`${card} overflow-hidden`}>
      <header className={`px-6 py-5 ${isChurch ? 'bg-ink text-ivory' : 'bg-ivory-2 border-b border-line'}`}>
        {isChurch && <p className="text-[0.62rem] tracking-[0.18em] uppercase font-bold text-gold">The parish church</p>}
        <h2 id={`station-${station._id}`} className={`font-serif font-semibold text-2xl leading-snug ${isChurch ? 'mt-1' : 'text-ink'}`}>
          {station.name}
        </h2>
        {station.location && <p className={`mt-1 text-sm ${isChurch ? 'text-stone-ivory/80' : 'text-ink-soft'}`}>{station.location}</p>}
      </header>
      <dl className="divide-y divide-line">
        {days.map(({ day, items }) => (
          <div key={day} className={`flex gap-4 px-6 py-4 ${day === today ? 'lit-soft-panel !rounded-none !border-0' : ''}`}>
            <dt className="w-28 flex-shrink-0 font-semibold text-ink">
              {DAY[day]}
              {day === today && <span className="block text-[0.6rem] tracking-[0.14em] uppercase font-bold text-primary-700">Today</span>}
            </dt>
            <dd className="flex-1 min-w-0">
              <ul className="space-y-1.5">
                {items.map((e) => {
                  const what = entryLabel(e);
                  return (
                    <li key={e._id} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-serif text-lg text-ink">{formatTime(e.time)}</span>
                      {what !== 'Mass' && (
                        <span className={`text-sm font-semibold ${e.type === 'Mass' ? 'text-ink-soft' : 'text-primary-800'}`}>{what}</span>
                      )}
                      {e.description && !repeats(e.description, what) && (
                        <span className="text-sm text-ink-soft">{e.description}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export default function MassSchedulePage() {
  const [params, setParams] = useSearchParams();
  const { stations, church, loaded } = useParishSchedule();
  const events = useUpcomingEvents();
  const [schedules, setSchedules] = useState<MassSchedule[] | null>(null);

  // Every station's entries (the shared hook only keeps the parish church's)
  useEffect(() => {
    massScheduleAPI
      .getAll()
      .then(setSchedules)
      .catch((error) => {
        console.error('Error fetching the schedule:', error);
        setSchedules([]);
      });
  }, []);

  const ordered = useMemo(() => {
    const active = stations.filter((s) => s.isActive !== false);
    return [...active].sort((a, b) =>
      a._id === church?._id ? -1 : b._id === church?._id ? 1 : a.name.localeCompare(b.name)
    );
  }, [stations, church]);

  const byStation = (id: string) => (schedules ?? []).filter((s) => s.isActive !== false && stationOf(s) === id);
  const withTimes = ordered.filter((s) => byStation(s._id).length > 0);
  const selected = params.get('station') ?? 'all';
  const shown = selected === 'all' ? withTimes : withTimes.filter((s) => s._id === selected);
  const seasonal = events.filter((e) => e.isSeasonalService).slice(0, 6);

  return (
    <Layout>
      <PageHeader
        eyebrow="Worship"
        title="Mass schedule"
        intro={
          withTimes.length > 1
            ? 'Mass, Confession and Adoration at the parish church and each of our mission stations.'
            : 'Mass, Confession and Adoration through the week.'
        }
      >
        {withTimes.length > 1 && (
          <div className="mt-8">
            <FilterChips
              label="Show the schedule for"
              value={selected}
              onChange={(v) => setParams(v === 'all' ? {} : { station: v }, { replace: true })}
              options={[{ value: 'all', label: 'All' }, ...withTimes.map((s) => ({ value: s._id, label: s.name }))]}
            />
          </div>
        )}
      </PageHeader>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-16">
        {!loaded || schedules === null ? (
          <Loading label="Loading the schedule…" />
        ) : shown.length === 0 ? (
          <EmptyState title="The schedule will be posted here soon">
            In the meantime, please{' '}
            <Link to="/contact" className={textLink}>
              contact the parish office
            </Link>{' '}
            for Mass times.
          </EmptyState>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
            {shown.map((s) => (
              <StationWeek key={s._id} station={s} entries={byStation(s._id)} isChurch={s._id === church?._id} />
            ))}
          </div>
        )}

        {seasonal.length > 0 && (
          <section aria-labelledby="seasonal-heading">
            <p className={smallEyebrow}>This season</p>
            <h2 id="seasonal-heading" className={`${h2} mt-2`}>
              Special services
            </h2>
            <ul className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {seasonal.map((e) => (
                <li key={e._id}>
                  <Link to={`/events#resource-${e._id}`} className={`group block ${card} p-5 hover:border-primary-600 card-lift ${focusRing}`}>
                    <span className="block font-serif font-semibold text-lg text-ink group-hover:text-primary-800">{e.title}</span>
                    <span className="block mt-1 text-sm text-ink-soft">
                      {new Date(e.startDate).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      {e.location && ` · ${e.location}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Related pages" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { to: '/confession', title: 'Confession', body: 'How to go, and the prayers to say.' },
            { to: '/benediction', title: 'Adoration & Benediction', body: 'Time before the Blessed Sacrament.' },
            { to: '/calendar', title: 'Liturgical calendar', body: 'The feasts and seasons of the month.' },
            { to: '/visit', title: 'Plan your visit', body: 'Finding us and what to expect.' },
          ].map((l) => (
            <Link key={l.to} to={l.to} className={`group ${card} p-5 hover:border-primary-600 card-lift ${focusRing}`}>
              <span className="block font-serif font-semibold text-lg text-ink group-hover:text-primary-800">
                {l.title} <span aria-hidden="true">→</span>
              </span>
              <span className="block mt-1 text-sm text-ink-soft">{l.body}</span>
            </Link>
          ))}
        </section>
      </div>
    </Layout>
  );
}
