// Aufklapp-Menü am Knopf (⋯-Menü, Avatar-Menü). Das Menü liegt per Portal im offenen Dialog bzw. in .ui-root/body,
// sitzt fest am Knopf, weicht am Rand aus und zieht beim Scrollen mit. Tastatur: Pfeile/Pos1/Ende wählen, Esc und Tab
// schließen und geben den Fokus an den Knopf zurück.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Ellipsis } from "lucide-react";
import { Badge } from "./Badge";

export interface MenuItemEntry {
  kind?: "item";
  label: string;
  icon?: ReactNode;
  /** Knopf: wird beim Wählen aufgerufen; Menü schließt danach */
  onSelect?: () => void;
  /** Link statt Knopf */
  href?: string;
  /** rot; ganz nach unten, durch Trenner abgesetzt */
  danger?: boolean;
  disabled?: boolean;
  /** Zähler rechts */
  count?: number | null;
  /** gewählter Eintrag (z. B. Ansicht) */
  current?: boolean;
}
export interface MenuSeparatorEntry { kind: "separator" }
export interface MenuLabelEntry { kind: "label"; label: string }
export type MenuEntry = MenuItemEntry | MenuSeparatorEntry | MenuLabelEntry;

const CloseContext = createContext<() => void>(() => {});
const POP_OPEN = "ui-pop-open";
const ITEM = '[role="menuitem"]:not(:disabled):not([aria-disabled="true"])';

/** Ein Eintrag im Menü – Knopf oder Link. Nur innerhalb von <Menu> verwenden. */
export function MenuItem({ icon, label, onSelect, href, danger = false, disabled = false, count, current = false }: Omit<MenuItemEntry, "kind">) {
  const close = useContext(CloseContext);
  const className = "ui-menu-item" + (danger ? " ui-menu-item--danger" : "") + (current ? " ui-menu-item--on" : "");
  const inner = <>{icon}<span>{label}</span>{!!count && <Badge count={count} />}</>;
  if (href) {
    return <a role="menuitem" className={className} href={href} aria-current={current ? "true" : undefined} onClick={() => { onSelect?.(); close(); }}>{inner}</a>;
  }
  return (
    <button type="button" role="menuitem" className={className} disabled={disabled} aria-current={current ? "true" : undefined}
      onClick={() => { onSelect?.(); close(); }}>{inner}</button>
  );
}

export function MenuSeparator() { return <hr className="ui-menu-sep" role="separator" />; }
export function MenuLabel({ children }: { children: ReactNode }) { return <div className="ui-menu-label" role="presentation">{children}</div>; }

export function MenuEntries({ items }: { items: readonly MenuEntry[] }) {
  return (
    <>
      {items.map((entry, index) => {
        if (entry.kind === "separator") return <MenuSeparator key={index} />;
        if (entry.kind === "label") return <MenuLabel key={index}>{entry.label}</MenuLabel>;
        return <MenuItem key={index} {...entry} />;
      })}
    </>
  );
}

export function Menu({ label, button, items, children, header, align = "right", wide = false, className = "", buttonClassName = "", open: controlled, onOpenChange, disabled = false }: {
  /** Name für Screenreader (am Knopf und am Menü) */
  label: string;
  /** Inhalt des Auslöse-Knopfs (Symbol, Avatar, Text) */
  button: ReactNode;
  /** Einträge als Daten … */
  items?: readonly MenuEntry[];
  /** … oder frei (Einträge dann mit <MenuItem>) */
  children?: ReactNode | ((close: () => void) => ReactNode);
  /** Kopfbereich im Menü (z. B. Name der Person) */
  header?: ReactNode;
  align?: "left" | "right";
  wide?: boolean;
  className?: string;
  buttonClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = useCallback((value: boolean) => { if (controlled === undefined) setOwn(value); onOpenChange?.(value); }, [controlled, onOpenChange]);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const wrap = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useRef(Symbol("pop"));
  const [host, setHost] = useState<HTMLElement | null>(null);

  // immer nur ein Menü offen
  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent(POP_OPEN, { detail: id.current }));
    const onOther = (event: Event) => { if ((event as CustomEvent).detail !== id.current) close(); };
    window.addEventListener(POP_OPEN, onOther);
    return () => window.removeEventListener(POP_OPEN, onOther);
  }, [open, close]);

  // Tippen daneben und Esc schließen
  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) => !!target && ((wrap.current?.contains(target as Node) ?? false) || (panel.current?.contains(target as Node) ?? false));
    const onDown = (event: PointerEvent) => { if (!inside(event.target)) close(); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault(); // schließt nur das Menü, nicht den Dialog darunter
      const focusInside = inside(document.activeElement);
      close();
      if (focusInside) buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey, true); };
  }, [open, close]);

  useEffect(() => {
    if (!open) { setHost(null); return; }
    const el = wrap.current;
    setHost((el?.closest("dialog[open]") as HTMLElement | null) ?? (el?.closest(".ui-root") as HTMLElement | null) ?? document.body);
  }, [open]);

  const place = useCallback(() => {
    const anchor = buttonRef.current;
    const box = panel.current;
    if (!anchor || !box) return;
    const rect = anchor.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    if (rect.bottom < 0 || rect.top > vh) { close(); return; }
    const gap = 6, margin = 8;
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
  }, [align, close]);

  useLayoutEffect(() => {
    if (!open || !host) return;
    place();
    panel.current?.querySelector<HTMLElement>(ITEM)?.focus({ preventScroll: true });
    const onMove = () => place();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onMove) : null;
    if (panel.current) observer?.observe(panel.current);
    return () => { window.removeEventListener("scroll", onMove, true); window.removeEventListener("resize", onMove); observer?.disconnect(); };
  }, [open, host, place]);

  // Nach dem Wählen eines Eintrags bleibt der Fokus am Knopf (Tastatur), statt mit dem Menü zu verschwinden.
  const closeToButton = useCallback(() => {
    const focusInside = !!panel.current?.contains(document.activeElement);
    close();
    if (focusInside) buttonRef.current?.focus();
  }, [close]);

  const onButtonKey = (event: ReactKeyboardEvent) => {
    if (event.key === "ArrowDown" && !open) { event.preventDefault(); setOpen(true); }
  };
  const onPanelKey = (event: ReactKeyboardEvent) => {
    const entries = [...(panel.current?.querySelectorAll<HTMLElement>(ITEM) ?? [])];
    if (!entries.length) return;
    const index = entries.indexOf(document.activeElement as HTMLElement);
    const focusAt = (i: number) => { event.preventDefault(); entries[(i + entries.length) % entries.length].focus(); };
    switch (event.key) {
      case "ArrowDown": focusAt(index + 1); break;
      case "ArrowUp": focusAt(index <= 0 ? -1 : index - 1); break;
      case "Home": focusAt(0); break;
      case "End": focusAt(-1); break;
      case "Tab": event.preventDefault(); close(); buttonRef.current?.focus(); break;
    }
  };

  return (
    <span className={"ui-pop-wrap " + className} ref={wrap}>
      <button ref={buttonRef} type="button" className={"ui-pop-button " + buttonClassName} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label}
        disabled={disabled} onClick={() => setOpen(!open)} onKeyDown={onButtonKey}>
        {button}
      </button>
      {open && host && createPortal(
        <div className="ui-pop-layer">
          <div ref={panel} className={"ui-pop" + (wide ? " ui-pop--wide" : "")} role="menu" aria-label={label} onKeyDown={onPanelKey}>
            <CloseContext.Provider value={closeToButton}>
              {header}
              {items && <MenuEntries items={items} />}
              {typeof children === "function" ? children(close) : children}
            </CloseContext.Provider>
          </div>
        </div>,
        host,
      )}
    </span>
  );
}

/** ⋯-Menü neben der Hauptaktion (max. 6 Einträge, Gefährliches ganz unten) */
export function MoreMenu({ items, label = "Weitere Aktionen", align = "right", className = "" }: {
  items: readonly MenuEntry[];
  label?: string;
  align?: "left" | "right";
  className?: string;
}) {
  return <Menu label={label} align={align} className={"ui-more " + className} items={items} button={<Ellipsis size={22} aria-hidden="true" />} />;
}
