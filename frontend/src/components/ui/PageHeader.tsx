import type { ReactNode } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { eyebrow as eyebrowCls } from './styles';

/**
 * The top of an inner page: eyebrow, serif title, intro, and optional extras below.
 *
 * On white and gold days (ThemeContext `festive`) the title area becomes a dark
 * `festive-band` with the season as light on it; the extras (filter chips, buttons)
 * are styled for the light page, so they then sit just below the band.
 */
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
  const { festive } = useTheme();
  const column = `${narrow ? 'max-w-4xl' : 'max-w-7xl'} mx-auto px-4 sm:px-6 lg:px-8`;

  if (!festive) {
    return (
      <section className={`${column} pt-14 pb-10 lg:pt-20 lg:pb-12`}>
        {eyebrow && <p className={eyebrowCls}>{eyebrow}</p>}
        <h1 className="font-serif font-medium text-ink leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">{title}</h1>
        {intro && <div className="mt-5 text-lg text-ink-soft leading-relaxed max-w-[60ch]">{intro}</div>}
        {children}
      </section>
    );
  }

  return (
    <>
      <section className={`festive-band ${children ? '' : 'mb-10 lg:mb-12'}`}>
        <div className={`${column} pt-14 pb-12 lg:pt-20 lg:pb-16`}>
          {eyebrow && <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-300">{eyebrow}</p>}
          <h1 className="font-serif font-medium text-white leading-[1.04] tracking-tight text-[2.6rem] sm:text-6xl mt-3">{title}</h1>
          {intro && <div className="mt-5 text-lg text-stone-ivory leading-relaxed max-w-[60ch]">{intro}</div>}
        </div>
      </section>
      {/* The extras bring their own top margin. */}
      {children && <div className={`${column} pb-10 lg:pb-12`}>{children}</div>}
    </>
  );
}
