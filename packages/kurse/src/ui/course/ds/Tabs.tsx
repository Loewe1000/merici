import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  /** kurze Beschriftung für schmale Bildschirme */
  short?: string;
  icon?: ReactNode;
  /** Unterseite mit eigener Adresse (dann Navigation, aria-current); ohne href: echter Reiter (onSelect) */
  href?: string;
  count?: number | null;
}

/** Eigenschaften für den Inhalt eines Reiters (nur bei Variante mit onSelect und idPrefix). */
export function tabPanelProps(idPrefix: string, id: string) {
  return { role: "tabpanel" as const, id: `${idPrefix}-panel-${id}`, "aria-labelledby": `${idPrefix}-tab-${id}`, tabIndex: 0 };
}

/**
 * Unterstrich-Reiter. Mit `onSelect`: role="tablist" mit Pfeiltasten (←/→, Pos1/Ende); mit `href` je Eintrag: Navigation.
 * Genau eine Reiter-Ebene je Seite. Schmal: waagerecht scrollbar, aktiver Reiter wird ins Bild geholt, Randverlauf.
 */
export function Tabs({ items, current, label, onSelect, idPrefix, className = "" }: {
  items: readonly TabItem[];
  current: string;
  label: string;
  onSelect?: (id: string) => void;
  /** für aria-controls/-labelledby (siehe tabPanelProps) */
  idPrefix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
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
  }, [current, items.length]);

  const inner = (item: TabItem) => (
    <>
      {item.icon}
      {item.short ? <><span className="ui-tab-long">{item.label}</span><span className="ui-tab-short">{item.short}</span></> : <span>{item.label}</span>}
      {!!item.count && <span className="ui-tabs__count">{item.count}</span>}
    </>
  );

  if (onSelect) {
    const onKey = (event: ReactKeyboardEvent) => {
      const index = items.findIndex((item) => item.id === current);
      let next = -1;
      if (event.key === "ArrowRight") next = (index + 1) % items.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = items.length - 1;
      if (next < 0) return;
      event.preventDefault();
      onSelect(items[next].id);
      requestAnimationFrame(() => ref.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus());
    };
    return (
      <div ref={ref} className={"ui-tabs " + className + edges} role="tablist" aria-label={label} onKeyDown={onKey}>
        {items.map((item) => (
          <button key={item.id} type="button" role="tab" id={idPrefix ? `${idPrefix}-tab-${item.id}` : undefined}
            aria-selected={item.id === current} aria-controls={idPrefix ? `${idPrefix}-panel-${item.id}` : undefined}
            tabIndex={item.id === current ? 0 : -1} onClick={() => onSelect(item.id)}>{inner(item)}</button>
        ))}
      </div>
    );
  }
  return (
    <nav ref={ref} className={"ui-tabs " + className + edges} aria-label={label}>
      {items.map((item) => (
        <a key={item.id} href={item.href} aria-current={item.id === current ? "page" : undefined}>{inner(item)}</a>
      ))}
    </nav>
  );
}

/** 2–4 gleich breite Optionen (Stufe, Zeitraum, Ansicht) – keine zweite Reiter-Ebene. */
export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div className="ui-segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)}>{option.label}</button>
      ))}
    </div>
  );
}
