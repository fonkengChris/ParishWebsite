import { Link } from 'react-router-dom';
import type { MassSchedule } from '../../types';
import { WEEK_DAYS, type WeekDay, entryLabel, formatTime } from '../../utils/schedule';

/**
 * "Your week at the parish": the parish church's schedule, Monday to Sunday, with
 * today marked. Seven columns on desktop; on phones, one row per day that has
 * anything on, so an empty Tuesday doesn't take up space.
 */
const ORDER: WeekDay[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const NAME: Record<WeekDay, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};
const LONG: Record<WeekDay, string> = {
  monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday',
  friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday',
};

/** "6:30 AM", "5:00 PM Vigil", "3:00 PM Confession" — Mass is the default, so it isn't named. */
function line(entry: MassSchedule): { time: string; what: string; special: boolean } {
  const what = entryLabel(entry);
  return { time: formatTime(entry.time), what: what === 'Mass' ? '' : what, special: entry.type !== 'Mass' };
}

export default function WeekSchedule({ schedule, hasStations }: { schedule: MassSchedule[]; hasStations: boolean }) {
  const today = WEEK_DAYS[new Date().getDay()];
  const byDay = (day: WeekDay) => schedule.filter((e) => e.dayOfWeek === day).map(line);

  const link = hasStations
    ? { to: '/mass-schedule', label: 'Mission station times' }
    : { to: '/mass-schedule', label: 'Full schedule' };

  return (
    <section aria-labelledby="week-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-6 md:mb-8">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">Mass &amp; Confession</p>
          <h2 id="week-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.6rem] mt-2 leading-tight">
            Your week at the parish
          </h2>
        </div>
        <Link
          to={link.to}
          className="text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          {link.label} <span aria-hidden="true">→</span>
        </Link>
      </div>

      {schedule.length === 0 ? (
        <div className="bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
          The weekly schedule will appear here.{' '}
          <Link to="/mass-schedule" className="font-semibold text-primary-800 hover:underline">
            See the Mass schedule
          </Link>
          .
        </div>
      ) : (
        <>
          {/* Tablet and desktop: the whole week */}
          <ol className="hidden sm:grid grid-cols-4 lg:grid-cols-7 gap-3">
            {ORDER.map((day) => {
              const items = byDay(day);
              const isToday = day === today;
              const isSunday = day === 'sunday';
              return (
                <li
                  key={day}
                  aria-current={isToday ? 'date' : undefined}
                  className={`rounded-2xl border p-4 min-h-[9rem] ${
                    isSunday
                      ? 'bg-ink border-ink text-ivory'
                      : isToday
                        ? 'lit-soft-panel border-2 border-primary-600 text-ink'
                        : 'bg-white border-line text-ink'
                  }`}
                >
                  <p className="flex items-baseline gap-2">
                    <span className="font-serif font-semibold text-lg">{NAME[day]}</span>
                    {isToday && (
                      <span className={`text-[0.6rem] tracking-[0.14em] uppercase font-bold ${isSunday ? 'text-stone-ivory' : 'text-primary-700'}`}>
                        Today
                      </span>
                    )}
                    <span className="sr-only">{LONG[day]}</span>
                  </p>
                  {items.length ? (
                    <ul className="mt-2.5 space-y-1 text-sm">
                      {items.map((item, i) => (
                        <li
                          key={i}
                          className={item.special ? `font-semibold ${isSunday ? 'text-white' : 'text-primary-800'}` : isSunday ? 'text-stone-ivory' : 'text-ink-soft'}
                        >
                          {item.time}
                          {item.what && ` ${item.what}`}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`mt-2.5 text-sm ${isSunday ? 'text-stone-soft' : 'text-ink-soft'}`}>No Mass</p>
                  )}
                </li>
              );
            })}
          </ol>

          {/* Phone: one row per day that has something on, today highlighted */}
          <ol className="sm:hidden bg-white border border-line rounded-2xl shadow-card overflow-hidden divide-y divide-line">
            {['sunday', ...ORDER.filter((d) => d !== 'sunday')]
              .map((d) => d as WeekDay)
              .filter((day) => byDay(day).length > 0)
              .map((day) => {
                const isToday = day === today;
                return (
                  <li
                    key={day}
                    aria-current={isToday ? 'date' : undefined}
                    className={`flex justify-between gap-4 px-4 py-3.5 ${isToday ? 'lit-soft-panel' : ''}`}
                  >
                    <span className={`font-semibold text-sm ${isToday ? 'text-primary-900' : 'text-ink'}`}>
                      {LONG[day]}
                      {isToday && ' · today'}
                    </span>
                    <span className="text-right text-sm text-ink">
                      {byDay(day).map((item, i) => (
                        <span key={i} className={`block ${item.special ? 'font-semibold text-primary-800' : ''}`}>
                          {item.time}
                          {item.what && ` ${item.what}`}
                        </span>
                      ))}
                    </span>
                  </li>
                );
              })}
          </ol>
        </>
      )}
    </section>
  );
}
