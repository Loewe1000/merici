// Kleine, wiederverwendbare Bausteine der Oberfläche.
import { ReactNode, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { shortDue } from "../shared/schedule";
import { LogoMark } from "./LogoMark";
import { profil } from "../shared/profil";

export function Logo({ size = "normal" }: { size?: "normal" | "large" }) {
  // „Merici“ getrennt, damit schmale Kopfzeilen nur den Fachnamen zeigen können
  const marke = profil.name.startsWith("Merici ") ? "Merici " : "";
  return (
    <span className={"logo logo-" + size}>
      <span className="logo-mark" aria-hidden="true"><LogoMark /></span>
      <span className="logo-text">{marke && <span className="logo-marke">{marke}</span>}{profil.name.slice(marke.length)}</span>
    </span>
  );
}

/** Klassenname lesbar: IServ-Gruppen „Klasse5a“ → „Klasse 5a“; Kurse („eA12-MA2“) bleiben unverändert. */
export function formatClassName(name: string): string {
  const match = /^klasse\s*(\d+.*)$/i.exec(name.trim());
  return match ? `Klasse ${match[1]}` : name;
}

/** Modaler Dialog auf Basis von <dialog> (Fokusfalle und Esc kommen vom Browser). */
export function Dialog({ title, subtitle, onClose, children, wide = false, full = false, actions, className }: {
  title: string;
  /** eine Meta-Zeile unter dem Titel (kein zweiter Titel im Inhalt) */
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  /** fast bildschirmfüllend (z. B. Übungen wählen) */
  full?: boolean;
  actions?: ReactNode;
  /** zusätzliche Klasse für eigene Maße (z. B. „assign-dialog“) */
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  /** Element mit dem Fokus vor dem Öffnen – bekommt ihn nach dem Schließen zurück */
  const [opener] = useState(() => (typeof document !== "undefined" ? document.activeElement as HTMLElement | null : null));
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // showModal setzt den Fokus selbst (React-autoFocus läuft davor ins Leere): Standardknopf data-autofocus
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    return () => {
      if (dialog?.open) dialog.close();
      if (opener && opener !== document.body && opener.isConnected) opener.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <dialog
      ref={ref}
      className={"dialog" + (wide ? " dialog-wide" : "") + (full ? " dialog-full" : "") + (className ? " " + className : "")}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <div className="dialog-title">
            <h2>{title}</h2>
            {subtitle && <p className="dialog-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}><X size={24} /></button>
        </header>
        <div className="dialog-body">{children}</div>
        {actions && <footer className="dialog-actions">{actions}</footer>}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({ title, text, confirmLabel, cancelLabel = "Abbrechen", danger = false, safeDefault = false, onConfirm, onCancel, onCancelButton }: {
  title: string;
  text?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  /** „Abbrechen“ ist der Hauptknopf (grün, fokussiert, Enter) – z. B. „Aufhören?“ mit „Weiter üben“ */
  safeDefault?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** nur für den Knopf mit dem Abbrechen-Wort (nicht für Esc/Schließen): z. B. „Weiterspielen“ setzt die Runde direkt fort */
  onCancelButton?: () => void;
}) {
  const cancelButton = onCancelButton ?? onCancel;
  return (
    <Dialog
      title={title}
      onClose={onCancel}
      actions={safeDefault ? <>
        <button type="button" className={"button secondary" + (danger ? " danger-text" : "")} onClick={onConfirm}>{confirmLabel}</button>
        <button type="button" className="button primary" onClick={cancelButton} data-autofocus>{cancelLabel}</button>
      </> : <>
        <button type="button" className="button secondary" onClick={cancelButton} data-keep-enter>{cancelLabel}</button>
        <button type="button" className={"button " + (danger ? "danger" : "primary")} onClick={onConfirm} data-keep-enter>{confirmLabel}</button>
      </>}
    >
      {text && <p className="dialog-text">{text}</p>}
    </Dialog>
  );
}

/**
 * Ladeanzeige: erscheint erst nach einer halben Sekunde – kurze Ladezeiten bleiben ruhig (kein Aufblitzen des Spinners).
 * Bis dahin hält ein leerer Platzhalter die Höhe.
 */
export function Loading({ text = "Einen Moment …", delay = 500 }: { text?: string; delay?: number }) {
  const [show, setShow] = useState(delay <= 0);
  const [lang, setLang] = useState(false);
  useEffect(() => {
    if (delay <= 0) return;
    const timer = window.setTimeout(() => setShow(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);
  // Dauert es ungewöhnlich lange (z. B. Server startet neu), steht ein Hinweis mit „Neu laden“ da statt endlosem Warten
  useEffect(() => {
    const timer = window.setTimeout(() => setLang(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);
  if (!show) return <div className="loading quiet" aria-busy="true" />;
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />{text}
      {lang && <span className="loading-lang"> Das dauert länger als sonst. <button type="button" className="button secondary" onClick={() => window.location.reload()}>Neu laden</button></span>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="notice notice-error" role="alert">
      <p>{message}</p>
      {onRetry && <button type="button" className="button secondary" onClick={onRetry}>Nochmal versuchen</button>}
    </div>
  );
}

const weekdayDate = new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short" });

function parseIsoDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12);
}

/** Tage bis zum Datum (0 = heute, negativ = vorbei). */
export function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((parseIsoDate(iso).getTime() - today.getTime()) / 86400000);
}

/** „bis heute“, „bis morgen“, „bis Freitag, 26. September“ */
export function dueText(iso: string | null): string | null {
  if (!iso) return null;
  const days = daysUntil(iso);
  if (days === 0) return "bis heute";
  if (days === 1) return "bis morgen";
  if (days < 0) return "war bis " + weekdayDate.format(parseIsoDate(iso));
  return "bis " + weekdayDate.format(parseIsoDate(iso));
}

/**
 * Für Kinder: Termin = Tag der Unterrichtsstunde. „heute zur Unterrichtsstunde“, „bis zur Unterrichtsstunde morgen“,
 * „bis zur Unterrichtsstunde am Di 29.9.“, vorbei: „war bis Di 29.9.“ – atLesson false (keine Unterrichtsstunden eingestellt): „bis Di 29.9.“
 */
export function lessonDueText(iso: string | null, atLesson = true): string | null {
  if (!iso) return null;
  const days = daysUntil(iso);
  // ohne eingestellte Unterrichtsstunden nur das Datum (sonst stimmt „zur Unterrichtsstunde“ womöglich nicht)
  if (!atLesson) return days === 0 ? "bis heute" : days === 1 ? "bis morgen" : days < 0 ? "war bis " + shortDue(iso) : "bis " + shortDue(iso);
  if (days === 0) return `heute zur ${profil.stunde}`;
  if (days === 1) return `bis zur ${profil.stunde} morgen`;
  if (days < 0) return "war bis " + shortDue(iso);
  return `bis zur ${profil.stunde} am ` + shortDue(iso);
}

export function shortDateText(iso: string | null): string {
  return iso ? shortDate.format(parseIsoDate(iso)) : "–";
}

export function todayIso(): string {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

/** Klassen haben sich geändert (z. B. Unterrichtsstunden im Verteilen-Dialog) – die Klassenliste lädt neu */
export const CLASSES_CHANGED = `${profil.storage.dash}-classes-changed`;
export const notifyClassesChanged = () => window.dispatchEvent(new Event(CLASSES_CHANGED));

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** Schlichte Kopfzeile: Logo links, rechts Inhalte (z. B. Name + Abmelden). */
export function TopBar({ children, homeHref = "#/" }: { children?: ReactNode; homeHref?: string }) {
  return (
    <header className="topbar">
      <a className="topbar-home" href={homeHref} aria-label="Startseite"><Logo /></a>
      <div className="topbar-right">{children}</div>
    </header>
  );
}

export function LogoutButton({ name, onLogout }: { name?: string; onLogout: () => void }) {
  return (
    <span className="logout">
      {name && <span className="logout-name">{name}</span>}
      <button type="button" className="link-button muted" onClick={onLogout}>Abmelden</button>
    </span>
  );
}

/** Brotkrumen-Navigation: „Fach › Kapitel 1 › Abschnitt“ */
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="breadcrumb" aria-label="Pfad">
      {items.map((item, index) => (
        <span key={index} className="crumb">
          {index > 0 && <span className="crumb-sep" aria-hidden="true">›</span>}
          {item.href ? <a href={item.href}>{item.label}</a> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/** „1 Aufgabe“, „5 Aufgaben“ */
export const aufgaben = (count: number) => `${count} ${count === 1 ? "Aufgabe" : "Aufgaben"}`;

/** Hinweis, wenn Einträge eines Plans zurückgezogen sind (die Kinder sehen sie gerade nicht) */
export const planGoneNote = (count?: number) =>
  !count ? undefined
  : count === 1 ? "1 Eintrag ist gerade nicht verfügbar (Übung zurückgezogen oder Serie gelöscht). Die Kinder sehen ihn nicht, er zählt nicht mit."
  : `${count} Einträge sind gerade nicht verfügbar (Übungen zurückgezogen oder Serie gelöscht). Die Kinder sehen sie nicht, sie zählen nicht mit.`;
