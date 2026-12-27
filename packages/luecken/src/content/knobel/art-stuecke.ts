// Schatzkarte zerteilen: jedes Kästchen gehört zu einem von zwei bis vier Stücken. Alle sollen deckungsgleich sein (drehen, umklappen), in jedem ein Schatz.
import { knobelArt } from "./arten";
import { deckungsgleich, feldText, kleineZahlen, stueckeVon } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface StueckeBrett {
  art: "stuecke";
  spalten: number;
  zeilen: number;
  /** gehört nicht zur Karte */
  frei: Zelle[];
  stuecke: 2 | 3 | 4;
  schaetze: Zelle[];
}
/** je Kästchen die Nummer seines Stücks ab 1; 0 = noch keins (auch außerhalb der Karte) */
export interface StueckeStand { art: "stuecke"; farben: number[] }
declare module "./typen" { interface BrettArten { stuecke: StueckeBrett } interface StandArten { stuecke: StueckeStand } }

export const STUECKNAMEN = ["Rot", "Blau", "Grün", "Gelb"] as const;
const BEUGT = ["rote", "blaue", "grüne", "gelbe"];
export const inKarte = (b: StueckeBrett, i: number): boolean => !b.frei.some(([x, y]) => y * b.spalten + x === i);
export const stueckZellen = (b: { spalten: number }, farben: readonly number[], nr: number): Zelle[] => farben.flatMap((f, i): Zelle[] => (f === nr ? [[i % b.spalten, Math.floor(i / b.spalten)]] : []));
const von = (v: Versuch) => { const b = v.brett as Brett as StueckeBrett, f = (v.stand as StueckeStand).farben; return { b, teile: Array.from({ length: b.stuecke }, (_, i) => stueckZellen(b, f, i + 1)) }; };
const aufzaehlen = (w: readonly (string | number)[]) => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} und ${w.at(-1)}`);

knobelArt("stuecke", {
  leer: (b) => ({ art: "stuecke", farben: Array.from({ length: b.spalten * b.zeilen }, () => 0) }),
  istStand: (w) => kleineZahlen(w.farben, 4),
  passt: (b, s) => s.farben.length === b.spalten * b.zeilen && s.farben.every((f, i) => f <= b.stuecke && (f === 0 || inKarte(b, i))),
  fehlt: (b, s) => { const n = s.farben.filter((f, i) => !f && inKarte(b, i)).length; return n === 0 ? null : n === s.farben.length - b.frei.length ? "Die Karte ist noch ganz." : n === 1 ? "1 Kästchen gehört noch zu keinem Stück." : `${n} Kästchen gehören noch zu keinem Stück.`; },
  brettText: (b) => `Karte aus Kästchen (S = Schatz, . = nicht Teil der Karte), Reihen von oben: ${feldText(Array.from({ length: b.spalten * b.zeilen }, () => 0), b.spalten, (_, i) => (!inKarte(b, i) ? "." : b.schaetze.some(([x, y]) => y * b.spalten + x === i) ? "S" : "#"))}. In ${b.stuecke} Stücke zerteilen.`,
  standText: (b, s) => feldText(s.farben, b.spalten, (f, i) => (f ? "ABCD"[f - 1] : inKarte(b, i) ? "_" : ".")),
  nachbarn: (b, l) => l.farben.flatMap((f, i) => (f ? Array.from({ length: b.stuecke }, (_, k) => k + 1).filter((k) => k !== f).map((k) => ({ ...l, farben: l.farben.map((q, j) => (j === i ? k : q)) })) : [])),
  teile: (s) => s.farben.map((f, i) => `${i}:${f}`),
  maengel: (b) => ((b.spalten * b.zeilen - b.frei.length) % b.stuecke || b.schaetze.length !== b.stuecke ? ["Schatzkarte: Kästchen oder Schätze gehen nicht auf."] : []),
});
/** Kästchen je Stück: „7 | 5“ */
knobelMessung("stuecke.groessen", (v) => von(v).teile.map((t) => t.length).join(" | "));
knobelRegel("stuecke.gleichGross", (v) => {
  const { teile } = von(v), leer = teile.findIndex((t) => !t.length);
  if (leer >= 0) return `Es sind ${teile.filter((t) => t.length).length === 1 ? "1 Stück" : `${teile.filter((t) => t.length).length} Stücke`}. Gesucht sind ${teile.length}.`;
  return teile.every((t) => t.length === teile[0].length) ? null : `Die Stücke haben ${aufzaehlen(teile.map((t) => t.length))} Kästchen. Gesucht sind gleich große.`;
});
knobelRegel("stuecke.ganz", (v) => { const i = von(v).teile.findIndex((t) => stueckeVon(t).length > 1); return i < 0 ? null : `Das ${BEUGT[i]} Stück hängt nicht zusammen.`; });
knobelRegel("stuecke.schatz", (v) => {
  const { b, teile } = von(v), zahl = teile.map((t) => t.filter(([x, y]) => b.schaetze.some((s) => s[0] === x && s[1] === y)).length), i = zahl.findIndex((n) => n > 1);
  return i < 0 ? null : `Im ${BEUGT[i]}n Stück liegen ${zahl[i]} Schätze. Gesucht ist einer.`;
});
knobelRegel("stuecke.deckungsgleich", (v) => { const { teile } = von(v), i = teile.findIndex((t) => !deckungsgleich(teile[0], t)); return i < 0 ? null : `${STUECKNAMEN[0]} und ${STUECKNAMEN[i]} passen nicht aufeinander.`; });
