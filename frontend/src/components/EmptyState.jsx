/** Shown instead of an empty list: says what is missing and what to do next. */
export default function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line bg-card/60 px-6 py-14 text-center">
      <p className="font-display text-2xl font-bold">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-ink-soft">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
