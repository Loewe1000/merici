// Zeitsteuerung der Simulationen mit Uhr: Start/Pause, Einzelschritt, Neustart. Die Zeitdehnung (Zeitlupe) stellt die Simulation selbst als Regler.
import type { ReactNode } from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import type { Uhr } from "../kern/uhr";
import { useUhr } from "./useUhr";

export function ZeitSteuerung({ uhr, schritt, extra }: { uhr: Uhr; /** Länge eines Einzelschritts in Simulationssekunden */ schritt: number; extra?: ReactNode }) {
  useUhr(uhr);
  const aus = !uhr.laeuft || uhr.fertig;
  /** Einzelschuss zu Ende: „Start“ täte nichts, also heißt der Knopf „Neustart“ und beginnt von vorn */
  const zuEnde = uhr.fertig;
  // Neustart stellt auf 0; war die Uhr angehalten, bleibt sie es. Nach einem zu Ende gelaufenen Durchlauf beginnt er von selbst
  const neustart = () => { const lief = zuEnde || uhr.laeuft; uhr.zuruecksetzen(); uhr.laeuft = lief; uhr.aendere(); };
  return (
    <div className="sp-knoepfe zeit-steuerung" role="group" aria-label="Zeitsteuerung">
      <button type="button" className="sp-knopf" onClick={() => (zuEnde ? neustart() : uhr.setLaeuft(aus))}>
        {zuEnde ? <RotateCcw size={18} aria-hidden="true" /> : aus ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />} <span className="zs-text">{zuEnde ? "Neustart" : aus ? "Start" : "Pause"}</span>
      </button>
      <button type="button" className="sp-knopf" onClick={() => { uhr.laeuft = false; uhr.weiter(schritt); }} disabled={zuEnde} aria-label="Einzelschritt" title="Einzelschritt"><StepForward size={18} aria-hidden="true" /> <span className="zs-text">Einzelschritt</span></button>
      {!zuEnde && <button type="button" className="sp-knopf" onClick={neustart} aria-label="Neustart" title="Neustart"><RotateCcw size={18} aria-hidden="true" /> <span className="zs-text">Neustart</span></button>}
      {extra}
    </div>
  );
}
