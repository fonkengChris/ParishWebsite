import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import Disclosure from '../components/ui/Disclosure';
import LiturgyText from '../components/ui/LiturgyText';
import { card, h2 } from '../components/ui/styles';
import { hymns, prayers } from '../data/benedictionData';
import { useParishSchedule } from '../hooks/useParishData';
import { formatTime, ofType } from '../utils/schedule';

/**
 * Adoration & Benediction: the parish's Adoration times (from the schedule), what
 * Benediction is, and its order, with the hymns and prayers in English and Latin.
 */
const DAY: Record<string, string> = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};

type Step =
  | { title: string; note?: string }
  | { title: string; text: { english: string; latin?: string }; note?: string };

const ORDER: Step[] = [
  { title: 'Exposition of the Blessed Sacrament', note: 'The priest places the Host in the monstrance on the altar.' },
  { title: 'O Salutaris Hostia', text: hymns['O Salutaris Hostia'], note: 'Hymn' },
  { title: 'Adoration and silent prayer' },
  { title: 'Tantum Ergo', text: hymns['Tantum Ergo'], note: 'Hymn' },
  { title: 'Prayer', text: prayers['Prayer'] },
  { title: 'Benediction', note: 'The priest blesses the people with the Blessed Sacrament.' },
  { title: 'The Divine Praises', text: prayers['Divine Praises'] },
  { title: 'Reposition of the Blessed Sacrament', note: 'The Host is returned to the tabernacle.' },
];

export default function Benediction() {
  const { entries, loaded } = useParishSchedule();
  const adoration = ofType(entries, 'Adoration');

  return (
    <Layout>
      <PageHeader
        eyebrow="Worship"
        title="Adoration & Benediction"
        intro="Time in prayer before Jesus, truly present in the Blessed Sacrament, ending with His blessing."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[1fr_20rem] gap-10 lg:gap-14 items-start">
        <div className="space-y-16 min-w-0">
          <section aria-labelledby="what-heading">
            <h2 id="what-heading" className={h2}>
              What is Benediction?
            </h2>
            <div className="mt-5 space-y-4 text-lg text-ink-soft leading-relaxed max-w-[62ch]">
              <p>
                Benediction of the Blessed Sacrament is a devotion in which the consecrated Host is placed in a monstrance on
                the altar for the faithful to adore, and then used by the priest to bless the people with the sign of the
                cross.
              </p>
              <p>
                It is a time to be still before the Real Presence of Jesus Christ in the Eucharist, to bring Him our prayers,
                and to receive His blessing.
              </p>
            </div>
          </section>

          <section aria-labelledby="order-heading">
            <h2 id="order-heading" className={h2}>
              The order of Benediction
            </h2>
            <p className="mt-4 text-ink-soft">Open a hymn or prayer to read it in English and Latin.</p>
            <ol className="mt-6 space-y-3">
              {ORDER.map((step, i) =>
                'text' in step ? (
                  <li key={step.title}>
                    <Disclosure number={i + 1} title={step.title} meta={step.note}>
                      <LiturgyText english={step.text.english} latin={step.text.latin} />
                    </Disclosure>
                  </li>
                ) : (
                  <li key={step.title} className={`flex items-center gap-4 ${card} px-5 py-4`}>
                    <span className="font-serif text-xl leading-none text-primary-700 w-7 flex-shrink-0" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block font-serif font-semibold text-lg text-ink leading-snug">{step.title}</span>
                      {step.note && <span className="block mt-0.5 text-sm text-ink-soft">{step.note}</span>}
                    </span>
                  </li>
                )
              )}
            </ol>
          </section>

          <section aria-labelledby="aquinas-heading">
            <h2 id="aquinas-heading" className={h2}>
              A prayer before the Blessed Sacrament
            </h2>
            <div className="mt-6">
              <Disclosure title="Prayer of St. Thomas Aquinas">
                <LiturgyText
                  english={prayers['Prayer of St. Thomas Aquinas'].english}
                  latin={prayers['Prayer of St. Thomas Aquinas'].latin}
                />
              </Disclosure>
            </div>
          </section>
        </div>

        <aside className="order-first lg:order-none lg:sticky lg:top-28">
          <section aria-labelledby="times-heading" className="bg-ink text-ivory rounded-2xl p-6">
            <h2 id="times-heading" className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-gold">
              Adoration times
            </h2>
            {!loaded ? (
              <p className="mt-3 text-stone-ivory/80">Loading…</p>
            ) : adoration.length ? (
              <ul className="mt-3 space-y-1.5">
                {adoration.map((a) => (
                  <li key={a._id} className="font-serif text-xl">
                    {DAY[a.dayOfWeek] ?? a.dayOfWeek}, {formatTime(a.time)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-stone-ivory/90">Ask at the parish office when Adoration is next held.</p>
            )}
            <Link
              to="/mass-schedule"
              className="mt-4 inline-block text-sm font-semibold text-white hover:underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Full schedule <span aria-hidden="true">→</span>
            </Link>
          </section>
        </aside>
      </div>
    </Layout>
  );
}
