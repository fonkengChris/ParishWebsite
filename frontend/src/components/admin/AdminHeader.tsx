import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { focusRing } from '../ui/styles';

/**
 * The top of every admin page: "Administration", the page title and a short description,
 * with a way back to the dashboard (or other actions) on the right.
 */
export default function AdminHeader({
  title,
  description,
  actions,
  back = true,
  narrow = false,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: boolean;
  /** Match a page whose content column is max-w-5xl. */
  narrow?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <header className="border-b border-line bg-ivory/95 backdrop-blur sticky top-0 z-40">
      <div className={`${narrow ? 'max-w-5xl' : 'max-w-7xl'} mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap gap-3 justify-between items-center`}>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Administration</p>
          <h1 className="font-serif text-2xl sm:text-3xl text-ink leading-tight">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-ink-soft">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {back && (
            <button
              type="button"
              onClick={() => navigate('/admin/dashboard')}
              className={`inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold text-ink bg-white border border-line rounded-lg shadow-sm hover:border-primary-600 hover:bg-ivory-2/60 ${focusRing}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Dashboard
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
