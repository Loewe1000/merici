// Bausteine der Wettbewerb-Dialoge „Regeln als Sätze“:
//  - RuleSummary: Kopfzeile oben im Dialog (bleibt beim Scrollen stehen)
//  - RuleList + RuleSentence: Liste lesbarer Regelsätze; jeder Satz ist ein Knopf (aria-expanded) und klappt genau seine Einstellungen auf,
//    immer nur ein Satz offen. Gesperrte Sätze (nach dem Start) sind nicht antippbar und zeigen Schloss und Grund.
//  - AddChips: abgeschaltete Extras als Chips „+ …“; ein Chip fügt den Satz hinzu (der Dialog klappt ihn gleich auf)
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { ChevronRight, Lock, Plus, X } from "lucide-react";
import { ErrorBox } from "../common";
import "./rule-list.css";

interface RuleContext { open: string | null; setOpen(id: string | null): void; /** der letzte Klick kam von der Tastatur (detail 0): nur dann springt der Fokus ins Feld */ keyboard: { current: boolean } }
const Rules = createContext<RuleContext>({ open: null, setOpen: () => undefined, keyboard: { current: true } });

/** Kopfzeile mit Zusammenfassung: eine Hauptzeile, darunter kurze Zusatzzeilen */
export function RuleSummary({ line, notes = [] }: { line: string; notes?: readonly string[] }) {
  return (
    <div className="rl-head">
      <p className="rl-head-line">{line}</p>
      {notes.filter(Boolean).map((note) => <p key={note} className="rl-head-note">{note}</p>)}
    </div>
  );
}

export function RuleList({ label, open, onOpenChange, after, children }: {
  label: string;
  /** Kennung des offenen Satzes (null = alle zu); der Dialog hält den Zustand, damit er Sätze auch selbst aufklappen kann (Chip, Fehler) */
  open: string | null;
  onOpenChange(id: string | null): void;
  /** unter der Liste (die Chips) */
  after?: ReactNode;
  children: ReactNode;
}) {
  const keyboard = useRef(true);
  // Finger oder Maus (detail > 0) öffnen ohne Sprung ins Zahlenfeld, die iPad-Tastatur bleibt unten
  useEffect(() => {
    const note = (event: MouseEvent) => { keyboard.current = event.detail === 0; };
    window.addEventListener("click", note, true);
    return () => window.removeEventListener("click", note, true);
  }, []);
  return (
    <section className="rl" aria-label={label}>
      <h3 className="rl-title" tabIndex={-1}>{label}</h3>
      <p className="rl-tap muted">Zum Ändern antippen.</p>
      <Rules.Provider value={{ open, setOpen: onOpenChange, keyboard }}>
        <ul className="rl-list">{children}</ul>
      </Rules.Provider>
      {after}
    </section>
  );
}

const FOCUSABLE = "input:not([disabled]), button:not([disabled]):not([tabindex='-1']), [tabindex='0']";

export function RuleSentence({ id, text, status, locked, lockTip, why, error, removeLabel, onRemove, children }: {
  id: string;
  /** der Satz mit den aktuellen Werten */
  text: string;
  /** dezent rechts: „Standard“, „angepasst“, „geändert“ (leer = keine Plakette) */
  status?: string;
  /** gesperrt: kurzer Grund („ab Start fest“); der Satz ist dann nicht änderbar */
  locked?: string;
  /** Tipp beim Antippen eines gesperrten Satzes */
  lockTip?: string;
  /** kurze Zeile „Warum?“ samt Beispiel, im aufgeklappten Bereich */
  why?: ReactNode;
  /** Fehlermeldung zu genau diesem Satz (bleibt als Plakette „prüfen“ sichtbar, auch wenn der Satz zuklappt) */
  error?: string | null;
  /** Beschriftung des x („Tageswertung entfernen“); ohne = nicht entfernbar */
  removeLabel?: string;
  onRemove?(): void;
  /** die Einstellungen des Satzes */
  children?: ReactNode;
}) {
  const { open: openId, setOpen, keyboard } = useContext(Rules);
  const open = openId === id && !locked;
  const textId = useId();
  const panelId = useId();
  const item = useRef<HTMLLIElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [tip, setTip] = useState(false);
  useEffect(() => { if (!tip) return; const timer = window.setTimeout(() => setTip(false), 3500); return () => window.clearTimeout(timer); }, [tip]);
  // Aufgeklappt: Tastatur: Fokus ins erste Feld; Finger oder Maus: Fokus auf den Bereich (keine Bildschirmtastatur); der Satz scrollt ganz ins Bild
  useEffect(() => {
    if (open && !wasOpen.current) {
      const target = keyboard.current ? panel.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current : panel.current;
      target?.focus({ preventScroll: true });
      item.current?.scrollIntoView({ block: "nearest" });
    }
    wasOpen.current = open;
  }, [open, keyboard]);
  const onKeyDown = useCallback((event: ReactKeyboardEvent<HTMLLIElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(null);
      head.current?.focus();
    }
  }, [open, setOpen]);

  if (locked) {
    return (
      <li className="rl-item locked">
        <div className="rl-row">
          <button type="button" className="rl-sentence static" aria-disabled="true" onClick={() => setTip(true)}>
            <Lock className="rl-icon" size={18} aria-hidden="true" />
            <span className="rl-text">{text}</span>
            <span className="rl-state">{locked}</span>
          </button>
          <span className="rl-slot" aria-hidden="true" />
        </div>
        {tip && <p className="rl-tip" role="status">{lockTip ?? "Diese Regel ist fest."}</p>}
      </li>
    );
  }
  return (
    <li ref={item} className={"rl-item" + (open ? " open" : "") + (error ? " invalid" : "")} onKeyDown={onKeyDown}>
      <div className="rl-row">
        <button ref={head} type="button" className="rl-sentence" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(open ? null : id)}>
          <ChevronRight className="rl-icon rl-chev" size={22} strokeWidth={2.75} aria-hidden="true" />
          <span className="rl-text" id={textId}>{text}</span>
          {error ? <span className="rl-state warn">prüfen</span> : status ? <span className={"rl-state" + (status === "geändert" || status === "angepasst" ? " changed" : "")}>{status}</span> : null}
        </button>
        <span className={"rl-slot" + (onRemove ? " has" : "")}>
          {onRemove && (
            <button
              type="button"
              className="rl-remove"
              aria-label={removeLabel}
              title="Regel entfernen"
              onClick={() => {
                onRemove();
                // der Satz verschwindet, sein Chip erscheint: dorthin geht der Fokus (sonst auf die Überschrift)
                requestAnimationFrame(() => (document.querySelector<HTMLElement>(`[data-chip="${id}"]`) ?? document.querySelector<HTMLElement>(".rl-title"))?.focus());
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </span>
      </div>
      {open && (
        <div ref={panel} id={panelId} className="rl-panel" role="group" aria-labelledby={textId} tabIndex={-1}>
          {children}
          {why && <p className="rl-why"><strong>Warum?</strong> {why}</p>}
          {error && <p className="rl-error" role="alert">{error}</p>}
        </div>
      )}
    </li>
  );
}

/** Gesperrtes Lesefeld (Thema im Bearbeiten-Dialog): grau, mit Schloss */
export function LockedField({ text }: { text: string }) {
  return <div className="rl-readonly"><Lock size={16} aria-hidden="true" /><span>{text}</span></div>;
}

export interface AddChip { id: string; label: string; onAdd(): void }

/** Abgeschaltete Extras als Chips; leer = nichts zu sehen */
export function AddChips({ items }: { items: readonly AddChip[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rl-chips" role="group" aria-label="Weitere Regeln hinzufügen">
      {items.map((item) => (
        <button key={item.id} type="button" className="rl-chip" data-chip={item.id} aria-label={`${item.label} hinzufügen`} onClick={item.onAdd}>
          <Plus size={16} aria-hidden="true" />{item.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zustand der Dialoge: offener Satz und Fehler

/** rule: Kennung des betroffenen Satzes; „base“ = Grundangaben (Meldung unter den Grundangaben); null = allgemein (Meldung über der Fußleiste) */
export interface FormError { rule: string | null; message: string }

export function useRuleState() {
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<FormError | null>(null);
  const [undo, setUndo] = useState<{ label: string; restore(): void } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return {
    open, setOpen, error, undo,
    /** Satz entfernen: `apply` schaltet ihn aus (Werte bleiben im Zustand), `restore` stellt ihn wieder her; ca. 6 s lang „Wiederherstellen“ */
    removeRule(removeLabel: string, apply: () => void, restore: () => void) {
      apply();
      setOpen(null);
      setUndo({ label: removeLabel.replace(/ entfernen$/, ""), restore });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setUndo(null), 6000);
    },
    restoreRule() { undo?.restore(); setUndo(null); window.clearTimeout(timer.current); },
    /** Fehler melden; der betroffene Satz klappt dabei auf (Meldung steht in ihm) */
    fail(rule: string | null, message: string) { setError({ rule, message }); if (rule && rule !== "base") setOpen(rule); },
    clear() { setError(null); },
    /** Meldung für einen Satz (nur wenn er der betroffene ist) */
    of(rule: string): string | null { return error?.rule === rule ? error.message : null; },
  };
}

/** Meldung außerhalb der Sätze (Grundangaben bzw. allgemein); scrollt sich ins Bild */
export function RuleError({ message }: { message: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: "nearest" }); }, [message]);
  return <div ref={ref} className="rl-base-error"><ErrorBox message={message} /></div>;
}

/** Hinweis über der Fußleiste nach dem Entfernen: „Tageswertung entfernt. Wiederherstellen“ */
export function RuleUndo({ label, onRestore }: { label: string; onRestore(): void }) {
  return (
    <div className="rl-undo" role="status">
      <span>{label} entfernt.</span>
      <button type="button" className="rl-undo-button" onClick={onRestore}>Wiederherstellen</button>
    </div>
  );
}

/** Zeile über „Anlegen“: Fehler an einem Satz, antippen öffnet den Satz */
export function RuleIssue({ error, onOpen }: { error: FormError | null; onOpen(id: string): void }) {
  if (!error || !error.rule || error.rule === "base") return null;
  const rule = error.rule;
  return <button type="button" className="rl-issue" onClick={() => onOpen(rule)}>{error.message} <span>Satz öffnen</span></button>;
}
