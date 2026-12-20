import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import Disclosure from '../components/ui/Disclosure';
import LiturgyText from '../components/ui/LiturgyText';
import { card, focusRing, h2, smallEyebrow, textLink } from '../components/ui/styles';
import { confessionPrayers, confessionReminders, confessionSteps, examinationOfConscience } from '../data/confessionData';
import { useParishSchedule } from '../hooks/useParishData';
import { formatTime, ofType } from '../utils/schedule';

/**
 * Confession: the parish's Confession times (from the schedule), what the sacrament is,
 * how to go step by step, the prayers, an examination of conscience and a few reminders.
 */
const DAY: Record<string, string> = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};

const SECTIONS = [
  { id: 'what', label: 'What it is' },
  { id: 'how', label: 'How to go' },
  { id: 'prayers', label: 'Prayers' },
  { id: 'examination', label: 'Examination of conscience' },
  { id: 'reminders', label: 'Good to know' },
];

export default function Confession() {
  const { entries, loaded } = useParishSchedule();
  const times = ofType(entries, 'Confession');

  return (
    <Layout>
      <PageHeader
        eyebrow="Worship"
        title="Confession"
        intro="The Sacrament of Reconciliation: God's mercy and forgiveness, and a fresh start. Here is when to come and how to make a good confession."
      >
        <nav aria-label="On this page" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className={`inline-block px-4 py-2 rounded-full border border-line bg-white text-sm font-semibold text-ink hover:border-primary-600 ${focusRing}`}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHeader>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[1fr_20rem] gap-10 lg:gap-14 items-start">
        <div className="space-y-16 min-w-0">
          <section id="what" aria-labelledby="what-heading" className="scroll-mt-28">
            <h2 id="what-heading" className={h2}>
              What is Confession?
            </h2>
            <div className="mt-5 space-y-4 text-lg text-ink-soft leading-relaxed max-w-[62ch]">
              <p>
                The Sacrament of Reconciliation, also called Confession or Penance, is one of the seven sacraments of the
                Church. Through it we receive God&rsquo;s forgiveness for the sins we have committed after Baptism.
              </p>
              <blockquote className="border-l-2 border-gold pl-5 font-serif italic text-xl text-ink">
                &ldquo;Receive the Holy Spirit. If you forgive the sins of any, they are forgiven; if you retain the sins of
                any, they are retained.&rdquo;
                <footer className="mt-1 not-italic font-sans text-sm text-ink-soft">John 20:22–23</footer>
              </blockquote>
              <p>
                The sacrament reconciles us with God and with the Church, restores the grace lost through sin, and gives us
                strength to resist temptation in the future.
              </p>
            </div>
          </section>

          <section id="how" aria-labelledby="how-heading" className="scroll-mt-28">
            <h2 id="how-heading" className={h2}>
              How to make a good confession
            </h2>
            <ol className="mt-6 space-y-3">
              {confessionSteps.map((step) => (
                <li key={step.number} className={`flex gap-5 ${card} p-5 sm:p-6`}>
                  <span className="font-serif text-3xl leading-none text-primary-700 w-8 flex-shrink-0" aria-hidden="true">
                    {step.number}
                  </span>
                  <span>
                    <span className="block font-serif font-semibold text-xl text-ink">{step.title}</span>
                    <span className="block mt-1.5 text-ink-soft leading-relaxed">{step.description}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section id="prayers" aria-labelledby="prayers-heading" className="scroll-mt-28">
            <h2 id="prayers-heading" className={h2}>
              Prayers for Confession
            </h2>
            <div className="mt-6 space-y-3">
              {Object.values(confessionPrayers).map((prayer) => (
                <Disclosure key={prayer.title} title={prayer.title}>
                  <LiturgyText english={prayer.english} latin={prayer.latin} />
                </Disclosure>
              ))}
            </div>
          </section>

          <section id="examination" aria-labelledby="exam-heading" className="scroll-mt-28">
            <h2 id="exam-heading" className={h2}>
              Examination of conscience
            </h2>
            <p className="mt-4 text-lg text-ink-soft leading-relaxed max-w-[62ch]">
              Before going to Confession, take a few quiet minutes to look back over your life in the light of the Ten
              Commandments. These questions can help.
            </p>
            <div className="mt-6 space-y-3">
              {examinationOfConscience.map((item, i) => (
                <Disclosure key={item.ordinal} number={i + 1} title={`The ${item.ordinal} Commandment`} meta={`“${item.commandment}”`}>
                  <ul className="space-y-2">
                    {item.questions.map((q) => (
                      <li key={q} className="flex gap-3 text-ink leading-relaxed">
                        <span className="text-gold mt-0.5" aria-hidden="true">
                          ✦
                        </span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              ))}
            </div>
          </section>

          <section id="reminders" aria-labelledby="reminders-heading" className="scroll-mt-28 lit-soft-panel rounded-3xl p-6 sm:p-10">
            <h2 id="reminders-heading" className="font-serif font-medium text-ink text-3xl">
              Good to know
            </h2>
            <ul className="mt-5 space-y-3">
              {confessionReminders.map((r) => (
                <li key={r} className="flex gap-3 text-ink leading-relaxed">
                  <span className="text-gold font-bold mt-0.5" aria-hidden="true">
                    ✦
                  </span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ---- Times, beside the guide on desktop, first on phones ---- */}
        <aside className="order-first lg:order-none lg:sticky lg:top-28 space-y-4">
          <section aria-labelledby="times-heading" className="bg-ink text-ivory rounded-2xl p-6">
            <h2 id="times-heading" className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-gold">
              Confession times
            </h2>
            {!loaded ? (
              <p className="mt-3 text-stone-ivory/80">Loading…</p>
            ) : times.length ? (
              <ul className="mt-3 space-y-1.5">
                {times.map((t) => (
                  <li key={t._id} className="font-serif text-xl">
                    {DAY[t.dayOfWeek] ?? t.dayOfWeek}, {formatTime(t.time)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 font-serif text-xl">By appointment</p>
            )}
            <p className="mt-3 text-sm text-stone-ivory/80">Or ask a priest after any Mass.</p>
            <Link
              to="/mass-schedule"
              className="mt-4 inline-block text-sm font-semibold text-white hover:underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Full schedule <span aria-hidden="true">→</span>
            </Link>
          </section>
          <div className={`${card} p-6`}>
            <p className={smallEyebrow}>The sacrament</p>
            <p className="mt-2 text-ink-soft text-sm leading-relaxed">
              Preparing a child for First Confession, or returning after many years?{' '}
              <Link to="/sacraments" className={textLink}>
                See the sacraments
              </Link>{' '}
              or{' '}
              <Link to="/contact" className={textLink}>
                talk to the office
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </Layout>
  );
}
