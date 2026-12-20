import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';
import { fillParishTokens } from '../data/defaultSiteContent';
import { telHref } from '../utils/directions';

/**
 * Accessibility statement (/accessibility). "What this website does" describes the
 * software itself, so it lives here in code; the statement, the known limitations and the
 * review date are the parish's to edit (Site Content → Accessibility page).
 */
const FEATURES: { title: string; body: string }[] = [
  {
    title: 'Use it with a keyboard',
    body: 'Every link, menu and button can be reached with the Tab key, and you can always see where you are.',
  },
  {
    title: 'Menus that behave',
    body: 'Menus close with the Escape key, and the full-screen phone menu keeps your place while it is open.',
  },
  {
    title: 'Built for screen readers',
    body: 'Pages are organised with headings and landmarks, buttons say what they do, and decorative images are hidden.',
  },
  {
    title: 'Not just colour',
    body: 'Wherever colour carries meaning, such as the colours of the liturgy, it is also written in words.',
  },
  {
    title: 'Less movement',
    body: 'If you ask your device to reduce motion, animations and smooth scrolling are switched off.',
  },
  {
    title: 'Any screen, any size',
    body: 'The site works on phones, tablets and computers, and you can enlarge the text with your browser’s zoom.',
  },
];

const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';
const link = `font-semibold text-primary-800 hover:underline underline-offset-2 rounded break-words ${focus}`;

export default function Accessibility() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const a11y = content.accessibility;
  const t = (s: string) => fillParishTokens(s, parish);
  const limitations = a11y.limitations.filter((l) => l.trim());
  const phone = parish.contact.phone?.trim();
  const email = parish.contact.email?.trim();

  return (
    <Layout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 lg:pt-20">
        <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">For everyone</p>
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">Accessibility</h1>
        {a11y.statement && <p className="mt-6 text-lg text-ink-soft leading-relaxed max-w-[62ch]">{t(a11y.statement)}</p>}
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-12">
        <section aria-labelledby="does-heading">
          <h2 id="does-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.4rem] leading-tight">
            What this website does
          </h2>
          <ul className="mt-7 grid sm:grid-cols-2 gap-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="bg-white border border-line rounded-2xl shadow-card p-6">
                <h3 className="font-serif font-semibold text-xl text-ink">{f.title}</h3>
                <p className="mt-1.5 text-ink-soft leading-relaxed">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {limitations.length > 0 && (
          <section aria-labelledby="limits-heading">
            <h2 id="limits-heading" className="font-serif font-medium text-ink text-3xl md:text-[2.4rem] leading-tight">
              What we are still working on
            </h2>
            <ul className="mt-6 space-y-3">
              {limitations.map((l, i) => (
                <li key={i} className="flex gap-3 text-ink leading-relaxed">
                  <span className="text-gold font-bold mt-0.5" aria-hidden="true">
                    ✦
                  </span>
                  <span>{t(l)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="help-heading" className="lit-soft-panel rounded-3xl p-6 sm:p-10">
          <h2 id="help-heading" className="font-serif font-medium text-ink text-3xl leading-tight">
            Need help, or found a problem?
          </h2>
          <p className="mt-3 text-ink-soft leading-relaxed max-w-[58ch]">
            If you can&rsquo;t find something, or part of the site doesn&rsquo;t work for you, tell the parish office. We will
            help you get what you need, and use what you tell us to improve the site.
          </p>
          <ul className="mt-5 space-y-1.5">
            {phone && (
              <li>
                <a href={telHref(phone)} className={link}>
                  {phone}
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className={link}>
                  {email}
                </a>
              </li>
            )}
            <li>
              <Link to="/contact" className={link}>
                Contact the parish office
              </Link>
            </li>
          </ul>
        </section>

        {a11y.reviewed.trim() && (
          <p className="text-sm text-ink-soft">Last reviewed: {a11y.reviewed.trim()}</p>
        )}
      </div>
    </Layout>
  );
}
