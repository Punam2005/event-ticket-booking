import { useCallback, useState } from 'react';
import BookingDialog from '../components/BookingDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import EventTicket from '../components/EventTicket';
import SearchFilters from '../components/SearchFilters';
import Spinner from '../components/Spinner';
import { useServices } from '../context/ServicesContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';

const hasCriteria = (criteria) => Object.keys(criteria).length > 0;

export default function EventsPage() {
  const { eventsApi } = useServices();
  const notify = useToast();
  const [criteria, setCriteria] = useState({});
  const [booking, setBooking] = useState(null);

  const loadEvents = useCallback(
    () => (hasCriteria(criteria) ? eventsApi.search(criteria) : eventsApi.list()),
    [eventsApi, criteria],
  );
  const { data: events, error, loading, reload, setData } = useAsync(loadEvents);

  const confirmBooking = async (tickets) => {
    const event = booking;
    await eventsApi.book(event.id, tickets);
    setData((list) => list.map((e) => (e.id === event.id ? { ...e, seatsAvailable: e.seatsAvailable - tickets } : e)));
    setBooking(null);
    notify(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${event.name}.`);
  };

  const filtered = hasCriteria(criteria);

  return (
    <>
      {/* Full-bleed continuation of the header band. */}
      <section className="relative left-1/2 -mt-8 mb-10 -ml-[50vw] w-screen bg-ink pt-10 pb-24 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-5xl leading-[0.95] font-extrabold sm:text-7xl">
            Pick a night.
            <br />
            Pick a seat.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/75">
            Concerts, conferences, matches and plays coming up near you. Book in a couple of taps and cancel any time before the doors open.
          </p>
        </div>
      </section>

      <div className="relative z-10 -mt-28 mb-10 rounded-2xl bg-paper p-4 shadow-[0_24px_50px_-30px_rgba(31,27,77,0.6)] sm:p-5">
        <SearchFilters onSearch={setCriteria} />
      </div>

      <section aria-labelledby="results-heading" aria-busy={loading}>
        <h2 id="results-heading" className="mb-5 text-2xl font-bold">
          {filtered ? 'Matching events' : 'Coming up'}
          {events && <span className="ml-2 font-sans text-base font-medium text-ink-soft">{events.length} found</span>}
        </h2>

        {error && <ErrorBanner error={error} onRetry={reload} />}
        {loading && !events && <Spinner label="Finding events" />}

        {events?.length === 0 && (
          <EmptyState title={filtered ? 'No events match those filters' : 'Nothing scheduled yet'}>
            {filtered ? 'Try a wider date or price range, or clear the filters.' : 'New events appear here as soon as they are announced.'}
          </EmptyState>
        )}

        {events?.length > 0 && (
          <div className={`grid gap-5 md:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
            {events.map((event) => (
              <EventTicket key={event.id} event={event} onBook={setBooking} />
            ))}
          </div>
        )}
      </section>

      {booking && <BookingDialog event={booking} onConfirm={confirmBooking} onClose={() => setBooking(null)} />}
    </>
  );
}
