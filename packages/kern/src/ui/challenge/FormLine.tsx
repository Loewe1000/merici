// Zeile für die Grundangaben der Challenge-Dialoge: Label links, Inhalt rechts (unter etwa 760 px Label oben).
import { useId, type ReactNode } from "react";

export function FormLine({ label, group, children }: { label: string; /** Inhalt ist eine Gruppe (Optionsfeld, Schaltflächen) mit dem Label als Namen */ group?: "group" | "radiogroup"; children: ReactNode }) {
  const id = useId();
  return (
    <div className="tch-line">
      <span className="tch-label" id={id}>{label}</span>
      <div className="tch-body" role={group} aria-labelledby={group ? id : undefined}>{children}</div>
    </div>
  );
}

/** Zwei zusammengehörige Felder nebeneinander (unter etwa 760 px untereinander) */
export function Pair({ children, wide = false, lead = false }: { children: ReactNode; /** zweites Feld breiter (Thema-Zusammenfassung) */ wide?: boolean; /** erstes Feld breiter (lange Segment-Beschriftungen) */ lead?: boolean }) {
  return <div className={"tch-pair" + (wide ? " wide" : "") + (lead ? " lead" : "")}>{children}</div>;
}

/** Ein Feld mit kleiner Überschrift */
export function Sub({ caption, children, as = "div" }: { caption: string; children: ReactNode; as?: "div" | "label" }) {
  const Tag = as;
  return <Tag className="tch-sub"><span className="tch-cap">{caption}</span>{children}</Tag>;
}
