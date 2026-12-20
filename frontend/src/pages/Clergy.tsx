import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';
import { defaultSiteContent, fillParishTokens } from '../data/defaultSiteContent';
import { DEFAULT_PARISH_CONFIG } from '../data/defaultParishConfig';
import { getLeaders } from '../data/churchLeadership';
import { telHref } from '../utils/directions';

/**
 * Clergy & staff: the Holy Father and the local bishop(s) the parish is in communion
 * with (Parish Settings → leadership), then the parish's own pastoral team (Site
 * Content → About → Pastoral Team), then how to reach a priest.
 */
const eyebrow = 'text-xs tracking-[0.2em] uppercase font-bold text-primary-700';
const h2 = 'font-serif font-medium text-ink text-3xl md:text-[2.4rem] leading-tight mt-2';
const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

const initialsOf = (label: string) =>
  label
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !/^(fr|rev|very|most|msgr|sr|br|dcn|deacon)\.?$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

export default function Clergy() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const t = (s: string) => fillParishTokens(s, parish);
  const intro = content.pageIntros.clergy;
  const heading = t(intro.heading) || defaultSiteContent.pageIntros.clergy.heading;
  const subhead = t(intro.subhead);
  const team = content.about.pastoralTeam.filter((m) => (m.name || m.role || '').trim());
  const [pope, ...bishops] = getLeaders(parish);
  const diocese = parish.diocese !== DEFAULT_PARISH_CONFIG.diocese ? parish.diocese : '';
  const phone = parish.contact.phone?.trim();

  return (
    <Layout>
      {/* ============ HERO ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 lg:pt-20 lg:pb-14">
        <p className={eyebrow}>About the parish</p>
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">{heading}</h1>
        {subhead && <p className="mt-5 text-lg text-ink-soft max-w-[58ch]">{subhead}</p>}
      </section>

      {/* ============ SHEPHERDS — the Holy Father and the local bishop ============ */}
      <section aria-labelledby="shepherds-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <div className="lit-soft-panel rounded-3xl px-6 py-10 sm:px-10 md:px-14">
          <p className={eyebrow}>In communion with</p>
          <h2 id="shepherds-heading" className={h2}>
            Our shepherds
          </h2>
          <ul className="mt-8 grid sm:grid-cols-2 gap-6">
            {[pope, ...bishops].map((leader) => (
              <li key={leader.name} className="flex items-center gap-5 min-w-0">
                <span className="flex-shrink-0 flex items-center justify-center w-24 h-24 rounded-full overflow-hidden ring-2 ring-gold ring-offset-4 ring-offset-ivory-2 bg-white">
                  {leader.image ? (
                    <img src={leader.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-serif text-3xl text-gold" aria-hidden="true">
                      ✝
                    </span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block font-serif font-semibold text-xl text-ink leading-snug">{leader.name}</span>
                  {leader.title && <span className="block mt-1 text-sm text-ink-soft">{leader.title}</span>}
                </span>
              </li>
            ))}
          </ul>
          {diocese && (
            <p className="mt-8 text-sm text-ink-soft">
              {parish.name} is a parish of {diocese}.
              {parish.dioceseUrl && (
                <>
                  {' '}
                  <a
                    href={parish.dioceseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focus}`}
                  >
                    Visit the diocese<span aria-hidden="true">{' '}↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </>
              )}
            </p>
          )}
        </div>
      </section>

      {/* ============ PASTORAL TEAM ============ */}
      <section aria-labelledby="team-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <p className={eyebrow}>Those who serve</p>
        <h2 id="team-heading" className={h2}>
          Our pastoral team
        </h2>
        {team.length === 0 ? (
          <p className="mt-8 bg-white border border-line rounded-2xl shadow-card p-8 text-center text-ink-soft">
            The parish team will be introduced here soon.
          </p>
        ) : (
          <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {team.map((member, i) => {
              const label = member.name || member.role;
              return (
                <li key={i} className="bg-white border border-line rounded-2xl shadow-card overflow-hidden flex sm:flex-col">
                  {/* Phones: a small square beside the text; larger screens: a 4:3 portrait on top */}
                  <div className="flex-shrink-0 w-24 h-24 m-4 mr-0 rounded-xl overflow-hidden sm:m-0 sm:w-auto sm:h-auto sm:aspect-[4/3] sm:rounded-none bg-ivory-2 flex items-center justify-center">
                    {member.image ? (
                      <img src={member.image} alt="" className="w-full h-full object-cover object-top" />
                    ) : (
                      <span className={`font-display text-3xl sm:text-5xl ${member.name ? 'text-primary-700/80' : 'text-gold'}`} aria-hidden="true">
                        {(member.name && initialsOf(member.name)) || '✝'}
                      </span>
                    )}
                  </div>
                  <div className="p-4 sm:p-6 min-w-0">
                    <h3 className="font-serif font-semibold text-lg sm:text-xl text-ink leading-snug">{label}</h3>
                    {member.name && member.role && (
                      <p className="mt-1 text-[0.68rem] tracking-[0.16em] uppercase font-bold text-primary-700">{member.role}</p>
                    )}
                    {member.description && <p className="mt-3 text-sm text-ink-soft leading-relaxed">{t(member.description)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ============ REACHING A PRIEST ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-ink text-ivory rounded-3xl px-6 py-10 sm:px-10 md:px-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-[52ch]">
            <p className="text-xs tracking-[0.2em] uppercase font-bold text-gold">Need a priest?</p>
            <h2 className="font-serif font-medium text-3xl mt-2">For the sick and the dying</h2>
            <p className="mt-3 text-stone-ivory/80 leading-relaxed">
              Call the parish office to ask for a priest to bring the sacraments to someone who is ill, or to arrange
              Confession, a blessing or a conversation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 flex-shrink-0">
            {phone && (
              <a
                href={telHref(phone)}
                className="inline-flex items-center px-6 py-3.5 rounded-lg font-semibold bg-ivory text-ink hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Call {phone}
              </a>
            )}
            <Link
              to="/contact"
              className="inline-flex items-center px-6 py-3.5 rounded-lg font-semibold border border-white/30 text-white hover:border-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Contact the office
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
