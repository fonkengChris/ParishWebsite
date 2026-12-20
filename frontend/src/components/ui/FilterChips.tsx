import { focusRing } from './styles';

/**
 * A row of toggle buttons for filtering a list; the chosen one is filled dark and marked
 * for screen readers. Counts show as small badges.
 */
export default function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-semibold border shadow-sm motion-safe:transition-colors ${focusRing} ${
              on ? 'bg-ink text-ivory border-ink' : 'bg-white text-ink border-line hover:border-primary-600 hover:bg-ivory-2/60'
            }`}
          >
            {o.label}
            {o.count !== undefined && (
              <span
                className={`min-w-[1.5rem] px-1.5 py-0.5 rounded-full text-[0.7rem] leading-none font-bold text-center ${
                  on ? 'bg-primary-600 text-white' : 'bg-primary-100 text-primary-900'
                }`}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
