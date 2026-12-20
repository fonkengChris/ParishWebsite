/**
 * Shared class strings for the Communion × Sanctuary look, so inner pages match the
 * rebuilt Home, header and footer without copying long class lists around.
 */
export const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

export const eyebrow = 'text-xs tracking-[0.2em] uppercase font-bold text-primary-700';
export const smallEyebrow = 'text-[0.66rem] tracking-[0.16em] uppercase font-bold text-primary-700';
export const h2 = 'font-serif font-medium text-ink text-3xl md:text-[2.4rem] leading-tight';
export const card = 'bg-white border border-line rounded-2xl shadow-card';
export const textLink = `font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focusRing}`;
export const primaryButton = `inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg font-semibold text-white bg-primary-600 shadow-md shadow-primary-600/20 ring-1 ring-inset ring-white/10 hover:bg-primary-700 motion-safe:transition-colors ${focusRing}`;
export const secondaryButton = `inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg font-semibold text-ink bg-white border border-line shadow-sm hover:border-primary-600 hover:bg-ivory-2/60 motion-safe:transition-colors ${focusRing}`;

export const input =
  'w-full px-4 py-3 rounded-xl border border-line bg-white text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200 disabled:bg-ivory-2 disabled:text-ink-soft disabled:cursor-not-allowed';
export const fieldLabel = 'block text-sm font-semibold text-ink mb-1.5';
