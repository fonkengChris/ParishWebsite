import type { ReactNode } from 'react';

/**
 * A text in English and Latin side by side (stacked on phones). Pass plain strings for
 * a prayer or hymn, or `lines` for a dialogue between the priest and the people.
 */
type Lines = { priest?: string; congregation?: string };

function Column({ lang, label, text, lines }: { lang: 'en' | 'la'; label: string; text?: string; lines?: Lines }) {
  if (!text && !lines) return null;
  return (
    <div lang={lang}>
      <p className="text-[0.62rem] tracking-[0.18em] uppercase font-bold text-ink-soft mb-2">{label}</p>
      {lines ? (
        <dl className="space-y-2.5 text-[0.97rem] leading-relaxed">
          {lines.priest && (
            <div>
              <dt className="inline font-semibold text-primary-800">{lang === 'la' ? 'Sacerdos' : 'Priest'}: </dt>
              <dd className={`inline text-ink ${lang === 'la' ? 'italic' : ''}`}>{lines.priest}</dd>
            </div>
          )}
          {lines.congregation && (
            <div>
              <dt className="inline font-semibold text-primary-800">{lang === 'la' ? 'Populus' : 'People'}: </dt>
              <dd className={`inline text-ink ${lang === 'la' ? 'italic' : ''}`}>{lines.congregation}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className={`text-[0.97rem] leading-relaxed text-ink whitespace-pre-line ${lang === 'la' ? 'italic' : ''}`}>{text}</p>
      )}
    </div>
  );
}

export default function LiturgyText({
  english,
  latin,
  englishLines,
  latinLines,
  note,
}: {
  english?: string;
  latin?: string;
  englishLines?: Lines;
  latinLines?: Lines;
  note?: ReactNode;
}) {
  const hasLatin = Boolean(latin || latinLines);
  return (
    <div>
      {note && <p className="mb-3 text-sm italic text-ink-soft">{note}</p>}
      <div className={`grid gap-6 ${hasLatin ? 'md:grid-cols-2' : ''}`}>
        <Column lang="en" label="English" text={english} lines={englishLines} />
        {hasLatin && <Column lang="la" label="Latin" text={latin} lines={latinLines} />}
      </div>
    </div>
  );
}
