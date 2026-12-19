/**
 * One month of the Church's calendar: for each day, its season and week (getLiturgicalDay),
 * its liturgical colour (getLiturgicalColor, honouring admin overrides) and the saints or
 * feasts kept that day (getSaintsForDate). Used by GET /api/liturgical-calendar.
 */
import { getLiturgicalColor } from './liturgicalCalendar.js';
import { getLiturgicalDay } from './liturgicalDay.js';
import { getSaintsForDate } from './saintCalendar.js';

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SOLEMNITIES = ['The Nativity of the Lord', 'Pentecost Sunday'];
const HOLY_FAMILY = 'The Holy Family of Jesus, Mary and Joseph';

/** The Sunday within the Octave of Christmas (26–31 Dec), or 30 December when there is none. */
function isHolyFamily(date) {
  if (date.getMonth() !== 11) return false;
  const christmasIsSunday = new Date(date.getFullYear(), 11, 25).getDay() === 0;
  return christmasIsSunday ? date.getDate() === 30 : date.getDay() === 0 && date.getDate() >= 26;
}

/**
 * The saint calendar lists a saint whenever one falls on a date, but the days of the
 * Church's year outrank them. Apply the basic rules: the Triduum, Holy Week, the Easter
 * octave, Ash Wednesday and the great days are named for themselves, and on Sundays
 * memorials and optional memorials give way to the Sunday.
 */
export function applyPrecedence(day, date, celebrations) {
  // 'solemnity' for the great feasts; 'day' for privileged days that are not feasts (Good Friday…)
  const own = (name, type = 'day') => [{ name, type, description: '' }];
  const weekday = WEEKDAY[date.getDay()];
  if (SOLEMNITIES.includes(day.label) || day.label.startsWith('Easter Sunday')) return own(day.label, 'solemnity');
  if (day.season === 'triduum' || day.label === 'Ash Wednesday' || day.label.startsWith('Palm Sunday')) return own(day.label);
  if (day.season === 'holy-week') return own(`${weekday} of Holy Week`);
  if (day.label === 'The Octave of Easter') return own(`${weekday} within the Octave of Easter`);
  if (isHolyFamily(date)) return own(HOLY_FAMILY, 'feast');
  // A Sunday is named for itself: drop memorials, and the saint calendar's own entry for the Sunday.
  if (day.isSunday) return celebrations.filter((c) => c.type === 'feast' && !/\bSunday\b/.test(c.name));
  return celebrations;
}

export const toISODate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * @param {number} year
 * @param {number} month 1–12
 * @param {Map<string, {color: string, reason?: string}>} overrides admin colour overrides keyed YYYY-MM-DD
 */
export async function getMonthCalendar(year, month, overrides = new Map()) {
  const days = [];
  const count = new Date(year, month, 0).getDate();
  for (let d = 1; d <= count; d++) {
    const date = new Date(year, month - 1, d);
    const iso = toISODate(date);
    const override = overrides.get(iso);
    const color = await getLiturgicalColor(date, override ?? false);
    const day = getLiturgicalDay(date);
    // Plain weekdays come back from the saint calendar as a generic 'none' entry; leave those out.
    const listed = getSaintsForDate(date)
      .filter((s) => s.type && s.type !== 'none')
      .map(({ name, type, description }) => ({ name, type, description: description || '' }));
    const celebrations = applyPrecedence(day, date, listed);
    days.push({
      date: iso,
      weekday: date.getDay(),
      season: day.season,
      seasonName: day.seasonName,
      label: day.label,
      isSunday: day.isSunday,
      color: { name: color.name, hex: color.hex },
      colorReason: override?.reason || '',
      celebrations,
    });
  }
  return { month: `${year}-${String(month).padStart(2, '0')}`, days };
}
