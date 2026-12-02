export default function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-surface-dark-soft ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
