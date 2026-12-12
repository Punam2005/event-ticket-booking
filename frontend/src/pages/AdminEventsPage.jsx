import { useCallback, useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import AddSeatsDialog from '../components/AddSeatsDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import EventFormDialog from '../components/EventFormDialog';
import Spinner from '../components/Spinner';
import { useServices } from '../context/ServicesContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { categoryLabel } from '../lib/categories';
import { formatDateTime, formatPrice } from '../lib/format';

const byDate = (a, b) => new Date(a.dateTime) - new Date(b.dateTime);

const iconButton = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-paper';

/** Admin console: create, edit, delete events and add seats. */
export default function AdminEventsPage() {
  const { eventsApi } = useServices();
  const notify = useToast();
  const loadEvents = useCallback(() => eventsApi.list(), [eventsApi]);
  const { data: events, error, loading, reload, setData } = useAsync(loadEvents);
  // { type: 'create' | 'edit' | 'seats' | 'delete', event? }
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const replace = (updated) => setData((list) => list.map((e) => (e.id === updated.id ? updated : e)).sort(byDate));

  const create = async (payload) => {
    const created = await eventsApi.create(payload);
    setData((list) => [...list, created].sort(byDate));
    close();
    notify(`Created ${created.name}.`);
  };

  const update = async (payload) => {
    replace(await eventsApi.update(dialog.event.id, payload));
    close();
    notify('Changes saved.');
  };

  const addSeats = async (seats) => {
    replace(await eventsApi.addSeats(dialog.event.id, seats));
    close();
    notify(`Added ${seats} seats.`);
  };

  const remove = async () => {
    await eventsApi.remove(dialog.event.id);
    setData((list) => list.filter((e) => e.id !== dialog.event.id));
    notify(`Deleted ${dialog.event.name}.`);
    close();
  };

  return (
    <section>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
          <p className="mt-2 text-ink-soft">Upcoming events, soonest first.</p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ type: 'create' })}
          className="inline-flex items-center gap-2 rounded-full bg-marigold px-5 py-2.5 font-semibold text-ink hover:bg-marigold-deep"
        >
          <Plus size={18} aria-hidden="true" />
          New event
        </button>
      </header>

      {error && <ErrorBanner error={error} onRetry={reload} />}
      {loading && !events && <Spinner label="Loading events" />}
      {events?.length === 0 && <EmptyState title="No upcoming events">Create the first one with “New event”.</EmptyState>}

      {events?.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-card shadow-[0_1px_0_var(--color-line)]">
          <table className="w-full text-left">
            <thead className="hidden border-b-2 border-line text-sm text-ink-soft md:table-header-group">
              <tr>
                <th className="px-5 py-3 font-semibold">Event</th>
                <th className="px-5 py-3 font-semibold">When</th>
                <th className="px-5 py-3 text-right font-semibold">Price</th>
                <th className="px-5 py-3 text-right font-semibold">Seats</th>
                <th className="px-5 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((event) => (
                <tr key={event.id} className="flex flex-col gap-1 px-5 py-4 md:table-row md:p-0">
                  <td className="md:px-5 md:py-4">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-sm text-ink-soft">
                      <span className="font-mono text-xs">{event.code}</span>
                      <span className="mx-1.5" aria-hidden="true">/</span>
                      {categoryLabel(event.category)}
                      <span className="mx-1.5" aria-hidden="true">/</span>
                      {event.venue}
                    </p>
                  </td>
                  <td className="text-sm whitespace-nowrap md:px-5 md:py-4">{formatDateTime(event.dateTime)}</td>
                  <td className="text-sm md:px-5 md:py-4 md:text-right">{formatPrice(event.price)}</td>
                  <td className={`text-sm whitespace-nowrap md:px-5 md:py-4 md:text-right ${event.seatsAvailable === 0 ? 'font-semibold text-alert' : ''}`}>
                    {event.seatsAvailable === 0 ? 'Sold out' : `${event.seatsAvailable} left`}
                  </td>
                  <td className="md:px-5 md:py-4">
                    <div className="-ml-3 flex flex-wrap gap-1 md:ml-0 md:flex-nowrap md:justify-end">
                      <button type="button" className={iconButton} onClick={() => setDialog({ type: 'edit', event })} aria-label={`Edit ${event.name}`}>
                        <Pencil size={15} aria-hidden="true" /> Edit
                      </button>
                      <button type="button" className={iconButton} onClick={() => setDialog({ type: 'seats', event })} aria-label={`Add seats to ${event.name}`}>
                        <Users size={15} aria-hidden="true" /> Add seats
                      </button>
                      <button
                        type="button"
                        className={`${iconButton} text-alert`}
                        onClick={() => setDialog({ type: 'delete', event })}
                        aria-label={`Delete ${event.name}`}
                      >
                        <Trash2 size={15} aria-hidden="true" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.type === 'create' && <EventFormDialog onSubmit={create} onClose={close} />}
      {dialog?.type === 'edit' && <EventFormDialog event={dialog.event} onSubmit={update} onClose={close} />}
      {dialog?.type === 'seats' && <AddSeatsDialog event={dialog.event} onSubmit={addSeats} onClose={close} />}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="This removes the event for everyone. Events with active bookings can't be deleted until those bookings are cancelled."
          confirmLabel="Delete event"
          onConfirm={remove}
          onClose={close}
        />
      )}
    </section>
  );
}
