import { useState, type InputHTMLAttributes } from 'react';

export const fieldClass =
  'w-full px-4 py-3 bg-white border border-line rounded-xl text-ink placeholder:text-ink-soft/60 ' +
  'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors';

export const labelClass = 'block text-[0.7rem] tracking-[0.14em] uppercase font-bold text-ink-soft mb-2';

/** Password field with a show/hide toggle, styled with the site's form tokens. */
export default function PasswordInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? 'text' : 'password'} className={`${fieldClass} pr-12 ${className}`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-ink-soft hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12C4 7.5 7.7 5 12 5s8 2.5 9.5 7c-1.5 4.5-5.2 7-9.5 7s-8-2.5-9.5-7z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path strokeLinecap="round" d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}
