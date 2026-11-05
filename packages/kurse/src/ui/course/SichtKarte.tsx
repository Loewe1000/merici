import type { Task, WorldState } from "../../course/engine";
import { figurText } from "../../course/figur";
import { sichtVon, type SichtFeld } from "../../course/sicht";
import { useFigur } from "../../course/useFigur";
import { PALETTE } from "./gardenAssets";

const FARBE: Record<SichtFeld["tile"], { fill: string; line: string }> = {
  land: { fill: PALETTE.path, line: PALETTE.pathEdge },
  wasser: { fill: PALETTE.water, line: PALETTE.waterEdge },
  fels: { fill: PALETTE.rock, line: PALETTE.rockEdge },
  eis: { fill: "#cfe8f6", line: PALETTE.pathEdge },
  rand: { fill: PALETTE.sky, line: PALETTE.pathEdge },
};

function Feld({ titel, feld, pfeil }: { titel: string; feld: SichtFeld; pfeil?: string }) {
  const farbe = FARBE[feld.tile];
  return (
    <figure style={{ margin: 0, display: "grid", justifyItems: "center", gap: 6 }}>
      <div
        title={`${titel}: ${feld.label}`}
        style={{
          width: 88,
          aspectRatio: "1",
          display: "grid",
          placeItems: "center",
          borderRadius: 10,
          background: farbe.fill,
          border: `2px solid ${farbe.line}`,
          fontSize: 34,
          position: "relative",
        }}
      >
        <span aria-hidden="true">{feld.glyph}</span>
        {pfeil && (
          <span
            aria-hidden="true"
            style={{ position: "absolute", right: 6, bottom: 2, fontSize: 18, color: PALETTE.accent }}
          >
            {pfeil}
          </span>
        )}
      </div>
      <figcaption style={{ fontSize: 13, color: "#33405c", textAlign: "center", maxWidth: 150 }}>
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
    <div
      className="world-sight2d"
      role="group"
      aria-label={figurText("Nutrottos Sicht in der 2D-Ansicht", figur)}
      style={{ display: "flex", gap: 24, alignItems: "flex-end", justifyContent: "center", flexWrap: "wrap" }}
    >
      <Feld titel="Vorne" feld={sicht.vorne} />
      <Feld titel="Hier" feld={sicht.hier} pfeil={["↑", "→", "↓", "←"][state.direction]} />
    </div>
  );
}
