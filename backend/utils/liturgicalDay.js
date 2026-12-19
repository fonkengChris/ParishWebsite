/**
 * Liturgical day — which season and week of the Church's year a date falls in
 * ("Third Week of Advent", "Second Sunday of Lent", "Twenty-Fourth Week in
 * Ordinary Time"), plus a countdown to Christmas (in Advent) or Easter (in
 * Lent and Holy Week).
 *
 * All arithmetic is on calendar days (local date parts), so time of day and
 * daylight-saving shifts never move a date into the wrong week.
 */
import { calculateEaster, getAdventSunday } from './liturgicalCalendar.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const ORDINALS = [
  '', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth',
  'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth',
  'Seventeenth', 'Eighteenth', 'Nineteenth',
];
const TENS = ['', '', 'Twenty', 'Thirty'];
const TENS_ORDINAL = ['', '', 'Twentieth', 'Thirtieth'];

/** 1 → "First", 24 → "Twenty-Fourth", 34 → "Thirty-Fourth". */
export function ordinalWord(n) {
  if (n < 20) return ORDINALS[n];
  const tens = Math.floor(n / 10);
  const unit = n % 10;
  return unit === 0 ? TENS_ORDINAL[tens] : `${TENS[tens]}-${ORDINALS[unit]}`;
}

/** Whole calendar days since the epoch for a date's local Y/M/D. */
const dayNumber = (date) => Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const toISODate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Baptism of the Lord: the Sunday after 6 January (matches isChristmasSeason). */
function baptismOfTheLord(year) {
  const epiphany = new Date(year, 0, 6);
  const dow = epiphany.getDay();
  return addDays(epiphany, dow === 0 ? 7 : 7 - dow);
}

const weekLabel = (n, seasonPhrase, isSunday) =>
  isSunday ? `${ordinalWord(n)} Sunday ${seasonPhrase}` : `${ordinalWord(n)} Week ${seasonPhrase}`;

/**
 * Work out the season, a human label for the day, and an optional countdown.
 *
 * @param {Date} date
 * @returns {{
 *   date: string,
 *   season: 'advent'|'christmas'|'lent'|'holy-week'|'triduum'|'easter'|'ordinary',
 *   seasonName: string,
 *   week: number|null,
 *   label: string,
 *   isSunday: boolean,
 *   countdown: null | { to: 'Christmas'|'Easter', date: string, days: number }
 * }}
 */
export function getLiturgicalDay(date = new Date()) {
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const t = dayNumber(today);
  const year = today.getFullYear();
  const isSunday = today.getDay() === 0;

  const easter = calculateEaster(year);
  const e = dayNumber(easter);
  const ashWednesday = e - 46;
  const firstSundayOfLent = e - 42;
  const palmSunday = e - 7;
  const holyThursday = e - 3;
  const pentecost = e + 49;

  const advent1 = getAdventSunday(year, 1);
  const a = dayNumber(advent1);
  const christmas = dayNumber(new Date(year, 11, 25));
  const baptism = dayNumber(baptismOfTheLord(year));

  const result = (season, seasonName, week, label, countdown = null) => ({
    date: toISODate(today),
    season,
    seasonName,
    week,
    label,
    isSunday,
    countdown,
  });
  const countdownTo = (to, targetDay, targetDate) => ({ to, date: toISODate(targetDate), days: targetDay - t });

  // Advent: First Sunday of Advent up to Christmas Eve.
  if (t >= a && t < christmas) {
    const week = Math.floor((t - a) / 7) + 1;
    return result('advent', 'Advent', week, weekLabel(week, 'of Advent', isSunday),
      countdownTo('Christmas', christmas, new Date(year, 11, 25)));
  }

  // Christmas Time: 25 December to the Baptism of the Lord (inclusive), across the new year.
  if (t >= christmas || t <= baptism) {
    const sinceChristmas = t >= christmas ? t - christmas : t - dayNumber(new Date(year - 1, 11, 25));
    let label = 'Christmas Time';
    if (sinceChristmas === 0) label = 'The Nativity of the Lord';
    else if (sinceChristmas <= 7) label = 'The Octave of Christmas';
    else if (t === baptism) label = 'The Baptism of the Lord';
    else if (isSunday) label = 'Second Sunday after Christmas';
    return result('christmas', 'Christmas', null, label);
  }

  // Lent: Ash Wednesday to the Saturday before Palm Sunday.
  if (t >= ashWednesday && t < palmSunday) {
    const toEaster = countdownTo('Easter', e, easter);
    if (t < firstSundayOfLent) {
      const label = t === ashWednesday ? 'Ash Wednesday' : 'After Ash Wednesday';
      return result('lent', 'Lent', null, label, toEaster);
    }
    const week = Math.floor((t - firstSundayOfLent) / 7) + 1;
    return result('lent', 'Lent', week, weekLabel(week, 'of Lent', isSunday), toEaster);
  }

  // Holy Week up to the Triduum, then the Triduum itself (Holy Thursday evening to Easter).
  if (t >= palmSunday && t < holyThursday) {
    const label = t === palmSunday ? 'Palm Sunday of the Passion of the Lord' : 'Holy Week';
    return result('holy-week', 'Holy Week', null, label, countdownTo('Easter', e, easter));
  }
  if (t >= holyThursday && t < e) {
    const names = ['Holy Thursday', 'Good Friday', 'Holy Saturday'];
    return result('triduum', 'The Paschal Triduum', null, names[t - holyThursday], countdownTo('Easter', e, easter));
  }

  // Easter Time: Easter Sunday to Pentecost.
  if (t >= e && t <= pentecost) {
    if (t === e) return result('easter', 'Easter', 1, 'Easter Sunday of the Resurrection of the Lord');
    if (t === pentecost) return result('easter', 'Easter', 7, 'Pentecost Sunday');
    if (t - e < 7) return result('easter', 'Easter', 1, 'The Octave of Easter');
    const week = Math.floor((t - e) / 7) + 1;
    return result('easter', 'Easter', week, weekLabel(week, 'of Easter', isSunday));
  }

  // Ordinary Time, part one: after the Baptism of the Lord until Ash Wednesday.
  if (t > baptism && t < ashWednesday) {
    const week = Math.floor((t - baptism) / 7) + 1;
    return result('ordinary', 'Ordinary Time', week, weekLabel(week, 'in Ordinary Time', isSunday));
  }

  // Ordinary Time, part two: after Pentecost, counted back from the 34th week before Advent.
  const week = 34 - Math.floor((a - t - 1) / 7);
  return result('ordinary', 'Ordinary Time', week, weekLabel(week, 'in Ordinary Time', isSunday));
}
