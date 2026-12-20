import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { announcementsAPI, authAPI, eventsAPI } from '../../services/api';
import { getStoredUser, clearStoredAuth } from '../../utils/auth';
import { can, type Resource } from '../../utils/permissions';
import AdminHeader from '../../components/admin/AdminHeader';
import { focusRing } from '../../components/ui/styles';
import { useLiturgicalDay } from '../../hooks/useParishData';

interface QuickLink {
  to: string;
  /** SVG path(s) for a 24×24 outline icon */
  icon: string;
  label: string;
  description: string;
  permission: Resource;
}

const GROUPS: { title: string; links: QuickLink[] }[] = [
  {
    title: 'Content',
    links: [
      { to: '/admin/announcements', icon: 'M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6', label: 'Announcements', description: 'Notices and parish news', permission: 'Announcements' },
      { to: '/admin/events', icon: 'M4 6.5h16v13H4zM4 10.5h16M8.5 4v4M15.5 4v4', label: 'Events', description: 'Gatherings and special services', permission: 'Events' },
      { to: '/admin/sermons', icon: 'M5 4.5h10a4 4 0 0 1 4 4v11H9a4 4 0 0 1-4-4zM9 9h6M9 13h6', label: 'Sermons', description: 'Homilies and catechesis', permission: 'Sermons' },
      { to: '/admin/prayers', icon: 'M12 3.5v17M7 8.5h10', label: 'Prayers', description: 'Prayers for every day and season', permission: 'Prayers' },
      { to: '/admin/gallery', icon: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5 5 5M15 9.5h.01', label: 'Gallery', description: 'Photos of parish life', permission: 'Gallery' },
      { to: '/admin/site-content', icon: 'M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4', label: 'Site content', description: 'Wording on the Home, About and other pages', permission: 'SiteContent' },
    ],
  },
  {
    title: 'Worship & sacraments',
    links: [
      { to: '/admin/mass-schedule', icon: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2', label: 'Mass schedule', description: 'Mass, Confession and Adoration times', permission: 'MassSchedule' },
      { to: '/admin/mission-stations', icon: 'M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z', label: 'Mission stations', description: 'The parish church and its stations', permission: 'MissionStations' },
      { to: '/admin/sacraments', icon: 'M12 3.5c3 3.6 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.5-6.4 5.5-10z', label: 'Sacraments', description: 'When each is celebrated and how to prepare', permission: 'Sacraments' },
      { to: '/admin/parish-services', icon: 'M4 19.5v-1a4 4 0 0 1 4-4h2M14 14.5h2a4 4 0 0 1 4 4v1M9 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM15 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', label: 'Formation', description: 'Youth formation, catechesis and communities', permission: 'ParishServices' },
      { to: '/admin/apostolates', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a5 5 0 0 1 10 0M11 20a5 5 0 0 1 10 0', label: 'Apostolates', description: 'Groups and their meeting times', permission: 'Apostolates' },
      { to: '/admin/liturgical-colors', icon: 'M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-1 2-2s-.6-1.5-.6-2.4c0-1 .8-1.6 1.8-1.6H17a3.5 3.5 0 0 0 3.5-3.5c0-4.1-3.8-7.5-8.5-7.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01', label: 'Liturgical colours', description: 'Override the colour for a particular day', permission: 'LiturgicalColors' },
    ],
  },
  {
    title: 'People & parish',
    links: [
      { to: '/admin/parishioners', icon: 'M6 4h11a1 1 0 0 1 1 1v15H7a1 1 0 0 1-1-1zM6 17h12M10 8.5h4', label: 'Parish register', description: 'Parishioner records, contacts and sacraments', permission: 'Parishioners' },
      { to: '/admin/send-message', icon: 'M4 6.5h16v11H4zM4 7l8 6 8-6', label: 'Send message', description: 'Email or WhatsApp parishioners', permission: 'Notifications' },
      { to: '/admin/donations', icon: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z', label: 'Donations', description: 'Gifts received online', permission: 'Donations' },
      { to: '/admin/users', icon: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20a7 7 0 0 1 14 0', label: 'Users', description: 'Staff accounts, roles and permissions', permission: 'Users' },
      { to: '/admin/parish-settings', icon: 'M4 20h16M6 20V10M18 20V10M12 4l8 6H4zM10 20v-5h4v5', label: 'Parish settings', description: 'Identity, contacts, branding and assets', permission: 'ParishConfig' },
    ],
  },
];

function Icon({ d, className = 'w-5 h-5' }: { d: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const liturgicalDay = useLiturgicalDay();
  const [user, setUser] = useState(getStoredUser());
  const [stats, setStats] = useState({
    announcements: 0,
    events: 0,
  });
  const [loading, setLoading] = useState(true);
  const hasFetchedRef = useRef(false);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      // Pick up role/grant changes made since sign-in, with a token that carries them
      let currentUser = getStoredUser();
      try {
        currentUser = (await authAPI.refresh()).user;
        setUser(currentUser);
      } catch {
        // Keep the stored user; the API interceptor handles a dead session
      }
      const [announcements, events] = await Promise.all([
        can(currentUser, 'Announcements') ? announcementsAPI.getAllAdmin() : [],
        can(currentUser, 'Events') ? eventsAPI.getAllAdmin() : [],
      ]);
      setStats({
        announcements: announcements.length,
        events: events.length,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const currentUser = getStoredUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/login');
      return;
    }

    // Only fetch once on mount
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchStats();
    }
  }, [navigate, fetchStats]);

  const handleLogout = () => {
    clearStoredAuth();
    navigate('/login');
  };

  if (!user) return null;

  const name = user.username || user.email;
  const statCards = [
    can(user, 'Announcements') && { to: '/admin/announcements', value: stats.announcements, label: 'Announcements' },
    can(user, 'Events') && { to: '/admin/events', value: stats.events, label: 'Events' },
  ].filter(Boolean) as { to: string; value: number; label: string }[];
  const groups = GROUPS.map((g) => ({ ...g, links: g.links.filter((l) => can(user, l.permission)) })).filter((g) => g.links.length);

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <AdminHeader
        title="Dashboard"
        back={false}
        actions={
          <>
            <Link to="/" className={`inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold text-ink bg-white border border-line rounded-lg shadow-sm hover:border-primary-600 ${focusRing}`}>
              <Icon d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z" className="w-4 h-4" />
              View the site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className={`inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold text-red-700 bg-white border border-line rounded-lg shadow-sm hover:border-red-300 hover:bg-red-50 ${focusRing}`}
            >
              <Icon d="M15 16l4-4-4-4M19 12H9M12 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6" className="w-4 h-4" />
              Sign out
            </button>
          </>
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <div>
          <p className="text-sm text-ink-soft">Welcome back</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-ink">{name}</h2>
        </div>

        {/* At a glance: counts, and today's colour (the one the whole site is wearing) */}
        <section aria-label="At a glance" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((c) => (
            <Link key={c.to} to={c.to} className={`bg-white border border-line rounded-2xl shadow-card p-6 hover:border-primary-600 card-lift ${focusRing}`}>
              <p className="font-serif text-5xl text-ink leading-none tabular-nums">{loading ? '–' : c.value}</p>
              <p className="mt-3 text-sm font-semibold text-ink-soft">{c.label}</p>
            </Link>
          ))}
          <div className="bg-ink text-ivory rounded-2xl shadow-card p-6 sm:col-span-2 flex items-center gap-5">
            <span
              className="w-12 h-12 rounded-full ring-2 ring-white/30 flex-shrink-0"
              style={{ backgroundColor: 'var(--color-primary-600)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Today</p>
              <p className="mt-1 font-serif text-2xl leading-snug">{liturgicalDay?.label ?? 'The Church\u2019s year'}</p>
              <p className="mt-1 text-sm text-stone-ivory/80">
                The site is wearing today&rsquo;s colour.{' '}
                {can(user, 'LiturgicalColors') && (
                  <Link to="/admin/liturgical-colors" className="font-semibold text-white underline underline-offset-2">
                    Change a day&rsquo;s colour
                  </Link>
                )}
              </p>
            </div>
          </div>
        </section>

        {groups.map((g) => (
          <section key={g.title} aria-labelledby={`g-${g.title}`}>
            <h2 id={`g-${g.title}`} className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700 mb-3">
              {g.title}
            </h2>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {g.links.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className={`group flex items-start gap-4 h-full bg-white border border-line rounded-2xl shadow-card p-5 hover:border-primary-600 card-lift ${focusRing}`}
                  >
                    <span className="flex items-center justify-center w-11 h-11 rounded-xl lit-soft-panel text-primary-700 flex-shrink-0">
                      <Icon d={l.icon} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-serif text-lg font-semibold text-ink group-hover:text-primary-800">{l.label}</span>
                      <span className="block mt-0.5 text-sm text-ink-soft">{l.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="text-sm text-ink-soft">
          Need help with something here? Ask your parish&rsquo;s site administrator.
        </p>
      </main>
    </div>
  );
}
