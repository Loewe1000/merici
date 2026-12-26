// Kleine, feste Vorschau eines Spiels für Karten (z. B. „Aufgaben verteilen“): das Bild des Spiels, sonst sein Satz.
import "./spiele.css";
import { SOLO_SPIELE } from "../../spiele";
import { VORSCHAUEN } from "./registry";

export function SpielVorschau({ spiel }: { spiel: string }) {
  const Eigene = VORSCHAUEN[spiel];
  if (Eigene) return <Eigene />;
  return <p className="spiel-vorschau-text">{SOLO_SPIELE[spiel]?.kurz ?? ""}</p>;
}
