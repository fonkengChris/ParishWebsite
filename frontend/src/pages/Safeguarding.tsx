import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';
import { fillParishTokens } from '../data/defaultSiteContent';
import { DEFAULT_PARISH_CONFIG } from '../data/defaultParishConfig';
import { telHref } from '../utils/directions';

/**
 * Safeguarding (/safeguarding): the parish's commitment, what to do in an emergency, and
 * who to tell about a concern. Every contact comes from Site Content → Safeguarding page
 * and is hidden when blank; the parish office is always there as a way in.
 */
const eyebrow = 'text-xs tracking-[0.2em] uppercase font-bold text-primary-700';
const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';
const link = `font-semibold text-primary-800 hover:underline underline-offset-2 rounded break-words ${focus}`;

export default function Safeguarding() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const sg = content.safeguarding;
  const t = (s: string) => fillParishTokens(s, parish);

  const officer = {
    name: sg.officerName.trim(),
    phone: sg.officerPhone.trim(),
    email: sg.officerEmail.trim(),
  };
  const hasOfficer = Boolean(officer.name || officer.phone || officer.email);
  const hasDiocese = Boolean(sg.dioceseContact.trim() || sg.dioceseUrl.trim());
  const diocese = parish.diocese !== DEFAULT_PARISH_CONFIG.diocese ? parish.diocese : 'the diocese';
  const office = { phone: parish.contact.phone?.trim(), email: parish.contact.email?.trim() };

  return (
    <Layout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 lg:pt-20">
        <p className={eyebrow}>Keeping everyone safe</p>
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">Safeguarding</h1>
        {sg.statement && <p className="mt-6 text-lg text-ink-soft leading-relaxed max-w-[62ch]">{t(sg.statement)}</p>}
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-10">
        {sg.emergency && (
          <div role="note" className="bg-ink text-ivory rounded-2xl p-6 sm:p-8">
            <p className="text-xs tracking-[0.2em] uppercase font-bold text-gold">In an emergency</p>
            <p className="mt-2 font-serif text-2xl leading-snug whitespace-pre-line">{t(sg.emergency)}</p>
          </div>
        )}

        <section aria-labelledby="report-heading">
          <h2 id="report-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.4rem] leading-tight">
            How to raise a concern
          </h2>
          <p className="mt-3 text-ink-soft leading-relaxed max-w-[62ch]">
            If you are worried about a child, a young person or an adult at risk, or about how someone in the parish is
            behaving, please tell someone. You don&rsquo;t need to be certain that something is wrong, and you can always go
            straight to the police.
          </p>

          <ul className="mt-7 grid md:grid-cols-2 gap-4">
            {hasOfficer && (
              <li className="bg-white border border-line rounded-2xl shadow-card p-6">
                <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700">Parish safeguarding contact</p>
                {officer.name && <p className="mt-2 font-serif text-xl text-ink">{officer.name}</p>}
                <ul className="mt-2 space-y-1 text-sm">
                  {officer.phone && (
                    <li>
                      <a href={telHref(officer.phone)} className={link}>
                        {officer.phone}
                      </a>
                    </li>
                  )}
                  {officer.email && (
                    <li>
                      <a href={`mailto:${officer.email}`} className={link}>
                        {officer.email}
                      </a>
                    </li>
                  )}
                </ul>
              </li>
            )}

            {hasDiocese && (
              <li className="bg-white border border-line rounded-2xl shadow-card p-6">
                <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700">Diocesan safeguarding office</p>
                {sg.dioceseContact && <p className="mt-2 text-ink leading-relaxed whitespace-pre-line">{t(sg.dioceseContact)}</p>}
                {sg.dioceseUrl && (
                  <a href={sg.dioceseUrl} target="_blank" rel="noopener noreferrer" className={`mt-3 inline-block text-sm ${link}`}>
                    Safeguarding in {diocese}
                    <span aria-hidden="true">{' '}↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </li>
            )}

            <li className="lit-soft-panel rounded-2xl p-6">
              <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700">The parish office</p>
              <p className="mt-2 text-ink leading-relaxed">
                {hasOfficer || hasDiocese
                  ? 'You can also speak to the parish priest or the office, who will pass your concern on.'
                  : 'Speak to the parish priest or the office, who will pass your concern to the right people.'}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {office.phone && (
                  <li>
                    <a href={telHref(office.phone)} className={link}>
                      {office.phone}
                    </a>
                  </li>
                )}
                {office.email && (
                  <li>
                    <a href={`mailto:${office.email}`} className={link}>
                      {office.email}
                    </a>
                  </li>
                )}
                <li>
                  <Link to="/contact" className={link}>
                    Contact the office
                  </Link>
                </li>
              </ul>
            </li>
          </ul>
        </section>

        <section aria-labelledby="next-heading" className="bg-white border border-line rounded-2xl shadow-card p-6 sm:p-8">
          <h2 id="next-heading" className="font-serif font-medium text-ink text-2xl md:text-3xl">
            What happens next
          </h2>
          <p className="mt-3 text-ink-soft leading-relaxed">
            Your concern will be listened to and taken seriously, and passed to the people responsible for acting on it.
            {sg.policyUrl ? ' The full procedure is set out in our safeguarding policy.' : ''}
          </p>
          {sg.policyUrl && (
            <a
              href={sg.policyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-5 inline-flex px-6 py-3 rounded-lg font-semibold text-white bg-primary-600 hover:bg-primary-700 ${focus}`}
            >
              Read the safeguarding policy<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </section>
      </div>
    </Layout>
  );
}
