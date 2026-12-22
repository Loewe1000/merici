// Gemeinsames Seitengerüst der Lehrkräfte-Seiten: Seitenkopf (Brotkrumen, Titel, Meta-Zeile, Aktionen), ein Reiter-Stil,
// Hinweiszeilen, leere Zustände, Marken (frei / HA bis … / bald fällig / vorbei) und das Aufklapp-Menü am Knopf.
import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, Fragment } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ClipboardCheck, Clock, Info, LockOpen, X } from "lucide-react";
import { shortDue } from "../shared/schedule";
import { daysUntil } from "./common";
import { TourHelp } from "./tour/teacher/help";
import { profil } from "../shared/profil";

// ---------------------------------------------------------------------------
// Rückweg

/** Ein Rückweg-Element für alle Seiten der Lehrkraft („‹ Verteilt“, „‹ Alle Kapitel“, „‹ Fragen“): umrandeter Knopf, Ziel nach dem Ort benannt */
export function BackLink({ href, label, className = "" }: { href: string; label: ReactNode; className?: string }) {
  return <a className={"button secondary ls-back" + (className ? " " + className : "")} href={href}><ChevronLeft size={18} aria-hidden="true" /> {label}</a>;
}

// ---------------------------------------------------------------------------
// Seitenkopf

export interface Crumb { label: ReactNode; href?: string }

/** Brotkrumen: „Klassen › 5a ▾“ – das letzte Glied darf ein eigenes Element sein (z. B. Klassenwechsel) */
export function Crumbs({ items }: { items: readonly Crumb[] }) {
  return (
    <nav className="crumbs" aria-label="Pfad">
      {items.map((item, index) => (
        <span key={index} className="crumbs-item">
          {index > 0 && <ChevronRight size={14} aria-hidden="true" className="crumbs-sep" />}
          {item.href ? <a href={item.href}>{item.label}</a> : item.label}
        </span>
      ))}
    </nav>
  );
}

/**
 * Kopf jeder Lehrkräfte-Seite: optional Brotkrumen, H1 links, genau eine Hauptaktion (plus ⋯) rechts, darunter eine
 * Meta-Zeile mit Fakten und optional die Reiter.
 */
export function PageHead({ crumbs, title, meta, actions, tabs, help, className = "" }: {
  crumbs?: readonly Crumb[];
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  /** kleines „?“: startet die passende Tour (id + Beschriftung) */
  help?: { id: string; label: string };
  className?: string;
}) {
  return (
    <div className={"page-top " + className}>
      <header className="page-head">
        {crumbs && crumbs.length > 0 && <Crumbs items={crumbs} />}
        <h1 className="page-title">{title}</h1>
        {(actions || help) && <div className="page-actions">{actions}{help && <TourHelp id={help.id} label={help.label} />}</div>}
        {meta && <p className="page-meta">{meta}</p>}
      </header>
      {tabs}
    </div>
  );
}

export interface TabItem {
  id: string;
  label: string;
  /** kurze Beschriftung für schmale Bildschirme (z. B. „Kapitel“) */
  short?: string;
  icon?: ReactNode;
  /** Unterseite mit eigener Adresse; ohne href: Knopf (onSelect) */
  href?: string;
  count?: number | null;
  /** Erklärung des Zählers (Tooltip) */
  countTitle?: string;
  /** dünner Trennstrich davor (Gruppen in einer Reiterzeile) */
  sep?: boolean;
}

/** Reiter (ein Stil für Klassenseite, Aufgaben, Verwaltung und die schmalen Editoren). Schmal: waagerecht scrollbar,
 * der aktive Reiter wird ins Bild geholt, ein Verlauf am Rand zeigt, dass es weitergeht. */
export function Tabs({ items, current, label, onSelect, className = "" }: {
  items: readonly TabItem[];
  current: string;
  label: string;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const ref = useRef<HTMLElement & HTMLDivElement>(null);
  const [edges, setEdges] = useState("");
  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('[aria-current="page"], [aria-selected="true"]');
    if (active) {
      const left = active.offsetLeft - nav.offsetLeft;
      if (left < nav.scrollLeft || left + active.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = Math.max(0, left - 16);
    }
    const update = () => {
      const more = nav.scrollWidth - nav.clientWidth > 1;
      setEdges(!more ? "" : (nav.scrollLeft > 1 ? " more-left" : "") + (nav.scrollLeft < nav.scrollWidth - nav.clientWidth - 1 ? " more-right" : ""));
    };
    update();
    nav.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { nav.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [current]);
  const inner = (item: TabItem) => (
    <>
      {item.icon}
      {item.short ? <><span className="tab-long">{item.label}</span><span className="tab-short">{item.short}</span></> : <span>{item.label}</span>}
      {!!item.count && <span className="tabs-count" title={item.countTitle}>{item.count}</span>}
    </>
  );
  if (onSelect) {
    return (
      <div ref={ref} className={"tabs " + className + edges} role="tablist" aria-label={label}>
        {items.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={item.id === current} onClick={() => onSelect(item.id)}>{inner(item)}</button>
        ))}
      </div>
    );
  }
  return (
    <nav ref={ref} className={"tabs " + className + edges} aria-label={label}>
      {items.map((item) => (
        <Fragment key={item.id}>
          {item.sep && <span className="tabs-sep" aria-hidden="true" />}
          <a href={item.href} aria-current={item.id === current ? "page" : undefined}>{inner(item)}</a>
        </Fragment>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Hinweise, leere Zustände, Marken

/** Hinweiszeile ohne Kasten (Info-Icon + Text); mit onClose ein × zum Wegklicken */
export function Hint({ children, onClose, className = "" }: { children: ReactNode; onClose?: () => void; className?: string }) {
  return (
    <p className={"hint " + className}>
      <Info size={16} aria-hidden="true" />
      <span className="hint-text">{children}</span>
      {onClose && <button type="button" className="icon-button small hint-close" aria-label="Hinweis schließen" onClick={onClose}><X size={16} /></button>}
    </p>
  );
}

const HINT_KEY = `${profil.storage.dot}.hint.`;

/** Einmal-Hinweis: bleibt weg, wenn er einmal geschlossen wurde (je Hinweis-ID, nur in diesem Browser) */
export function useDismissable(id: string): [boolean, () => void] {
  const [shown, setShown] = useState(() => { try { return localStorage.getItem(HINT_KEY + id) !== "1"; } catch { return true; } });
  const dismiss = () => {
    setShown(false);
    try { localStorage.setItem(HINT_KEY + id, "1"); } catch { /* ohne Speicher: nur für jetzt */ }
  };
  return [shown, dismiss];
}

/** Leerer Zustand: Icon, ein Satz, optional eine Aktion; drop = gestrichelte Ablagezone (Editor) */
export function Empty({ icon, title, text, children, drop = false }: { icon?: ReactNode; title: string; text?: ReactNode; children?: ReactNode; drop?: boolean }) {
  return (
    <div className={"empty" + (drop ? " drop" : "")}>
      {icon && <span className="empty-icon" aria-hidden="true">{icon}</span>}
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

/** Marke „freiwillig“ (ohne Termin angeboten) */
export function FreeTag({ prefix }: { prefix?: string }) {
  return <span className="tag free"><LockOpen size={12} strokeWidth={2.4} aria-hidden="true" />{prefix ? `${prefix} freiwillig` : "freiwillig"}</span>;
}

/**
 * Marke einer Hausaufgabe: offen und heute/morgen fällig → Koralle („morgen fällig · Di 29.9.“), sonst neutral
 * („HA bis Di 29.9.“); vorbei → gestrichelt („HA vorbei“).
 */
export function HomeworkTag({ due, open, prefix, forClass, dimmed = false }: { due: string | null; open: boolean; prefix?: string; forClass?: string; /** zurückgezogene Hausaufgabe: keine rote Fälligkeitsmarke */ dimmed?: boolean }) {
  const pre = prefix ? prefix + " " : "";
  const ha = forClass ? `Hausaufgabe ${forClass}` : "Hausaufgabe";
  if (!open) return <span className="tag past"><ClipboardCheck size={12} strokeWidth={2.4} aria-hidden="true" />{pre}{ha} vorbei{due ? ` (${shortDue(due)})` : ""}</span>;
  const days = due ? daysUntil(due) : null;
  if (due && days !== null && days >= 0 && days <= 1) {
    if (dimmed) return <span className="tag past"><Clock size={12} strokeWidth={2.4} aria-hidden="true" />{pre}{forClass ? ha + " " : ""}{days === 0 ? "heute fällig" : "morgen fällig"} · {shortDue(due)}</span>;
    return <span className="tag due-soon"><Clock size={12} strokeWidth={2.4} aria-hidden="true" />{pre}{forClass ? ha + " " : ""}{days === 0 ? "heute fällig" : "morgen fällig"} · {shortDue(due)}</span>;
  }
  // nie „HA“ ohne Angabe: ohne Termin steht das dabei
  return <span className="tag hw"><ClipboardCheck size={12} strokeWidth={2.4} aria-hidden="true" />{pre}{ha}{due ? " bis " + shortDue(due) : " ohne Termin"}</span>;
}

/** Fortschrittsbalken (grün) */
export function Meter({ value, total }: { value: number; total: number }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return <span className="meter" aria-hidden="true"><span style={{ width: percent + "%" }} /></span>;
}

// ---------------------------------------------------------------------------
// Aufklapp-Menü am Knopf

/** Ereignis „ein Menü geht auf“ – andere Menüs und Auswahlfelder (Select.tsx) schließen sich dann */
export const POP_OPEN = `${profil.storage.dash}-pop-open`;

/**
 * Menü/Auswahl, die an einem Knopf aufklappt (schließt bei Tippen daneben, mit Esc, bei Auswahl und wenn ein anderes
 * aufgeht). Das Menü liegt per Portal an document.body (bzw. im offenen <dialog>), damit es nie hinter späteren Zeilen
 * oder unter overflow/Stapelkontexten verschwindet (Safari); es sitzt fest am Knopf, weicht am Rand nach oben/links aus
 * und zieht beim Scrollen mit. Tastatur: Tab vom Knopf springt ins Menü, Tab am Ende/Esc zurück zum Knopf.
 */
export function Pop({ label, button, className = "", align = "right", children, open: controlled, onOpenChange, disabled = false }: {
  /** Name für Screenreader */
  label: string;
  button: ReactNode;
  className?: string;
  align?: "left" | "right";
  children: (close: () => void) => ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = (value: boolean) => { if (controlled === undefined) setOwn(value); onOpenChange?.(value); };
  const ref = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // immer nur ein Menü offen: beim Öffnen die anderen schließen
  const id = useRef(Symbol("pop"));
  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent(POP_OPEN, { detail: id.current }));
    const onOther = (event: Event) => { if ((event as CustomEvent).detail !== id.current) setOpen(false); };
    window.addEventListener(POP_OPEN, onOther);
    return () => window.removeEventListener(POP_OPEN, onOther);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) => !!target && ((ref.current?.contains(target as Node) ?? false) || (panel.current?.contains(target as Node) ?? false));
    const onDown = (event: PointerEvent) => { if (!inside(event.target)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const focusInside = inside(document.activeElement);
      setOpen(false);
      if (focusInside) buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Ort des Menüs: unter dem Knopf, bündig links bzw. rechts; zu wenig Platz unten → darüber; beim Scrollen mit
  // Das Menü liegt schon im Render des Öffnens im DOM (kein Umweg über einen Effekt): sonst fehlt es einige Millisekunden und
  // ein sehr schnelles zweites Antippen (Menü, dann Eintrag) trifft ins Leere. Im offenen modalen Dialog bleiben, sonst liegt
  // das Menü unter der obersten Ebene und ist nicht bedienbar.
  const host: HTMLElement | null = open ? ((ref.current?.closest("dialog[open]") as HTMLElement | null) ?? document.body) : null;
  const place = useCallback(() => {
    const anchor = buttonRef.current;
    const box = panel.current;
    if (!anchor || !box) return;
    const rect = anchor.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    // Knopf nicht mehr zu sehen (weggescrollt) → schließen
    if (rect.bottom < 0 || rect.top > vh) { setOpen(false); return; }
    const gap = 6;
    const margin = 8;
    box.style.maxHeight = "";
    const width = box.offsetWidth;
    let left = align === "left" ? rect.left : rect.right - width;
    left = Math.max(margin, Math.min(left, vw - width - margin));
    const below = vh - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const height = box.offsetHeight;
    let top: number;
    if (height <= below || below >= above) {
      top = rect.bottom + gap;
      if (height > below) box.style.maxHeight = `${Math.max(120, below)}px`;
    } else {
      top = Math.max(margin, rect.top - gap - Math.min(height, above));
      if (height > above) box.style.maxHeight = `${Math.max(120, above)}px`;
    }
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [align]);
  // bei jeder Navigation schließen (sonst bleibt das Menü auf der nächsten Seite offen)
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("popstate", close);
    window.addEventListener("hashchange", close);
    return () => { window.removeEventListener("popstate", close); window.removeEventListener("hashchange", close); };
  }, [open]);
  useLayoutEffect(() => {
    if (!open || !host) return;
    place();
    const onMove = () => place();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    // Inhalt ändert die Größe (z. B. „Neuer Ordner“ klappt auf)
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onMove) : null;
    if (panel.current) observer?.observe(panel.current);
    return () => { window.removeEventListener("scroll", onMove, true); window.removeEventListener("resize", onMove); observer?.disconnect(); };
  }, [open, host, place]);

  /** Tab vom Knopf ins Menü (das Menü liegt im DOM woanders) */
  const onButtonKey = (event: ReactKeyboardEvent) => {
    if (!open || event.key !== "Tab" || event.shiftKey) return;
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    if (first) { event.preventDefault(); first.focus(); }
  };
  /** Tab am Ende bzw. Umschalt+Tab am Anfang → zurück zum Knopf, Menü zu */
  const onPanelKey = (event: ReactKeyboardEvent) => {
    if (event.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === items.length - 1)) {
      event.preventDefault();
      buttonRef.current?.focus();
      if (!event.shiftKey) setOpen(false);
    }
  };

  return (
    <span className={"pop-wrap " + className} ref={ref}>
      <button ref={buttonRef} type="button" className="pop-button" aria-haspopup="true" aria-expanded={open} aria-label={label} disabled={disabled} onClick={() => setOpen(!open)} onKeyDown={onButtonKey}>
        {button}
      </button>
      {open && host && createPortal(
        // Hülle mit derselben Klasse, damit Regeln wie „.user-menu .pop“ weiter greifen
        <div className={"pop-layer " + className}>
          <div ref={panel} className={"pop " + align} role="group" aria-label={label} onKeyDown={onPanelKey}>{children(() => setOpen(false))}</div>
        </div>,
        host,
      )}
    </span>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Eintrag im Menü (⋯) – Knopf oder Link */
export function MenuItem({ icon, label, onClick, href, danger = false, disabled = false, count, narrowOnly = false, active = false }: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  count?: number | null;
  /** nur auf schmalen Bildschirmen (dort fehlt der Knopf in der Leiste) */
  narrowOnly?: boolean;
  /** die Seite dieses Eintrags ist gerade offen (hervorgehoben, aria-current) */
  active?: boolean;
}) {
  const inner = <>{icon} <span>{label}</span>{!!count && <span className="menu-count">{count}</span>}</>;
  const className = "menu-item" + (danger ? " danger" : "") + (narrowOnly ? " narrow-only" : "") + (active ? " active" : "");
  if (href) return <a className={className} href={href} onClick={onClick} aria-current={active ? "page" : undefined}>{inner}</a>;
  return <button type="button" className={className} disabled={disabled} onClick={onClick}>{inner}</button>;
}

/** Gruppe im Menü mit kleiner Überschrift; ohne Einträge erscheint nichts */
export function MenuGroup({ label, narrowOnly = false, children }: { label: string; narrowOnly?: boolean; children: ReactNode }) {
  if (!Children.toArray(children).length) return null;
  return (
    <div className={"menu-group" + (narrowOnly ? " narrow-only" : "")} role="group" aria-label={label}>
      <p className="menu-group-title" aria-hidden="true">{label}</p>
      {children}
    </div>
  );
}

/** (i) Legende: Erklärung am Element, erst nach Antippen */
export function LegendButton({ children, label = "Legende" }: { children: ReactNode; label?: string }) {
  return (
    <Pop label={label} className="legend-pop" button={<><Info size={18} aria-hidden="true" /> {label}</>}>
      {() => <div className="legend-body">{children}</div>}
    </Pop>
  );
}
