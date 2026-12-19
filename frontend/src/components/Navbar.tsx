import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef, useMemo } from "react";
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
import { LogoMark } from "./Logo";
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

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory";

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

/** A menu link: router link inside the site, a plain anchor for an outside site. */
function MenuLink({ link, className, onClick }: { link: NavLink; className: string; onClick?: () => void }) {
  if (link.external || /^(https?:|tel:|mailto:)/.test(link.to)) {
    const external = /^https?:/.test(link.to);
    return (
      <a
        href={link.to}
        className={className}
        onClick={onClick}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {link.label}
        {external && <span aria-hidden="true">{"\u00a0"}↗</span>}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  }
  return (
    <Link to={link.to} className={className} onClick={onClick}>
      {link.label}
    </Link>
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
  const [openMobileGroup, setOpenMobileGroup] = useState<NavGroup["id"] | null>(null);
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

  const isActive = (path: string) => location.pathname === path;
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
  const phone = parish.contact.phone?.trim();
  const isAdmin = Boolean(user && hasAdminAccess(user));
  const showSignIn = !user && parish.allowSelfRegistration;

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
          link: { to: `tel:${phone.replace(/[^\d+]/g, "")}`, label: `Call ${phone}` },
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

  // Shared classes
  const navItem = `whitespace-nowrap px-2.5 xl:px-3.5 py-2 rounded-full text-sm font-semibold motion-safe:transition-colors motion-safe:duration-200 ${focusRing}`;
  const navIdle = "text-ink-soft hover:text-ink hover:bg-ivory-2";
  const stripLink = "hover:text-white underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-sm";

  return (
    <>
      {/* ============ TODAY STRIP — the day's services and quick contacts ============ */}
      <div className="hidden md:block bg-primary-900 text-white/80 text-[0.8rem]">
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
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={stripLink}>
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
        className="sticky top-0 z-50 bg-ivory/90 backdrop-blur-md border-b border-line"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-[72px] gap-4">
            {/* Brand */}
            <Link
              to="/"
              className={`flex items-center gap-3 min-w-0 flex-1 rounded-lg ${focusRing}`}
            >
              <LogoMark size={44} className="flex-shrink-0" />
              <span className="min-w-0">
                <span className="block font-serif text-lg md:text-xl font-semibold text-ink leading-none truncate">
                  {parish.name}
                </span>
                {brandLine && (
                  <span className="block text-[0.58rem] tracking-[0.22em] uppercase font-bold text-ink-soft mt-1.5 truncate">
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
                      open
                        ? "bg-primary-50 text-primary-800"
                        : active
                          ? "text-primary-800"
                          : navIdle
                    }`}
                  >
                    {group.label}
                    <Chevron open={open} />
                    {active && <span className="sr-only">(current section)</span>}
                  </button>
                );
              })}

              <Link
                to="/mass-schedule"
                aria-current={isActive("/mass-schedule") ? "page" : undefined}
                className={`${navItem} ${isActive("/mass-schedule") ? "text-primary-800" : "text-ink hover:bg-ivory-2"}`}
              >
                Mass Times
              </Link>

              {/* Give — the primary action */}
              <Link
                to="/donations"
                className={`ml-2 whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold bg-primary-600 text-white hover:bg-primary-700 shadow-sm motion-safe:transition-colors ${focusRing}`}
              >
                Give
              </Link>

              {user && (
                <div className="relative ml-2">
                  <button
                    type="button"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    aria-expanded={showUserMenu}
                    className={`flex items-center justify-center w-10 h-10 rounded-full bg-ink hover:bg-stone text-ivory font-semibold text-sm motion-safe:transition-colors ${focusRing}`}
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

            {/* Below desktop: menu button (the full phone/tablet menu arrives in a later phase) */}
            <button
              type="button"
              className={`lg:hidden p-2 rounded-lg text-ink hover:bg-ivory-2 flex-shrink-0 ${focusRing}`}
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-label={isOpen ? "Close menu" : "Open menu"}
            >
              <svg
                className="h-6 w-6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                {isOpen ? <path d="M6 18L18 6M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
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

        {/* ============ BELOW DESKTOP: interim menu (replaced in the phone/tablet phase) ============ */}
        {isOpen && (
          <div className="lg:hidden max-w-7xl mx-auto px-4 sm:px-6 pb-4">
            <div className="py-3 space-y-1 bg-white rounded-2xl border border-line shadow-lg px-2">
              {groups.map((group) => {
                const open = openMobileGroup === group.id;
                return (
                  <div key={group.id}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenMobileGroup(open ? null : group.id)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-base font-semibold ${focusRing} ${
                        isGroupActive(group) ? "text-primary-800" : "text-ink"
                      } hover:bg-ivory-2`}
                    >
                      {group.label}
                      <Chevron open={open} />
                    </button>
                    {open && (
                      <ul className="pl-3 pb-1 space-y-0.5">
                        {[...group.links, ...group.more].map((link) => (
                          <li key={link.to}>
                            <MenuLink
                              link={link}
                              onClick={() => setIsOpen(false)}
                              className={`block px-4 py-2.5 rounded-xl text-base text-ink-soft hover:bg-ivory-2 hover:text-ink ${focusRing}`}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              <Link
                to="/mass-schedule"
                className={`block px-4 py-3 rounded-xl text-base font-semibold text-ink hover:bg-ivory-2 ${focusRing}`}
              >
                Mass Times
              </Link>

              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  className={`block px-4 py-3 rounded-xl text-base font-semibold text-ink hover:bg-ivory-2 ${focusRing}`}
                >
                  Dashboard
                </Link>
              )}

              <Link
                to="/donations"
                className={`block px-4 py-3 rounded-xl text-base font-semibold bg-primary-600 text-white text-center hover:bg-primary-700 ${focusRing}`}
              >
                Give
              </Link>

              {user ? (
                <div className="px-2 py-2 space-y-1 bg-ivory-2 rounded-xl">
                  <div className="flex items-center space-x-3 px-2 py-2 border-b border-line">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-ink text-ivory font-semibold text-sm">
                      {getUserInitials(user)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">{getUserDisplayName(user)}</p>
                      <p className="text-xs text-ink-soft capitalize font-medium">{user.role}</p>
                    </div>
                  </div>
                  <Link
                    to="/profile"
                    className="block px-4 py-2.5 rounded-xl text-base font-medium text-ink-soft hover:bg-white hover:text-ink"
                  >
                    View Profile
                  </Link>
                  <Link
                    to="/profile/edit"
                    className="block px-4 py-2.5 rounded-xl text-base font-medium text-ink-soft hover:bg-white hover:text-ink"
                  >
                    Edit Profile
                  </Link>
                  <Link
                    to="/profile/change-password"
                    className="block px-4 py-2.5 rounded-xl text-base font-medium text-ink-soft hover:bg-white hover:text-ink"
                  >
                    Change Password
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-2.5 rounded-xl text-base font-semibold text-red-700 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                showSignIn && (
                  <Link
                    to="/login"
                    className="block px-4 py-3 rounded-xl text-base font-semibold text-ink bg-white border border-line hover:border-primary-600 text-center"
                  >
                    Sign in
                  </Link>
                )
              )}
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
