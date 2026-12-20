import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { useParish } from '../contexts/ParishContext';
import { slugify } from '../data/navigation';
import { useParishSchedule, useSacramentsState } from '../hooks/useParishData';
import { telHref } from '../utils/directions';
import { formatTime, ofType } from '../utils/schedule';
import { toLines } from '../utils/text';

/**
 * One sacrament (/sacraments/:slug): when it is celebrated, how to prepare (one step
 * per line of the admin's "procedure"), and who to speak to. Reconciliation also shows
 * the parish church's Confession times; the Anointing of the Sick says to call at once.
 */
const eyebrow = 'text-[0.68rem] tracking-[0.18em] uppercase font-bold text-primary-700';
const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

const DAY_NAME: Record<string, string> = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};

export default function SacramentDetail() {
  const { slug = '' } = useParams();
  const { parish } = useParish();
  const { sacraments, loaded } = useSacramentsState();
  const { entries } = useParishSchedule();
  const sacrament = sacraments.find((s) => slugify(s.name) === slug);
  const others = sacraments.filter((s) => s !== sacrament);

  const phone = parish.contact.phone?.trim();
  const email = parish.contact.email?.trim();
  const hours = parish.contact.officeHours.filter(Boolean);

  if (!loaded) {
    return (
      <Layout>
        <p className="max-w-7xl mx-auto px-4 py-24 text-center text-ink-soft" role="status">
          Loading…
        </p>
      </Layout>
    );
  }

  if (!sacrament) {
    return (
      <Layout>
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">Sacraments</p>
          <h1 className="font-serif font-medium text-ink text-4xl sm:text-5xl mt-3">We couldn&rsquo;t find that page</h1>
          <p className="mt-4 text-ink-soft">The sacrament you were looking for may have moved.</p>
          <Link
            to="/sacraments"
            className={`mt-8 inline-flex px-6 py-3.5 rounded-lg font-semibold text-white bg-primary-600 hover:bg-primary-700 ${focus}`}
          >
            See all the sacraments
          </Link>
        </section>
      </Layout>
    );
  }

  const steps = toLines(sacrament.procedure);
  const isConfession = /reconciliation|confession|penance/i.test(sacrament.name);
  const isAnointing = /anointing/i.test(sacrament.name);
  const confessions = isConfession ? ofType(entries, 'Confession') : [];

  return (
    <Layout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 lg:pt-14">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/sacraments" className={`hover:text-ink hover:underline underline-offset-2 rounded ${focus}`}>
                Sacraments
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink font-medium">
              {sacrament.name}
            </li>
          </ol>
        </nav>
        <h1 className="mt-6 font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl">{sacrament.name}</h1>
        {sacrament.description && <p className="mt-5 text-xl text-ink-soft max-w-[52ch] leading-relaxed">{sacrament.description}</p>}
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[1fr_22rem] gap-10 lg:gap-14 items-start">
        <div className="space-y-8 min-w-0">
          {isAnointing && (
            <div role="note" className="bg-ink text-ivory rounded-2xl p-6 sm:p-7">
              <p className="text-xs tracking-[0.2em] uppercase font-bold text-gold">Someone seriously ill?</p>
              <p className="mt-2 font-serif text-2xl">Call the parish straight away</p>
              <p className="mt-2 text-stone-ivory/80 leading-relaxed">
                For someone who is seriously ill, about to have major surgery, or near death, don&rsquo;t wait: ask for a
                priest as soon as you can.
              </p>
              {phone && (
                <a
                  href={telHref(phone)}
                  className="mt-5 inline-flex px-6 py-3 rounded-lg font-semibold bg-ivory text-ink hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  Call {phone}
                </a>
              )}
            </div>
          )}

          {isConfession && (
            <section aria-labelledby="times-heading" className="lit-soft-panel rounded-2xl p-6 sm:p-7">
              <h2 id="times-heading" className={eyebrow}>
                Confession times
              </h2>
              {confessions.length ? (
                <ul className="mt-3 space-y-1.5">
                  {confessions.map((c) => (
                    <li key={c._id} className="font-serif text-xl text-ink">
                      {DAY_NAME[c.dayOfWeek] ?? c.dayOfWeek}, {formatTime(c.time)}
                      {c.description && <span className="ml-2 font-sans text-sm text-ink-soft">{c.description}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-ink">By appointment with a priest.</p>
              )}
              <Link to="/confession" className={`mt-4 inline-block text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focus}`}>
                How to go to Confession <span aria-hidden="true">→</span>
              </Link>
            </section>
          )}

          {sacrament.availability && (
            <section aria-labelledby="when-heading">
              <h2 id="when-heading" className="font-serif font-medium text-ink text-2xl md:text-3xl">
                When it is celebrated
              </h2>
              <p className="mt-3 text-ink-soft text-lg leading-relaxed whitespace-pre-line">{sacrament.availability}</p>
            </section>
          )}

          {steps.length > 0 && (
            <section aria-labelledby="prepare-heading">
              <h2 id="prepare-heading" className="font-serif font-medium text-ink text-2xl md:text-3xl">
                How to prepare
              </h2>
              <ol className="mt-5 space-y-3">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-4 bg-white border border-line rounded-2xl shadow-card p-5">
                    <span className="font-serif text-2xl leading-none text-primary-700 w-7 flex-shrink-0" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="text-ink leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {!sacrament.availability && steps.length === 0 && !isConfession && (
            <p className="text-ink-soft text-lg">
              Please contact the parish office to find out how to prepare for {sacrament.name.toLowerCase()}.
            </p>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-28">
          <section aria-labelledby="speak-heading" className="bg-white border border-line rounded-2xl shadow-card p-6">
            <h2 id="speak-heading" className={eyebrow}>
              Who to speak to
            </h2>
            <p className="mt-2 font-serif text-xl text-ink">The parish office</p>
            <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
              {phone && (
                <li>
                  <a href={telHref(phone)} className={`text-ink hover:underline underline-offset-2 rounded ${focus}`}>
                    {phone}
                  </a>
                </li>
              )}
              {email && (
                <li>
                  <a href={`mailto:${email}`} className={`text-ink hover:underline underline-offset-2 rounded break-all ${focus}`}>
                    {email}
                  </a>
                </li>
              )}
              {hours.length > 0 && <li>Office: {hours.join(' · ')}</li>}
            </ul>
            <Link
              to="/contact"
              className={`mt-5 flex justify-center px-5 py-3 rounded-lg font-semibold text-white bg-primary-600 hover:bg-primary-700 ${focus}`}
            >
              Contact the office
            </Link>
          </section>

          {others.length > 0 && (
            <nav aria-labelledby="others-heading" className="bg-ivory-2 border border-line rounded-2xl p-6">
              <h2 id="others-heading" className={eyebrow}>
                Other sacraments
              </h2>
              <ul className="mt-3 divide-y divide-line">
                {others.map((s) => (
                  <li key={s._id}>
                    <Link
                      to={`/sacraments/${slugify(s.name)}`}
                      className={`block py-2.5 font-serif text-lg text-ink hover:text-primary-800 rounded ${focus}`}
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>
      </div>
    </Layout>
  );
}
