// Schlussbild der Spiele mit Beute (Münzen, Punkte): zeigt, was gesammelt wurde, den eigenen Rekord auf diesem Gerät und
// einen Rang. Erst „Weiter“ meldet dem Spielrahmen das Ergebnis, damit die Sammlung nicht ungesehen verschwindet.
import { useCallback, useState, type ReactNode } from "react";
import type { Bilanz } from "@schule/kern/src/spiele/types";
import { leseBest, merkeBest, useHochzaehlen } from "./zufalls-bestwert";
import "./beuteschluss.css";

export interface BeuteStand { geschafft: boolean; bilanz?: Bilanz }

/** `fertig` statt onFertig an useRunden geben, solange `ende` gesetzt ist das Schlussbild zeigen */
export function useBeute(onFertig: (geschafft: boolean, bilanz?: Bilanz) => void) {
  const [ende, setEnde] = useState<BeuteStand | null>(null);
  const fertig = useCallback((geschafft: boolean, bilanz?: Bilanz) => setEnde({ geschafft, bilanz }), []);
  const weiter = () => { if (ende) onFertig(ende.geschafft, ende.bilanz); };
  return { ende, fertig, weiter };
}

/** Rang nach dem Anteil an der höchsten möglichen Beute */
export const rang = (wert: number, hoechst: number, namen: readonly [string, string, string]) =>
  wert >= hoechst * 0.85 ? namen[2] : wert >= hoechst * 0.55 ? namen[1] : namen[0];

export function Beuteschluss({ spiel, wert, einheit, titel, children, onWeiter }: { spiel: string; wert: number; einheit: string; titel: string; children?: ReactNode; onWeiter: () => void }) {
  const [alt] = useState(() => { const a = leseBest(spiel); merkeBest(spiel, wert); return a; });
  const zahl = useHochzaehlen(wert);
  const rekord = wert > 0 && (alt === null || wert > alt);
  return (
    <div className="beute" role="dialog" aria-label="Deine Beute">
      <p className="beute-titel">{titel}</p>
      <p className="beute-zahl"><strong>{zahl}</strong> {einheit}</p>
      <p className={"beute-rekord" + (rekord ? " neu" : "")}>{rekord ? "Neuer Rekord!" : `Dein Rekord: ${Math.max(alt ?? 0, wert)} ${einheit}`}</p>
      {children}
      <button type="button" className="button primary big" onClick={onWeiter} autoFocus>Weiter</button>
    </div>
  );
}
