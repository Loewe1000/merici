// Hilfe-Leiste im Aufgaben-Player: Reiter (Tipp, Eingabe/Versuche, So geht’s, Ganze Lösung) und eine Box mit Zeiger darunter.
// Nur die Darstellung: Inhalte, Texte und Ereignisse (Tipp geöffnet, Warum geöffnet, Lösung gezeigt) kommen aus dem Player.
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import "./helpviews.css";

export interface HelpTab {
  id: string;
  label: string;
  /** kürzere Beschriftung auf schmalen Bildschirmen (≤ 420 px), damit vier Reiter in eine Zeile passen */
  short?: string;
}

/** Farbton eines Reiters: Fehler/Eingabe koralle, Tipp ocker, Lösung grün */
export const helpTone = (id: string | null): "err" | "hint" | "ok" => (id === "hint" ? "hint" : id === "way" || id === "all" ? "ok" : "err");

/** Reiter der Leiste unter den Feldern. Pfeiltasten wechseln, ein Klick auf den gewählten Reiter klappt zu (collapsible). */
export function HelpTabs({ tabs, selected, onSelect, label, className = "", collapsible = false, panelId }: {
  tabs: readonly HelpTab[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  label: string;
  className?: string;
  collapsible?: boolean;
  panelId?: string;
}) {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    // nur, wenn der Fokus wirklich auf einem Reiter liegt (nicht auf Feldern, Tasten oder Karten innerhalb der Leiste)
    const target = event.target;
    if (!(target instanceof Element) || target.getAttribute("role") !== "tab" || target.closest("[role=tablist]") !== event.currentTarget) return;
    const at = Math.max(0, tabs.findIndex((tab) => tab.id === selected));
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (at + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    event.stopPropagation();
    onSelect(tabs[next].id);
    (event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next])?.focus();
  };
  return (
    <div className={"help-tabs " + className} role="tablist" aria-label={label} onKeyDown={move} data-keep-enter>
      {tabs.map((tab) => {
        const on = tab.id === selected;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={panelId ? `${panelId}-tab-${tab.id}` : undefined}
            aria-selected={on}
            aria-label={tab.short ? tab.label : undefined}
            aria-controls={panelId}
            tabIndex={on || (selected === null && tab === tabs[0]) ? 0 : -1}
            className={"help-tab" + (on ? " on" : "")}
            onClick={(event) => {
              // Mausklick/Tipp lässt den Fokus nicht auf dem Reiter liegen: Pfeiltasten gehören dann wieder den Feldern
              if (event.detail > 0) event.currentTarget.blur();
              onSelect(collapsible && on ? null : tab.id);
            }}
            data-keep-enter
          >
            {tab.short ? <><span className="ht-long">{tab.label}</span><span className="ht-short">{tab.short}</span></> : tab.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Reiter und Inhalt als eine Einheit: Alle Inhalte stehen in derselben Box; der Farbton richtet sich nach dem gewählten
 * Reiter, eine Spitze zeigt auf ihn.
 */
export function HelpBar({ tabs, selected, onSelect, label, collapsible, panelId, tone: toneOverride, children }: {
  /** Farbton statt der Wahl nach Reiter (Anmerkung „Stimmt, aber …“: ocker) */
  tone?: "err" | "hint" | "ok";
  tabs: readonly HelpTab[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  label: string;
  collapsible: boolean;
  panelId: string;
  children: ReactNode;
}) {
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = bar.current;
    if (!root) return;
    const place = () => {
      const tab = root.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
      if (!tab) return;
      const a = tab.getBoundingClientRect();
      const b = root.getBoundingClientRect();
      root.style.setProperty("--nx", `${Math.round(a.left + a.width / 2 - b.left)}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => observer.disconnect();
  });
  const tone = toneOverride ?? helpTone(selected);
  return (
    <div ref={bar} className={`help-bar hb-a2${selected !== null ? " has-panel" : ""}`} data-tone={tone}>
      <HelpTabs tabs={tabs} selected={selected} onSelect={onSelect} label={label} className="attempt-switch" collapsible={collapsible} panelId={panelId} />
      {selected !== null && (
        <div className="help-panel" role="tabpanel" id={panelId} aria-labelledby={`${panelId}-tab-${selected}`} tabIndex={-1}>
          <div className="help-panel-in" key={selected}>{children}</div>
        </div>
      )}
    </div>
  );
}
