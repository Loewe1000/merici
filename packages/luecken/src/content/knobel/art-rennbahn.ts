// Brettart „rennbahn“: eine geschlossene Bahn mit zwei Spuren durch Felder ziehen. Über ein gerades Stück darf sie quer hinweg, dann entsteht eine Brücke.
// Rot fährt auf der rechten, Blau auf der linken Spur. Felder zu 40 cm, Kurven mit den Radien 15 cm und 25 cm.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface RennbahnBrett {
  art: "rennbahn"; spalten: number; zeilen: number; /** Feld mit der Ziellinie, die Fahrt beginnt nach rechts */ start: number; baeume: number[]; /** Felder, durch die die Bahn führen muss */ fahnen: number[];
  /** Linkskurven minus Rechtskurven, geteilt durch 4: 0 = gleich weit, positiv = Rot fährt weiter */ kreise: number; /** Feld, das Tipp 3 markiert */ tippfeld?: number;
}
/** weg = Felder der Reihe nach ab dem Start (Nummern, Zeile für Zeile von oben); geschlossen, wenn er wieder am Start endet */
export interface RennbahnStand { art: "rennbahn"; weg: number[] }
declare module "./typen" {
  interface BrettArten { rennbahn: RennbahnBrett }
  interface StandArten { rennbahn: RennbahnStand }
}
type Feld = Pick<RennbahnBrett, "spalten" | "zeilen" | "start" | "baeume">;
export const geschlossen = (weg: readonly number[]): boolean => weg.length > 1 && weg[0] === weg.at(-1);

/** Weg um ein Feld verlängern; null = geht nicht */
export function weiter({ spalten, zeilen, start, baeume }: Feld, weg: readonly number[], ziel: number): number[] | null {
  if (geschlossen(weg) || ziel < 0 || ziel >= spalten * zeilen || baeume.includes(ziel)) return null;
  const ende = weg.at(-1) ?? start, schritt = ziel - ende;
  if (!(Math.abs(schritt) === spalten || (Math.abs(schritt) === 1 && Math.floor(ziel / spalten) === Math.floor(ende / spalten)))) return null;
  // vom Start geht es nach rechts, zurück kommt man von links
  if (weg.length <= 1) return schritt === 1 ? [start, ziel] : null;
  const zuvor = ende - weg.at(-2)!;
  // auf der Brücke geht es nur geradeaus
  if (weg.indexOf(ende) < weg.length - 1 && schritt !== zuvor) return null;
  if (ziel === start) return schritt === 1 ? [...weg, ziel] : null;
  const da = weg.flatMap((f, i) => (f === ziel ? [i] : []));
  if (da.length > 1) return null;
  if (da.length === 1) {
    const i = da[0], hin = ziel - weg[i - 1], fort = weg[i + 1] - ziel;
    if (i === weg.length - 1 || hin !== fort || Math.abs(hin) === Math.abs(schritt)) return null;
  }
  return [...weg, ziel];
}
/** Kurven: +1 = links herum, −1 = rechts herum, 0 = gerade, je Feld des Wegs (ohne den letzten Punkt einer geschlossenen Bahn) */
export function kurven(spalten: number, weg: readonly number[]): number[] {
  const zu = geschlossen(weg), n = zu ? weg.length - 1 : weg.length, r = (d: number): [number, number] => (Math.abs(d) === spalten && spalten > 1 ? [0, Math.sign(d)] : [Math.sign(d), 0]);
  return Array.from({ length: n }, (_, i) => {
    const vor = i ? weg[i - 1] : zu ? weg[n - 1] : null, nach = weg[i + 1];
    if (vor === null || nach === undefined) return 0;
    const [ax, ay] = r(weg[i] - vor), [bx, by] = r(nach - weg[i]);
    return ay * bx - ax * by || 0;
  });
}
/** Linkskurven minus Rechtskurven, geteilt durch 4 */
export const drehungen = (spalten: number, weg: readonly number[]): number => kurven(spalten, weg).reduce((s, k) => s + k, 0) / 4;
/** Länge einer Spur in cm: spur 0 = Rot (rechts), 1 = Blau (links) */
export function laenge(spalten: number, weg: readonly number[], spur: number): number {
  return kurven(spalten, weg).reduce((s, k) => s + (k === 0 ? 40 : ((k > 0) === (spur === 0) ? 25 : 15) * Math.PI / 2), 0);
}
/** Felder, auf denen eine Brücke liegt */
export const bruecken = (weg: readonly number[]): number[] => weg.filter((f, i) => i > 0 && weg.indexOf(f) < i && !(i === weg.length - 1 && f === weg[0]));
const EINER = 20 * Math.PI, cm = (x: number) => `${x.toFixed(1).replace(".", ",")} cm`;
/** so viel fährt ein Auto bei so vielen Kreisen weiter: „62,8 cm“ */
export const vorsprung = (kreise: number): string => cm(Math.abs(kreise) * EINER);

const b = (v: Versuch) => v.brett as Brett as RennbahnBrett, weg = (v: Versuch) => (v.stand as RennbahnStand).weg;
const gueltig = (w: Feld, s: readonly number[]): boolean => { if (!s.length) return true; if (s[0] !== w.start || s.length < 2) return false; let da: number[] = []; for (const f of s.slice(1)) { const neu = weiter(w, da, f); if (!neu) return false; da = neu; } return true; };
knobelArt("rennbahn", {
  leer: () => ({ art: "rennbahn", weg: [] }),
  istStand: (w) => Array.isArray(w.weg) && w.weg.length <= 80 && w.weg.every((f) => Number.isInteger(f) && (f as number) >= 0 && (f as number) < 64),
  passt: (w, s) => gueltig(w, s.weg),
  fehlt: (_, s) => (geschlossen(s.weg) ? null : s.weg.length ? "Die Bahn ist noch nicht geschlossen." : "Zieh zuerst eine Bahn vom Start aus."),
  brettText: (w) => { const ort = (i: number) => `Spalte ${(i % w.spalten) + 1} Zeile ${Math.floor(i / w.spalten) + 1}`; return `Rennbahn auf ${w.spalten} mal ${w.zeilen} Feldern zu 40 cm. Start auf ${ort(w.start)}, die Fahrt beginnt nach rechts. Rot fährt auf der rechten Spur, Blau auf der linken. Bäume: ${w.baeume.map(ort).join(", ") || "keine"}. Fahnen: ${w.fahnen.map(ort).join(", ") || "keine"}.`; },
  standText: (w, s) => (s.weg.length ? s.weg.slice(1).map((f, i) => ({ 1: "r", [-1]: "l", [w.spalten]: "u", [-w.spalten]: "o" })[f - s.weg[i]] ?? "?").join("") + (geschlossen(s.weg) ? "" : " (offen)") : "keine Bahn"),
  // ein Ring ohne Brücke
  nachbarn: (w, l) => {
    const x = w.start % w.spalten, y = Math.floor(w.start / w.spalten), ringe: RennbahnStand[] = [];
    for (let l1 = 0; l1 <= x; l1++) for (let r = x + 1; r < w.spalten; r++) for (let z = 0; z < w.zeilen; z++) {
      if (z === y) continue;
      const d = Math.sign(z - y), ziele = [...Array.from({ length: r - x }, (_, k) => w.start + k + 1), ...Array.from({ length: Math.abs(z - y) }, (_, k) => y * w.spalten + r + d * (k + 1) * w.spalten), ...Array.from({ length: r - l1 }, (_, k) => z * w.spalten + r - k - 1), ...Array.from({ length: Math.abs(z - y) }, (_, k) => z * w.spalten + l1 - d * (k + 1) * w.spalten), ...Array.from({ length: x - l1 }, (_, k) => y * w.spalten + l1 + k + 1)];
      const s = [w.start, ...ziele];
      if (gueltig(w, s) && geschlossen(s)) ringe.push({ art: "rennbahn", weg: s });
    }
    return ringe.length ? ringe.slice(0, 12) : [{ art: "rennbahn", weg: l.weg.slice(0, -2) }];
  },
  teile: (s) => s.weg.map((f, i) => `${s.weg[i - 1] ?? ""}.${f}`),
  maengel: (w, l) => [...(w.tippfeld !== undefined && !bruecken(l.weg).includes(w.tippfeld) ? ["Auf dem markierten Feld liegt bei der Musterlösung keine Brücke"] : []), ...(w.start % w.spalten === w.spalten - 1 ? ["Vom Start geht es nicht nach rechts"] : [])],
});
/** Länge einer Spur als Text: spur 0 = Rot, 1 = Blau */
knobelMessung("rennbahn.laenge", (v, d) => (geschlossen(weg(v)) ? cm(laenge(b(v).spalten, weg(v), Number(d.spur ?? 0))) : null));
knobelRegel("rennbahn.fahnen", (v) => { const n = b(v).fahnen.filter((f) => !weg(v).includes(f)).length; return n === 0 ? null : n === 1 ? "Eine Fahne liegt nicht an der Bahn." : `${n} Fahnen liegen nicht an der Bahn.`; });
knobelRegel("rennbahn.vorsprung", (v) => {
  const ist = drehungen(b(v).spalten, weg(v)), soll = b(v).kreise, wer = (k: number) => (k > 0 ? "Rot" : "Blau"), gegen = (k: number) => (k > 0 ? "Blau" : "Rot");
  if (ist === soll) return null;
  if (ist === 0) return `Beide fahren gleich weit. ${wer(soll)} soll ${vorsprung(soll)} weiter fahren.`;
  const da = `${wer(ist)} fährt ${vorsprung(ist)} weiter als ${gegen(ist)}.`;
  if (soll === 0) return `${da} Beide sollen gleich weit fahren.`;
  if (Math.sign(ist) === Math.sign(soll)) return `${da} Gesucht sind ${vorsprung(soll)}.`;
  return ist === -soll ? `${da} Es soll umgekehrt sein.` : `${da} ${wer(soll)} soll ${vorsprung(soll)} weiter fahren.`;
});
