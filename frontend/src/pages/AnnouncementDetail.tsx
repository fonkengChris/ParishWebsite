import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { Loading } from '../components/ui/States';
import { card, focusRing, primaryButton, smallEyebrow } from '../components/ui/styles';
import { useAnnouncements } from '../hooks/useParishData';
import { announcementsAPI } from '../services/api';
import type { Announcement } from '../types';

/** One notice (/announcements/:id), with the latest few others below it. */
const longDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export default function AnnouncementDetail() {
  const { id } = useParams<{ id: string }>();
  const all = useAnnouncements();
  const [notice, setNotice] = useState<Announcement | null>(null);
  const [state, setState] = useState<'loading' | 'done' | 'missing'>('loading');
  const [imageOk, setImageOk] = useState(true);

  useEffect(() => {
    if (!id) return;
    setState('loading');
    setImageOk(true);
    announcementsAPI
      .getById(id)
      .then((n) => {
        setNotice(n);
        setState('done');
      })
      .catch(() => setState('missing'));
  }, [id]);

  const more = [...all]
    .filter((n) => n._id !== id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  const crumbs = (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link to="/announcements" className={`hover:text-ink hover:underline underline-offset-2 rounded ${focusRing}`}>
            Announcements
          </Link>
        </li>
        {notice && (
          <>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink font-medium line-clamp-1">
              {notice.title}
            </li>
          </>
        )}
      </ol>
    </nav>
  );

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-20">
        <div className="max-w-3xl">
          {crumbs}
          {state === 'loading' ? (
            <Loading />
          ) : state === 'missing' || !notice ? (
            <section className="py-14">
              <h1 className="font-serif font-medium text-ink text-4xl sm:text-5xl">We couldn&rsquo;t find that notice</h1>
              <p className="mt-4 text-ink-soft">It may have been taken down, or the link may be out of date.</p>
              <Link to="/announcements" className={`mt-8 ${primaryButton}`}>
                See all announcements
              </Link>
            </section>
          ) : (
            <article aria-labelledby="notice-title" className="mt-6">
              <p className={smallEyebrow}>
                <time dateTime={notice.date}>{longDate(notice.date)}</time>
              </p>
              <h1 id="notice-title" className="mt-2 font-serif font-medium text-ink leading-[1.08] tracking-tight text-[2.4rem] sm:text-5xl">
                {notice.title}
              </h1>
              {notice.image && imageOk && (
                <img
                  src={notice.image}
                  alt=""
                  onError={() => setImageOk(false)}
                  className="mt-8 w-full max-h-[28rem] object-cover rounded-2xl border border-line"
                />
              )}
              <div className="mt-8 text-lg text-ink leading-relaxed whitespace-pre-line">{notice.content}</div>
            </article>
          )}
        </div>

        {more.length > 0 && state !== 'loading' && (
          <section aria-labelledby="more-heading" className="mt-16 pt-10 border-t border-line">
            <div className="flex items-end justify-between gap-4">
              <h2 id="more-heading" className="font-serif font-medium text-ink text-2xl md:text-3xl">
                More notices
              </h2>
              <Link to="/announcements" className="text-sm font-semibold text-primary-800 hover:underline underline-offset-2">
                All announcements <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className="mt-6 grid md:grid-cols-3 gap-4">
              {more.map((n) => (
                <li key={n._id}>
                  <Link to={`/announcements/${n._id}`} className={`group block h-full ${card} p-5 hover:border-primary-600 card-lift ${focusRing}`}>
                    <span className={`block ${smallEyebrow}`}>{longDate(n.date)}</span>
                    <span className="mt-1.5 block font-serif font-semibold text-lg text-ink leading-snug group-hover:text-primary-800">{n.title}</span>
                    <span className="mt-1.5 block text-sm text-ink-soft line-clamp-2">{n.content}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Layout>
  );
}
