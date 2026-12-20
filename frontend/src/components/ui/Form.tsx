import type { ReactNode } from 'react';
import { fieldLabel } from './styles';

/** A titled group of fields inside a form, as a card. */
export function FormSection({ title, description, action, children }: { title: string; description?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="bg-white border border-line rounded-2xl shadow-card p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <legend className="font-serif font-semibold text-2xl text-ink">{title}</legend>
          {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </fieldset>
  );
}

/** A label, the control, and an optional hint below it. */
export function Field({
  id,
  label,
  hint,
  optional,
  children,
  className = '',
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
        {optional && <span className="font-normal text-ink-soft"> (optional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

/** An error (announced at once) or a confirmation (announced politely). */
export function Alert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  return tone === 'error' ? (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800">
      {children}
    </div>
  ) : (
    <div role="status" className="rounded-2xl lit-soft-panel px-5 py-4 text-primary-900 font-medium">
      {children}
    </div>
  );
}
