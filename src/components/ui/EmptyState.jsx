export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-200 py-16 text-center dark:border-gray-700">
      {Icon && <Icon className="h-8 w-8 text-ink-muted" strokeWidth={1.5} />}
      <div>
        <p className="font-medium text-ink dark:text-ink-dark">{title}</p>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
