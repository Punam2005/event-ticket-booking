import { useCallback, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import Spinner from '../components/Spinner';
import { useServices } from '../context/ServicesContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { formatDateTime, formatPrice } from '../lib/format';

const ticketsLabel = (n) => `${n} ticket${n === 1 ? '' : 's'}`;

function BookingRow({ booking, onCancel }) {
  const titleId = useId();
  const cancelled = booking.status === 'cancelled';

  return (
    <article
      aria-labelledby={titleId}
      className={`relative flex flex-col gap-4 overflow-hidden rounded-2xl bg-card p-5 shadow-[0_1px_0_var(--color-line)] sm:flex-row sm:items-center ${
        cancelled ? 'text-ink-soft' : ''
      }`}
    >
      <div className={`absolute inset-y-0 left-0 w-2 ${cancelled ? 'bg-line' : 'bg-marigold'}`} aria-hidden="true" />
      <div className="min-w-0 flex-1 pl-2">
        <h2 id={titleId} className={`text-xl font-bold ${cancelled ? 'line-through decoration-2' : ''}`}>
          {booking.event.name}
        </h2>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} aria-hidden="true" />
            {formatDateTime(booking.event.dateTime)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin size={15} aria-hidden="true" />
            {booking.event.venue}
          </span>
        </p>
        <p className="mt-2 text-sm text-ink-soft">Booked {formatDateTime(booking.bookedAt)}</p>
      </div>

      <div className="flex items-center gap-6 pl-2 sm:pl-0">
        <div className="text-right">
          <p className="font-display text-2xl font-bold text-ink">{formatPrice(booking.totalPrice)}</p>
          <p className="text-sm">{ticketsLabel(booking.tickets)}</p>
        </div>
        {cancelled ? (
          <span className="stamp px-3 py-1 text-lg font-extrabold text-alert">Cancelled</span>
        ) : booking.cancellable ? (
          <button
            type="button"
            onClick={() => onCancel(booking)}
            className="rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-white"
          >
            Cancel booking
          </button>
        ) : (
          <span className="stamp px-3 py-1 text-lg font-extrabold text-confirm">Event started</span>
        )}
      </div>
    </article>
  );
}

export default function MyBookingsPage() {
  const { bookingsApi } = useServices();
  const notify = useToast();
  const [cursorStack, setCursorStack] = useState([null]);
  const cursor = cursorStack[cursorStack.length - 1];
  const loadBookings = useCallback(() => bookingsApi.minePage({ cursor }), [bookingsApi, cursor]);
  const { data: page, error, loading, reload, setData } = useAsync(loadBookings);
  const bookings = page?.items;
  const [toCancel, setToCancel] = useState(null);

  const cancel = async () => {
    const updated = await bookingsApi.cancel(toCancel.id);
    setData((currentPage) => ({
      ...currentPage,
      items: currentPage.items.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)),
    }));
    setToCancel(null);
    notify(`Booking cancelled. ${ticketsLabel(toCancel.tickets)} returned.`);
  };

  const active = bookings?.filter((b) => b.status === 'confirmed').length ?? 0;

  return (
    <section>
      <header className="mb-8">
        <h1 className="text-4xl font-extrabold sm:text-5xl">My bookings</h1>
        {bookings?.length > 0 && <p className="mt-2 text-ink-soft">{active} active on this page, newest first.</p>}
      </header>

      {loading && !bookings && <Spinner label="Loading your bookings" />}
      {error && <ErrorBanner error={error} onRetry={reload} />}

      {bookings?.length === 0 && (
        <EmptyState
          title="No bookings yet"
          action={
            <Link to="/" className="rounded-full bg-ink px-6 py-3 font-semibold text-white hover:bg-ink-soft">
              Browse events
            </Link>
          }
        >
          When you book tickets they will show up here, and you can cancel them until the event starts.
        </EmptyState>
      )}

      {bookings?.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} onCancel={setToCancel} />
          ))}
        </div>
      )}

      {(cursorStack.length > 1 || page?.hasMore) && (
        <nav aria-label="Booking pages" className="mt-8 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setCursorStack((stack) => stack.slice(0, -1))}
            disabled={loading || cursorStack.length === 1}
            className="rounded-full border-2 border-ink px-5 py-2 font-semibold disabled:opacity-40"
          >
            Previous bookings
          </button>
          <button
            type="button"
            onClick={() => setCursorStack((stack) => [...stack, page.nextCursor])}
            disabled={loading || !page?.hasMore}
            className="rounded-full bg-ink px-5 py-2 font-semibold text-white disabled:opacity-40"
          >
            Next bookings
          </button>
        </nav>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${ticketsLabel(toCancel.tickets)} for ${toCancel.event.name} will be released for others to book.`}
          confirmLabel="Yes, cancel booking"
          onConfirm={cancel}
          onClose={() => setToCancel(null)}
        />
      )}
    </section>
  );
}
