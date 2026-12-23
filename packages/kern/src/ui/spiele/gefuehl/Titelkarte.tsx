// Bild auf der Startseite eines Spiels: die Vorschau des Spiels, sonst eine Titelkarte mit Name und Welt.
import { FlaskConical, Rocket, TreePalm, Waves, Wrench } from "lucide-react";
import { VORSCHAUEN } from "../registry";
import { SpielVorschau } from "../SpielVorschau";
import type { Welt } from "./welten";

const ZEICHEN: Record<Welt, typeof Waves> = { meer: Waves, weltraum: Rocket, werkstatt: Wrench, insel: TreePalm, labor: FlaskConical };
const NAMEN: Record<Welt, string> = { meer: "Auf dem Meer", weltraum: "Im Weltraum", werkstatt: "In der Werkstatt", insel: "Auf der Insel", labor: "Im Labor" };

export function Titelkarte({ spiel, titel, welt }: { spiel: string; titel: string; welt: Welt }) {
  const Zeichen = ZEICHEN[welt];
  const vorschau = !!VORSCHAUEN[spiel] || spiel === "nim-zahlenstrahl" || spiel === "schiffe-koordinaten";
  return (
    <div className={"sg-titelkarte" + (vorschau ? " mit-vorschau" : "")}>
      {vorschau
        ? <div className="sg-titelbild"><SpielVorschau spiel={spiel} /></div>
        : <span className="sg-zeichen" aria-hidden="true"><Zeichen size={72} strokeWidth={1.6} /></span>}
      <p className="sg-titel">{titel}</p>
      <p className="sg-weltname">{NAMEN[welt]}</p>
    </div>
  );
}
