import { useRef, type KeyboardEvent } from "react";
import "./kodier.css";
import "./zahlen.css";

const KANAELE = ["Rot", "Grün", "Blau"] as const;

/** „204, 51, 102“ in drei Felder zerlegen (fehlende Teile bleiben leer). */
export const rgbTeile = (text: string): [string, string, string] => {
  const teile = String(text ?? "").split(",").map((t) => t.trim());
  return [teile[0] ?? "", teile[1] ?? "", teile[2] ?? ""];
};

/** Sind alle drei Felder gefüllt? */
export const rgbVollstaendig = (text: string): boolean => rgbTeile(text).every((t) => t !== "");

/**
 * Drei Zahlenfelder für Rot, Grün und Blau statt eines Textfelds: Die Reihenfolge steht da, und es gibt kein Trennzeichen,
 * das man falsch setzen kann. Der Wert ist der Text „R, G, B“, den `pruefeT` kennt.
 */
export default function RgbEingabe({
  wert,
  onChange,
  gesperrt,
}: {
  wert: string;
  onChange: (text: string) => void;
  gesperrt?: boolean;
}) {
  const teile = rgbTeile(wert);
  const bereich = useRef<HTMLDivElement>(null);
  const setze = (i: number, neu: string) => {
    // „007“ und „00“ sind dieselbe Zahl wie „7“ und „0“; ein Kind, das an Hex-Blöcke denkt, tippt gern zwei Nullen.
    const sauber = neu.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "").slice(0, 3);
    const alle = [...teile];
    alle[i] = sauber;
    onChange(alle.every((t) => t === "") ? "" : alle.join(", "));
  };
  // Enter springt zum nächsten Feld; im letzten prüft Enter wie in jedem Eingabefeld
  const taste = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const felder = [...(bereich.current?.querySelectorAll<HTMLInputElement>("input:not(:disabled)") ?? [])];
    const naechstes = felder[felder.indexOf(e.currentTarget) + 1];
    if (!naechstes) return;
    e.preventDefault();
    e.stopPropagation();
    naechstes.focus();
  };
  return (
    <div className="kd-rgb-eingabe" ref={bereich} role="group" aria-label="Rot, Grün, Blau">
      {KANAELE.map((kanal, i) => (
        <label key={kanal} className="kd-rgb-eingabe__kanal">
          <span>{kanal}</span>
          <input
            className="kd-feld kd-num"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0 bis 255"
            value={teile[i]}
            disabled={gesperrt}
            onKeyDown={taste}
            onChange={(e) => setze(i, e.target.value)}
          />
        </label>
      ))}
    </div>
  );
}
