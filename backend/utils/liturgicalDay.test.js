import { getLiturgicalDay, ordinalWord } from './liturgicalDay.js';

const d = (y, m, day, hour = 0) => new Date(y, m - 1, day, hour);

describe('ordinalWord', () => {
  it.each([
    [1, 'First'],
    [3, 'Third'],
    [19, 'Nineteenth'],
    [20, 'Twentieth'],
    [24, 'Twenty-Fourth'],
    [30, 'Thirtieth'],
    [34, 'Thirty-Fourth'],
  ])('%i → %s', (n, word) => expect(ordinalWord(n)).toBe(word));
});

describe('getLiturgicalDay', () => {
  it('names a weekday in Advent and counts down to Christmas', () => {
    const day = getLiturgicalDay(d(2026, 12, 19, 22));
    expect(day).toMatchObject({
      date: '2026-12-19',
      season: 'advent',
      week: 3,
      label: 'Third Week of Advent',
      isSunday: false,
      countdown: { to: 'Christmas', date: '2026-12-25', days: 6 },
    });
  });

  it('names the Sundays of Advent', () => {
    expect(getLiturgicalDay(d(2026, 11, 29)).label).toBe('First Sunday of Advent');
    expect(getLiturgicalDay(d(2026, 12, 20)).label).toBe('Fourth Sunday of Advent');
  });

  it('covers Christmas Time across the new year', () => {
    expect(getLiturgicalDay(d(2026, 12, 25))).toMatchObject({ season: 'christmas', label: 'The Nativity of the Lord', countdown: null });
    expect(getLiturgicalDay(d(2027, 1, 1)).label).toBe('The Octave of Christmas');
    expect(getLiturgicalDay(d(2027, 1, 4)).label).toBe('Christmas Time');
    // 6 January 2027 is a Wednesday, so the Baptism of the Lord is Sunday 10 January.
    expect(getLiturgicalDay(d(2027, 1, 10)).label).toBe('The Baptism of the Lord');
    expect(getLiturgicalDay(d(2027, 1, 3)).label).toBe('Second Sunday after Christmas');
  });

  it('numbers Ordinary Time after the Baptism of the Lord', () => {
    // Baptism of the Lord 2026 is Sunday 11 January.
    expect(getLiturgicalDay(d(2026, 1, 12))).toMatchObject({ season: 'ordinary', week: 1, label: 'First Week in Ordinary Time' });
    expect(getLiturgicalDay(d(2026, 1, 18)).label).toBe('Second Sunday in Ordinary Time');
  });

  it('handles Ash Wednesday and the weeks of Lent (Easter 2026 is 5 April)', () => {
    expect(getLiturgicalDay(d(2026, 2, 18))).toMatchObject({ season: 'lent', label: 'Ash Wednesday', countdown: { to: 'Easter', days: 46 } });
    expect(getLiturgicalDay(d(2026, 2, 20)).label).toBe('After Ash Wednesday');
    expect(getLiturgicalDay(d(2026, 2, 22)).label).toBe('First Sunday of Lent');
    expect(getLiturgicalDay(d(2026, 3, 15)).label).toBe('Fourth Sunday of Lent');
  });

  it('handles Holy Week and the Triduum', () => {
    expect(getLiturgicalDay(d(2026, 3, 29))).toMatchObject({ season: 'holy-week', label: 'Palm Sunday of the Passion of the Lord' });
    expect(getLiturgicalDay(d(2026, 3, 31)).label).toBe('Holy Week');
    expect(getLiturgicalDay(d(2026, 4, 2))).toMatchObject({ season: 'triduum', label: 'Holy Thursday' });
    expect(getLiturgicalDay(d(2026, 4, 3)).label).toBe('Good Friday');
    expect(getLiturgicalDay(d(2026, 4, 4))).toMatchObject({ label: 'Holy Saturday', countdown: { days: 1 } });
  });

  it('covers Easter Time up to Pentecost', () => {
    expect(getLiturgicalDay(d(2026, 4, 5))).toMatchObject({ season: 'easter', label: 'Easter Sunday of the Resurrection of the Lord', countdown: null });
    expect(getLiturgicalDay(d(2026, 4, 8)).label).toBe('The Octave of Easter');
    expect(getLiturgicalDay(d(2026, 4, 12)).label).toBe('Second Sunday of Easter');
    expect(getLiturgicalDay(d(2026, 5, 24)).label).toBe('Pentecost Sunday');
  });

  it('counts the second part of Ordinary Time back from Advent', () => {
    // Pentecost 2026 is 24 May; the Monday after begins the Eighth Week in Ordinary Time.
    expect(getLiturgicalDay(d(2026, 5, 25))).toMatchObject({ season: 'ordinary', week: 8, label: 'Eighth Week in Ordinary Time' });
    // Christ the King, the Sunday before Advent, is the Thirty-Fourth Sunday.
    expect(getLiturgicalDay(d(2026, 11, 22)).label).toBe('Thirty-Fourth Sunday in Ordinary Time');
    expect(getLiturgicalDay(d(2026, 11, 28)).week).toBe(34);
  });
});
