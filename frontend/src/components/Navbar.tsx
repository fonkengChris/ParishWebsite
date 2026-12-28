import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { getStoredUser, isAuthenticated, clearStoredAuth } from "../utils/auth";
import { authAPI } from "../services/api";
import { useParish } from "../contexts/ParishContext";
import { DEFAULT_PARISH_CONFIG } from "../data/defaultParishConfig";
import { buildNavGroups, type NavGroup, type NavLink } from "../data/navigation";
import {
  useAnnouncements,
  useLiturgicalDay,
  useParishSchedule,
  useSacraments,
  useUpcomingEvents,
} from "../hooks/useParishData";
import { formatTimeList, nextScheduledDay, ofType } from "../utils/schedule";
import { telHref } from "../utils/directions";
import { LogoMark } from "./Logo";
import { useTheme } from "../contexts/ThemeContext";
import MenuLink, { focusRing } from "./MenuLink";
import SiteMenu from "./SiteMenu";
import TabBar from "./TabBar";
import { hasAdminAccess } from "../utils/permissions";
import type { User } from "../types";

// Role and grants can change while someone is signed in; re-read them once per page load
let userRefreshed = false;

/** The card on the right of an open menu: one timely thing from that part of the site. */
interface Featured {
  eyebrow: string;
  title: string;
  body?: string;
  link: NavLink;
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`w-3.5 h-3.5 motion-safe:transition-transform motion-safe:duration-200 ${open ? "rotate-180" : ""}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.25"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M19 9l-7 7-7-7" />
    </svg>
  );
}

export default function Navbar() {
  const { parish } = useParish();
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [openGroup, setOpenGroup] = useState<NavGroup["id"] | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Partial<Record<NavGroup["id"], HTMLButtonElement | null>>>({});

  const schedule = useParishSchedule();
  const liturgicalDay = useLiturgicalDay();
  const sacraments = useSacraments();
  const events = useUpcomingEvents();
  const announcements = useAnnouncements();

  const groups = useMemo(
    () =>
      buildNavGroups({
        sacraments,
        dioceseName: parish.diocese,
        dioceseUrl: parish.dioceseUrl,
      }),
    [sacraments, parish.diocese, parish.dioceseUrl],
  );

  const isGroupActive = (group: NavGroup) =>
    group.matches.some((p) => location.pathname === p || location.pathname.startsWith(`${p}/`));

  // Get user on mount and when location changes (to update after login)
  useEffect(() => {
    if (isAuthenticated()) {
      setUser(getStoredUser());
    } else {
      setUser(null);
    }
  }, [location]);

  useEffect(() => {
    if (userRefreshed || !isAuthenticated()) return;
    userRefreshed = true;
    authAPI
      .refresh()
      .then(({ user }) => setUser(user))
      .catch(() => {
        // Keep the stored user; an expired session is handled on the next API call
      });
  }, []);

  // Close every menu when the page changes
  useEffect(() => {
    setOpenGroup(null);
    setIsOpen(false);
    setShowUserMenu(false);
  }, [location.pathname, location.hash]);

  // An open menu closes on Escape (focus goes back to its button) or on a click outside the header
  useEffect(() => {
    if (!openGroup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      triggerRefs.current[openGroup]?.focus();
      setOpenGroup(null);
    };
    const onPointer = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenGroup(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [openGroup]);

  // Get user initials
  const getUserInitials = (user: User | null): string => {
    if (!user) return "?";
    if (user.username) return user.username.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return "?";
  };

  // Get user display name
  const getUserDisplayName = (user: User | null): string => {
    if (!user) return "User";
    if (user.username) return user.username;
    if (user.email) return user.email.split("@")[0];
    return "User";
  };

  // Handle logout
  const handleLogout = () => {
    clearStoredAuth();
    setUser(null);
    setShowUserMenu(false);
    navigate("/");
  };

  // ---- What the header says, all from the parish's own data ---------------------------
  const diocese = parish.diocese !== DEFAULT_PARISH_CONFIG.diocese ? parish.diocese : "";
  const brandLine = [diocese, parish.city].filter(Boolean).join(" · ");
  const today = nextScheduledDay(schedule.entries);
  const todayCompact = nextScheduledDay(schedule.entries, { compact: true });
  const closeMenu = useCallback(() => setIsOpen(false), []);
  const phone = parish.contact.phone?.trim();
  const isAdmin = Boolean(user && hasAdminAccess(user));
  const showSignIn = !user && Boolean(parish.allowSelfRegistration);

  const featured = useMemo((): Record<NavGroup["id"], Featured> => {
    const seasonal = events.filter((e) => e.isSeasonalService);
    const sundayMass = ofType(schedule.entries, "Mass", "sunday");
    const worship: Featured = seasonal.length
      ? {
          eyebrow: liturgicalDay?.seasonName ?? "Seasonal services",
          title: seasonal.length === 1 ? seasonal[0].title : "The services of the season",
          body: seasonal
            .slice(0, 3)
            .map((e) => `${e.title} · ${shortDate(e.startDate)}`)
            .join("\n"),
          link: { to: "/events", label: "All services" },
        }
      : {
          eyebrow: liturgicalDay?.seasonName ?? "This Sunday",
          title: liturgicalDay?.label ?? "Sunday Mass",
          body: sundayMass.length
            ? `Sunday Mass: ${formatTimeList(sundayMass.map((m) => m.time))}`
            : "See the week's Masses and Confessions.",
          link: { to: "/mass-schedule", label: "Mass schedule" },
        };

    const sacramentsCard: Featured = phone
      ? {
          eyebrow: "Need a priest?",
          title: "Call the parish office",
          body: `${phone} · for the sick and the dying.`,
          link: { to: telHref(phone), label: `Call ${phone}` },
        }
      : {
          eyebrow: "Need a priest?",
          title: "Contact the parish office",
          body: "For the sick and the dying, and to prepare for any sacrament.",
          link: { to: "/contact", label: "Contact us" },
        };

    const next = events.find((e) => !e.isSeasonalService) ?? events[0];
    const latest = announcements[0];
    const life: Featured = next
      ? {
          eyebrow: "Coming up",
          title: next.title,
          body: [shortDate(next.startDate), next.location].filter(Boolean).join(" · "),
          link: { to: "/events", label: "All events" },
        }
      : latest
        ? {
            eyebrow: "Latest notice",
            title: latest.title,
            link: { to: `/announcements/${latest._id}`, label: "Read the notice" },
          }
        : {
            eyebrow: "Get involved",
            title: "Apostolates & groups",
            body: "Find a group to pray, serve and grow with.",
            link: { to: "/parish-life", label: "Apostolates" },
          };

    const place = [parish.neighbourhood, parish.city].filter(Boolean).join(", ");
    const hours = parish.contact.officeHours.filter(Boolean).join(" · ");
    const about: Featured = {
      eyebrow: "Visit us",
      title: place || parish.name,
      body: hours ? `Office: ${hours}` : parish.contact.address || undefined,
      link: { to: "/contact", label: "Contact & directions" },
    };

    return { worship, sacraments: sacramentsCard, life, about };
  }, [events, announcements, schedule.entries, liturgicalDay, phone, parish]);

  const current = groups.find((g) => g.id === openGroup);

  // White and gold days: a dark header with the season as light on it (primary-400).
  const { festive } = useTheme();
  const dark = festive !== null;

  // Shared classes
  const navItem = `relative whitespace-nowrap px-3 xl:px-4 py-2.5 rounded-lg text-[0.9rem] font-semibold motion-safe:transition-colors motion-safe:duration-200 ${focusRing}`;
  const navIdle = dark ? "text-stone-ivory hover:text-white hover:bg-white/10" : "text-ink-soft hover:text-ink hover:bg-ivory-2";
  const navCurrent = dark ? "bg-white/10 text-white" : "bg-ivory-2 text-ink";
  const iconBtn = dark
    ? `inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/20 bg-white/5 text-ivory hover:border-white/50 hover:text-white motion-safe:transition-colors ${focusRing}`
    : `inline-flex items-center justify-center w-11 h-11 rounded-lg border border-line bg-white text-ink shadow-sm hover:border-primary-600 hover:text-primary-800 motion-safe:transition-colors ${focusRing}`;
  const giveTone = dark
    ? "bg-primary-400 text-stone shadow-[0_0_28px_-6px_var(--season-glow)] hover:brightness-110"
    : "bg-primary-600 text-white shadow-md shadow-primary-600/25 ring-1 ring-inset ring-white/15 hover:bg-primary-700 hover:shadow-lg";
  const giveBtn = `group inline-flex items-center gap-2 whitespace-nowrap rounded-lg ${giveTone} text-sm font-semibold motion-safe:transition motion-safe:hover:-translate-y-px ${focusRing}`;
  const heart = (
    <svg className="w-4 h-4 motion-safe:transition-transform motion-safe:group-hover:scale-110" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3z" />
    </svg>
  );
  const stripLink = "hover:text-white underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-sm";

  return (
    <>
      {/* ============ TODAY STRIP — the day's services and quick contacts ============ */}
      <div className={`hidden md:block bg-primary-900 text-white/80 text-[0.8rem] ${dark ? "border-b border-white/10" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-6">
          <p className="truncate min-w-0">
            {today ? (
              <>
                <strong className="font-semibold text-white">{today.when}</strong>
                <span aria-hidden="true"> · </span>
                <span className="sr-only">: </span>
                {today.items.join(" · ")}
              </>
            ) : liturgicalDay ? (
              <>
                <strong className="font-semibold text-white">Today</strong>
                <span aria-hidden="true"> · </span>
                {liturgicalDay.label}
              </>
            ) : null}
          </p>
          <div className="flex items-center gap-5 flex-shrink-0">
            {schedule.stations.length > 1 && (
              <Link to="/mass-schedule" className={stripLink}>
                Mission stations
              </Link>
            )}
            {phone && (
              <a href={telHref(phone)} className={stripLink}>
                {phone}
              </a>
            )}
            {isAdmin && (
              <Link to="/admin/dashboard" className={`${stripLink} font-semibold text-white`}>
                Dashboard
              </Link>
            )}
            {showSignIn && (
              <Link to="/login" className={`${stripLink} font-semibold text-white`}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav
        ref={navRef}
        aria-label="Main"
        className={`sticky top-0 z-50 backdrop-blur-md border-b ${dark ? "bg-stone/95 border-white/10" : "bg-ivory/90 border-line"}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-[72px] gap-4">
            {/* Brand */}
            <Link
              to="/"
              className={`flex items-center gap-3 min-w-0 flex-1 rounded-lg ${focusRing}`}
            >
              <LogoMark size={44} tone={dark ? "dark" : "light"} className="flex-shrink-0" />
              <span className="min-w-0">
                <span className={`block font-serif text-lg md:text-xl font-semibold leading-none truncate ${dark ? "text-ivory" : "text-ink"}`}>
                  {parish.name}
                </span>
                {brandLine && (
                  <span className={`block text-[0.58rem] tracking-[0.22em] uppercase font-bold mt-1.5 truncate ${dark ? "text-stone-soft" : "text-ink-soft"}`}>
                    {brandLine}
                  </span>
                )}
              </span>
            </Link>

            {/* Desktop navigation */}
            <div className="hidden lg:flex items-center gap-0.5 xl:gap-1 flex-shrink-0">
              {groups.map((group) => {
                const open = openGroup === group.id;
                const active = isGroupActive(group);
                return (
                  <button
                    key={group.id}
                    ref={(el) => {
                      triggerRefs.current[group.id] = el;
                    }}
                    type="button"
                    aria-expanded={open}
                    aria-controls={`nav-panel-${group.id}`}
                    onClick={() => setOpenGroup(open ? null : group.id)}
                    className={`${navItem} flex items-center gap-1.5 ${
                      open || active ? navCurrent : navIdle
                    }`}
                  >
                    {group.label}
                    <Chevron open={open} />
                    {(open || active) && (
                      <span className={`absolute left-2.5 right-2.5 bottom-0 h-[3px] rounded-t-full ${dark ? "bg-primary-400" : "bg-primary-600"}`} aria-hidden="true" />
                    )}
                    {active && <span className="sr-only">(current section)</span>}
                  </button>
                );
              })}

              <Link
                to="/search"
                aria-label="Search the site"
                className={`ml-2 ${iconBtn}`}
              >
                <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="M20 20l-4.2-4.2" />
                </svg>
              </Link>

              {/* Give — the primary action */}
              <Link
                to="/donations"
                className={`ml-2 px-5 py-2.5 ${giveBtn}`}
              >
                {heart}
                Give
              </Link>

              {user && (
                <div className="relative ml-2">
                  <button
                    type="button"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    aria-expanded={showUserMenu}
                    className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm motion-safe:transition-colors ${dark ? "bg-white/15 hover:bg-white/25 text-white" : "bg-ink hover:bg-stone text-ivory"} ${focusRing}`}
                    aria-label="Your account"
                  >
                    {getUserInitials(user)}
                  </button>

                  {showUserMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)}></div>
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl py-2 z-20 border border-line">
                        <div className="px-4 py-3 border-b border-line bg-ivory-2">
                          <p className="text-sm font-semibold text-ink">{getUserDisplayName(user)}</p>
                          <p className="text-xs text-primary-700 capitalize font-medium">{user.role}</p>
                        </div>
                        <Link
                          to="/profile"
                          className="block px-4 py-2.5 text-sm text-ink-soft hover:bg-ivory-2 hover:text-ink"
                        >
                          View Profile
                        </Link>
                        <Link
                          to="/profile/edit"
                          className="block px-4 py-2.5 text-sm text-ink-soft hover:bg-ivory-2 hover:text-ink"
                        >
                          Edit Profile
                        </Link>
                        <Link
                          to="/profile/change-password"
                          className="block px-4 py-2.5 text-sm text-ink-soft hover:bg-ivory-2 hover:text-ink"
                        >
                          Change Password
                        </Link>
                        <div className="border-t border-line my-1"></div>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="block w-full text-left px-4 py-2.5 text-sm text-red-700 hover:bg-red-50 font-medium"
                        >
                          Logout
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Tablet: search, Give and the full menu. Phone: Give (the menu is in the tab bar). */}
            <div className="lg:hidden flex items-center gap-2 flex-shrink-0">
              <Link
                to="/search"
                aria-label="Search the site"
                className={`hidden md:inline-flex ${iconBtn}`}
              >
                <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="M20 20l-4.2-4.2" />
                </svg>
              </Link>
              <Link
                to="/donations"
                className={`px-4 md:px-5 py-2.5 ${giveBtn}`}
              >
                {heart}
                Give
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                className={`hidden md:inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold motion-safe:transition motion-safe:hover:-translate-y-px ${dark ? "bg-white/10 text-white border border-white/20 hover:bg-white/20" : "bg-ink text-ivory shadow-md hover:bg-stone"} ${focusRing}`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
                Menu
              </button>
            </div>
          </div>
        </div>

        {/* ============ DESKTOP MENU PANEL ============ */}
        {current && (
          <div
            id={`nav-panel-${current.id}`}
            role="region"
            aria-label={current.label}
            className="hidden lg:block absolute inset-x-0 top-full bg-ivory border-b border-line shadow-[0_24px_48px_-24px_rgba(42,36,28,0.35)]"
          >
            <div className="max-w-7xl mx-auto px-8 py-10 grid grid-cols-12 gap-8">
              <div className="col-span-3">
                <p className="text-[0.66rem] tracking-[0.2em] uppercase font-bold text-primary-700">
                  {current.label}
                </p>
                <p className="mt-3 text-sm text-ink-soft leading-relaxed max-w-[26ch]">{current.blurb}</p>
              </div>

              <ul className="col-span-4 grid gap-1 content-start">
                {current.links.map((link) => (
                  <li key={link.to}>
                    <MenuLink
                      link={link}
                      onClick={() => setOpenGroup(null)}
                      className={`inline-block py-1.5 font-serif text-xl text-ink hover:text-primary-700 rounded ${focusRing}`}
                    />
                  </li>
                ))}
              </ul>

              <div className="col-span-2">
                {current.more.length > 0 && (
                  <>
                    <p className="text-[0.62rem] tracking-[0.2em] uppercase font-bold text-ink-soft">Also</p>
                    <ul className="mt-3 grid gap-2">
                      {current.more.map((link) => (
                        <li key={link.to}>
                          <MenuLink
                            link={link}
                            onClick={() => setOpenGroup(null)}
                            className={`text-sm text-ink-soft hover:text-ink rounded ${focusRing}`}
                          />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              {(() => {
                const card = featured[current.id];
                return (
                  <div className="col-span-3 lit-soft-panel rounded-2xl p-6 self-start">
                    <p className="text-[0.62rem] tracking-[0.2em] uppercase font-bold text-primary-700">
                      {card.eyebrow}
                    </p>
                    <p className="mt-2 font-serif text-xl font-semibold text-ink leading-snug">{card.title}</p>
                    {card.body && (
                      <p className="mt-2 text-sm text-ink-soft leading-relaxed whitespace-pre-line">{card.body}</p>
                    )}
                    <MenuLink
                      link={{ ...card.link, label: `${card.link.label} →` }}
                      onClick={() => setOpenGroup(null)}
                      className={`mt-4 inline-block text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focusRing}`}
                    />
                  </div>
                );
              })()}
            </div>
          </div>
        )}

      </nav>

      {/* ============ PHONE TODAY STRIP — under the header ============ */}
      {(todayCompact || liturgicalDay) && (
        <div className={`md:hidden border-b text-[0.8rem] ${dark ? "bg-stone-2 border-white/10 text-stone-ivory" : "bg-primary-50 border-primary-100 text-primary-900"}`}>
          <p className="px-4 h-9 flex items-center justify-between gap-3">
            <strong className="font-semibold flex-shrink-0">{todayCompact?.when ?? "Today"}</strong>
            <span className="truncate">
              {todayCompact ? todayCompact.items.join(" · ") : liturgicalDay?.label}
            </span>
          </p>
        </div>
      )}

      <SiteMenu
        open={isOpen}
        onClose={closeMenu}
        groups={groups}
        phone={phone}
        user={user}
        userName={getUserDisplayName(user)}
        isAdmin={isAdmin}
        showSignIn={showSignIn}
        onLogout={handleLogout}
      />
      <TabBar menuOpen={isOpen} onMenu={() => setIsOpen((open) => !open)} />
    </>
  );
}
