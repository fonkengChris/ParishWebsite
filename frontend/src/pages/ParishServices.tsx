import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import { parishServicesAPI } from '../services/api';
import { slugify } from '../data/navigation';
import { useParish } from '../contexts/ParishContext';
import { useSacraments } from '../hooks/useParishData';
import { toLines } from '../utils/text';
import type { ParishService } from '../types';

/**
 * Formation & community (/parish-services): youth formation, catechesis, small
 * Christian communities and outreach (Admin → Parish Services). The sacraments have
 * their own pages under /sacraments; old links to /parish-services#<sacrament> go there.
 */
export default function ParishServices() {
  const { parish } = useParish();
  const { hash } = useLocation();
  const sacraments = useSacraments();
  const [services, setServices] = useState<ParishService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    parishServicesAPI
      .getAll()
      .then(setServices)
      .catch((error) => console.error('Error fetching parish services:', error))
      .finally(() => setLoading(false));
  }, []);

  // Old links: /parish-services#sacraments and /parish-services#baptism
  const anchor = decodeURIComponent(hash.slice(1));
  if (anchor === 'sacraments') return <Navigate to="/sacraments" replace />;
  const moved = anchor && sacraments.find((s) => slugify(s.name) === anchor);
  if (moved) return <Navigate to={`/sacraments/${anchor}`} replace />;

  return (
    <Layout>
      {/* Header */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10 text-center">
        <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-3">
          Parish Services
        </p>
        <h1 className="font-serif font-medium text-ink leading-[1.05] tracking-tight text-[2.5rem] sm:text-6xl mb-5">
          Formation &amp; Community
        </h1>
        <p className="text-ink-soft text-lg max-w-2xl mx-auto leading-relaxed">
          From youth formation and catechesis to small Christian communities and outreach, here is how{' '}
          {parish.name} accompanies you at every step of your faith journey.
        </p>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <Link
          to="/sacraments"
          className="group mb-12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 lit-soft-panel rounded-2xl p-6 sm:px-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
        >
          <span>
            <span className="block font-serif font-semibold text-xl text-primary-900">Preparing for a sacrament?</span>
            <span className="block mt-0.5 text-sm text-ink-soft">
              Baptism, First Communion, Confirmation, marriage and more each have their own page.
            </span>
          </span>
          <span className="text-sm font-semibold text-primary-800 group-hover:underline underline-offset-2">
            The sacraments <span aria-hidden="true">→</span>
          </span>
        </Link>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-flex flex-col items-center">
              <div className="animate-spin rounded-full h-14 w-14 border-4 border-primary-200 border-t-primary-600 mb-4"></div>
              <p className="text-ink-soft text-lg font-medium">Loading services…</p>
            </div>
          </div>
        ) : (
          <>
            {/* Formation & Community */}
            {services.length === 0 && (
              <p className="mb-16 bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
                Details of parish formation and groups are being prepared. Please contact the parish office in the meantime.
              </p>
            )}
            {services.length > 0 && (
              <section id="formation" className="scroll-mt-24 mb-16">
                <div className="mb-6">
                  <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">
                    Growing Together
                  </p>
                  <h2 className="font-serif font-medium text-ink text-3xl md:text-4xl">
                    Formation &amp; Community
                  </h2>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {services.map((service) => {
                    const points = toLines(service.details);
                    return (
                      <article
                        key={service._id}
                        id={`resource-${service._id}`}
                        className="scroll-mt-28 flex flex-col bg-white border border-line rounded-2xl shadow-card p-7"
                      >
                        <h3 className="font-serif text-xl md:text-2xl font-semibold text-ink mb-2">
                          {service.name}
                        </h3>
                        {service.description && (
                          <p className="text-ink-soft leading-relaxed mb-4">
                            {service.description}
                          </p>
                        )}
                        {points.length > 0 && (
                          <ul className="mt-auto space-y-2.5 pt-2">
                            {points.map((point, i) => (
                              <li key={i} className="flex items-start gap-3 text-sm text-ink">
                                <span className="text-gold font-bold mt-0.5" aria-hidden="true">
                                  ✦
                                </span>
                                <span className="leading-relaxed">{point}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {/* Closing panel */}
        <section className="lit-soft-panel rounded-3xl p-8 md:p-10 mt-2">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700 mb-3">
            Need More Information?
          </p>
          <h2 className="font-serif text-2xl md:text-3xl font-medium text-ink mb-4">
            We are here to guide you
          </h2>
          <p className="text-ink-soft leading-relaxed max-w-2xl mb-6">
            To request a sacrament, join a group, or ask any question, please contact the parish
            office. We would be glad to walk with you through these important moments in your faith
            journey.
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/20 transition-all duration-200"
          >
            Contact the Parish Office
            <span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>
    </Layout>
  );
}
