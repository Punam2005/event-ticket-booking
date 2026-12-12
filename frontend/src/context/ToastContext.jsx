import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const ToastContext = createContext(null);
const DISMISS_AFTER_MS = 4500;

/** One short confirmation at a time, announced to screen readers. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const notify = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current);
    setToast({ message, tone, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), DISMISS_AFTER_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const Icon = toast?.tone === 'error' ? XCircle : CheckCircle2;

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
        <div role="status" aria-live="polite">
          {toast && (
            <p
              key={toast.key}
              className="flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg"
            >
              <Icon size={18} className={toast.tone === 'error' ? 'text-rose-300' : 'text-marigold'} aria-hidden="true" />
              {toast.message}
            </p>
          )}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast must be used inside <ToastProvider>');
  return notify;
};
