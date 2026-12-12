import { useState } from 'react';
import Modal from './Modal';

/** Asks before a destructive action; shows the server's reason if it fails. */
export default function ConfirmDialog({ title, message, confirmLabel, cancelLabel = 'Keep it', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-ink-soft">{message}</p>
      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 font-semibold text-ink-soft hover:bg-paper">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={busy}
          className="rounded-full bg-alert px-6 py-2.5 font-semibold text-white hover:brightness-110 disabled:opacity-60"
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
