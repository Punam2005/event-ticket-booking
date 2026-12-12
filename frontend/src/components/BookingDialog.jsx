import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import Modal from './Modal';
import { MAX_TICKETS_PER_ORDER, maxTicketsFor } from '../lib/eventRules';
import { formatDateTime, formatPrice } from '../lib/format';

/** Returns an error message for a typed ticket count, or null if it is valid. */
const validateCount = (count, event) => {
  if (!Number.isInteger(count) || count < 1) return 'Enter a whole number of at least 1';
  if (count > event.seatsAvailable) return `Only ${event.seatsAvailable} seats are available`;
  if (count > MAX_TICKETS_PER_ORDER) return `You can book up to ${MAX_TICKETS_PER_ORDER} tickets per order`;
  return null;
};

const stepperButton =
  'grid size-11 place-items-center rounded-full border-2 border-ink text-ink hover:bg-paper disabled:cursor-not-allowed disabled:border-line disabled:text-line';

/** Lets the user choose how many tickets to book and confirms the order. */
export default function BookingDialog({ event, onConfirm, onClose }) {
  const [value, setValue] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const count = Number(value);
  const inputError = value === '' ? 'Enter how many tickets you want' : validateCount(count, event);
  const max = maxTicketsFor(event);
  const error = inputError ?? serverError;

  const change = (next) => {
    setServerError(null);
    setValue(String(next));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (inputError) return;
    setSubmitting(true);
    try {
      await onConfirm(count);
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <Modal title={event.name} onClose={onClose}>
      <p className="-mt-3 mb-6 text-sm text-ink-soft">
        {event.venue}
        <br />
        {formatDateTime(event.dateTime)}
      </p>

      <form onSubmit={submit} noValidate>
        <div className="flex items-center justify-between gap-4 rounded-xl bg-paper p-4">
          <div>
            <p className="font-semibold">Tickets</p>
            <p className="text-sm text-ink-soft">{formatPrice(event.price)} each</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Remove a ticket"
              className={stepperButton}
              disabled={!(count > 1)}
              onClick={() => change(Math.min(count - 1, max))}
            >
              <Minus size={18} />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              aria-label="Number of tickets"
              aria-invalid={Boolean(inputError)}
              value={value}
              onChange={(e) => change(e.target.value)}
              className="w-14 rounded-lg border-2 border-line bg-white py-1.5 text-center font-display text-xl font-bold [appearance:textfield] focus:border-ink [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              aria-label="Add a ticket"
              className={stepperButton}
              disabled={!(count < max)}
              onClick={() => change(Number.isInteger(count) ? count + 1 : 1)}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-baseline justify-between border-t border-dashed border-line pt-4">
          <span className="text-ink-soft">Total</span>
          <span data-testid="booking-total" className="font-display text-3xl font-extrabold">
            {inputError ? '—' : formatPrice((Math.round(event.price * 100) * count) / 100)}
          </span>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 font-semibold text-ink-soft hover:bg-paper">
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(inputError) || submitting}
            className="rounded-full bg-marigold px-6 py-2.5 font-semibold text-ink hover:bg-marigold-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
