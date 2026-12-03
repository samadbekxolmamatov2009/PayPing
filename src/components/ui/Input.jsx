import { forwardRef } from 'react';

export const Input = forwardRef(function Input({ label, error, className = '', onWheel, type, ...props }, ref) {
  // Chrome (and others) silently nudge a focused number input up/down by
  // one step per scroll-wheel tick — easy to trigger by accident while
  // scrolling the page with the cursor still over an amount field you just
  // typed into, and easy not to notice until a total doesn't add up. For
  // money/quantity fields that's a correctness bug, not just an annoyance,
  // so blur the field the instant a wheel event starts over it.
  function handleWheel(e) {
    if (type === 'number') {
      e.target.blur();
    }
    onWheel?.(e);
  }

  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-ink dark:text-ink-dark">{label}</span>}
      <input
        ref={ref}
        type={type}
        onWheel={handleWheel}
        className={`w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent dark:border-gray-700 dark:bg-surface-dark dark:text-ink-dark ${className}`}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
});

export const Select = forwardRef(function Select({ label, error, className = '', children, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-ink dark:text-ink-dark">{label}</span>}
      <select
        ref={ref}
        className={`w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent dark:border-gray-700 dark:bg-surface-dark dark:text-ink-dark ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, className = '', ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-ink dark:text-ink-dark">{label}</span>}
      <textarea
        ref={ref}
        className={`w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent dark:border-gray-700 dark:bg-surface-dark dark:text-ink-dark ${className}`}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
});
