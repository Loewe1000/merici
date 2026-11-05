import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export interface ToastOptions {
  text: string;
  /** Textknopf, z. B. „Rückgängig“ */
  actionLabel?: string;
  onAction?: () => void;
  /** ms, Standard 6000 */
  duration?: number;
}

export interface ToastApi { show: (options: ToastOptions) => void; dismiss: () => void }
const ToastContext = createContext<ToastApi | null>(null);

/** Toast mit Rückgängig: unten mittig, 6 s, ein Text + ein Textknopf. Einmal um die App legen. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const counter = useRef(0);
  const dismiss = useCallback(() => { window.clearTimeout(timer.current); setToast(null); }, []);
  const show = useCallback((options: ToastOptions) => {
    window.clearTimeout(timer.current);
    setToast({ ...options, key: ++counter.current });
    timer.current = window.setTimeout(() => setToast(null), options.duration ?? 6000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="ui-toast-region" role="status" aria-live="polite">
        {toast && (
          <div className="ui-toast" key={toast.key}>
            <span>{toast.text}</span>
            {toast.actionLabel && (
              <button type="button" className="ui-toast__action" onClick={() => { toast.onAction?.(); dismiss(); }}>{toast.actionLabel}</button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast braucht einen <ToastProvider>.");
  return api;
}
