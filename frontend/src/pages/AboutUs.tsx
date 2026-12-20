import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { DEFAULT_PARISH_CONFIG } from '../data/defaultParishConfig';
import LazyImage from '../components/LazyImage';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';
import { fillParishTokens } from '../data/defaultSiteContent';
import { galleryAPI } from '../services/api';
import { cache, CACHE_KEYS } from '../utils/cache';
import type { GalleryItem } from '../types';

export default function AboutUs() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const about = content.about;
  const t = (s: string) => fillParishTokens(s, parish);

  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // The photo viewer: Escape closes it, focus moves in and back, the page behind doesn't scroll
  useEffect(() => {
    if (!selectedItem) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
      if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      openerRef.current?.focus();
    };
  }, [selectedItem]);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const cachedData = cache.get<GalleryItem[]>(CACHE_KEYS.GALLERY);
        if (cachedData) {
          setGalleryItems(cachedData);
          setGalleryLoading(false);
          return;
        }
        const data = await galleryAPI.getAll();
        setGalleryItems(data);
        cache.set(CACHE_KEYS.GALLERY, data, 5 * 60 * 1000);
      } catch (error) {
        console.error('Error fetching gallery items:', error);
      } finally {
        setGalleryLoading(false);
      }
    };
    fetchItems();
  }, []);

  return (
    <Layout>
      <PageHeader
        narrow
        eyebrow={parish.diocese !== DEFAULT_PARISH_CONFIG.diocese ? parish.diocese : 'About the parish'}
        title={parish.name}
        intro={about.subHero}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* History */}
        <section className="mb-16">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">Our Story</p>
          <h2 className="font-serif font-medium text-ink text-3xl md:text-4xl mb-6">Our History</h2>
          <div className="bg-white border border-line rounded-3xl shadow-card p-8 md:p-10 space-y-4">
            {about.historyParagraphs.map((para, i) => (
              <p key={i} className="text-ink-soft leading-relaxed text-lg">
                {t(para)}
              </p>
            ))}
          </div>
        </section>

        {/* Mission */}
        <section className="mb-16">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">What Drives Us</p>
          <h2 className="font-serif font-medium text-ink text-3xl md:text-4xl mb-6">Our Mission</h2>
          <div className="lit-soft-panel rounded-3xl p-8 md:p-10">
            <p className="text-ink font-semibold text-lg mb-6">{about.missionIntro}</p>
            <ul className="space-y-4 text-ink-soft text-lg">
              {about.missionPoints.map((point, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="text-primary-600 font-serif text-xl mt-0.5" aria-hidden="true">
                    ✝
                  </span>
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pastoral Team — the full introductions live on /clergy */}
        <section className="mb-16">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">Those Who Serve</p>
          <h2 className="font-serif font-medium text-ink text-3xl md:text-4xl mb-6">Pastoral Team</h2>
          <Link
            to="/clergy"
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-white border border-line rounded-2xl shadow-card p-7 hover:border-primary-600 card-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
          >
            <span>
              <span className="block font-serif font-semibold text-xl text-ink group-hover:text-primary-800">
                Meet our clergy &amp; staff <span aria-hidden="true">→</span>
              </span>
              <span className="block mt-1 text-ink-soft">
                {about.pastoralTeam
                  .map((m) => m.name || m.role)
                  .filter(Boolean)
                  .slice(0, 4)
                  .join(' · ') || 'The priests, deacons and staff who serve the parish.'}
              </span>
            </span>
          </Link>
        </section>

        {/* Gallery */}
        <section id="gallery" className="mb-16 scroll-mt-24">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">In Pictures</p>
          <h2 className="font-serif font-medium text-ink text-3xl md:text-4xl mb-6">Parish Gallery</h2>

          {galleryLoading ? (
            <div className="text-center py-16">
              <div className="inline-flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600 mb-4"></div>
                <p className="text-ink-soft font-medium">Loading gallery…</p>
              </div>
            </div>
          ) : galleryItems.length === 0 ? (
            <div className="text-center py-16 bg-ivory-2 rounded-3xl border border-line">
              <p className="text-4xl text-gold mb-3" aria-hidden="true">✝</p>
              <p className="text-ink-soft font-medium">No gallery images at this time.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {galleryItems.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={(e) => {
                    openerRef.current = e.currentTarget;
                    setSelectedItem(item);
                  }}
                  aria-label={`View the photo: ${item.title}`}
                  className="group text-left bg-white border border-line rounded-2xl shadow-card overflow-hidden hover:border-primary-600 card-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                >
                  <div className="relative overflow-hidden">
                    <LazyImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-56 object-cover motion-safe:group-hover:scale-105 motion-safe:transition-transform motion-safe:duration-300"
                      onError={(e) => {
                        (e.currentTarget.closest('li, button') as HTMLElement | null)?.style.setProperty('display', 'none');
                      }}
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-serif font-semibold text-ink group-hover:text-primary-700 transition-colors">
                      {item.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Get in Touch */}
        <section className="bg-stone text-stone-ivory rounded-3xl p-8 md:p-10 text-center">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-gold mb-3">Get in Touch</p>
          <p className="text-stone-ivory text-lg leading-relaxed max-w-xl mx-auto">
            {t(about.getInTouch)}
          </p>
          <Link
            to="/contact"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-stone bg-primary-400 hover:brightness-110 transition-all duration-200"
          >
            Contact the Office <span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>

      {/* Lightbox modal for full-size gallery image */}
      {selectedItem && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[80] p-4 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
        >
          <div className="max-w-5xl w-full relative" onClick={(e) => e.stopPropagation()}>
            <img
              src={selectedItem.imageUrl}
              alt={selectedItem.title}
              className="w-full h-auto rounded-2xl shadow-2xl"
            />
            <div className="bg-white p-6 rounded-b-2xl shadow-lg">
              <h3 className="font-serif text-2xl font-semibold text-ink">{selectedItem.title}</h3>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label="Close the photo"
              className="absolute top-4 right-4 text-white bg-black/60 rounded-full p-3 hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}
