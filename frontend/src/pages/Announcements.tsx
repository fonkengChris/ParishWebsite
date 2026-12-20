import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { EmptyState, Loading } from '../components/ui/States';
import { card, focusRing, smallEyebrow } from '../components/ui/styles';
import { announcementsAPI } from '../services/api';
import { cache, CACHE_KEYS } from '../utils/cache';
import type { Announcement } from '../types';

/** Notices (Admin → Announcements), newest first; each opens to its own page. */
const noticeDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

function Thumb({ src }: { src: string }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return <img src={src} alt="" loading="lazy" onError={() => setOk(false)} className="w-full sm:w-44 h-40 sm:h-auto object-cover flex-shrink-0" />;
}

export default function Announcements() {
  const [notices, setNotices] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cached = cache.get<Announcement[]>(CACHE_KEYS.ANNOUNCEMENTS);
    if (cached) {
      setNotices(cached);
      setLoading(false);
      return;
    }
    announcementsAPI
      .getAll()
      .then((data) => {
        setNotices(data);
        cache.set(CACHE_KEYS.ANNOUNCEMENTS, data, 5 * 60 * 1000);
      })
      .catch((error) => console.error('Error fetching announcements:', error))
      .finally(() => setLoading(false));
  }, []);

  const sorted = useMemo(() => [...notices].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [notices]);

  return (
    <Layout>
      <PageHeader eyebrow="Parish life" title="Announcements" intro="Notices and news from the parish." />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-4xl">
          {loading ? (
            <Loading label="Loading announcements…" />
          ) : sorted.length === 0 ? (
            <EmptyState title="No notices this week">
              Please check back soon, or see{' '}
              <Link to="/events" className="font-semibold text-primary-800 hover:underline underline-offset-2">
                what&rsquo;s coming up
              </Link>
              .
            </EmptyState>
          ) : (
            <ul className="space-y-4">
              {sorted.map((n) => (
                <li key={n._id}>
                  <Link to={`/announcements/${n._id}`} className={`group flex flex-col sm:flex-row overflow-hidden ${card} hover:border-primary-600 card-lift ${focusRing}`}>
                    {n.image && <Thumb src={n.image} />}
                    <span className="block p-5 sm:p-6 min-w-0">
                      <span className={`block ${smallEyebrow}`}>
                        <time dateTime={n.date}>{noticeDate(n.date)}</time>
                      </span>
                      <span className="mt-1.5 block font-serif font-semibold text-xl sm:text-2xl text-ink leading-snug group-hover:text-primary-800">
                        {n.title}
                      </span>
                      <span className="mt-2 block text-ink-soft leading-relaxed line-clamp-2">{n.content}</span>
                      <span className="mt-3 block text-sm font-semibold text-primary-800">
                        Read the notice <span aria-hidden="true">→</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layout>
  );
}
