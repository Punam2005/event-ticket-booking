import { useState } from 'react';
import Modal from './Modal';
import FormField, { inputClass } from './FormField';
import { CATEGORIES } from '../lib/categories';
import { toDateTimeLocal } from '../lib/format';

const blankForm = { code: '', name: '', venue: '', category: 'concert', dateTime: '', price: '', seatsAvailable: '', description: '' };

const toForm = (event) =>
  event
    ? {
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: toDateTimeLocal(event.dateTime),
        price: String(event.price),
        seatsAvailable: String(event.seatsAvailable),
        description: event.description ?? '',
      }
    : blankForm;

/** Client-side checks that mirror the API, so most mistakes are caught before a round trip. */
const validate = (form) => {
  const errors = {};
  if (!form.code.trim()) errors.code = 'Event code is required';
  if (!form.name.trim()) errors.name = 'Name is required';
  if (!form.venue.trim()) errors.venue = 'Venue is required';
  if (!form.dateTime) errors.dateTime = 'Pick a date and time';
  const price = Number(form.price);
  if (form.price === '' || !(price >= 0)) errors.price = 'Price must be 0 or more';
  const seats = Number(form.seatsAvailable);
  if (form.seatsAvailable === '' || !Number.isInteger(seats) || seats < 0) {
    errors.seatsAvailable = 'Seats must be a whole number of 0 or more';
  }
  return errors;
};

const toPayload = (form) => ({
  code: form.code.trim(),
  name: form.name.trim(),
  venue: form.venue.trim(),
  category: form.category,
  dateTime: new Date(form.dateTime).toISOString(),
  price: Number(form.price),
  seatsAvailable: Number(form.seatsAvailable),
  description: form.description.trim(),
});

const byField = (details = []) => Object.fromEntries(details.map((d) => [d.field, d.message]));

/** Create (no `event`) or edit (with `event`) an event. */
export default function EventFormDialog({ event, onSubmit, onClose }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(() => toForm(event));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problems = validate(form);
    setErrors(problems);
    if (Object.keys(problems).length) return;

    setSaving(true);
    setServerError(null);
    try {
      await onSubmit(toPayload(form));
    } catch (err) {
      setErrors(byField(err.details));
      setServerError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? `Edit ${event.name}` : 'New event'} onClose={onClose} width="max-w-2xl">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <FormField label="Event code" error={errors.code} hint="Unique, e.g. JAZZ-26. Letters, digits, - and _">
          {(p) => <input {...p} value={form.code} onChange={set('code')} className={`${inputClass} uppercase`} />}
        </FormField>
        <FormField label="Category" error={errors.category}>
          {(p) => (
            <select {...p} value={form.category} onChange={set('category')} className={inputClass}>
              {CATEGORIES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField label="Name" error={errors.name} className="sm:col-span-2">
          {(p) => <input {...p} value={form.name} onChange={set('name')} className={inputClass} />}
        </FormField>
        <FormField label="Venue" error={errors.venue} className="sm:col-span-2">
          {(p) => <input {...p} value={form.venue} onChange={set('venue')} className={inputClass} />}
        </FormField>
        <FormField label="Date and time" error={errors.dateTime}>
          {(p) => <input {...p} type="datetime-local" value={form.dateTime} onChange={set('dateTime')} className={inputClass} />}
        </FormField>
        <FormField label="Ticket price (₹)" error={errors.price}>
          {(p) => <input {...p} type="number" min="0" step="0.01" value={form.price} onChange={set('price')} className={inputClass} />}
        </FormField>
        <FormField label="Seats available" error={errors.seatsAvailable}>
          {(p) => <input {...p} type="number" min="0" step="1" value={form.seatsAvailable} onChange={set('seatsAvailable')} className={inputClass} />}
        </FormField>
        <FormField label="Description (optional)" className="sm:col-span-2">
          {(p) => <textarea {...p} rows={3} value={form.description} onChange={set('description')} className={inputClass} />}
        </FormField>

        {serverError && (
          <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2 text-sm font-medium text-alert sm:col-span-2">
            {serverError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 font-semibold text-ink-soft hover:bg-paper">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-ink px-6 py-2.5 font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
          >
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
