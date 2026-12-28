# CLAUDE.md

Guidance for working in this repository.

## Project

**My Parish** — a multi-parish (SaaS-style) website for Catholic parishes. One codebase;
each parish deploys it on its own domain with its own config. Never hard-code a particular
parish's identity in shared code.

- **App vs parish name.** "My Parish" is the product name: app metadata (web manifest,
  `application-name`, `apple-mobile-web-app-title`, the home-screen label) and every fallback
  when a parish name is unset. The parish's own name is what visitors see on the site.
- **Where a parish's identity comes from.**
  - Backend env `PARISH_*` (`PARISH_NAME`, `PARISH_DIOCESE`, `PARISH_CITY`, `PARISH_COORDINATES`,
    `PARISH_PATRON_NAME`, …) → `scripts/seedParishConfig.js` upserts the `ParishConfig`
    singleton → served by `routes/parishConfig.js` (env fallback if no DB doc).
  - Frontend `ParishContext` (`useParish()`) fetches it at runtime. Use `parish.*`, not literals.
  - Frontend build env `VITE_PARISH_NAME` (keep equal to `PARISH_NAME`): `vite.config.ts`
    writes it into `index.html` (`<title>`, `og:title`) and it's the first-paint name in
    `src/data/defaultParishConfig.ts`. Otherwise defaults are neutral: generic titles for
    what visitors see ("The Diocese", "The Diocesan Bishop", "Our Patron Saint") and blank
    for facts that mustn't be invented (contacts, hours, coordinates). `ParishContext` skips
    empty API values, so any field a parish leaves empty falls back to these titles.
- Example instances: `backend/.env.default` (St. John of God, Limbe, Buea Diocese) and
  `backend/.env.mulang` (St. Edmund of Abingdon, Mulang, Archdiocese of Bamenda). Mockups and
  seed demo data (`design-mockups/`, `scripts/seedDemoData.js`) use St. John of God.

## Stack & layout

- **frontend/** — React 18 + TypeScript + Vite + Tailwind CSS 3, React Router 6, Leaflet (maps).
  - `src/pages/` route pages (public + `admin/`), `src/components/` shared UI,
    `src/contexts/` (ThemeContext), `src/services/api.ts` (axios client + typed API modules),
    `src/types/index.ts`, `src/data/` static content.
- **backend/** — Node + Express (ESM) + MongoDB/Mongoose, JWT auth, Pino logging, node-cron,
  nodemailer/Twilio (notifications), PayPal (donations). `routes/`, `models/`, `services/`,
  `middleware/`, `scripts/` (seeders/admin), `server.js` entry.

## Commands

```bash
# frontend (dev server prefers port 3000, falls back to 3001)
cd frontend && npm run dev        # vite dev
cd frontend && npm run build      # tsc && vite build
cd frontend && npm run lint       # eslint (max-warnings 0)

# backend
cd backend && npm run dev         # node --watch server.js
cd backend && npm test            # jest
cd backend && npm run create-admin
```

## Key concept: the liturgical color system

The whole site recolors itself by the Church's liturgical calendar. This is the product's
signature feature — treat it as first-class.

- `contexts/ThemeContext.tsx` fetches the current liturgical colour (`liturgicalColorAPI`,
  backed by `routes/liturgicalColor.js` + `LiturgicalColorOverride` model) and writes the
  scale to CSS variables `--color-primary-50..900` on `:root`. Admins can override dates.
- Tailwind maps `primary.*` → those variables (`tailwind.config.js`), so any
  `bg-primary-600`, `text-primary-700`, etc. follows the season automatically.
- Colours: green (Ordinary), violet/purple (Advent/Lent), white & gold (feasts/solemnities),
  red (martyrs/Passion/Pentecost), rose (Gaudete/Laetare).
- **White & gold days** ("dark chrome, white light", chosen 2026-12-28): white can't be an
  accent on ivory, so `useTheme().festive` ('white' | 'gold' | null) darkens the header
  (Navbar, both today strips), the Home hero and every `PageHeader` into `.festive-band`
  (stone + `--season-glow`), and turns the Home `SeasonBand` light. Their scales
  (`backend/utils/liturgicalCalendar.js`) are ink/dark-gold on the page, with 300/400 as the
  light used on dark grounds (white's 400 is near-white, gold's is gold). Dark bands glow with
  `--season-glow` (season colour, or warm white / gold), not `primary-600`. The cached day is
  keyed `liturgicalColor.v2`: bump it when the scales change.
- `LiturgicalColorResponse` has no `season` field. For the season, its week ("Third Week of
  Advent") and the countdown to Christmas/Easter use `GET /api/liturgical-day`
  (`utils/liturgicalDay.js`, `liturgicalDayAPI`); `?date=YYYY-MM-DD` for any other day.
- A whole month: `GET /api/liturgical-calendar?month=YYYY-MM` (`utils/liturgicalMonth.js`) —
  each day's season, colour (one DB query for the month's overrides; `getLiturgicalColor(date,
  false)` skips the per-day lookup) and celebrations after `applyPrecedence()` (Triduum, Holy
  Week, Easter octave, Holy Family, Sundays over memorials). Shown at `/calendar`.

## Schedules shown on the public pages

Read `MassSchedule` through `frontend/src/utils/schedule.ts`, never type times into a page.
Times may be 24-hour ("17:00", the admin form) or "5:00 PM" (older/seeded data); the helpers
accept both. The Home page shows only the parish church's schedule: the `MissionStation` with
`isParishChurch` (the routes keep it to one), else the first station created
(`pickParishChurch`). Events with `isSeasonalService` are the special liturgies (Christmas Eve,
Holy Week) for the season band. The "Today's readings" link is `SiteContent.home.readingsUrl`,
blank → Universalis (`readingsUrl()` in `data/defaultSiteContent.ts`).

## Design system — "Communion × Sanctuary" (added 2026-08-05)

Warm, reverent identity chosen over 3 alternatives. Standalone mockups kept in
`design-mockups/` (`4-communion-sanctuary.html` is the chosen one; `index.html` compares all).

**Tokens** (Tailwind + CSS vars in `frontend/src/index.css`):
- Palette: `ivory #fbf7f0`, `ivory-2 #f4ecdf`, `ink #2a241c`, `ink-soft #6a6153`,
  `gold #c29a4e`, `line #e7ddca`, `stone #141210` (the one dark section). Available as
  Tailwind classes (`bg-ivory`, `text-ink`, `border-line`, `bg-stone`, …).
- Fonts: `font-serif` = **Fraunces**, `font-display` = **Playfair Display**,
  `font-sans` = **Inter** (loaded in `index.html`).
- Body is ivory/ink globally; the default `--color-primary-*` fallback is muted liturgical
  green (was sky-blue).
- Signature components in `index.css`: `.arch-frame` (rounded-arch photo frame),
  `.sanctuary-band` (+ `.s-bg`, `.s-arch`, `.s-inner` — the dark "Come and Pray" band with an
  arch-of-light glow), `.lit-soft-panel`. All recolor with the season via `--color-primary-*`.

**Logo** (concept 1f "Window & Chalice", chosen 2026-11-22 from `MyParishLogoConcepts.html`):
`components/Logo.tsx` → `<LogoMark size tone variant />`. Window takes `--color-primary-600`
(white/gold seasons fall back to ink, or stone-ivory with `tone="dark"`); chalice is a mask
cut-out. Full drawing ≥48px, compact below. Static copies: `public/favicon.svg` (compact),
`public/logo-mark.svg` (full, ink), `apple-touch-icon.png`, `icon-192/512.png`,
`maskable-192/512.png` (mark at 56% for Android's safe zone). Keep the geometry in these
files in sync.

**PWA**: `vite-plugin-pwa` in `vite.config.ts` generates the manifest (name "My Parish", the
icons above) and a Workbox service worker (`registerType: 'autoUpdate'`) that precaches the
app shell only. `/api` is never cached, so parish data stays live.

**Conventions**
- No emoji as iconography (removed from Navbar/Footer/Home). Use type, marks (✝), or SVG.
- Arch motif = the recurring architectural signifier. Serif (Fraunces) for display headings,
  Playfair for the Sanctuary band, Inter for body/labels. Eyebrow labels: uppercase, tracked,
  `text-primary-700`/`gold`, bold.
- Quality floor: responsive to mobile, visible keyboard focus, `prefers-reduced-motion`.

**Migration status**
- Done: `components/Navbar.tsx`, `components/Footer.tsx`, `pages/Home.tsx`
  (Navbar/Footer are in `components/Layout.tsx`, so all pages get the new chrome).
- **Menus** come from `buildNavGroups()` in `data/navigation.ts` (Worship / Sacraments /
  Parish Life / About). Add a page to the menus there, and only once the page exists. The
  Sacraments group lists the parish's own sacraments, linking to `/sacraments/<slug>`
  (`slugify`). `useHashScroll` (in Layout) scrolls to any `#id` once the content loads, and
  otherwise starts each new page at the top (Back/Forward keep their position).
- **Below `lg`** the menu is the full-screen dialog `components/SiteMenu.tsx` (focus trap,
  Escape, scroll lock), opened by the tablet header's Menu button or the phone tab bar
  (`components/TabBar.tsx`, phones only). Layout pads pages by the bar's height
  (`pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0`); anything fixed to the bottom on
  phones (the chat bubble) must sit above it. `index.html` sets `viewport-fit=cover`.
- **Footer** columns are the same `buildNavGroups()` menus (hidden on phones, which have the
  menu); contact, hours, directions (`utils/directions.ts`) and social icons come from
  `ParishConfig` and are omitted when blank. It carries the "In communion with…" line
  (`getLeaders()`) and keeps the "SL" staff sign-in.
- **Home** (top half, Hybrid layout): hero with the liturgical-day pill and a "Today" card
  (O Antiphon 17–23 Dec from `data/oAntiphons.ts`, else saint of the day), then
  `components/home/SeasonBand` (countdown + seasonal-service Events in Advent/Lent, the season
  at Christmas/Easter, Sunday's Masses in Ordinary Time), `QuickTiles` and `WeekSchedule`.
  Bottom half: `HappeningSoon` (events + notices), `ChurchYear` (next 5 feasts/memorials with
  colour dots + "Pray & learn": readings, Bible, Catechism, Prayers), the Sanctuary band
  (times from the schedule), then a thin patron-quote band. The Pope & Bishop are named in
  the footer, not on Home.
  No parish photos ship with the app: the hero shows `ParishConfig.assets.heroUrl`, else an
  empty arched frame, and the Sanctuary band is plain stone with the season glow.
- **`/visit`** ("I'm new", `pages/Visit.tsx`): when to come (schedule), finding us (address,
  directions, map only when coordinates are set, optional parking note), what to expect at
  Mass, joining the parish. Its words are `SiteContent.visit` (Admin → Site Content → I'm new
  page); the Home "I'm new" tile and "New here?" button and About → Plan your visit link here.
- **`/clergy`** (`pages/Clergy.tsx`): the Pope and bishop(s) from `ParishConfig.leadership`
  (`getLeaders()`), then `SiteContent.about.pastoralTeam`, then a "Need a priest?" panel. Intro
  is `pageIntros.clergy`. About shows only a teaser linking here.
- **Sacraments**: `/sacraments` (landing, intro `pageIntros.sacraments`) and
  `/sacraments/:slug` (`SacramentDetail`: availability, one prep step per line of `procedure`,
  who to speak to; Reconciliation adds the schedule's Confession times, Anointing an urgent
  call note). `/parish-services` is now Formation & Community only and redirects old
  `#sacraments` / `#<sacrament>` links.
- **`/safeguarding`** and **`/accessibility`**: words and contacts are `SiteContent.safeguarding`
  / `.accessibility` (Admin → Site Content). Never ship real-looking safeguarding contacts as
  defaults: blank ones are hidden and the page falls back to the parish office. The
  accessibility page's "What this website does" list is in code — keep it true (it was checked
  with axe-core, WCAG 2.1 AA, on the rebuilt pages at desktop and phone widths). Both are linked
  in the footer's bottom bar.
- **Search** (`/search?q=`, `pages/Search.tsx`): fixed pages from `data/siteIndex.ts` (add new
  pages there, with the words people would use) plus `GET /api/search` (`routes/search.js`,
  `utils/search.js`): every word must match, literal (escaped) patterns, active items only,
  title matches first. Results link with `#resource-<id>` anchors, which the content pages scroll to.
  Opened from the header's search button and the phone menu's search box.
- Data the chrome shares with pages (schedule, liturgical day, sacraments, events,
  announcements) goes through `hooks/useParishData.ts`, which fetches each once per visit.
- **Inner pages** build on `components/ui/` (`PageHeader`, `Disclosure`, `LiturgyText` for
  English/Latin texts, `FilterChips`, `Loading`/`EmptyState`, class strings in `styles.ts`).
  Migrated: the Worship pages (Mass schedule, Confession, Benediction, Order of the Mass —
  structure in `data/orderOfMass.ts` — Prayers, Sermons) and Parish Life (Announcements and
  their detail page, Events — with "Add to calendar" via `utils/ics.ts` — and Apostolates).
  About, Contact, Privacy, Donations and Donation success are migrated too (the payment logic
  in Donations/DonationSuccess was left as it was; MTN Mobile Money always uses XAF, as the
  backend records it), and the account pages (Profile, View profile, Change password — form
  pieces in `components/ui/Form.tsx`; the password rules shown mirror `routes/auth.js`: strong
  for staff, 6+ characters for parishioners). Every public page is now migrated.
- **Admin pages** use `components/admin/AdminHeader.tsx` ("Administration" + title, back to the
  Dashboard) and the same tokens; labels are tied to their fields and icon-only buttons are
  named. Migrated: Dashboard (grouped tiles with SVG icons, counts, today's colour card),
  Announcements, Events, Prayers, Sermons, Mass schedule, Mission stations, Apostolates,
  Sacraments, Formation (Parish services), Gallery, Liturgical colours, Parish settings, Site
  content, Donations, Send message, Users and Parish register — every admin page. Pages with a
  max-w-5xl column use `<AdminHeader narrow>`. The chat assistant panel
  (`components/Chatbot.tsx`) is in the new style too, so nothing is left in the old one. Never fall
  back to an outside placeholder-image service: hide an image that fails to load.

## Accounts vs the parish register

Visitors never need an account; the whole public site works anonymously. Accounts are
invite-only: an admin creates them in Admin → Users (`POST /api/users`, temporary password,
reset via `PUT /api/users/:id/password`). Public `/register` is closed unless the parish opts in
(`ParishConfig.allowSelfRegistration`, env `PARISH_ALLOW_SELF_REGISTRATION`); the Navbar only
shows Sign in when it's open, otherwise staff use the footer's "Staff sign in". Parishioners are
records the office keeps in Admin → Parish Register (`POST /api/parishioners`); `Parishioner.user`
is optional (sparse unique) and is never set from a request body. `utils/accountIndexes.js` runs
at startup and rebuilds old non-sparse indexes on `users`/`parishioners` that would block this.

## Roles & permissions

Roles rank `parishioner < editor < priest < parish-priest = admin`; a higher rank inherits
everything below it. The resource → minimum-role map lives in `backend/utils/permissions.js`
(enforced via `requirePermission('Resource')` in `middleware/auth.js`) and is mirrored in
`frontend/src/utils/permissions.ts` (route guards, dashboard tiles, Navbar). Keep the two in
sync; never check `role === '…'` directly. Users can only grant/change roles at or below their own.
Admins/parish-priests can adjust any user below admin rank per area (Admin → Users,
`PUT /api/users/:id/permissions`): grant extras (`User.permissions`) or revoke areas the role
gives (`User.revokedPermissions`). Access = (role OR grant) AND NOT revoked; admin and
parish-priest always have everything. Only differences from the role are stored
(`normalizeAdjustments`, also re-applied on role change). `Users` is never adjustable; image
uploads follow any image-using area (`UPLOAD_RESOURCES`). Adjustments travel in the JWT, so they
take effect on the next token refresh (≤15 min, or the next page load).

## Notes

- Root docs: `README.md`, `DONATIONS_SETUP.md`, `PERFORMANCE.md`, `MONITORING.md`.
- Commit trailer for AI-authored commits:
  `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.
