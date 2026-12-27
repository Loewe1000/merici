// Brettart „foto“: Karte mit Türmen und ein Foto davon. Gesucht ist, wo die Kamera stand (auf Wunsch auch, wo ein fehlender Turm steht).
// Im Foto zählt Höhe durch Entfernung. Gerechnet wird genau, mit Quadraten und Drehsinn.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface FotoTurm { bei: Zelle; /** in 10 m */ hoehe: number }
export interface FotoBrett {
  art: "foto"; xMax: number; yMax: number; tuerme: FotoTurm[];
  /** gesuchtes Foto von links nach rechts: Nummer des Turms (nach den Türmen der Karte zählt der fehlende) und Höhe in Strichen */
  bild: { turm: number; striche: number }[];
  /** Höhe eines Turms, den man selbst setzt */ fehlt?: number;
  /** Buchstaben im gesuchten Foto; false: gleich hohe Türme ohne Namen, die Reihenfolge zählt nicht */ namen: boolean;
}
export interface FotoStand { art: "foto"; kamera: Zelle | null; turm: Zelle | null }
declare module "./typen" {
  interface BrettArten { foto: FotoBrett }
  interface StandArten { foto: FotoStand }
}
export const turmName = (i: number): string => "ABCDEFG"[i];
/** alle Türme, der selbst gesetzte zuletzt */
export const alleTuerme = (b: FotoBrett, s: FotoStand): FotoTurm[] => [...b.tuerme, ...(b.fehlt && s.turm ? [{ bei: s.turm, hoehe: b.fehlt }] : [])];

const dreh = (k: Punkt, a: Punkt, b: Punkt) => (a[0] - k[0]) * (b[1] - k[1]) - (a[1] - k[1]) * (b[0] - k[0]);
const vor = (k: Punkt, a: Punkt, b: Punkt) => (a[0] - k[0]) * (b[0] - k[0]) + (a[1] - k[1]) * (b[1] - k[1]);
const q = (k: Punkt, a: Punkt) => (a[0] - k[0]) ** 2 + (a[1] - k[1]) ** 2;

export interface Aufnahme { /** Nummern der Türme von links nach rechts */ reihe: number[]; /** scheinbare Höhe je Turm (Höhe durch Entfernung) */ gross: number[] }
/** Was die Kamera sieht: Aufnahme, zwei Türme genau hintereinander [vorn, hinten] oder null = die Türme passen nicht auf ein Bild */
export function nimmAuf(kamera: Punkt, tuerme: readonly FotoTurm[]): Aufnahme | [number, number] | null {
  for (let i = 0; i < tuerme.length; i++) for (let j = i + 1; j < tuerme.length; j++) {
    const a = tuerme[i].bei, b = tuerme[j].bei;
    if (dreh(kamera, a, b) === 0 && vor(kamera, a, b) > 0) return q(kamera, a) < q(kamera, b) ? [i, j] : [j, i];
  }
  // ganz links steht ein Turm, von dem aus alle anderen im Uhrzeigersinn folgen
  const links = tuerme.findIndex((l, i) => tuerme.every((p, j) => i === j || dreh(kamera, l.bei, p.bei) < 0));
  if (links < 0) return null;
  const reihe = tuerme.map((_, i) => i).sort((i, j) => dreh(kamera, tuerme[i].bei, tuerme[j].bei));
  return { reihe, gross: tuerme.map((t) => t.hoehe / Math.sqrt(q(kamera, t.bei))) };
}
/** genauer Vergleich zweier scheinbarer Höhen: Vorzeichen von a : na − b : nb (n = verlangte Striche) */
const vergleich = (k: Punkt, a: FotoTurm, na: number, b: FotoTurm, nb: number) => Math.sign((a.hoehe * nb) ** 2 * q(k, b.bei) - (b.hoehe * na) ** 2 * q(k, a.bei));

const von = (v: Versuch) => ({ b: v.brett as Brett as FotoBrett, s: v.stand as FotoStand }), ort = (p: readonly number[]) => `(${p[0]}|${p[1]})`;
const punkt = (p: unknown) => p === null || (Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20));
knobelArt("foto", {
  leer: () => ({ art: "foto", kamera: null, turm: null }),
  istStand: (w) => punkt(w.kamera) && punkt(w.turm),
  passt: (b, s) => {
    const da = [s.kamera, s.turm].filter((p) => p !== null);
    return (b.fehlt !== undefined || s.turm === null) && da.every(([x, y]) => x <= b.xMax && y <= b.yMax) && da.every((p) => !b.tuerme.some((t) => gleicherPunkt(t.bei, p))) && !gleicherPunkt(s.kamera, s.turm);
  },
  fehlt: (b, s) => (!s.kamera ? "Stelle zuerst die Kamera auf die Karte." : b.fehlt && !s.turm ? `Stelle noch Turm ${turmName(b.tuerme.length)} auf die Karte.` : null),
  brettText: (b) => `Karte von (0|0) bis (${b.xMax}|${b.yMax}). ${b.tuerme.map((t, i) => `Turm ${turmName(i)} mit ${t.hoehe * 10} m bei ${ort(t.bei)}`).join(", ")}.${b.fehlt ? ` Turm ${turmName(b.tuerme.length)} mit ${b.fehlt * 10} m fehlt auf der Karte.` : ""} Gesuchtes Foto: ${b.namen ? `von links nach rechts ${b.bild.map((t) => `Turm ${turmName(t.turm)} ${t.striche} hoch`).join(", ")}` : "alle Türme gleich hoch"}.`,
  standText: (_, s) => [s.kamera && `Kamera ${ort(s.kamera)}`, s.turm && `Turm ${ort(s.turm)}`].filter(Boolean).join(", ") || "leer",
  nachbarn: (b, l) => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]): FotoStand[] => { const [x, y] = [l.kamera![0] + dx, l.kamera![1] + dy]; return x < 0 || y < 0 || x > b.xMax || y > b.yMax || b.tuerme.some((t) => gleicherPunkt(t.bei, [x, y])) || gleicherPunkt(l.turm, [x, y]) ? [] : [{ ...l, kamera: [x, y] }]; }),
  verraet: (b, l, tipp) => tipp.includes(ort(l.kamera!)) && (!b.fehlt || tipp.includes(ort(l.turm!))),
});

knobelRegel("foto.zusehen", (v) => {
  const { b, s } = von(v), a = nimmAuf(s.kamera!, alleTuerme(b, s));
  return a === null ? "Von hier passen nicht alle Türme auf ein Foto." : Array.isArray(a) ? `Von hier verdeckt Turm ${turmName(a[0])} den Turm ${turmName(a[1])}.` : null;
});
/** Reihenfolge wie im gesuchten Foto */
knobelRegel("foto.reihe", (v) => {
  const { b, s } = von(v), a = nimmAuf(s.kamera!, alleTuerme(b, s)), soll = b.bild.map((t) => t.turm);
  if (!a || Array.isArray(a)) return null;
  if (a.reihe.every((t, i) => t === soll[i])) return null;
  // stimmen die bekannten Türme untereinander, liegt es am selbst gesetzten
  const neu = b.fehlt ? b.tuerme.length : -1, ohne = (l: number[]) => l.filter((t) => t !== neu);
  if (b.fehlt && ohne(a.reihe).every((t, i) => t === ohne(soll)[i])) return `Turm ${turmName(neu)} steht auf deinem Foto an der falschen Stelle.`;
  for (let i = 0; i < soll.length; i++) for (let j = i + 1; j < soll.length; j++) if (a.reihe.indexOf(soll[j]) < a.reihe.indexOf(soll[i])) return `Auf deinem Foto steht Turm ${turmName(soll[j])} links von Turm ${turmName(soll[i])}. Gesucht ist es umgekehrt.`;
  return null;
});
/** Höhen im Verhältnis des gesuchten Fotos */
knobelRegel("foto.hoehen", (v) => {
  const { b, s } = von(v), k = s.kamera!, t = alleTuerme(b, s);
  for (let i = 0; i < b.bild.length; i++) for (let j = i + 1; j < b.bild.length; j++) {
    const [x, y] = [b.bild[i], b.bild[j]], [n, m] = [x.turm, y.turm].sort((p, r) => p - r), sn = b.bild.find((z) => z.turm === n)!.striche, sm = b.bild.find((z) => z.turm === m)!.striche;
    if (vergleich(k, t[n], sn, t[m], sm) === 0) continue;
    const jetzt = vergleich(k, t[n], 1, t[m], 1), soll = Math.sign(sn - sm), A = turmName(n), B = turmName(m), [hoch, tief] = jetzt > 0 ? [A, B] : [B, A];
    if (jetzt === 0) return `Auf deinem Foto sind Turm ${A} und Turm ${B} gleich hoch. Gesucht ist Turm ${soll > 0 ? A : B} höher.`;
    if (soll === 0) return `Auf deinem Foto ist Turm ${hoch} höher als Turm ${tief}. Gesucht sind gleich hohe.`;
    if (jetzt !== soll) return `Auf deinem Foto ist Turm ${hoch} höher als Turm ${tief}. Gesucht ist es umgekehrt.`;
    const g = (z: FotoTurm) => z.hoehe / Math.sqrt(q(k, z.bei)), ist = jetzt > 0 ? g(t[n]) / g(t[m]) : g(t[m]) / g(t[n]), will = Math.max(sn, sm) / Math.min(sn, sm);
    const zahl = (w: number) => { for (let st = 1; ; st++) { const r = Math.round(w * 10 ** st) / 10 ** st; if (st > 3 || r !== Math.round(will * 10 ** st) / 10 ** st) return formatNumber(r); } };
    return `Turm ${hoch} ist auf deinem Foto ${zahl(ist)}-mal so hoch wie Turm ${tief}. Gesucht ist ${formatNumber(Math.round(will * 100) / 100)}-mal.`;
  }
  return null;
});
