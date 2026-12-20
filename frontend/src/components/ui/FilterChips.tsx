import { focusRing } from './styles';

/** A row of toggle buttons for filtering a list; the chosen one is marked for screen readers. */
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
            className={`px-4 py-2 rounded-full text-sm font-semibold border ${focusRing} ${
              on ? 'bg-ink text-ivory border-ink' : 'bg-white text-ink border-line hover:border-primary-600'
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={on ? 'text-stone-ivory/80' : 'text-ink-soft'}> · {o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
