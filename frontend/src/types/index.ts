export interface Announcement {
  _id: string;
  title: string;
  content: string;
  date: string;
  image?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Event {
  _id: string;
  title: string;
  description: string;
  startDate: string;
  endDate?: string;
  location?: string;
  image?: string;
  // A special liturgical service (Christmas Eve, Holy Week…), shown in the Home season band.
  isSeasonalService?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MissionStation {
  _id: string;
  name: string;
  location?: string;
  description?: string;
  // The parish church itself; its schedule is the one the Home page shows.
  isParishChurch?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MassSchedule {
  _id: string;
  missionStation: MissionStation | string;
  dayOfWeek: string;
  time: string;
  type: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MeetingSchedule {
  day?: string;
  time?: string;
  location?: string;
}

export interface Apostolate {
  _id: string;
  name: string;
  description: string;
  meetingSchedules?: MeetingSchedule[];
  photo?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Sacrament {
  _id: string;
  name: string;
  description?: string;
  availability?: string;
  procedure?: string;
  order?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ParishService {
  _id: string;
  name: string;
  description?: string;
  details?: string;
  order?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryItem {
  _id: string;
  title: string;
  imageUrl: string;
  eventId?: string;
  category?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type PrayerCategory = 'morning' | 'evening' | 'devotions' | 'marian' | 'general' | 'special' | 'saint' | 'other';

export interface Prayer {
  _id: string;
  title: string;
  content: string;
  category?: PrayerCategory;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Sermon {
  _id: string;
  title: string;
  content: string;
  preacher?: string;
  date: string;
  reading?: string;
  audioUrl?: string;
  videoUrl?: string;
  image?: string;
  type?: 'sermon' | 'catechisis';
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  username?: string; // Optional for parishioner role
  email?: string; // Optional for admin/editor roles
  role: 'admin' | 'editor' | 'priest' | 'parish-priest' | 'parishioner';
  permissions?: string[]; // Areas granted on top of the role (see utils/permissions.ts)
  revokedPermissions?: string[]; // Areas the role gives that were taken away
}

export interface AuthResponse {
  accessToken?: string; // New refresh token pattern
  token?: string; // Legacy support
  user: User;
}

export interface Parishioner {
  _id: string;
  user?: {
    _id: string;
    email: string;
    role: string;
  } | string;
  firstName: string;
  lastName: string;
  email?: string; // Contact email kept on the record (account holders also have user.email)
  phone?: string;
  dateOfBirth?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  missionStation?: MissionStation | string;
  familyMembers?: Array<{
    name: string;
    relationship: string;
    dateOfBirth?: string;
  }>;
  sacraments?: {
    baptism?: { date?: string; location?: string };
    firstCommunion?: { date?: string; location?: string };
    confirmation?: { date?: string; location?: string };
    marriage?: { date?: string; location?: string };
  };
  apostolates?: (Apostolate | string)[];
  notes?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Saint {
  name: string;
  type: 'saint' | 'feast' | 'memorial' | 'optional' | 'ordinary' | 'none';
  description: string;
}

export interface SaintDay {
  date: string;
  timestamp: string;
  saints: Saint[];
}

export interface SaintsResponse {
  today: SaintDay;
  upcoming: SaintDay[];
  count: number;
}

export interface Donation {
  _id: string;
  donor: {
    name: string;
    email: string;
    phone?: string;
  };
  amount: number;
  currency: string;
  purpose: 'general' | 'charity' | 'mass' | 'other';
  purposeDescription?: string;
  paymentMethod: 'paypal' | 'mtn-mobile-money';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  paymentId?: string;
  paymentDetails?: any;
  notes?: string;
  isAnonymous?: boolean;
  receiptSent?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatSource {
  type: 'mass-schedule' | 'event' | 'prayer' | 'sermon' | 'announcement';
  id?: string;
  url?: string;
  label?: string;
}

export interface ChatRequest {
  message: string;
  conversationId?: string;
  history?: ChatMessage[];
}

export interface ChatResponse {
  reply: string;
  sources?: ChatSource[];
  conversationId?: string;
}

// Parish identity/branding — the singleton fetched from /api/parish-config.
export interface ParishConfig {
  name: string;
  diocese: string;
  dioceseUrl: string;
  city: string;
  region: string;
  country: string;
  coordinates: { lat: number; lng: number };
  neighbourhood: string;
  contact: {
    phone: string;
    email: string;
    address: string;
    officeHours: string[];
  };
  social: {
    facebook?: string;
    youtube?: string;
    instagram?: string;
    whatsapp?: string;
    twitter?: string;
  };
  tagline: string;
  patron: { name: string; descriptor: string };
  leadership?: { pope: ChurchLeader; bishops: ChurchLeader[] };
  assets: { logoUrl: string; faviconUrl: string; heroUrl: string };
  currency: string;
  // Visitors may create their own parishioner accounts at /register. Off unless the parish opts in.
  allowSelfRegistration?: boolean;
}

// A single church leader (Holy Father or a diocesan bishop) shown on the Home
// page. Lives on ParishConfig.leadership so it is configurable per parish.
export interface ChurchLeader {
  name: string;
  title: string;
  image: string;
}

// Editorial copy for the static pages — the singleton from /api/site-content.
export interface SiteContentCard {
  eyebrow: string;
  title: string;
  body: string;
  linkUrl: string;
  linkLabel: string;
}

export interface SiteContentIntro {
  heading: string;
  subhead: string;
}

export interface SiteContent {
  home: {
    heroHeadingLead: string;
    heroHeadingEmph: string;
    heroSubhead: string;
    sanctuaryEyebrow: string;
    sanctuaryHeadingLead: string;
    sanctuaryHeadingEmph: string;
    sanctuaryBody: string;
    formationHeading: string;
    formationSubhead: string;
    scriptureCard: SiteContentCard;
    doctrineCard: SiteContentCard;
    // "Today's readings" link; blank falls back to DEFAULT_READINGS_URL.
    readingsUrl: string;
    closingQuote: string;
    closingAttribution: string;
  };
  // The "I'm new" page (/visit).
  visit: {
    heading: string;
    intro: string;
    /** Where to park / how to get in; blank hides it. */
    parking: string;
    expect: Array<{ title: string; body: string }>;
    joining: string;
  };
  // /safeguarding — the parish's own contacts; blank ones are hidden.
  safeguarding: {
    statement: string;
    /** What to do if someone is in immediate danger (the local emergency number, if wanted). */
    emergency: string;
    officerName: string;
    officerPhone: string;
    officerEmail: string;
    /** Free text: the diocesan safeguarding office and how to reach it. */
    dioceseContact: string;
    dioceseUrl: string;
    /** Link to the safeguarding policy document. */
    policyUrl: string;
  };
  // /accessibility
  accessibility: {
    statement: string;
    limitations: string[];
    /** When the statement was last reviewed, as the parish wants it shown. */
    reviewed: string;
  };
  about: {
    subHero: string;
    historyParagraphs: string[];
    missionIntro: string;
    missionPoints: string[];
    pastoralTeam: Array<{ role: string; description: string; name?: string; image?: string }>;
    getInTouch: string;
  };
  pageIntros: {
    contact: SiteContentIntro;
    donations: SiteContentIntro;
    clergy: SiteContentIntro;
    sacraments: SiteContentIntro;
    privacy: { heading: string; subhead: string; effectiveDate: string };
  };
}

// The season and week of the Church's year — GET /api/liturgical-day.
export type LiturgicalSeason = 'advent' | 'christmas' | 'lent' | 'holy-week' | 'triduum' | 'easter' | 'ordinary';

export interface LiturgicalDay {
  date: string; // YYYY-MM-DD
  season: LiturgicalSeason;
  seasonName: string; // "Advent", "Ordinary Time", …
  week: number | null;
  label: string; // "Third Week of Advent", "Second Sunday of Lent", "Good Friday", …
  isSunday: boolean;
  countdown: { to: 'Christmas' | 'Easter'; date: string; days: number } | null;
}

// One month of the Church's calendar — GET /api/liturgical-calendar?month=YYYY-MM.
export interface LiturgicalCalendarDay {
  date: string; // YYYY-MM-DD
  weekday: number; // 0 = Sunday
  season: LiturgicalSeason;
  seasonName: string;
  label: string; // "Third Week of Advent", "Second Sunday of Lent", …
  isSunday: boolean;
  color: { name: string; hex: string };
  /** Why an admin changed the colour for this day, if they did. */
  colorReason: string;
  celebrations: Array<{ name: string; type: string; description: string }>;
}

export interface LiturgicalCalendarMonth {
  month: string; // YYYY-MM
  days: LiturgicalCalendarDay[];
}

// Site search — GET /api/search?q=…
export type SearchResultType =
  | 'announcement' | 'event' | 'sermon' | 'prayer' | 'sacrament' | 'service' | 'apostolate' | 'station';

export interface SearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  snippet: string;
  date: string | null;
  /** Sermons only: 'sermon' or 'catechisis'. */
  kind?: string;
  score: number;
}
