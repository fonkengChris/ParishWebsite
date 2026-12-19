import { setSaintCalendarFunction } from './liturgicalCalendar.js';
import { getSaintsForDate } from './saintCalendar.js';
import { getMonthCalendar } from './liturgicalMonth.js';

// Wired the way routes/liturgicalColor.js wires it; no DB override model, so no MongoDB needed.
setSaintCalendarFunction(getSaintsForDate);

describe('getMonthCalendar', () => {
  it('lists every day of the month with its season, colour and celebrations', async () => {
    const { month, days } = await getMonthCalendar(2026, 12);
    expect(month).toBe('2026-12');
    expect(days).toHaveLength(31);
    const byDate = Object.fromEntries(days.map((d) => [d.date, d]));

    expect(byDate['2026-12-01']).toMatchObject({ season: 'advent', color: { name: 'purple' } });
    expect(byDate['2026-12-13']).toMatchObject({ isSunday: true, label: 'Third Sunday of Advent', color: { name: 'rose' } });
    expect(byDate['2026-12-25']).toMatchObject({ season: 'christmas', color: { name: 'white' } });
    expect(byDate['2026-12-26'].color.name).toBe('red');
    expect(byDate['2026-12-26'].celebrations[0].name).toMatch(/Stephen/);
    expect(byDate['2026-12-19'].weekday).toBe(6);
  });

  it('applies an admin colour override for that day only', async () => {
    const overrides = new Map([['2026-07-15', { color: 'white', reason: 'Parish feast' }]]);
    const { days } = await getMonthCalendar(2026, 7, overrides);
    const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
    expect(byDate['2026-07-15']).toMatchObject({ color: { name: 'white' }, colorReason: 'Parish feast' });
    expect(byDate['2026-07-16'].colorReason).toBe('');
  });

  it('handles February in a leap year', async () => {
    expect((await getMonthCalendar(2028, 2)).days).toHaveLength(29);
  });

  it('names Holy Week and the Triduum for themselves, not the saints listed on those dates', async () => {
    // Easter 2026 is 5 April: 2 April is Holy Thursday (St Francis of Paola is listed that date).
    const { days } = await getMonthCalendar(2026, 4);
    const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
    expect(byDate['2026-04-02'].celebrations).toEqual([{ name: 'Holy Thursday', type: 'day', description: '' }]);
    expect(byDate['2026-04-03'].celebrations[0].name).toBe('Good Friday');
    expect(byDate['2026-04-04'].celebrations[0].name).toBe('Holy Saturday');
    expect(byDate['2026-04-05'].celebrations[0].name).toBe('Easter Sunday of the Resurrection of the Lord');
    expect(byDate['2026-04-08'].celebrations[0].name).toBe('Wednesday within the Octave of Easter');
    const march = Object.fromEntries((await getMonthCalendar(2026, 3)).days.map((d) => [d.date, d]));
    expect(march['2026-03-30'].celebrations[0].name).toBe('Monday of Holy Week');
  });

  it('lets a Sunday outrank memorials and optional memorials', async () => {
    const { days } = await getMonthCalendar(2026, 4);
    for (const d of days.filter((x) => x.isSunday)) {
      expect(d.celebrations.some((c) => c.type === 'memorial' || c.type === 'optional')).toBe(false);
    }
  });

  it('keeps the Holy Family on the Sunday after Christmas, or 30 December', async () => {
    const dec2026 = Object.fromEntries((await getMonthCalendar(2026, 12)).days.map((d) => [d.date, d]));
    expect(dec2026['2026-12-27'].celebrations[0].name).toBe('The Holy Family of Jesus, Mary and Joseph');
    expect(dec2026['2026-12-25'].celebrations[0]).toMatchObject({ name: 'The Nativity of the Lord', type: 'solemnity' });
    expect(dec2026['2026-12-20'].celebrations).toEqual([]); // the Sunday is named by its label
    // Christmas 2022 was a Sunday, so the Holy Family was Friday 30 December.
    const dec2022 = Object.fromEntries((await getMonthCalendar(2022, 12)).days.map((d) => [d.date, d]));
    expect(dec2022['2022-12-30'].celebrations[0].name).toBe('The Holy Family of Jesus, Mary and Joseph');
  });
});

