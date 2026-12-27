// Brettart „kaefer“: Ein Käfer läuft ohne Ende, jeder Schritt ist halb so lang wie der vorige. Erst der Anlauf, dann immer wieder die Schleife. Der Ort, dem
// er sich nähert, wird genau gerechnet: Anlauf plus Weg einer Runde durch (1 − 1/2^m).
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export interface KaeferBrett {
  art: "kaefer";
  /** Länge des ersten Schritts */
  schritt: number;
  start: [number, number];
  ziel: [number, number];
  /** Plätze für Anlauf (0 = keiner) und Schleife */
  plaetze: [anlauf: number, schleife: number];
  /** Zahlenstrahl von bis; fehlt = Gitter mit Schritten in vier Richtungen */
  strahl?: [number, number];
}
/** Karten: 0 rechts, 1 links, 2 aussetzen, 3 hoch, 4 runter. faecher = [Anlauf, Schleife] */
export interface KaeferStand { art: "kaefer"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { kaefer: KaeferBrett }
  interface StandArten { kaefer: KaeferStand }
}

export const KAEFER_ZEICHEN = ["→", "←", "○", "↑", "↓"];
export const KAEFER_RICHTUNG: readonly [number, number][] = [[1, 0], [-1, 0], [0, 0], [0, 1], [0, -1]];
/** Orte des Käfers nach jedem Schritt, vorn der Start */
export function kaeferLauf(b: KaeferBrett, [an, schleife]: readonly number[][], schritte: number): [number, number][] {
  const lauf: [number, number][] = [b.start];
  for (let i = 0, s = b.schritt; i < schritte; i++, s /= 2) {
    const k = i < an.length ? an[i] : schleife.length ? schleife[(i - an.length) % schleife.length] : 2, [x, y] = lauf[i], [dx, dy] = KAEFER_RICHTUNG[k];
    lauf.push([x + dx * s, y + dy * s]);
  }
  return lauf;
}
/** Ort, dem er sich nähert, je Achse als Bruch Zähler/Nenner über dem Start: genau, solange schritt ein Vielfaches von 1/2 ist */
function ende(b: KaeferBrett, [an, schleife]: readonly number[][], achse: 0 | 1): { z: number; n: number } {
  const a = an.length, m = schleife.length, d = (k: number) => KAEFER_RICHTUNG[k][achse];
  const vorn = an.reduce((s, k, i) => s + d(k) * 2 ** (a - i), 0), runde = schleife.reduce((s, k, i) => s + d(k) * 2 ** (m - i), 0);
  return m ? { z: b.schritt * (vorn * (2 ** m - 1) + runde), n: 2 ** a * (2 ** m - 1) } : { z: b.schritt * vorn, n: 2 ** a };
}
export const kaeferEnde = (b: KaeferBrett, f: readonly number[][]): [number, number] => ([0, 1] as const).map((i) => { const e = ende(b, f, i); return b.start[i] + e.z / e.n; }) as [number, number];
export const kaeferDa = (b: KaeferBrett, f: readonly number[][]): boolean => ([0, 1] as const).every((i) => { const e = ende(b, f, i); return e.z === (b.ziel[i] - b.start[i]) * e.n; });
export const zeichenkette = (karten: readonly number[]): string => karten.map((k) => KAEFER_ZEICHEN[k]).join(" ");

/** „40“ oder „etwa 40,7“ */
export const etwa = (x: number): string => { const r = Math.round(x * 10) / 10, text = String(Math.abs(r)).replace(".", ","); return Math.abs(r - x) < 1e-9 ? text : `etwa ${text}`; };

knobelArt("kaefer", {
  leer: () => ({ art: "kaefer", faecher: [[], []] }),
  istStand: (w) => Array.isArray(w.faecher) && w.faecher.length === 2 && w.faecher.every((f) => Array.isArray(f) && f.length <= 8 && f.every((k) => typeof k === "number" && Number.isInteger(k) && k >= 0 && k < 5)),
  passt: (b, s) => s.faecher.every((f, i) => f.length <= b.plaetze[i] && f.every((k) => k < (b.strahl ? 3 : 5))),
  fehlt: (_, s) => (s.faecher[1].length ? null : "In der Schleife liegt noch keine Karte."),
  brettText: (b) => `${b.strahl ? `Zahlenstrahl von ${b.strahl[0]} bis ${b.strahl[1]}, Käfer bei ${b.start[0]}, Blatt bei ${b.ziel[0]}` : `Gitter, Käfer in der Mitte, Blatt bei (${b.ziel.join(" | ")})`}. Erster Schritt ${String(b.schritt).replace(".", ",")}, jeder weitere halb so lang. ${b.plaetze[0] ? `Anlauf bis ${b.plaetze[0]} Karten, ` : ""}Schleife bis ${b.plaetze[1]} Karten: ${KAEFER_ZEICHEN.slice(0, b.strahl ? 3 : 5).join(" ")}.`,
  standText: (b, s) => (s.faecher.some((f) => f.length) ? `${b.plaetze[0] ? `Anlauf ${zeichenkette(s.faecher[0]) || "leer"}, ` : ""}Schleife ${zeichenkette(s.faecher[1]) || "leer"}` : "leer"),
  nachbarn: (b, l) => l.faecher.flatMap((f, i) => f.flatMap((k, p) => Array.from({ length: b.strahl ? 3 : 5 }, (_, n) => n).filter((n) => n !== k).map((n): KaeferStand => ({ art: "kaefer", faecher: l.faecher.map((g, j) => (j === i ? g.map((q, r) => (r === p ? n : q)) : g)) })))),
  teile: (s) => s.faecher.flatMap((f, i) => f.map((k, p) => `${i}:${p}:${k}`)),
  verraet: (_, l, tipp) => tipp.includes(zeichenkette(l.faecher[1])) && l.faecher[1].length > 1,
});

const wohin = (d: number, plus: string, minus: string): string[] => { const r = Math.round(d * 10) / 10; return r === 0 ? [] : [`${String(Math.abs(r)).replace(".", ",")} ${r > 0 ? plus : minus}`]; };
knobelRegel("kaefer.ruht", (v: Versuch) => {
  if (v.brett.art !== "kaefer" || v.stand.art !== "kaefer") return "Der Käfer fehlt.";
  const b = v.brett, f = v.stand.faecher;
  if (kaeferDa(b, f)) return null;
  const [x, y] = kaeferEnde(b, f);
  if (b.strahl) { const wo = etwa(x); return `Der Käfer nähert sich ${wo.startsWith("etwa") ? wo : `der ${wo}`}. Das Blatt liegt bei ${b.ziel[0]}.`; }
  const teile = [...wohin(x - b.ziel[0], "rechts", "links"), ...wohin(y - b.ziel[1], "über", "unter")], knapp = !teile.length;
  if (knapp) return "Der Käfer kommt dem Blatt sehr nahe, aber nicht genau dorthin.";
  // „3 Kästchen links und 2 über dem Blatt“
  const waag = teile.find((t) => /rechts|links/.test(t)), senk = teile.find((t) => /über|unter/.test(t));
  return `Der Käfer nähert sich einem Punkt ${waag ? waag.replace(" ", " Kästchen ").replace(/(rechts|links)$/, senk ? "$1 und" : "$1 vom") : ""}${senk ? `${waag ? " " : ""}${waag ? senk : senk.replace(" ", " Kästchen ")} dem` : ""} Blatt.`;
});
