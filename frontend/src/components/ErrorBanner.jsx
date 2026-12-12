/** A failed page load, with a way to retry. */
export default function ErrorBanner({ error, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-alert/10 px-4 py-3 text-alert">
      <span className="font-medium">{error.message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded-full border-2 border-alert px-4 py-1.5 text-sm font-semibold">
          Try again
        </button>
      )}
    </div>
  );
}
