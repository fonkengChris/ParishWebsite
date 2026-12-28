import { Link } from 'react-router-dom';
import type { Event, LiturgicalDay, MassSchedule } from '../../types';
import { formatTime, ofType } from '../../utils/schedule';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * The band under the hero that says where we are in the Church's year:
 * - Advent and Lent (and Holy Week): a countdown, "6 days until Christmas", with the
 *   season's special services (Events marked "seasonal service") as chips;
 * - Christmas and Easter Time: the season itself, with any seasonal services;
 * - Ordinary Time: Sunday, when the whole parish gathers, with Sunday's Masses.
 * Hidden until the liturgical day has loaded, so it never says something wrong.
 */
interface SeasonBandProps {
  day: LiturgicalDay | null;
  events: Event[];
  schedule: MassSchedule[];
}

const SEASON_LINE: Partial<Record<LiturgicalDay['season'], string>> = {
  christmas: 'Christ is born for us',
  easter: 'Christ is risen, alleluia',
};

const chipTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

export default function SeasonBand({ day, events, schedule }: SeasonBandProps) {
  const { festive } = useTheme();
  if (!day) return null;

  // Usually a band in the season's colour. On white and gold days the hero above is
  // already dark, so the band turns light (ivory, ink and gold) to stay its own section.
  const tone = festive
    ? {
        band: 'bg-ivory-2 text-ink border-b border-line',
        small: 'text-primary-700',
        chip: 'bg-white border border-line text-ink',
        action: 'bg-primary-600 text-white hover:bg-primary-700 focus-visible:ring-primary-500 focus-visible:ring-offset-ivory-2',
      }
    : {
        band: 'bg-primary-600 text-white',
        small: 'text-white/90',
        chip: 'bg-white/15',
        action: 'bg-white text-primary-800 hover:bg-ivory focus-visible:ring-white focus-visible:ring-offset-primary-600',
      };

  const now = Date.now();
  // In a countdown, only services up to the end of the feast day itself; otherwise the next 45 days.
  const horizon = day.countdown
    ? new Date(`${day.countdown.date}T23:59:59`).getTime()
    : now + 45 * 24 * 60 * 60 * 1000;
  const seasonal = events
    .filter((e) => e.isSeasonalService)
    .filter((e) => {
      const t = new Date(e.endDate || e.startDate).getTime();
      return t >= now && new Date(e.startDate).getTime() <= horizon;
    })
    .slice(0, 3);

  let big: string;
  let small: string;
  let chips: string[];
  let action: { to: string; label: string };

  if (day.countdown) {
    const { days, to } = day.countdown;
    big = days === 1 ? '1 day' : `${days} days`;
    small = `until ${to}`;
    chips = seasonal.map((e) => `${e.title} · ${chipTime(e.startDate)}`);
    action = seasonal.length
      ? { to: '/events', label: `${to} services` }
      : { to: '/mass-schedule', label: 'Mass schedule' };
  } else if (SEASON_LINE[day.season]) {
    big = day.seasonName;
    small = SEASON_LINE[day.season]!;
    chips = seasonal.map((e) => `${e.title} · ${chipTime(e.startDate)}`);
    action = seasonal.length ? { to: '/events', label: 'All services' } : { to: '/mass-schedule', label: 'Mass schedule' };
  } else {
    big = 'Sunday';
    small = 'the whole parish gathers';
    chips = ofType(schedule, 'Mass', 'sunday').map((m) => formatTime(m.time));
    action = { to: '/mass-schedule', label: 'Mass schedule' };
  }

  return (
    <section aria-label={day.label} className={tone.band}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 lg:flex-shrink-0">
          <span className="font-serif font-medium text-[2.6rem] sm:text-5xl leading-none">{big}</span>
          <em className={`font-serif italic text-lg sm:text-xl ${tone.small}`}>{small}</em>
        </p>
        <div className="flex flex-wrap lg:flex-nowrap items-center lg:justify-end gap-2.5">
          {chips.length > 0 && (
            <ul className="hidden sm:flex flex-wrap lg:justify-end gap-2.5" aria-label="Services">
              {chips.map((chip) => (
                <li key={chip} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tone.chip}`}>
                  {chip}
                </li>
              ))}
            </ul>
          )}
          <Link
            to={action.to}
            className={`w-full sm:w-auto flex-shrink-0 whitespace-nowrap text-center px-5 py-2.5 rounded-lg text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${tone.action}`}
          >
            {action.label} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
