const VARIANTS = {
  primary: 'bg-accent text-white hover:bg-accent/90 disabled:bg-accent/50',
  secondary:
    'bg-white text-ink border border-gray-200 hover:bg-gray-50 dark:bg-surface-dark-soft dark:text-ink-dark dark:border-gray-700 dark:hover:bg-gray-800',
  ghost: 'text-ink hover:bg-gray-100 dark:text-ink-dark dark:hover:bg-gray-800',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
};

export default function Button({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
