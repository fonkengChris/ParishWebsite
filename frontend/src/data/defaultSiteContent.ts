import type { ParishConfig, SiteContent } from '../types';

/**
 * Default editorial copy for the static pages. This is the single source of
 * default copy — used for first paint, as the loading/empty-DB fallback in
 * SiteContentContext, and as the reference for the "Site Content" admin editor.
 *
 * Identity-bearing phrases use interpolation tokens ({name}, {city}, {diocese},
 * {tagline}, {patronName}, {patronDescriptor}) rather than literal parish names,
 * so these defaults render correctly for ANY parish that has only set its
 * ParishConfig. Use `fillParishTokens()` (below) when rendering these strings.
 */
/** Where "Today's readings" points when a parish hasn't set its own link (general Roman calendar). */
export const DEFAULT_READINGS_URL = 'https://universalis.com/mass.htm';

/** The parish's readings link, or the default when it is blank. */
export const readingsUrl = (content: SiteContent): string =>
  content.home.readingsUrl?.trim() || DEFAULT_READINGS_URL;

export const defaultSiteContent: SiteContent = {
  home: {
    heroHeadingLead: 'Welcome home to',
    heroHeadingEmph: '{tagline}',
    heroSubhead:
      "{name} is a family of faith in {city} — gathering to worship, to serve the sick, and to walk together through the whole of the Church's year. There's a place for you here.",
    sanctuaryEyebrow: 'Come and Pray',
    sanctuaryHeadingLead: 'The doors are open.',
    sanctuaryHeadingEmph: 'Come and stand a while.',
    sanctuaryBody:
      "Beyond the news and the schedule there is the quiet of the sanctuary — Adoration, Confession, and the daily Mass, kept faithfully in step with the Church's year.",
    formationHeading: 'Grow in your faith',
    formationSubhead:
      'Nourish your soul each day through Scripture and the teaching of the Church.',
    scriptureCard: {
      eyebrow: 'Scripture',
      title: 'Immerse yourself in the Holy Bible',
      body: 'Make a habit of reading the Scriptures daily. God speaks to us through His Word — strengthening, guiding, and consoling us in every circumstance.',
      linkUrl: 'https://catenabible.com',
      linkLabel: 'Read the Bible online',
    },
    doctrineCard: {
      eyebrow: 'Doctrine',
      title: 'Deepen your faith with the Catechism',
      body: 'The Catechism of the Catholic Church presents the faith clearly and completely. Regular reading helps you understand what the Church believes and teaches.',
      linkUrl: 'https://www.vatican.va/archive/ENG0015/_INDEX.HTM',
      linkLabel: 'Read the Catechism online',
    },
    readingsUrl: '',
    closingQuote:
      'Labour without stopping; do all the good you can while you still have the time.',
    closingAttribution: '{patronName} · {patronDescriptor}',
  },
  visit: {
    heading: 'Your first visit',
    intro:
      "Whether you are new to the area, returning to the Church after some time away, or simply curious, you are welcome at {name}. Here is what to know before you come.",
    parking: '',
    expect: [
      {
        title: 'Arrive a little early',
        body: 'Come a few minutes before Mass begins to find a seat and settle into prayer.',
      },
      {
        title: "You don't need to know the words",
        body: 'Stand, sit and kneel with those around you. The Order of the Mass has every response if you would like to follow along.',
      },
      {
        title: 'Holy Communion',
        body: 'Catholics who are prepared may receive Holy Communion. If you are not Catholic, you are welcome to stay in your place in prayer, or to come forward with your arms crossed over your chest to receive a blessing.',
      },
      {
        title: 'Children are welcome',
        body: 'Families with young children are part of the parish. Please bring them; a little noise is part of a living Church.',
      },
      {
        title: 'After Mass',
        body: 'Stay a moment to say hello, or speak to the priest or the parish office about anything you need.',
      },
    ],
    joining:
      'To register as a parishioner, ask at the parish office or get in touch. The office keeps the parish register and can help you prepare for the sacraments, arrange a blessing, or answer any question.',
  },
  safeguarding: {
    statement:
      '{name} is committed to the safety and wellbeing of every child, young person and adult at risk who takes part in the life of the parish. Every concern is taken seriously, listened to with care, and passed to the people responsible for acting on it.',
    emergency: 'If anyone is in immediate danger, contact the police or emergency services first.',
    officerName: '',
    officerPhone: '',
    officerEmail: '',
    dioceseContact: '',
    dioceseUrl: '',
    policyUrl: '',
  },
  accessibility: {
    statement:
      'We want everyone to be able to use this website, whatever device they use and whatever their needs. If something makes it hard for you to find what you need, please tell us.',
    limitations: [
      'Some older pages are still being updated to the new design and may be harder to use with a keyboard or a screen reader.',
      'Maps and the websites we link to for the Bible, the Catechism and the daily readings are run by others, and we cannot change how they work.',
    ],
    reviewed: '',
  },
  about: {
    subHero: 'Learn more about our parish community',
    historyParagraphs: [
      '{name} was established with a mission to serve the community and spread the message of faith, hope, and love. Over the years, we have grown into a vibrant community dedicated to worship, service, and fellowship.',
      'As part of {diocese}, we continue to build on the foundation laid by our founders, embracing both tradition and innovation in our ministry to serve God and our neighbors.',
    ],
    missionIntro: 'Our mission is to:',
    missionPoints: [
      'Provide a welcoming community for all who seek God',
      'Celebrate the sacraments with reverence and joy',
      'Serve those in need through acts of charity and compassion',
      'Educate and form disciples of Christ',
      'Build bridges of understanding and unity',
    ],
    pastoralTeam: [
      { role: 'Parish Priest', description: 'Leading our community in faith and service.' },
      { role: 'Associate Priests', description: 'Supporting the pastoral care of our parish.' },
      { role: 'Deacons', description: 'Assisting in liturgy and pastoral ministry.' },
      { role: 'Parish Staff', description: 'Dedicated team supporting parish operations.' },
    ],
    getInTouch:
      'For more information about our parish, please visit our contact page.',
  },
  pageIntros: {
    contact: {
      heading: 'Contact Us',
      subhead: "We'd love to hear from you",
    },
    sacraments: {
      heading: 'Milestones of grace',
      subhead: 'How to prepare, who to speak to, and what to bring for each of the sacraments at {name}.',
    },
    clergy: {
      heading: 'Clergy & staff',
      subhead: 'The priests, deacons and staff who serve {name}, in communion with the Holy Father and our bishop.',
    },
    donations: {
      heading: 'Support Our Parish',
      subhead:
        'Your generous donations help us continue our mission and serve our community. Thank you for your support!',
    },
    privacy: {
      heading: 'Privacy Policy',
      subhead: 'How we collect, use, and protect your information',
      effectiveDate: '',
    },
  },
};

/**
 * Replace parish identity tokens in an editorial string with live ParishConfig
 * values. Unknown tokens are left untouched. Safe to call on any string.
 */
export function fillParishTokens(text: string, parish: ParishConfig): string {
  if (!text) return text;
  const map: Record<string, string> = {
    name: parish.name,
    city: parish.city,
    diocese: parish.diocese,
    tagline: parish.tagline,
    patronName: parish.patron?.name ?? '',
    patronDescriptor: parish.patron?.descriptor ?? '',
  };
  // A place token with nothing to fill it drops its preposition too, so
  // "a family of faith in {city} —" reads "a family of faith —", not "in  —".
  const withoutEmptyPlaces = text.replace(/\s+(?:in|of)\s+\{(city|diocese)\}/g, (match, key) =>
    map[key]?.trim() ? match : ''
  );
  return withoutEmptyPlaces.replace(/\{(\w+)\}/g, (match, key) =>
    key in map ? map[key] : match
  );
}
