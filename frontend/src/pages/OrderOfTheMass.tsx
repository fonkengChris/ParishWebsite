import { useRef, useState, type KeyboardEvent } from 'react';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import Disclosure from '../components/ui/Disclosure';
import LiturgyText from '../components/ui/LiturgyText';
import { card, focusRing, h2 } from '../components/ui/styles';
import { MASS_FORMS, type MassFormId, type MassStep } from '../data/orderOfMass';
import { extraordinaryDialogues, extraordinaryPrayers, ordinaryDialogues, ordinaryPrayers } from '../data/massData';

/**
 * Order of the Mass: each part of the Mass with its steps, in the Roman Missal and the
 * 1962 Missal. Steps with words to say open to the text in English and Latin. Structure is
 * in data/orderOfMass.ts; the texts are in data/massData.ts.
 */
const TEXTS: Record<MassFormId, { dialogues: typeof ordinaryDialogues; prayers: typeof ordinaryPrayers }> = {
  ordinary: { dialogues: ordinaryDialogues, prayers: ordinaryPrayers },
  missal1962: { dialogues: extraordinaryDialogues, prayers: extraordinaryPrayers },
};

export default function OrderOfTheMass() {
  const [formId, setFormId] = useState<MassFormId>('ordinary');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const form = MASS_FORMS.find((f) => f.id === formId)!;
  const texts = TEXTS[formId];

  const withText = form.parts.flatMap((p) => p.steps.filter((s) => s.dialogue || s.prayer).map((s) => `${p.title}/${s.title}`));
  const allOpen = withText.length > 0 && withText.every((k) => open.has(k));

  const choose = (id: MassFormId) => {
    setFormId(id);
    setOpen(new Set());
  };
  // Tabs: arrow keys move between the two forms
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = MASS_FORMS[(index + (e.key === 'ArrowRight' ? 1 : MASS_FORMS.length - 1)) % MASS_FORMS.length];
    choose(next.id);
    tabs.current[next.id]?.focus();
  };

  const renderText = (step: MassStep) => {
    if (step.dialogue) {
      const d = texts.dialogues[step.dialogue];
      return <LiturgyText englishLines={d.english} latinLines={d.latin} />;
    }
    const p = texts.prayers[step.prayer!];
    return <LiturgyText english={p.english} latin={p.latin} />;
  };

  return (
    <Layout>
      <PageHeader
        eyebrow="Worship"
        title="Order of the Mass"
        intro="Every part of the Mass in order, with the words of the priest and the people in English and Latin, to follow along or to learn."
      >
        <div
          role="tablist"
          aria-label="Form of the Mass"
          className="mt-8 inline-flex items-stretch rounded-lg border border-line bg-white shadow-sm overflow-hidden divide-x divide-line"
        >
          {MASS_FORMS.map((f, i) => {
            const selected = f.id === formId;
            return (
              <button
                key={f.id}
                ref={(el) => {
                  tabs.current[f.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${f.id}`}
                aria-selected={selected}
                aria-controls={`panel-${f.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => choose(f.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`h-11 px-5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 ${selected ? 'bg-ink text-ivory' : 'text-ink hover:bg-ivory-2'}`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </PageHeader>

      <div
        role="tabpanel"
        id={`panel-${form.id}`}
        aria-labelledby={`tab-${form.id}`}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20"
      >
        <div className="max-w-5xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 lit-soft-panel rounded-2xl p-5 sm:px-6">
            <p className="text-ink leading-relaxed max-w-[60ch]">{form.description}</p>
            <button
              type="button"
              aria-pressed={allOpen}
              onClick={() => setOpen(allOpen ? new Set() : new Set(withText))}
              className={`flex-shrink-0 px-5 py-2.5 rounded-lg border border-line bg-white text-sm font-semibold text-ink hover:border-primary-600 ${focusRing}`}
            >
              {allOpen ? 'Hide all texts' : 'Show all texts'}
            </button>
          </div>

          <div className="mt-12 space-y-14">
            {form.parts.map((part, pi) => (
              <section key={part.title} aria-labelledby={`part-${form.id}-${pi}`}>
                <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">Part {pi + 1}</p>
                <h2 id={`part-${form.id}-${pi}`} className={`${h2} mt-2`}>
                  {part.title}
                </h2>
                {part.intro && <p className="mt-4 text-lg text-ink-soft leading-relaxed max-w-[64ch]">{part.intro}</p>}
                {part.rubric && <p className="mt-3 text-ink-soft italic leading-relaxed max-w-[64ch]">{part.rubric}</p>}
                <ol className="mt-6 space-y-2.5">
                  {part.steps.map((step, si) => {
                    const key = `${part.title}/${step.title}`;
                    const number = form.parts.slice(0, pi).reduce((n, p) => n + p.steps.length, 0) + si + 1;
                    return step.dialogue || step.prayer ? (
                      <li key={key}>
                        <Disclosure
                          number={number}
                          title={step.title}
                          meta={step.dialogue ? 'Priest and people' : 'Said or sung together'}
                          open={open.has(key)}
                          onToggle={(isOpen) =>
                            setOpen((prev) => {
                              const next = new Set(prev);
                              if (isOpen) next.add(key);
                              else next.delete(key);
                              return next;
                            })
                          }
                        >
                          {renderText(step)}
                        </Disclosure>
                      </li>
                    ) : (
                      <li key={key} className={`flex items-center gap-4 ${card} px-5 py-4`}>
                        <span className="font-serif text-xl leading-none text-primary-700 w-7 flex-shrink-0" aria-hidden="true">
                          {number}
                        </span>
                        <span className="font-serif font-semibold text-lg text-ink leading-snug">{step.title}</span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
