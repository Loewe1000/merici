import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

/**
 * Modaler Dialog auf Basis von <dialog>.showModal(): Hintergrund ist inert (Fokusfalle), Esc und Klick auf den
 * Hintergrund rufen onClose, der Fokus kehrt zum auslösenden Element zurück. Mit data-autofocus am Wunschelement
 * (sonst: erstes bedienbares Element). Schmal: unten angedocktes Sheet.
 */
export function Dialog({ title, subtitle, onClose, children, actions, size = "normal", className = "" }: {
  title: string;
  /** eine Meta-Zeile unter dem Titel */
  subtitle?: ReactNode;
  onClose: () => void;
  children?: ReactNode;
  /** Fußzeile: „Abbrechen“ (ghost) + Hauptknopf rechts */
  actions?: ReactNode;
  /** full = fast Vollbild (Details, Programm-Ansicht) */
  size?: "normal" | "wide" | "full";
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [opener] = useState(() => (typeof document !== "undefined" ? document.activeElement as HTMLElement | null : null));
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      if (dialog?.open) dialog.close();
      if (opener && opener !== document.body && opener.isConnected) opener.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <dialog
      ref={ref}
      className={"ui-dialog" + (size !== "normal" ? ` ui-dialog--${size}` : "") + (className ? " " + className : "")}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="ui-dialog__inner">
        <header className="ui-dialog__head">
          <div className="ui-dialog__title">
            <h2>{title}</h2>
            {subtitle && <p className="ui-dialog__subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="ui-icon-button" aria-label="Schließen" onClick={onClose}><X size={24} aria-hidden="true" /></button>
        </header>
        <div className="ui-dialog__body">{children}</div>
        {actions && <footer className="ui-dialog__actions">{actions}</footer>}
      </div>
    </dialog>
  );
}

/** Bestätigung: nennt die Folge in einem Satz; der Knopf trägt das Verb („Klasse löschen“, nie „OK“). */
export function ConfirmDialog({ title, text, confirmLabel, cancelLabel = "Abbrechen", danger = false, onConfirm, onCancel }: {
  title: string;
  text?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** rot: nur bei unwiderruflichem Löschen; Fokus liegt dann auf „Abbrechen“ */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      title={title}
      onClose={onCancel}
      actions={<>
        <Button variant="ghost" onClick={onCancel} data-autofocus={danger ? "" : undefined}>{cancelLabel}</Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} data-autofocus={danger ? undefined : ""}>{confirmLabel}</Button>
      </>}
    >
      {text && <p className="ui-dialog__text">{text}</p>}
    </Dialog>
  );
}
