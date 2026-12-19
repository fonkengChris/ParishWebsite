import type { MassSchedule, MissionStation } from '../types';

/**
 * Helpers for reading the Mass schedule (MassSchedule documents) into the
 * short phrases the public pages show ("7:00 · 9:30 AM", "Sat · 4 PM").
 * Times are stored as strings: the admin form saves 24-hour "HH:MM", older
 * and seeded data may hold "7:00 AM", so both are accepted.
 */

export const WEEK_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

const SHORT_DAY: Record<WeekDay, string> = {
  sunday: 'Sun', monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat',
};

export const shortDay = (day: string): string => SHORT_DAY[day as WeekDay] ?? day;

/** Minutes after midnight, or null if the string isn't a time. */
export function parseTime(time: string): number | null {
  const m = /^\s*(\d{1,2}):(\d{2})\s*([AaPp][Mm])?\s*$/.exec(time || '');
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = Number(m[2]);
  const meridiem = m[3]?.toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

const clock = (minutes: number, dropZeroMinutes: boolean) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return dropZeroMinutes && m === 0 ? `${h12}` : `${h12}:${String(m).padStart(2, '0')}`;
};
const meridiem = (minutes: number) => (minutes < 12 * 60 ? 'AM' : 'PM');

/** "7:00 AM"; with `compact`, "7 AM". Falls back to the raw string if unparseable. */
export function formatTime(time: string, compact = false): string {
  const minutes = parseTime(time);
  if (minutes === null) return time;
  return `${clock(minutes, compact)} ${meridiem(minutes)}`;
}

/** Several times on one line, sharing AM/PM where they run together: "7:00 · 9:30 AM · 5:00 PM". */
export function formatTimeList(times: string[]): string {
  const parsed = times
    .map((raw) => ({ raw, minutes: parseTime(raw) }))
    .sort((a, b) => (a.minutes ?? 0) - (b.minutes ?? 0));
  const parts: string[] = [];
  parsed.forEach((t, i) => {
    if (t.minutes === null) {
      parts.push(t.raw);
      return;
    }
    const next = parsed[i + 1];
    const sameAsNext = next && next.minutes !== null && meridiem(next.minutes) === meridiem(t.minutes);
    parts.push(sameAsNext ? clock(t.minutes, false) : `${clock(t.minutes, false)} ${meridiem(t.minutes)}`);
  });
  return parts.join(' · ');
}

/**
 * The station whose schedule the Home page shows: the one flagged as the parish church;
 * failing that, the only station, or else the first one created (normally the church).
 */
export function pickParishChurch(stations: MissionStation[]): MissionStation | undefined {
  const active = stations.filter((s) => s.isActive !== false);
  if (active.length === 0) return undefined;
  return (
    active.find((s) => s.isParishChurch) ??
    [...active].sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))[0]
  );
}

const stationId = (s: MassSchedule) =>
  typeof s.missionStation === 'object' && s.missionStation !== null ? s.missionStation._id : s.missionStation;

/** Active entries for one station, sorted by weekday then time. */
export function entriesForStation(schedules: MassSchedule[], station?: MissionStation): MassSchedule[] {
  if (!station) return [];
  return schedules
    .filter((s) => s.isActive !== false && stationId(s) === station._id)
    .sort(
      (a, b) =>
        WEEK_DAYS.indexOf(a.dayOfWeek as WeekDay) - WEEK_DAYS.indexOf(b.dayOfWeek as WeekDay) ||
        (parseTime(a.time) ?? 0) - (parseTime(b.time) ?? 0)
    );
}

export const ofType = (entries: MassSchedule[], type: string, day?: WeekDay) =>
  entries.filter((e) => e.type === type && (!day || e.dayOfWeek === day));

const WEEKDAYS: WeekDay[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

/**
 * The weekday Mass in one phrase: the time used on most weekdays ("6:30 AM",
 * labelled daily when it's on three or more), else the first one with its day.
 */
export function weekdayMass(entries: MassSchedule[]): { time: string; label: string } | null {
  const weekday = entries.filter((e) => e.type === 'Mass' && WEEKDAYS.includes(e.dayOfWeek as WeekDay));
  if (weekday.length === 0) return null;
  const counts = new Map<string, number>();
  weekday.forEach((e) => {
    const key = formatTime(e.time);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  const [time, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (count >= 3) return { time, label: 'Daily Mass' };
  return { time: `${shortDay(weekday[0].dayOfWeek)} · ${formatTime(weekday[0].time, true)}`, label: 'Weekday Mass' };
}

/** The first entry of a type as "Sat · 4 PM". */
export function firstOf(entries: MassSchedule[], type: string): string | null {
  const entry = entries.find((e) => e.type === type);
  return entry ? `${shortDay(entry.dayOfWeek)} · ${formatTime(entry.time, true)}` : null;
}

const DAY_NAME: Record<WeekDay, string> = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};

/** "Mass", "Vigil", "Confession", or an "Other" entry's own description. */
export function entryLabel(entry: MassSchedule): string {
  if (entry.type === 'Mass') return /vigil/i.test(entry.description ?? '') ? 'Vigil' : 'Mass';
  if (entry.type === 'Other') return entry.description?.trim() || 'Service';
  return entry.type;
}

/**
 * What's on today ("Mass 8:00 AM · Confession 3:00 PM"), or on the next day that has
 * anything, labelled "Today", "Tomorrow" or the weekday. Null when the schedule is empty.
 */
export function nextScheduledDay(
  entries: MassSchedule[],
  { now = new Date(), compact = false }: { now?: Date; compact?: boolean } = {}
): { when: string; items: string[] } | null {
  for (let offset = 0; offset < 7; offset++) {
    const day = WEEK_DAYS[(now.getDay() + offset) % 7];
    const items = entries
      .filter((e) => e.dayOfWeek === day)
      .map((e) => `${entryLabel(e)} ${formatTime(e.time, compact)}`);
    if (items.length) {
      return { when: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : DAY_NAME[day], items };
    }
  }
  return null;
}
