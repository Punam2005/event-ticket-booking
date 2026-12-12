import { MapPin } from 'lucide-react';
import { bookingBlockReason } from '../lib/eventRules';
import { formatDateParts, formatPrice } from '../lib/format';

const LOW_STOCK = 5;

const CATEGORY_LABELS = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sports',
  theatre: 'Theatre',
  comedy: 'Comedy',
  workshop: 'Workshop',
  other: 'Event',
};

const seatsLabel = (seats) => {
  if (seats <= 0) return 'No seats left';
  if (seats <= LOW_STOCK) return `Only ${seats} left`;
  return `${seats} seats left`;
};

const BLOCKED_LABEL = { 'sold-out': 'Sold out', started: 'Already started' };

/**
 * An event drawn as a paper ticket: a marigold date stub, a perforated edge,
 * and the details plus a Book button on the main body.
 */
export default function EventTicket({ event, onBook, now = new Date() }) {
  const date = formatDateParts(event.dateTime);
  const blocked = bookingBlockReason(event, now);
  const lowStock = !blocked && event.seatsAvailable <= LOW_STOCK;

  return (
    <article className="flex min-h-44 overflow-hidden rounded-2xl bg-card shadow-[0_1px_0_var(--color-line),0_12px_30px_-18px_rgba(31,27,77,0.35)]">
      <div
        className={`flex w-24 shrink-0 flex-col items-center justify-center px-2 py-4 text-center sm:w-28 ${
          blocked ? 'bg-line text-ink-soft' : 'bg-marigold text-ink'
        }`}
      >
        <span className="text-sm font-semibold">{date.month}</span>
        <span className="font-display text-5xl leading-none font-extrabold">{date.day}</span>
        <span className="mt-1 text-sm">{date.weekday}</span>
        <span className="mt-2 text-xs font-medium">{date.time}</span>
      </div>

      <div className="perforation shrink-0" aria-hidden="true" />

      <div className="ticket-notch relative flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <p className="text-sm font-medium text-ink-soft">{CATEGORY_LABELS[event.category] ?? 'Event'}</p>
        <h3 className="mt-0.5 text-xl leading-snug font-bold text-balance">{event.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
          <MapPin size={15} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{event.venue}</span>
        </p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <div>
            <p className="font-display text-2xl font-bold">{formatPrice(event.price)}</p>
            <p className={`text-sm ${lowStock ? 'font-semibold text-alert' : 'text-ink-soft'}`}>
              {seatsLabel(event.seatsAvailable)}
            </p>
          </div>

          {blocked ? (
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-full border-2 border-line px-5 py-2 text-sm font-semibold text-ink-soft"
            >
              {BLOCKED_LABEL[blocked]}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onBook(event)}
              aria-label={`Book tickets for ${event.name}`}
              className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink-soft"
            >
              Book
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
