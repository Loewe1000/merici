import { lazy, Suspense } from "react";
import type { Program } from "@schule/kurse/src/course/engine";
import type { Anzeige } from "../../../content/kodier/aufgaben";
import { programmAnzeigeText, programmPython } from "../../../content/kodier/programmWelt";
import ProgrammText from "./ProgrammText";
import WeltKarte from "./WeltKarte";
import "./kodier.css";
import "./programmWelt.css";

/** Blockly ist groß: Die Blockansicht lädt erst, wenn ein Programm als Blöcke vorkommt. */
const BlockPreview = lazy(() => import("@schule/kurse/src/ui/course/BlockPreview"));

/** Zeilen der Blockansicht: der Startblock, je ein Block eine Zeile, eine Schleife oder Verzweigung dazu eine Zeile für den Fuß */
function blockZeilen(programm: Program): number {
  const gehe = (p: Program): number =>
    p.reduce((summe, k) => {
      if (k.type === "repeat" || k.type === "while" || k.type === "for") return summe + 2 + gehe(k.body);
      if (k.type === "if") return summe + 2 + gehe(k.then) + (k.otherwise.length ? 1 + gehe(k.otherwise) : 0);
      return summe + 1;
    }, 0);
  return 1 + gehe(programm);
}
/** Höhe der Blockansicht: so hoch, dass die Blöcke gut lesbar groß werden (Beamer, iPad) */
const blockHoehe = (programm: Program) => Math.max(120, Math.min(600, blockZeilen(programm) * 42 + 32));

/**
 * Die Anzeige „programm“: ein Nutrotto-Programm als Blöcke oder Python und/oder die Welt dazu. Zum Ansehen, nicht zum
 * Bearbeiten: Die Blöcke sind schreibgeschützt und nicht bedienbar (`inert`), das passt auch in eine Auswahlfläche. Screenreader
 * hören das Programm und die Welt als Text.
 */
export default function ProgrammWelt({ anzeige }: { anzeige: Extract<Anzeige, { art: "programm" }> }) {
  const { programm, welt } = anzeige;
  const python = programm ? programmPython(programm) : "";
  const alsPython = anzeige.darstellung === "python";
  return (
    <figure className="kd-pw" role="group" aria-label={programmAnzeigeText(anzeige)} data-mit-welt={welt ? "ja" : undefined}>
      {programm && (
        <div className="kd-pw__programm">
          {alsPython ? (
            <ProgrammText text={python} sprache="python" />
          ) : (
            <div className="kd-pw__bloecke" inert aria-hidden="true" style={{ height: blockHoehe(programm) }}>
              <Suspense fallback={<span className="kd-klein" role="status">Blöcke laden …</span>}>
                <BlockPreview program={programm} nurBild />
              </Suspense>
            </div>
          )}
        </div>
      )}
      {welt && <WeltKarte karte={welt.karte} koordinaten={anzeige.koordinaten ?? true} />}
      {anzeige.unterschrift && <figcaption className="kd-pw__unterschrift">{anzeige.unterschrift}</figcaption>}
    </figure>
  );
}
