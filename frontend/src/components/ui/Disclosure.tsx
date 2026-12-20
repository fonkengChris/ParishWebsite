import { useId, useState, type ReactNode } from 'react';
import { focusRing } from './styles';

/**
 * A row that opens to show more (a prayer, a hymn, a dialogue). Uncontrolled by default;
 * pass `open` and `onToggle` to control it (e.g. for "show all texts").
 */
export default function Disclosure({
  title,
  number,
  meta,
  children,
  open: controlledOpen,
  onToggle,
}: {
  title: ReactNode;
  number?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  open?: boolean;
  onToggle?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const id = useId();
  const toggle = () => {
    if (onToggle) onToggle(!open);
    else setOwnOpen(!open);
  };

  return (
    <div className={`rounded-2xl border shadow-card motion-safe:transition-shadow ${open ? 'border-primary-200 bg-white shadow-card-hover' : 'border-line bg-white'}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          className={`w-full flex items-center gap-4 px-5 py-4 text-left rounded-2xl hover:bg-ivory-2/60 ${focusRing}`}
        >
          {number !== undefined && (
            <span className="font-serif text-xl leading-none text-primary-700 w-7 flex-shrink-0" aria-hidden="true">
              {number}
            </span>
          )}
          <span className="flex-1 min-w-0">
            <span className="block font-serif font-semibold text-lg text-ink leading-snug">{title}</span>
            {meta && <span className="block mt-0.5 text-sm text-ink-soft">{meta}</span>}
          </span>
          <svg
            className={`w-5 h-5 flex-shrink-0 text-primary-700 motion-safe:transition-transform ${open ? 'rotate-180' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h3>
      <div id={id} hidden={!open} className="px-5 pb-5 pt-1">
        {children}
      </div>
    </div>
  );
}
