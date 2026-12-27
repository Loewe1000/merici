// Drachengold: je Jahr (Spalte) hütet genau ein Drache (Zeile) das Gold und vermehrt es oder frisst davon.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface DrachenBrett {
  art: "drachen";
  /** je Drache eine Zeile mit Prozenten je Jahr, Vielfache von 10; negativ = frisst */
  tabelle: number[][];
  start: number;
  ziel: number;
  /** so oft darf man höchstens den Drachen wechseln */
  wechsel: number;
}
/** je Jahr die Zeile des Drachen + 1; 0 = noch keiner */
export interface DrachenStand { art: "drachen"; wahl: number[] }
declare module "./typen" { interface BrettArten { drachen: DrachenBrett } interface StandArten { drachen: DrachenStand } }

export const DRACHEN = ["Rot", "Blau", "Grün", "Gelb"] as const;
export const prozentText = (p: number): string => (p < 0 ? `frisst ${-p} %` : `+${p} %`);
export const wechselVon = (wahl: readonly number[]): number => wahl.slice(1).filter((d, i) => d !== wahl[i] && d > 0 && wahl[i] > 0).length;
/** Gold am Ende jedes Jahres, abgerundet auf ganze Taler; hört beim ersten Jahr ohne Drachen auf */
export function goldVerlauf(b: DrachenBrett, wahl: readonly number[]): number[] {
  const out: number[] = [];
  let zaehler = b.start, nenner = 1;
  for (const [jahr, d] of wahl.entries()) { if (!d) break; zaehler *= 10 + b.tabelle[d - 1][jahr] / 10; nenner *= 10; out.push(Math.floor(zaehler / nenner)); }
  return out;
}
/** genau, ohne Runden: reicht das Gold am Ende? */
const reicht = (b: DrachenBrett, wahl: readonly number[]): boolean => wahl.reduce((g, d, jahr) => g * (10 + b.tabelle[d - 1][jahr] / 10), b.start) >= b.ziel * 10 ** wahl.length;
/** alle erlaubten Wege */
export function drachenWege(b: DrachenBrett): number[][] {
  const out: number[][] = [], n = b.tabelle[0].length;
  const weiter = (weg: number[], rest: number) => {
    if (weg.length === n) { out.push(weg); return; }
    b.tabelle.forEach((_, i) => { const d = i + 1, neu = weg.length > 0 && weg.at(-1) !== d; if (!neu || rest > 0) weiter([...weg, d], neu ? rest - 1 : rest); });
  };
  weiter([], b.wechsel);
  return out;
}
export const gelungen = (b: DrachenBrett, weg: readonly number[]): boolean => reicht(b, weg);
const von = (v: Versuch): [DrachenBrett, DrachenStand] => [v.brett as Brett as DrachenBrett, v.stand as DrachenStand];

knobelArt("drachen", {
  leer: (b) => ({ art: "drachen", wahl: b.tabelle[0].map(() => 0) }),
  istStand: (w) => kleineZahlen(w.wahl, 6, 12),
  passt: (b, s) => s.wahl.length === b.tabelle[0].length && s.wahl.every((d) => d <= b.tabelle.length),
  fehlt: (_, s) => { const i = s.wahl.indexOf(0); return i < 0 ? null : `Im ${i + 1}. Jahr hat noch kein Drache das Gold.`; },
  brettText: (b) => `${formatNumber(b.start)} Taler am Anfang. Je Jahr einen Drachen wählen: ${b.tabelle.map((z, i) => `${DRACHEN[i]}: ${z.map(prozentText).join(", ")}`).join("; ")}.`,
  standText: (_, s) => s.wahl.map((d) => (d ? DRACHEN[d - 1] : "_")).join(", "),
  nachbarn: (b, l) => l.wahl.flatMap((d, i) => b.tabelle.map((_, k) => k + 1).filter((k) => k !== d).map((k) => ({ ...l, wahl: l.wahl.map((q, j) => (j === i ? k : q)) }))),
  teile: (s) => s.wahl.map((d, i) => `${i}:${d}`),
  maengel: (b) => (b.tabelle.flat().every((p) => p % 10 === 0) ? [] : ["Drachen: Nur Vielfache von 10 Prozent, sonst wird nicht genau gerechnet."]),
});
/** Gold am Ende, für den Zettel; null, solange ein Jahr leer ist oder zu oft gewechselt wird */
knobelMessung("drachen.gold", (v) => { const [b, s] = von(v); return s.wahl.includes(0) || wechselVon(s.wahl) > b.wechsel ? null : goldVerlauf(b, s.wahl).at(-1)!; });
knobelRegel("drachen.wechsel", (v) => { const [b, s] = von(v), n = wechselVon(s.wahl); return n <= b.wechsel ? null : `Du wechselst ${n}-mal, erlaubt ${b.wechsel === 1 ? "ist 1" : `sind ${b.wechsel}`} Wechsel.`; });
knobelRegel("drachen.gold", (v) => { const [b, s] = von(v); return reicht(b, s.wahl) ? null : `Du hast ${formatNumber(goldVerlauf(b, s.wahl).at(-1)!)} Taler. Gesucht sind mindestens ${formatNumber(b.ziel)}.`; });
/** gilt, wenn noch mehr Gold möglich wäre (Satz nach dem Lösen). Daten: beste */
knobelRegel("drachen.nichtDasMeiste", (v, d) => { const [b, s] = von(v); return goldVerlauf(b, s.wahl).at(-1)! < Number(d.beste) ? null : "Das ist das meiste."; });
