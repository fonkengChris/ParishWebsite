import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import {
  saintsAPI,
  liturgicalColorAPI,
  type LiturgicalColorResponse,
} from "../services/api";
import { useTheme } from "../contexts/ThemeContext";
import { useParish } from "../contexts/ParishContext";
import { useSiteContent } from "../contexts/SiteContentContext";
import { fillParishTokens, readingsUrl } from "../data/defaultSiteContent";
import type { SaintDay } from "../types";
import { useAnnouncements, useLiturgicalDay, useParishSchedule, useUpcomingEvents } from "../hooks/useParishData";
import { oAntiphonFor } from "../data/oAntiphons";
import { directionsUrl } from "../utils/directions";
import SeasonBand from "../components/home/SeasonBand";
import QuickTiles from "../components/home/QuickTiles";
import WeekSchedule from "../components/home/WeekSchedule";
import HappeningSoon from "../components/home/HappeningSoon";
import ChurchYear, { type PrayLink } from "../components/home/ChurchYear";
import { firstOf, weekdayMass } from "../utils/schedule";

// Turn a liturgical colour into the phrase the Church would use for the season.
function seasonPhrase(color?: string): string {
  switch ((color || "").toLowerCase()) {
    case "green":
      return "Ordinary Time";
    case "purple":
    case "violet":
      return "A Season of Preparation";
    case "white":
      return "A Feast of the Church";
    case "gold":
      return "A Solemnity of the Lord";
    case "red":
      return "A Feast of Martyrs & the Spirit";
    case "rose":
      return "Gaudete · Laetare";
    default:
      return "The Church's Year";
  }
}

function saintTypeLabel(type: string): string {
  switch (type) {
    case "feast":
      return "Feast";
    case "memorial":
      return "Memorial";
    case "optional":
      return "Optional Memorial";
    default:
      return "Saint of the Day";
  }
}

export default function Home() {
  const { liturgicalColor, festive } = useTheme();
  // White and gold days: the hero becomes a dark band with the season as light on it.
  const dark = festive !== null;
  const { parish } = useParish();
  const { content } = useSiteContent();
  const home = content.home;
  const t = (s: string) => fillParishTokens(s, parish);
  const [saintOfTheDay, setSaintOfTheDay] = useState<SaintDay | null>(null);
  const [upcomingFeasts, setUpcomingFeasts] = useState<SaintDay[]>([]);
  const [feastColors, setFeastColors] = useState<Record<string, LiturgicalColorResponse>>({});
  // The parish church's own schedule (not the outstations'), for the times shown below.
  const { entries: schedule, stations } = useParishSchedule();
  const liturgicalDay = useLiturgicalDay();
  const upcomingEvents = useUpcomingEvents();
  const announcements = useAnnouncements();

  // Saint of the day, plus the next few real feasts (feasts and memorials; optional memorials
  // and plain weekdays are left out, so look a month ahead) with their liturgical colours.
  useEffect(() => {
    let alive = true;
    saintsAPI
      .getAll(30)
      .then(async (data) => {
        if (!alive) return;
        setSaintOfTheDay(data.today);
        const feasts = data.upcoming
          .filter((d) => ["feast", "memorial", "saint"].includes(d.saints[0]?.type))
          .slice(0, 5);
        setUpcomingFeasts(feasts);
        const colors = await Promise.all(
          feasts.map((f) =>
            liturgicalColorAPI
              .getByDate(f.date)
              .then((c) => [f.date, c] as const)
              .catch(() => null),
          ),
        );
        if (alive) setFeastColors(Object.fromEntries(colors.filter((c) => c !== null)));
      })
      .catch((error) => console.error("Error fetching the saints calendar:", error));
    return () => {
      alive = false;
    };
  }, []);

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const season = seasonPhrase(liturgicalColor?.color);
  const todaySaint = saintOfTheDay?.saints?.[0];
  // An unset tagline would leave "Welcome home to ." — use the parish name instead.
  const heroEmph = t(home.heroHeadingEmph).trim() || parish.name;

  // "Saturday · Third Week of Advent"; a named day ("Good Friday", "Third Sunday of Advent")
  // stands alone. Before the liturgical day loads, fall back to the date and colour.
  const weekday = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const dayPill = liturgicalDay
    ? /\bWeek\b/.test(liturgicalDay.label)
      ? `${weekday} · ${liturgicalDay.label}`
      : liturgicalDay.label
    : `${todayLabel} · ${season}`;
  const antiphon = liturgicalDay?.season === "advent" ? oAntiphonFor() : null;

  const prayLinks: PrayLink[] = [
    { title: "Today's readings", body: "The Scripture readings for today's Mass.", href: readingsUrl(content), external: true },
    {
      title: home.scriptureCard.linkLabel || home.scriptureCard.eyebrow || "The Bible",
      body: home.scriptureCard.title,
      href: home.scriptureCard.linkUrl,
      external: true,
    },
    {
      title: home.doctrineCard.linkLabel || home.doctrineCard.eyebrow || "The Catechism",
      body: home.doctrineCard.title,
      href: home.doctrineCard.linkUrl,
      external: true,
    },
    { title: "Prayers", body: "Prayers of the Church for every day and season.", href: "/prayers", external: false },
  ].filter((l) => l.href);

  const daily = weekdayMass(schedule);
  const adoration = firstOf(schedule, "Adoration");
  const confession = firstOf(schedule, "Confession");
  const sanctuaryHours = [
    daily && { t: daily.time, l: daily.label },
    adoration && { t: adoration, l: "Adoration" },
    confession && { t: confession, l: "Confession" },
  ].filter((h): h is { t: string; l: string } => Boolean(h));

  return (
    <Layout>
      {/* ============ HERO — welcome + today in the liturgical year ============ */}
      <div className={dark ? "festive-band" : undefined}>
      <section className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-20 ${dark ? "pb-14 lg:pb-16" : "pb-10 lg:pb-12"}`}>
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          {/* Left */}
          <div>
            <div className={`inline-flex items-center gap-2.5 rounded-full pl-3 pr-4 py-1.5 mb-6 ${dark ? "bg-white/10 border border-white/25" : "lit-soft-panel"}`}>
              <span className={`w-2.5 h-2.5 rounded-full ${dark ? "bg-primary-400 shadow-[0_0_10px_var(--season-glow)]" : "bg-primary-600"}`} aria-hidden="true"></span>
              <span className={`text-sm font-semibold ${dark ? "text-white" : "text-primary-800"}`}>
                {dayPill}
              </span>
            </div>
            <h1 className={`font-serif font-medium leading-[1.02] tracking-tight text-[2.75rem] sm:text-6xl lg:text-[4.5rem] ${dark ? "text-white" : "text-ink"}`}>
              {t(home.heroHeadingLead)}{" "}
              <em className={`italic ${dark ? "text-primary-300" : "text-primary-700"}`}>{heroEmph}</em>.
            </h1>
            <p className={`mt-6 text-lg max-w-[48ch] ${dark ? "text-stone-ivory" : "text-ink-soft"}`}>
              {t(home.heroSubhead)}
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/mass-schedule"
                className={`inline-flex items-center px-6 py-3.5 rounded-lg font-semibold hover:-translate-y-0.5 transition-all duration-200 ${
                  dark
                    ? "text-stone bg-primary-400 shadow-[0_0_40px_-6px_var(--season-glow)] hover:brightness-110"
                    : "text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/20"
                }`}
              >
                View Mass Times
              </Link>
              <Link
                to="/visit"
                className={`inline-flex items-center px-6 py-3.5 rounded-lg font-semibold border transition-all duration-200 ${
                  dark
                    ? "text-white bg-transparent border-white/35 hover:border-white hover:bg-white/5"
                    : "text-ink bg-white border-line hover:border-primary-600"
                }`}
              >
                New here? Start here
              </Link>
            </div>
          </div>

          {/* Right — arched image + floating saint card. No photo set: the frame stays empty. */}
          <div className="relative">
            <div className={`arch-frame aspect-[4/5] max-w-[420px] mx-auto lg:mr-0 ${dark ? "bg-white/5" : "bg-ivory-2"}`}>
              {parish.assets.heroUrl && (
                <img
                  src={parish.assets.heroUrl}
                  alt={`${parish.name} church`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>
            <div className="absolute left-2 sm:-left-4 bottom-8 bg-white border border-line rounded-2xl p-4 pr-5 shadow-xl max-w-[270px]">
              {antiphon ? (
                <>
                  <p className="text-[0.62rem] tracking-[0.18em] uppercase font-bold text-primary-700">
                    Today&rsquo;s O Antiphon
                  </p>
                  <h3 className="font-serif font-semibold text-lg text-ink mt-1 leading-snug">{antiphon.title}</h3>
                  <p className="text-xs text-ink-soft mt-1 line-clamp-3">{antiphon.text}</p>
                </>
              ) : (
                <>
                  <p className="text-[0.62rem] tracking-[0.18em] uppercase font-bold text-gold">
                    {todaySaint ? saintTypeLabel(todaySaint.type) : "The Church's Calendar"}
                  </p>
                  <h3 className="font-serif font-semibold text-lg text-ink mt-1 leading-snug">
                    {saintOfTheDay?.saints?.length
                      ? saintOfTheDay.saints.map((s) => s.name).join(" & ")
                      : liturgicalDay?.label ?? season}
                  </h3>
                  {todaySaint?.description && todaySaint.type !== "none" && (
                    <p className="text-xs text-ink-soft mt-1 line-clamp-3">{todaySaint.description}</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      </div>

      {/* ============ SEASON BAND — where we are in the Church's year ============ */}
      <SeasonBand day={liturgicalDay} events={upcomingEvents} schedule={schedule} />

      {/* ============ QUICK TILES ============ */}
      <QuickTiles schedule={schedule} directions={directionsUrl(parish)} />

      {/* ============ YOUR WEEK — the parish church's schedule ============ */}
      <WeekSchedule schedule={schedule} hasStations={stations.length > 1} />

      {/* ============ HAPPENING SOON + NOTICES ============ */}
      <HappeningSoon events={upcomingEvents} notices={announcements} />

      {/* ============ THE CHURCH'S YEAR — feasts + Pray & learn ============ */}
      <ChurchYear
        feasts={upcomingFeasts}
        colors={feastColors}
        heading={t(home.formationHeading)}
        subhead={t(home.formationSubhead)}
        links={prayLinks}
      />

      {/* ============ SIGNATURE MOMENT — the Sanctuary arch-of-light band ============ */}
      <section className="sanctuary-band">
        <div className="s-bg" aria-hidden="true"></div>
        <div className="s-arch" aria-hidden="true"></div>
        <div className="s-inner max-w-3xl mx-auto text-center px-4 sm:px-6 py-24 sm:py-28">
          <p className="s-eyebrow text-xs tracking-[0.28em] uppercase font-bold text-primary-100 mb-5">
            {t(home.sanctuaryEyebrow)}
          </p>
          <h2 className="font-display font-semibold text-white leading-[1.08] text-4xl sm:text-5xl">
            {t(home.sanctuaryHeadingLead)}{" "}
            <em className="italic text-primary-200">{t(home.sanctuaryHeadingEmph)}</em>
          </h2>
          <p className="mt-5 text-stone-ivory text-lg max-w-[46ch] mx-auto">
            {t(home.sanctuaryBody)}
          </p>
          <Link
            to="/mass-schedule"
            className="mt-8 inline-block px-8 py-4 rounded-sm bg-primary-400 text-stone font-bold text-xs tracking-[0.16em] uppercase hover:brightness-110 hover:-translate-y-0.5 transition-all duration-200"
          >
            Adoration &amp; Confession Times
          </Link>
          {sanctuaryHours.length > 0 && (
          <div className="mt-11 flex flex-wrap justify-center gap-y-5 sm:divide-x divide-white/10">
            {sanctuaryHours.map((h) => (
              <div key={h.l} className="px-7">
                <div className="s-hour font-display text-2xl text-white">{h.t}</div>
                <div className="s-hour text-[0.66rem] tracking-[0.18em] uppercase font-bold text-stone-ivory mt-1">
                  {h.l}
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* ============ PATRON QUOTE — the band's closing line ============ */}
      {home.closingQuote.trim() && (
        <section aria-label="A word from our patron" className="bg-ivory-2 border-b border-line">
          <figure className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-12 text-center">
            <blockquote className="font-serif italic text-ink text-xl sm:text-2xl leading-snug [text-wrap:balance]">
              &ldquo;{t(home.closingQuote)}&rdquo;
            </blockquote>
            {home.closingAttribution.trim() && (
              <figcaption className="mt-3 text-[0.68rem] tracking-[0.2em] uppercase font-bold text-primary-800">
                {t(home.closingAttribution)}
              </figcaption>
            )}
          </figure>
        </section>
      )}
    </Layout>
  );
}
