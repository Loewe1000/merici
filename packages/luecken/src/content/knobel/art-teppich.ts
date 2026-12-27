// Teppich: Tippen und Wischen färbt das eine Teil, der Rest ist das andere. Geprüft wird, ob beide zusammen ein volles Rechteck ergeben
// (schieben, drehen, wenden). Nach „Prüfen“ rutschen sie in ihre beste Lage.
import { knobelArt } from "./arten";
import { besteLage, feldText, kleineZahlen, stueckeVon, type Lage8 } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface TeppichBrett {
  art: "teppich";
  spalten: number;
  zeilen: number;
  loecher: Zelle[];
  /** Rechtecke [breit, hoch], für die es einen Schnitt gibt */
  ziele: [number, number][];
  /** das neue Rechteck steht als Umriss unter dem Teppich */
  umriss?: true;
}
/** je Kästchen 1 = gefärbtes Teil, 0 = Rest (auch auf Löchern) */
export interface TeppichStand { art: "teppich"; farben: number[] }
declare module "./typen" { interface BrettArten { teppich: TeppichBrett } interface StandArten { teppich: TeppichStand } }

export const istLoch = (b: TeppichBrett, x: number, y: number): boolean => b.loecher.some((l) => l[0] === x && l[1] === y);
export function teppichTeile(b: TeppichBrett, s: TeppichStand): { a: Zelle[]; b: Zelle[]; stuecke: Zelle[][] } {
  const alle = s.farben.map((_, i): Zelle => [i % b.spalten, Math.floor(i / b.spalten)]).filter(([x, y]) => !istLoch(b, x, y));
  const eins = alle.filter(([x, y]) => s.farben[y * b.spalten + x] === 1), zwei = alle.filter(([x, y]) => s.farben[y * b.spalten + x] !== 1);
  return { a: eins, b: zwei, stuecke: [...stueckeVon(eins), ...stueckeVon(zwei)] };
}
export interface TeppichLage { ziel: [number, number]; a: Lage8; b: Lage8; doppelt: number }
/** beste Lage in einem der Rechtecke; null = zerfällt oder ein Teil passt nirgends hinein */
export function teppichLage(b: TeppichBrett, s: TeppichStand): TeppichLage | null {
  const t = teppichTeile(b, s);
  if (t.stuecke.length !== 2) return null;
  let beste: TeppichLage | null = null;
  for (const ziel of b.ziele) { const l = besteLage(t.a, t.b, ...ziel); if (l && (!beste || l.doppelt < beste.doppelt)) beste = { ziel, ...l }; }
  return beste;
}
const von = (v: Versuch): [TeppichBrett, TeppichStand] => [v.brett as Brett as TeppichBrett, v.stand as TeppichStand];

knobelArt("teppich", {
  leer: (b) => ({ art: "teppich", farben: Array.from({ length: b.spalten * b.zeilen }, () => 0) }),
  istStand: (w) => kleineZahlen(w.farben, 1),
  passt: (b, s) => s.farben.length === b.spalten * b.zeilen && b.loecher.every(([x, y]) => !s.farben[y * b.spalten + x]),
  fehlt: (b, s) => { const t = teppichTeile(b, s); return t.a.length && t.b.length ? null : "Der Teppich ist noch nicht zerschnitten."; },
  brettText: (b) => `Teppich aus Kästchen (. = Loch oder fehlende Ecke): ${feldText(Array.from({ length: b.spalten * b.zeilen }, () => 0), b.spalten, (_, i) => (istLoch(b, i % b.spalten, Math.floor(i / b.spalten)) ? "." : "#"))}. Kästchen färben, das gefärbte und das ungefärbte Teil werden getrennt.`,
  standText: (b, s) => feldText(s.farben, b.spalten, (f, i) => (istLoch(b, i % b.spalten, Math.floor(i / b.spalten)) ? "." : f ? "A" : "B")),
  nachbarn: (b, l) => l.farben.flatMap((f, i) => (istLoch(b, i % b.spalten, Math.floor(i / b.spalten)) ? [] : [{ ...l, farben: l.farben.map((q, j) => (j === i ? 1 - f : q)) }])),
  teile: (s) => s.farben.map((f, i) => `${i}:${f}`),
  maengel: (b) => { const n = b.spalten * b.zeilen - b.loecher.length; return b.ziele.length && b.ziele.every(([x, y]) => x * y === n) ? [] : ["Teppich: Die Rechtecke haben nicht so viele Kästchen wie der Teppich."]; },
});

knobelRegel("teppich.zwei", (v) => { const n = teppichTeile(...von(v)).stuecke.length; return n === 2 ? null : `Dein Teppich zerfällt in ${n} Teile. Gesucht sind genau 2.`; });
knobelRegel("teppich.passt", (v) => {
  const lage = teppichLage(...von(v));
  if (!lage) return "Ein Teil passt nicht in das neue Rechteck.";
  const n = lage.doppelt;
  return n === 0 ? null : n === 1 ? "So passen deine Teile am besten: 1 Kästchen bleibt frei, 1 liegt doppelt." : `So passen deine Teile am besten: ${n} Kästchen bleiben frei, ${n} liegen doppelt.`;
});
/** reicht reines Schieben, ohne Drehen und Wenden? (für den Satz nach dem Lösen) */
knobelRegel("teppich.geschoben", (v) => { const l = teppichLage(...von(v)); return l && l.doppelt === 0 && l.a[0] === 0 && l.b[0] === 0 ? null : "Die Teile sind gedreht."; });
/** das andere mögliche Rechteck: „6 mal 6“ */
knobelMessung("teppich.anderes", (v) => { const [b, s] = von(v), l = teppichLage(b, s), z = b.ziele.find((q) => q !== l?.ziel); return z ? `${z[0]} mal ${z[1]}` : null; });
