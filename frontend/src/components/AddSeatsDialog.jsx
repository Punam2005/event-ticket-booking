import { useState } from 'react';
import Modal from './Modal';
import FormField, { inputClass } from './FormField';

/** Admin: top up the seats available for an event. */
export default function AddSeatsDialog({ event, onSubmit, onClose }) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const count = Number(seats);
  const invalid = !Number.isInteger(count) || count < 1;

  const submit = async (e) => {
    e.preventDefault();
    if (invalid) return setError('Enter a whole number of at least 1');
    setSaving(true);
    try {
      await onSubmit(count);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="-mt-3 mb-5 text-ink-soft">
        {event.name} has {event.seatsAvailable} seats available now.
      </p>
      <form onSubmit={submit} noValidate>
        <FormField label="Seats to add" error={error}>
          {(p) => (
            <input {...p} type="number" min="1" step="1" value={seats} onChange={(e) => setSeats(e.target.value)} className={inputClass} />
          )}
        </FormField>
        {!invalid && <p className="mt-3 text-sm text-ink-soft">New total: {event.seatsAvailable + count} seats</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 font-semibold text-ink-soft hover:bg-paper">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-full bg-ink px-6 py-2.5 font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
            {saving ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
