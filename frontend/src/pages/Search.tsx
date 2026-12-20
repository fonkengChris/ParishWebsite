import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import { searchAPI } from '../services/api';
import { searchPages } from '../data/siteIndex';
import { slugify } from '../data/navigation';
import type { SearchResult, SearchResultType } from '../types';

/**
 * Site search (/search?q=…): the site's own pages (data/siteIndex.ts) plus the parish's
 * content from /api/search, grouped by kind. Results update as you type; the query lives
 * in the URL so a search can be shared or bookmarked.
 */
const GROUPS: { type: SearchResultType; label: string }[] = [
  { type: 'sacrament', label: 'Sacraments' },
  { type: 'event', label: 'Events' },
  { type: 'announcement', label: 'Announcements' },
  { type: 'sermon', label: 'Sermons & catechesis' },
  { type: 'prayer', label: 'Prayers' },
  { type: 'service', label: 'Formation & community' },
  { type: 'apostolate', label: 'Apostolates' },
  { type: 'station', label: 'Mission stations' },
];

const hrefFor = (r: SearchResult): string => {
  switch (r.type) {
    case 'announcement':
      return `/announcements/${r.id}`;
    case 'event':
      return `/events#resource-${r.id}`;
    case 'sermon':
      return `/sermons#resource-${r.id}`;
    case 'prayer':
      return `/prayers#resource-${r.id}`;
    case 'sacrament':
      return `/sacraments/${slugify(r.title)}`;
    case 'service':
      return `/parish-services#resource-${r.id}`;
    case 'apostolate':
      return `/parish-life#resource-${r.id}`;
    case 'station':
      return '/mass-schedule';
  }
};

const SUGGESTIONS = ['Mass times', 'Confession', 'Baptism', 'Parking', 'Give'];

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The text with each search word wrapped in <mark>, without touching HTML. */
function Highlight({ text, words }: { text: string; words: string[] }): ReactNode {
  if (!words.length || !text) return text;
  const re = new RegExp(`(${words.map(escapeRegex).join('|')})`, 'gi');
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-primary-100 text-inherit rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const [input, setInput] = useState(params.get('q') ?? '');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const debounce = useRef<number>();

  // Typing updates the URL after a short pause (replace, so Back leaves the page, not each letter)
  const onType = (value: string) => {
    setInput(value);
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => {
      const next = value.trim();
      setParams(next ? { q: next } : {}, { replace: true });
    }, 250);
  };
  useEffect(() => () => window.clearTimeout(debounce.current), []);

  // Keep the box in step when the URL changes from elsewhere (a suggestion, Back)
  useEffect(() => {
    setInput((current) => (current.trim() === q ? current : q));
  }, [q]);

  useEffect(() => {
    if (q.replace(/\s/g, '').length < 2) {
      setResults([]);
      setState('idle');
      return;
    }
    const controller = new AbortController();
    setState('loading');
    searchAPI
      .search(q, controller.signal)
      .then((r) => {
        setResults(r);
        setState('done');
      })
      .catch((error) => {
        if (axios.isCancel(error)) return;
        setState('error');
      });
    return () => controller.abort();
  }, [q]);

  const words = useMemo(() => q.split(/\s+/).filter((w) => w.length >= 2), [q]);
  const pages = useMemo(() => searchPages(q), [q]);
  const grouped = GROUPS.map((g) => ({ ...g, items: results.filter((r) => r.type === g.type) })).filter((g) => g.items.length);
  const total = pages.length + results.length;
  const searching = words.length > 0;

  const resultLink = `group block bg-white border border-line rounded-2xl shadow-card px-5 py-4 hover:border-primary-600 card-lift ${focus}`;

  return (
    <Layout>
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 lg:pt-20">
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl">Search</h1>
        <form
          role="search"
          className="mt-7"
          onSubmit={(e) => {
            e.preventDefault();
            window.clearTimeout(debounce.current);
            setParams(input.trim() ? { q: input.trim() } : {}, { replace: true });
          }}
        >
          <label htmlFor="site-search" className="block text-sm font-semibold text-ink mb-2">
            Search the parish website
          </label>
          <div className="relative">
            <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M20 20l-4.2-4.2" />
            </svg>
            <input
              id="site-search"
              type="search"
              value={input}
              onChange={(e) => onType(e.target.value)}
              placeholder="Baptism, Confession, parking…"
              autoFocus
              autoComplete="off"
              enterKeyHint="search"
              maxLength={100}
              className="w-full h-14 pl-12 pr-4 rounded-lg border border-line bg-white text-lg text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200"
            />
          </div>
        </form>

        <p className="mt-4 text-sm text-ink-soft min-h-[1.25rem]" role="status" aria-live="polite">
          {!searching
            ? ''
            : state === 'loading' && total === 0
              ? 'Searching…'
              : state === 'error'
                ? 'Search isn’t available just now. Showing the site’s pages only.'
                : total === 0 && state === 'done'
                  ? `Nothing found for “${q}”.`
                  : `${total} result${total === 1 ? '' : 's'} for “${q}”`}
        </p>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-10">
        {!searching && (
          <div>
            <p className="text-sm font-semibold text-ink">Try searching for</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => setParams({ q: s }, { replace: true })}
                    className={`px-4 py-2 rounded-lg border border-line bg-white text-sm font-semibold text-ink hover:border-primary-600 ${focus}`}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {pages.length > 0 && (
          <section aria-labelledby="group-pages">
            <h2 id="group-pages" className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-3">
              Pages
            </h2>
            <ul className="space-y-2.5">
              {pages.map((p) => (
                <li key={p.path}>
                  <Link to={p.path} className={resultLink}>
                    <span className="block font-serif font-semibold text-lg text-ink group-hover:text-primary-800">
                      <Highlight text={p.title} words={words} />
                    </span>
                    <span className="block mt-0.5 text-sm text-ink-soft">
                      <Highlight text={p.description} words={words} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {grouped.map((g) => (
          <section key={g.type} aria-labelledby={`group-${g.type}`}>
            <h2 id={`group-${g.type}`} className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-3">
              {g.label}
            </h2>
            <ul className="space-y-2.5">
              {g.items.map((r) => (
                <li key={`${r.type}-${r.id}`}>
                  <Link to={hrefFor(r)} className={resultLink}>
                    <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="font-serif font-semibold text-lg text-ink group-hover:text-primary-800">
                        <Highlight text={r.title} words={words} />
                      </span>
                      {r.date && (
                        <span className="text-xs font-bold text-primary-700">
                          {new Date(r.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      )}
                    </span>
                    {r.snippet && (
                      <span className="block mt-1 text-sm text-ink-soft leading-relaxed">
                        <Highlight text={r.snippet} words={words} />
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {searching && state === 'done' && total === 0 && (
          <div className="bg-white border border-line rounded-2xl shadow-card p-8 text-center">
            <p className="text-ink">Try a different word, or check the spelling.</p>
            <p className="mt-2 text-sm text-ink-soft">
              You can also{' '}
              <Link to="/contact" className="font-semibold text-primary-800 hover:underline underline-offset-2">
                ask the parish office
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
