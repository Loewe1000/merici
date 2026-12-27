// Prozentkarte: „+ 25 %“, in der Formelschrift, unten ein Streifen je Richtung
import type { AufdruckProps } from "./ansichten";
import "./bahn.css";

export default function ProzentAufdruck({ karte }: AufdruckProps) {
  return <><span className={"knb-aufdruck" + (/\d{3}/.test(karte.text) ? " lang" : "")} style={{ fontFamily: "var(--mm-font)", fontWeight: 400 }}>{karte.text.replace(/ (?=\d|%)/g, "\u202f")}</span><i className={"bb-richtung" + (karte.text.startsWith("−") ? " ab" : "")} aria-hidden="true" /></>;
}
