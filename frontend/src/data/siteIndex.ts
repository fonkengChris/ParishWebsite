/**
 * The site's fixed pages, for search. Content (events, sermons…) comes from the API;
 * these entries let "parking", "donate" or "bishop" find the page that answers it.
 * Keep in step with the routes in App.tsx and the menus in data/navigation.ts.
 */
export interface SitePage {
  path: string;
  title: string;
  description: string;
  keywords: string[];
}

export const SITE_PAGES: SitePage[] = [
  { path: '/mass-schedule', title: 'Mass schedule', description: 'Mass, Confession and Adoration times at the parish church and the mission stations.', keywords: ['mass', 'times', 'sunday', 'weekday', 'vigil', 'schedule', 'mission', 'stations', 'outstation'] },
  { path: '/confession', title: 'Confession', description: 'When and how to go to Confession.', keywords: ['confession', 'reconciliation', 'penance', 'sins', 'examination of conscience'] },
  { path: '/benediction', title: 'Benediction & Adoration', description: 'Eucharistic Adoration and Benediction.', keywords: ['adoration', 'benediction', 'blessed sacrament', 'eucharist', 'holy hour'] },
  { path: '/order-of-the-mass', title: 'Order of the Mass', description: 'Every prayer and response of the Mass, to follow along.', keywords: ['order', 'mass', 'responses', 'liturgy', 'missal', 'words'] },
  { path: '/prayers', title: 'Prayers', description: 'Prayers of the Church for every day and season.', keywords: ['prayer', 'prayers', 'rosary', 'novena', 'morning', 'evening', 'devotion'] },
  { path: '/sermons', title: 'Sermons & catechesis', description: 'Homilies and teaching from the parish.', keywords: ['sermon', 'homily', 'homilies', 'catechesis', 'teaching', 'audio', 'video'] },
  { path: '/calendar', title: 'Liturgical calendar', description: 'Feasts, seasons and the colours of the liturgy, month by month.', keywords: ['calendar', 'feast', 'feasts', 'saints', 'season', 'advent', 'lent', 'easter', 'christmas', 'colour', 'color'] },
  { path: '/sacraments', title: 'The sacraments', description: 'How to prepare, who to speak to, and what to bring.', keywords: ['sacrament', 'sacraments', 'baptism', 'communion', 'confirmation', 'marriage', 'wedding', 'anointing', 'orders'] },
  { path: '/parish-services', title: 'Formation & community', description: 'Youth formation, catechesis, small Christian communities and outreach.', keywords: ['formation', 'catechism', 'catechesis', 'rcia', 'youth', 'classes', 'community', 'outreach', 'becoming catholic'] },
  { path: '/announcements', title: 'Announcements', description: 'Notices from the parish.', keywords: ['announcements', 'notices', 'news', 'bulletin'] },
  { path: '/events', title: 'Events', description: 'What’s on in the parish.', keywords: ['events', 'calendar', 'retreat', 'activities', 'what’s on'] },
  { path: '/parish-life', title: 'Apostolates', description: 'Groups and apostolates to pray, serve and grow with.', keywords: ['apostolates', 'groups', 'ministries', 'societies', 'volunteer', 'join'] },
  { path: '/about-us#gallery', title: 'Gallery', description: 'Photos of parish life.', keywords: ['gallery', 'photos', 'pictures', 'images'] },
  { path: '/visit', title: 'Plan your visit', description: 'Your first visit: when to come, finding us, and what to expect at Mass.', keywords: ['new', 'visit', 'first', 'visitor', 'parking', 'directions', 'map', 'welcome', 'register', 'join'] },
  { path: '/about-us', title: 'Our parish', description: 'The history and mission of the parish.', keywords: ['about', 'history', 'mission', 'parish'] },
  { path: '/clergy', title: 'Clergy & staff', description: 'The priests, deacons and staff who serve the parish, with the Pope and our bishop.', keywords: ['clergy', 'priest', 'priests', 'father', 'deacon', 'staff', 'bishop', 'pope', 'team'] },
  { path: '/contact', title: 'Contact us', description: 'Phone, email, office hours and how to find us.', keywords: ['contact', 'phone', 'email', 'office', 'hours', 'address', 'call'] },
  { path: '/donations', title: 'Give online', description: 'Support the parish and its mission.', keywords: ['give', 'donate', 'donation', 'offering', 'tithe', 'collection', 'support', 'pay'] },
  { path: '/safeguarding', title: 'Safeguarding', description: 'How to raise a concern about the safety of a child or adult at risk.', keywords: ['safeguarding', 'safety', 'abuse', 'concern', 'report', 'child protection'] },
  { path: '/accessibility', title: 'Accessibility', description: 'How this website works for everyone, and how to get help.', keywords: ['accessibility', 'screen reader', 'keyboard', 'disability'] },
  { path: '/privacy-policy', title: 'Privacy', description: 'How the parish uses and protects your information.', keywords: ['privacy', 'data', 'cookies', 'personal information'] },
];

/** Pages whose title, keywords or description contain every word; title matches first. */
export function searchPages(q: string): SitePage[] {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  if (!words.length) return [];
  return SITE_PAGES.map((p) => {
    const title = p.title.toLowerCase();
    const hay = `${title} ${p.keywords.join(' ')} ${p.description.toLowerCase()}`;
    if (!words.every((w) => hay.includes(w))) return null;
    const rank = words.every((w) => title.includes(w)) ? 3 : words.some((w) => title.includes(w) || p.keywords.includes(w)) ? 2 : 1;
    return { p, rank };
  })
    .filter((x): x is { p: SitePage; rank: number } => x !== null)
    .sort((a, b) => b.rank - a.rank)
    .map((x) => x.p);
}
