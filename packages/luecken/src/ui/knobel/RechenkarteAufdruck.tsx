// Rechenkarte „+ 6“, „: 2“, „· (−3)“: Rechenzeichen und Zahl in Formelschrift, eng gesetzt, damit auch die Klammer groß genug bleibt
import type { AufdruckProps } from "./ansichten";
import "./rechenreihe.css";

export default function RechenkarteAufdruck({ karte }: AufdruckProps) {
  const zahl = karte.text.slice(1).trim();
  return <span className={"knb-aufdruck" + (zahl.startsWith("(") ? " klammer" : "")}><span>{karte.text[0]}</span><span>{zahl}</span></span>;
}
