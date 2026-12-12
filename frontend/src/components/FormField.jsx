import { useId } from 'react';

export const inputClass =
  'w-full rounded-lg border-2 border-line bg-white px-3 py-2.5 text-ink placeholder:text-ink-soft/60 focus:border-ink focus:outline-none aria-[invalid=true]:border-alert';

/**
 * Label + control + error message, wired together for screen readers.
 * `children` receives the props the control needs ({ id, aria-invalid, aria-describedby }).
 */
export default function FormField({ label, error, hint, className = '', children }) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error || hint ? messageId : undefined })}
      {(error || hint) && (
        <p id={messageId} className={`mt-1 text-sm ${error ? 'text-alert' : 'text-ink-soft'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
