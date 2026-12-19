import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';
import { defaultSiteContent, fillParishTokens } from '../data/defaultSiteContent';
import { slugify } from '../data/navigation';
import { useSacramentsState } from '../hooks/useParishData';
import { telHref } from '../utils/directions';

/**
 * The sacraments landing page: one card per sacrament the parish has set up
 * (Admin → Sacraments), each leading to its own page, plus formation.
 */
const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

export default function Sacraments() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const { sacraments, loaded } = useSacramentsState();
  const t = (s: string) => fillParishTokens(s, parish);
  const intro = content.pageIntros.sacraments;
  const heading = t(intro.heading) || defaultSiteContent.pageIntros.sacraments.heading;
  const phone = parish.contact.phone?.trim();
  const card = `group flex h-full flex-col bg-white border border-line rounded-2xl p-6 hover:border-primary-600 motion-safe:transition-colors ${focus}`;

  return (
    <Layout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 lg:pt-20 lg:pb-12 text-center">
        <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">Sacraments</p>
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">{heading}</h1>
        {intro.subhead && <p className="mt-5 text-lg text-ink-soft max-w-[56ch] mx-auto">{t(intro.subhead)}</p>}
      </section>

      <section aria-label="The sacraments" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        {!loaded ? (
          <p className="text-center text-ink-soft py-10" role="status">
            Loading the sacraments…
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sacraments.map((s) => (
              <li key={s._id}>
                <Link to={`/sacraments/${slugify(s.name)}`} className={card}>
                  <span className="font-serif font-semibold text-xl text-ink leading-snug group-hover:text-primary-800">{s.name}</span>
                  {s.description && <span className="mt-1.5 text-sm text-ink-soft leading-relaxed line-clamp-2">{s.description}</span>}
                  <span className="mt-auto pt-4 text-sm font-semibold text-primary-800">
                    How to prepare <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link to="/parish-services" className={`${card} !bg-transparent lit-soft-panel`}>
                <span className="font-serif font-semibold text-xl text-primary-900 leading-snug">Formation &amp; catechesis</span>
                <span className="mt-1.5 text-sm text-ink-soft leading-relaxed">
                  For children and adults, including anyone preparing to join the Church.
                </span>
                <span className="mt-auto pt-4 text-sm font-semibold text-primary-800">
                  Formation &amp; community <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          </ul>
        )}
        {loaded && sacraments.length === 0 && (
          <p className="mt-6 text-center text-ink-soft">
            Information about each sacrament is being prepared. In the meantime, please contact the parish office.
          </p>
        )}
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-ink text-ivory rounded-3xl px-6 py-10 sm:px-10 md:px-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-[52ch]">
            <p className="text-xs tracking-[0.2em] uppercase font-bold text-gold">Not sure where to start?</p>
            <h2 className="font-serif font-medium text-3xl mt-2">Speak to the parish office</h2>
            <p className="mt-3 text-stone-ivory/80 leading-relaxed">
              The office can tell you what to bring, book a date, and put you in touch with a priest or catechist.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 flex-shrink-0">
            {phone && (
              <a
                href={telHref(phone)}
                className="inline-flex items-center px-6 py-3.5 rounded-full font-semibold bg-ivory text-ink hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Call {phone}
              </a>
            )}
            <Link
              to="/contact"
              className="inline-flex items-center px-6 py-3.5 rounded-full font-semibold border border-white/30 text-white hover:border-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Contact the office
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
