// knobel-gl-aufholjagd: Runde um Runde. Läufer auf der Rundbahn so einstellen, dass sie sich an genau so vielen Stellen treffen wie verlangt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ggt, LAEUFER, type LaufPaar, stellenZahl } from "@schule/luecken/src/content/knobel/form-rundbahn";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „2.3.5:5.3.8“: gesuchte Stellen je Paar, danach die Runden der Musterlösung. Stufe 1: gleich herum, andersherum; sonst Rot Blau, Rot Grün, Blau Grün */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [stellen, runden] = e.split(":").map((t) => t.split(".").map(Number)); return { stellen, runden }; });
const ZU_ZWEIT = liste(`1.7:4.3 1.9:5.4 1.11:6.5 1.13:7.6 1.15:8.7 1.17:9.8 2.8:5.3 2.12:7.5 2.16:9.7 3.5:4.1 3.7:5.2 3.11:7.4 3.13:8.5 4.6:5.1 4.10:7.3 4.14:9.5 5.7:6.1 5.9:7.2 5.11:8.3 5.13:9.4 6.8:7.1 7.9:8.1 7.11:9.2 8.10:9.1`);
const GLEICH = liste(`2.3.5:5.3.8 2.4.6:3.1.7 2.5.3:3.5.8 2.6.4:1.3.7 2.7.5:1.3.8 2.8.6:9.7.1 3.2.5:5.2.7 3.3.6:4.1.7 3.4.7:5.2.9 3.5.8:4.1.9 3.7.4:2.5.9 4.2.6:3.7.1 4.3.7:5.1.8 4.4.8:5.1.9 4.6.2:1.5.7 4.8.4:1.5.9 5.2.7:3.8.1 5.3.2:2.7.5 5.3.8:4.9.1
  6.2.4:1.7.3 6.2.8:7.1.9 6.3.3:1.7.4 6.4.2:1.7.5 7.2.5:1.8.3 7.4.3:1.8.5 7.5.2:2.9.7 8.2.6:9.1.7 8.4.4:1.9.5 8.5.3:9.1.4 8.6.2:1.9.7`);
const ENTGEGEN = liste(`2.4.14:3.5.9 2.5.13:9.7.6 2.7.3:1.3.6 2.7.11:2.6.5 2.8.2:3.5.5 2.10.4:1.3.9 2.10.16:3.9.7 2.11.5:2.6.9 2.12.2:5.7.7 2.16.10:9.3.7 3.4.11:2.5.6 3.5.7:4.1.6 3.5.11:2.8.3 3.5.13:2.5.8 3.7.2:2.5.5 3.7.5:1.4.6 3.11.7:5.8.6 3.13.5:5.2.8
  4.2.14:5.9.5 4.4.16:3.7.9 4.10.2:3.7.7 5.2.9:2.7.2 5.7.3:3.8.4 5.9.7:1.6.8 5.11.3:7.2.4 5.13.2:4.9.9 5.15.5:7.2.8 7.3.5:1.8.2 8.4.4:1.9.3 8.5.7:9.1.6`);

const REGEL = "Du stellst ein, wie viele Runden jeder in einer Stunde schafft. Der Start zählt als Stelle mit.";
const runden = (n: number) => `${n} ${n === 1 ? "Runde" : "Runden"}`;
const stellen = (n: number) => `${n} ${n === 1 ? "Stelle" : "Stellen"}`;
const PAARE = [[0, 1], [0, 2], [1, 2]] as const;
/** So viele Einstellungen mit 1 bis 9 Runden passen (Stufe 2 und 3) */
function wieViele(soll: readonly number[], gegen: boolean): number {
  let n = 0;
  for (let r = 1; r < 10; r++) for (let b = 1; b < 10; b++) for (let g = 1; g < 10; g++) { const w = [r, b, g]; if (PAARE.every(([i, k], p) => stellenZahl(w[i], w[k], gegen && k === 2) === soll[p])) n++; }
  return n;
}
/** Rechnung zu einem Paar: Summe oder Unterschied, danach durch den gemeinsamen Teiler */
function rechne(a: number, b: number, gegen: boolean): { text: string; rechnung: string[] } {
  const d = gegen ? a + b : Math.abs(a - b), t = ggt(a, b);
  return {
    text: `${gegen ? "Sie laufen gegeneinander, also zählt die Summe der Runden" : "Sie laufen in dieselbe Richtung, also zählt der Unterschied der Runden"}${t > 1 ? `. Beide Zahlen sind durch ${t} teilbar, darum teilst du noch durch ${t}` : ""}`,
    rechnung: [`${gegen ? `${a} + ${b}` : `${Math.max(a, b)} − ${Math.min(a, b)}`} = ${d}`, ...(t > 1 ? [`${d} : ${t} = ${d / t}`] : [])],
  };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { stellen: soll, runden: r } = pick(rng, level === 1 ? ZU_ZWEIT : level === 2 ? GLEICH : ENTGEGEN), entgegen = level === 3;
  const paare: LaufPaar[] = level === 1 ? [{ a: 0, b: 1, soll: soll[0] }, { a: 0, b: 1, gegen: true, soll: soll[1], lauf: 1 }] : PAARE.map(([a, b], i) => ({ a, b, soll: soll[i], ...(entgegen && b === 2 ? { gegen: true as const } : {}) }));
  const basis = {
    brett: { art: "zahlen" as const, form: "rundbahn" as const, rundbahn: { paare, gegen: level === 1 ? [null, 1] : [entgegen ? 2 : null] }, felder: r.map((_, i) => ({ name: LAEUFER[i][0].toLowerCase(), titel: LAEUFER[i], stell: "stufen" as const, stellen: 1, von: 1, bis: 9 })), start: r.map(() => "1") },
    regeln: [{ r: "rundbahn.stellen" }], loesung: { art: "zahlen" as const, texte: r.map(String) }, regelzeile: REGEL, ablauf: { dauer: 4 }, formeln: true,
  };
  if (level === 1) {
    const [a, b] = r, d = a - b;
    return knobelAufgabe({
      ...basis, frage: `Rot und Blau starten zusammen auf der Rundbahn. Laufen sie in dieselbe Richtung, treffen sie sich ${soll[0] === 1 ? "nur an 1 Stelle" : `an ${soll[0]} Stellen`}. Läuft Blau andersherum, sind es ${soll[1]}.`,
      tipps: ["Stell zuerst kleine Zahlen ein. Wie oft wird der Langsamere überholt?", "In dieselbe Richtung zählt der Unterschied der Runden, gegeneinander die Summe. Ein gemeinsamer Teiler macht es weniger.", `Bei einer Lösung läuft Rot ${runden(a)}.`],
      weg: [
        { titel: "In dieselbe Richtung", text: `Rot läuft ${runden(a)}, Blau ${b}. In dieselbe Richtung überholt Rot, wenn er eine Runde mehr hat`, rechnung: [`${a === 1 ? "" : `${a} · `}t = ${b === 1 ? "" : `${b} · `}t + 1`] },
        { titel: "So oft", text: `Das passiert ${d}-mal in der Stunde, gleichmäßig verteilt.` },
        { titel: "Gegeneinander", text: `Gegeneinander schaffen beide zusammen ${a + b} Runden. Bei jeder vollen Runde treffen sie sich.` },
      ],
      ueberraschung: "Die Treffpunkte liegen immer gleich weit auseinander, egal wie schnell die beiden sind.",
    });
  }
  const g = runden(r[2]), dritter = wieViele(soll, entgegen) === 1 ? `Grün läuft ${g}.` : `Bei einer Lösung läuft Grün ${g}.`;
  // alle drei zugleich: gemeinsame Stellen aller drei Paare
  const zugleich = ggt(ggt(Math.abs(r[0] - r[1]), entgegen ? r[0] + r[2] : Math.abs(r[0] - r[2])), entgegen ? r[1] + r[2] : Math.abs(r[1] - r[2])) / ggt(ggt(r[0], r[1]), r[2]);
  const paarwege = PAARE.map(([i, k]) => ({ titel: `${LAEUFER[i]} und ${LAEUFER[k]}`, ...rechne(r[i], r[k], entgegen && k === 2) }));
  const drei = `Rot und Blau sollen sich an ${stellen(soll[0])} treffen, Rot und Grün an ${soll[1]}, Blau und Grün an ${soll[2]}.`, abstand = Math.abs(soll[1] - soll[2]);
  return knobelAufgabe({
    ...basis, frage: `${entgegen ? "Nur Grün läuft andersherum." : "Alle laufen in dieselbe Richtung."} ${drei}`,
    tipps: entgegen
      ? ["Entgegen zählt die Summe der Runden, sonst der Unterschied. Passen die drei Zahlen dann überhaupt zusammen?", "Bei 6 und 4 Runden gibt es gegeneinander nur 5 Stellen, nicht 10. Such ein Paar mit einem gemeinsamen Teiler.", dritter]
      : ["Bring erst ein Paar auf die richtige Zahl. Wie kannst du beide ändern, ohne dass sie falsch wird?", "Es zählt der Unterschied der Runden. Ein gemeinsamer Teiler macht es weniger, bei 6 und 4 nur eine Stelle.", dritter],
    weg: [
      ...(entgegen ? [{ titel: "Es geht nicht ohne Teiler", text: `Ohne gemeinsamen Teiler wären die Summen mit Grün ${soll[1]} und ${soll[2]}. ${abstand ? `Rot und Blau lägen dann ${runden(abstand)} auseinander, nicht ${soll[0]}.` : "Rot und Blau wären dann gleich schnell."} Also hat mindestens ein Paar einen gemeinsamen Teiler.` }] : []),
      ...paarwege,
    ],
    ueberraschung: zugleich === 1 ? "Alle drei zugleich treffen sich nur am Start." : `Alle drei zugleich treffen sich an ${zugleich} Stellen.`,
  });
}

export const rundbahn = raetselBlock("knobel-gl-aufholjagd", erzeuge);
