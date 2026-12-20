import type { ReactNode } from 'react';
import { eyebrow as eyebrowCls } from './styles';

/** The top of an inner page: eyebrow, serif title, intro, and optional extras below. */
export default function PageHeader({
  eyebrow,
  title,
  intro,
  children,
  narrow = false,
}: {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
  /** Match a narrow (max-w-4xl) page body. */
  narrow?: boolean;
}) {
  return (
    <section className={`${narrow ? 'max-w-4xl' : 'max-w-7xl'} mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 lg:pt-20 lg:pb-12`}>
      {eyebrow && <p className={eyebrowCls}>{eyebrow}</p>}
      <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">{title}</h1>
      {intro && <div className="mt-5 text-lg text-ink-soft leading-relaxed max-w-[60ch]">{intro}</div>}
      {children}
    </section>
  );
}
