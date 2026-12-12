/** Wordmark: a small ticket glyph beside the product name. */
export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <path
          d="M4 8a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a4 4 0 0 0 0 8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a4 4 0 0 0 0-8z"
          fill="currentColor"
        />
        <path d="M12 8v16" stroke="var(--color-marigold)" strokeWidth="2" strokeDasharray="2 2" />
      </svg>
      Seatline
    </span>
  );
}
