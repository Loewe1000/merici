import { useState, type ReactNode } from "react";
import { Info, X } from "lucide-react";
import { IconButton } from "./Button";

/** Einzeilige Hinweiszeile (Info-Symbol, muted). Höchstens einer pro Seite. Mit onClose ein × zum Wegklicken. */
export function Hint({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <p className="ui-hint">
      <Info size={16} aria-hidden="true" />
      <span className="ui-hint__text">{children}</span>
      {onClose && <IconButton label="Hinweis schließen" onClick={onClose}><X size={16} aria-hidden="true" /></IconButton>}
    </p>
  );
}

const HINT_KEY = "nutrotto.hint."; // Speicher-Schlüssel: alter Name aus Kompatibilität

/** Einmal-Hinweis: bleibt weg, wenn er einmal geschlossen wurde (je ID, nur in diesem Browser). */
export function useDismissable(id: string): [shown: boolean, dismiss: () => void] {
  const [shown, setShown] = useState(() => { try { return localStorage.getItem(HINT_KEY + id) !== "1"; } catch { return true; } });
  const dismiss = () => {
    setShown(false);
    try { localStorage.setItem(HINT_KEY + id, "1"); } catch { /* ohne Speicher: nur für jetzt */ }
  };
  return [shown, dismiss];
}

export function Loading({ text = "Einen Moment …" }: { text?: string }) {
  return <div className="ui-loading" role="status" aria-live="polite"><span className="ui-spinner" aria-hidden="true" />{text}</div>;
}
