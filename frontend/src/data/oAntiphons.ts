/**
 * The "O Antiphons", sung at Vespers from 17 to 23 December, one each evening,
 * as the Church counts down to Christmas. The same for every parish, so this is
 * fixed liturgical text rather than parish content.
 */
export interface OAntiphon {
  title: string;
  text: string;
}

const O_ANTIPHONS: Record<number, OAntiphon> = {
  17: { title: 'O Wisdom', text: 'Come, and teach us the way of prudence.' },
  18: { title: 'O Adonai', text: 'Come, and with an outstretched arm redeem us.' },
  19: { title: 'O Root of Jesse', text: 'Come to save us, and delay no longer.' },
  20: { title: 'O Key of David', text: 'Come, and lead the prisoners out of darkness.' },
  21: { title: 'O Dayspring', text: 'Come, and shine on those who dwell in darkness and the shadow of death.' },
  22: { title: 'O King of the Nations', text: 'Come, and save the people you formed from the dust.' },
  23: { title: 'O Emmanuel', text: 'Come, and save us, O Lord our God.' },
};

/** Today's O Antiphon (17–23 December), or null on any other day. */
export function oAntiphonFor(date = new Date()): OAntiphon | null {
  return date.getMonth() === 11 ? O_ANTIPHONS[date.getDate()] ?? null : null;
}
