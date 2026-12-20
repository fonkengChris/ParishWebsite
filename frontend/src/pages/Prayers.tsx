import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import FilterChips from '../components/ui/FilterChips';
import { EmptyState, Loading } from '../components/ui/States';
import { card, focusRing, smallEyebrow, textLink } from '../components/ui/styles';
import { PRAYER_CATEGORY_OPTIONS } from '../data/constants';
import { readingsUrl } from '../data/defaultSiteContent';
import { useSiteContent } from '../contexts/SiteContentContext';
import { prayersAPI } from '../services/api';
import type { Prayer } from '../types';
import { useResourceHashScroll } from '../utils/resourceHashScroll';

/**
 * Prayers (Admin → Prayers), filtered by category. Only categories that have prayers are
 * offered. A link to /prayers#resource-<id> (from search or the chat assistant) opens the
 * right category and scrolls to the prayer.
 */
export default function Prayers() {
  const { content } = useSiteContent();
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    prayersAPI
      .getAll()
      .then(setPrayers)
      .catch((error) => console.error('Error fetching prayers:', error))
      .finally(() => setLoading(false));
  }, []);

  useResourceHashScroll(loading);

  // Opened with #resource-<id>: show that prayer's category
  useEffect(() => {
    if (loading || prayers.length === 0) return;
    const hash = window.location.hash.slice(1);
    if (!hash.startsWith('resource-')) return;
    const prayer = prayers.find((item) => item._id === hash.replace('resource-', ''));
    setSelectedCategory(prayer?.category ?? 'all');
  }, [loading, prayers]);

  const labelOf = (category?: string) => PRAYER_CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? 'Other';
  const options = useMemo(() => {
    const present = PRAYER_CATEGORY_OPTIONS.filter((c) => prayers.some((p) => (p.category ?? 'other') === c.value)).map((c) => ({
      value: c.value as string,
      label: c.label,
      count: prayers.filter((p) => (p.category ?? 'other') === c.value).length,
    }));
    return [{ value: 'all', label: 'All prayers', count: prayers.length }, ...present];
  }, [prayers]);

  const shown = selectedCategory === 'all' ? prayers : prayers.filter((p) => (p.category ?? 'other') === selectedCategory);

  return (
    <Layout>
      <PageHeader eyebrow="Worship" title="Prayers" intro="Prayers of the Church for the morning and evening, for the saints and seasons, and for every need.">
        {!loading && options.length > 2 && (
          <div className="mt-8">
            <FilterChips label="Show prayers" options={options} value={selectedCategory} onChange={setSelectedCategory} />
          </div>
        )}
      </PageHeader>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[1fr_18rem] gap-10 lg:gap-14 items-start">
        <div className="min-w-0">
          {loading ? (
            <Loading label="Loading prayers…" />
          ) : shown.length === 0 ? (
            <EmptyState title="Prayers will appear here soon" />
          ) : (
            <ul className="space-y-4">
              {shown.map((prayer) => (
                <li key={prayer._id} id={`resource-${prayer._id}`} className={`${card} p-6 sm:p-8 scroll-mt-28`}>
                  <article aria-labelledby={`prayer-${prayer._id}`}>
                    <p className={smallEyebrow}>{labelOf(prayer.category)}</p>
                    <h2 id={`prayer-${prayer._id}`} className="mt-1.5 font-serif font-semibold text-2xl sm:text-3xl text-ink leading-snug">
                      {prayer.title}
                    </h2>
                    <div className="mt-4 font-serif text-lg text-ink leading-relaxed whitespace-pre-wrap max-w-[62ch]">{prayer.content}</div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 space-y-4">
          <div className={`${card} p-6`}>
            <p className={smallEyebrow}>Pray with the Church</p>
            <ul className="mt-3 divide-y divide-line">
              {[
                { to: '/order-of-the-mass', label: 'Order of the Mass' },
                { to: '/confession#prayers', label: 'Prayers for Confession' },
                { to: '/benediction', label: 'Adoration & Benediction' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={`block py-2.5 font-serif text-lg text-ink hover:text-primary-800 rounded ${focusRing}`}>
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={readingsUrl(content)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block py-2.5 font-serif text-lg text-ink hover:text-primary-800 rounded ${focusRing}`}
                >
                  Today&rsquo;s readings<span aria-hidden="true">{' '}↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </div>
          <p className="text-sm text-ink-soft px-1">
            Looking for a particular prayer?{' '}
            <Link to="/search" className={textLink}>
              Search the site
            </Link>
            .
          </p>
        </aside>
      </div>
    </Layout>
  );
}
