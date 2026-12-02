// Lupe auf den Messschieber mit Nonius (Elektronenbeugung): oben die Hauptskala (Striche im Abstand 1 mm, Zahlen in cm), darunter der Schieber mit dem
// Nonius (10 Teile auf 9 mm). Zwei Backen stellt das Kind mit Schieber und Knöpfen; die Zahl der Öffnung steht nirgends, sie wird abgelesen.
// Geometrie und Rechnung in ablese.ts (Node-testbar).
import { useId } from "react";
import { lupeX } from "../kern/ablese";
import { deZahl } from "../../content/physik/skalaGeo";
import { useSkala } from "../ui/skala";
import { K } from "./physik";
import { NONIUS, fluchtenderStrich, inMm, noniusAnsicht } from "./ablese";
import "../ui/sim.css";

const B = 480;
const R = 14;

/** SVG-Lupe auf Hauptskala und Nonius. `hilfslinie`: zeigt, welcher Nonius-Strich mit einem Hauptstrich in einer Linie liegt (nur beim Üben) */
export function NoniusLupe({ offen, hilfslinie, name }: { offen: number; hilfslinie: boolean; name: string }) {
  const [bild, { fs }] = useSkala<HTMLElement>(B, 16);
  const a = noniusAnsicht(offen);
  const flucht = fluchtenderStrich(a);
  const x = (mm: number) => R + lupeX(mm, a.fenster, B - 2 * R);
  const yLinie = 26 + Math.round(fs * 1.5) + 34; // gemeinsame Kante von Hauptskala (oben) und Nonius (unten)
  const yOben = 6;
  const lang = 34, mittel = 22, kurz = 14;
  const H = yLinie + 30 + Math.round(fs) + 28;
  const x0 = x(a.mm);
  return (
    <figure ref={bild} className="sim-lupe">
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Lupe auf den ${name}: Hauptskala in Millimetern mit Zentimeterzahlen und Nonius mit zehn Teilen. Die Öffnung steht nicht im Text, sie wird an der Skala abgelesen.`}>
        <rect className="sl-grund" x={0} y={0} width={B} height={H} rx={10} />
        {/* Schiene mit der Hauptskala */}
        <rect className="sl-lineal" x={4} y={yOben} width={B - 8} height={yLinie - yOben} rx={6} />
        {a.haupt.map((s) => {
          const lg = s.art === "gross" ? lang : s.art === "mittel" ? mittel : kurz;
          return (
            <g key={s.i}>
              <line className={"sl-strich " + s.art} x1={x(s.wert)} x2={x(s.wert)} y1={yLinie} y2={yLinie - lg} />
              {s.art === "gross" && <text className="sl-zahl" style={{ fontSize: fs }} x={x(s.wert)} y={yLinie - lang - 6} textAnchor="middle">{deZahl(s.wert / 10)}</text>}
            </g>
          );
        })}
        {/* Schieber mit dem Nonius: Der Nullstrich ist die Kante der beweglichen Backe */}
        <rect x={x0} y={yLinie} width={B - 4 - x0} height={H - yLinie - 6} rx={4} fill="#cdd8e6" stroke="#8aa0b8" strokeWidth={1.5} />
        {a.nonius.map((n) => {
          const gross = n.i === 0 || n.i === 5 || n.i === NONIUS.teile;
          return (
            <g key={n.i}>
              <line className={"sl-strich " + (gross ? "gross" : "klein")} x1={x(n.x)} x2={x(n.x)} y1={yLinie} y2={yLinie + (gross ? lang : mittel)} />
              <text className="sl-zahl" style={{ fontSize: Math.round(fs * 0.9) }} x={x(n.x) + (n.i === 0 ? 4 : 0)} y={yLinie + lang + Math.round(fs) + 2} textAnchor={n.i === 0 ? "start" : "middle"}>{n.i}</text>
            </g>
          );
        })}
        <text className="sl-name" style={{ fontSize: fs, fill: "#1b2430" }} x={B - R - 4} y={H - 12} textAnchor="end">Nonius</text>
        {hilfslinie && <line x1={x(a.nonius[flucht]!.x)} x2={x(a.nonius[flucht]!.x)} y1={yOben + 2} y2={yLinie + lang + 4} stroke="#d97706" strokeWidth={3} strokeDasharray="6 4" />}
      </svg>
    </figure>
  );
}

/** Wie die Backen zum Ring stehen: nur die Richtung, keine Zahl (das Anlegen ist Handwerk, das Ablesen am Nonius bleibt die Aufgabe) */
export type BackenStand = "eng" | "weit" | "passt";

const STAND_TEXT: Record<BackenStand, string> = {
  passt: "Die Backen stehen am Ring",
  eng: "Zu eng: weiter auseinander",
  weit: "Zu weit: enger",
};

/** Schieber und Knöpfe für die Öffnung ohne Zahl: Die Öffnung in mm wird nur am Nonius abgelesen. Der Schieber steht vorn (grob und fein zugleich), die Knöpfe stellen nach.
 *  `stand` färbt die Rückmeldung wie die Backen am Schirm (grün am Ring). */
export function OeffnungStellen({ offen, name, gesperrt, stand, onWert }: { offen: number; name: string; gesperrt: boolean; stand: BackenStand; onWert: (m: number) => void }) {
  const id = useId();
  const mm = inMm(offen);
  const setze = (neu: number) => onWert(Math.min(K.schieberMax, Math.max(0, Math.round(neu * 10) / 10 / 1000)));
  const knopf = (d: number, text: string, label: string) => (
    <button type="button" className="sp-knopf" style={{ padding: "6px 4px", minHeight: 40, fontSize: ".9rem", whiteSpace: "nowrap" }} disabled={gesperrt || (d < 0 ? mm <= 0 : mm >= K.schieberMax * 1000)} aria-label={label} onClick={() => setze(mm + d)}>{text}</button>
  );
  return (
    <div className="nonius-stellen" role="group" aria-labelledby={`${id}-n`}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px", justifyContent: "space-between" }}>
        <span id={`${id}-n`} className="sp-hinweis" style={{ margin: 0 }}>Backen verschieben</span>
        <span
          role="status" aria-live="polite" data-stand={stand}
          style={{ padding: "4px 10px", borderRadius: 999, fontWeight: 700, fontSize: ".9rem", border: "2px solid", ...(stand === "passt" ? { background: "#d7f5e4", color: "#0b5d36", borderColor: "#138a5c" } : { background: "#fff3d6", color: "#7a4a00", borderColor: "#d97706" }) }}
        >{STAND_TEXT[stand]}</span>
      </div>
      <input
        className="sp-schieber" style={{ height: 32 }} type="range" min={0} max={K.schieberMax * 1000} step={0.1} value={mm} disabled={gesperrt}
        aria-label={`${name}, Öffnung des Messschiebers`} aria-valuetext="Öffnung: lies sie an der Skala ab"
        onChange={(e) => setze(Number(e.target.value))}
      />
      <div className="sp-knoepfe" style={{ margin: "2px 0 0", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        {knopf(-1, "−1 mm", `${name} um 1 Millimeter enger`)}
        {knopf(-0.1, "−0,1 mm", `${name} um 0,1 Millimeter enger`)}
        {knopf(0.1, "+0,1 mm", `${name} um 0,1 Millimeter weiter`)}
        {knopf(1, "+1 mm", `${name} um 1 Millimeter weiter`)}
      </div>
    </div>
  );
}
