import type { Task, WorldState } from "../../course/engine";
import { figurText } from "../../course/figur";
import { sichtVon, type SichtFeld } from "../../course/sicht";
import { useFigur } from "../../course/useFigur";
import { Blickpfeil, BodenBild, Zeichen } from "./GartenZeichen";

function Feld({ titel, feld, richtung }: { titel: string; feld: SichtFeld; richtung?: number }) {
  return (
    <figure className="world-sight2d__feld">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <title>{`${titel}: ${feld.label}`}</title>
        <BodenBild boden={feld.tile} />
        <Zeichen glyph={feld.glyph} />
        {richtung !== undefined && <Blickpfeil richtung={richtung} />}
      </svg>
      <figcaption>
        <strong>{titel}</strong>
        <br />
        {feld.label}
      </figcaption>
    </figure>
  );
}

/**
 * 2D-Ansicht und Textalternative für die Level „Im Dunkeln“ (`Task.eyeOnly`): nicht die ganze Karte, nur die zwei
 * Felder, die Nutrotto sieht: vorne und hier (siehe `sichtVon`).
 */
export default function SichtKarte({ task, state }: { task: Task; state: WorldState }) {
  const figur = useFigur(); // rendert beim Wechsel der Figur neu
  const sicht = sichtVon(task, state);
  return (
    <div className="world-sight2d" role="group" aria-label={figurText("Nutrottos Sicht in der 2D-Ansicht", figur)}>
      <Feld titel="Vorne" feld={sicht.vorne} />
      <Feld titel="Hier" feld={sicht.hier} richtung={state.direction} />
    </div>
  );
}
