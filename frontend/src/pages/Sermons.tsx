import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import FilterChips from '../components/ui/FilterChips';
import { EmptyState, Loading } from '../components/ui/States';
import { card, focusRing, smallEyebrow } from '../components/ui/styles';
import { sermonsAPI } from '../services/api';
import type { Sermon } from '../types';
import { useResourceHashScroll } from '../utils/resourceHashScroll';

/**
 * Sermons & catechesis (Admin → Sermons), newest first. Each opens to its full text; audio
 * and video links open where they're hosted. The stored type keeps its original spelling
 * ('catechisis'); visitors see "Catechesis".
 */
type Tab = 'all' | 'sermons' | 'catechesis';
const isCatechesis = (s: Sermon) => s.type === 'catechisis';
const longDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const Icon = ({ d }: { d: string }) => (
  <svg
    className="w-4 h-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

function SermonCard({ item, startOpen }: { item: Sermon; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const long = (item.content ?? '').length > 420;
  const media = `inline-flex items-center gap-2 px-4 py-2 rounded-full border border-line text-sm font-semibold text-ink hover:border-primary-600 ${focusRing}`;

  return (
    <li id={`resource-${item._id}`} className={`${card} overflow-hidden scroll-mt-28`}>
      <article aria-labelledby={`sermon-${item._id}`} className="sm:flex">
        {item.image && <img src={item.image} alt="" className="w-full sm:w-48 h-48 sm:h-auto object-cover flex-shrink-0" />}
        <div className="p-6 sm:p-8 min-w-0">
          <p className={smallEyebrow}>{isCatechesis(item) ? 'Catechesis' : 'Sermon'}</p>
          <h2 id={`sermon-${item._id}`} className="mt-1.5 font-serif font-semibold text-2xl text-ink leading-snug">
            {item.title}
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            {[item.preacher, longDate(item.date), item.reading].filter(Boolean).join(' · ')}
          </p>
          {item.content && (
            <div
              id={`sermon-text-${item._id}`}
              className={`mt-4 text-ink leading-relaxed whitespace-pre-wrap max-w-[64ch] ${long && !open ? 'line-clamp-4' : ''}`}
            >
              {item.content}
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {long && (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`sermon-text-${item._id}`}
                onClick={() => setOpen(!open)}
                className={`text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focusRing}`}
              >
                {open ? 'Show less' : 'Read more'}
              </button>
            )}
            {item.audioUrl && (
              <a href={item.audioUrl} target="_blank" rel="noopener noreferrer" className={media}>
                <Icon d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
                Listen<span className="sr-only"> to “{item.title}” (opens in a new tab)</span>
              </a>
            )}
            {item.videoUrl && (
              <a href={item.videoUrl} target="_blank" rel="noopener noreferrer" className={media}>
                <Icon d="M8 5.5v13l10-6.5z" />
                Watch<span className="sr-only"> “{item.title}” (opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}

export default function Sermons() {
  const [items, setItems] = useState<Sermon[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('all');
  const target = typeof window !== 'undefined' ? window.location.hash.replace('#resource-', '') : '';

  useEffect(() => {
    sermonsAPI
      .getAll()
      .then((all) => setItems([...all].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())))
      .catch((error) => console.error('Error fetching sermons:', error))
      .finally(() => setLoading(false));
  }, []);

  useResourceHashScroll(loading);

  // Opened with #resource-<id>: make sure that item's tab is showing
  useEffect(() => {
    if (loading || !target) return;
    const item = items.find((i) => i._id === target);
    if (item) setTab(isCatechesis(item) ? 'catechesis' : 'sermons');
  }, [loading, items, target]);

  const sermons = useMemo(() => items.filter((i) => !isCatechesis(i)), [items]);
  const catechesis = useMemo(() => items.filter(isCatechesis), [items]);
  const shown = tab === 'sermons' ? sermons : tab === 'catechesis' ? catechesis : items;

  return (
    <Layout>
      <PageHeader
        eyebrow="Worship"
        title="Sermons & catechesis"
        intro="Homilies from Mass and teaching on the faith from the parish clergy."
      >
        {!loading && sermons.length > 0 && catechesis.length > 0 && (
          <div className="mt-8">
            <FilterChips<Tab>
              label="Show"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'all', label: 'All', count: items.length },
                { value: 'sermons', label: 'Sermons', count: sermons.length },
                { value: 'catechesis', label: 'Catechesis', count: catechesis.length },
              ]}
            />
          </div>
        )}
      </PageHeader>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-5xl">
          {loading ? (
            <Loading />
          ) : shown.length === 0 ? (
            <EmptyState title="Sermons will appear here soon">
              Homilies and teaching from the parish will be shared here.
            </EmptyState>
          ) : (
            <ul className="space-y-5">
              {shown.map((item) => (
                <SermonCard key={item._id} item={item} startOpen={item._id === target} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layout>
  );
}
