import type { ReactNode } from 'react';

/** "Loading…" for a page or section, announced to screen readers. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p className="py-16 text-center text-ink-soft" role="status">
      {label}
    </p>
  );
}

/** A calm message for when there's nothing to show yet. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="bg-white border border-line rounded-2xl shadow-card px-6 py-12 text-center">
      <p className="font-serif text-2xl text-ink">{title}</p>
      {children && <div className="mt-2 text-ink-soft max-w-[52ch] mx-auto">{children}</div>}
    </div>
  );
}
