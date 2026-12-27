// Brettart „ameise“: ein Quader mit Gitter, darauf eine oder zwei Ameisen. Man legt den Zucker auf einen Gitterpunkt der drei hellen Seiten (vorn, oben,
// rechts). Der kürzeste Weg über die Oberfläche entsteht, wenn man die Seiten in allen möglichen Folgen flach klappt; gerechnet wird in ganzen Zahlen.
// Punkte: [von links, nach hinten, nach oben].
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export type Ort = [x: number, y: number, z: number];
/** Seite: Achse (0 rechts/links, 1 vorn/hinten, 2 oben/unten), 0 = links, vorn, unten; 1 = rechts, hinten, oben */
export type Seite = [achse: 0 | 1 | 2, ende: 0 | 1];
export interface AmeiseBrett {
  art: "ameise"; quader: Ort; ameisen: Ort[];
  /** zwei Ameisen bekommen Namen */ namen?: string[];
  /** verlangte Länge je Ameise; fehlt = so weit wie möglich */ laengen?: number[];
}
export interface AmeiseStand { art: "ameise"; zucker: Ort | null }
declare module "./typen" {
  interface BrettArten { ameise: AmeiseBrett }
  interface StandArten { ameise: AmeiseStand }
}

/** Kürzester Weg: Quadrat der Länge, Seiten der Reihe nach, Ecken des Wegs auf dem Quader (Start, Knicke an den Kanten, Ziel) */
export interface Weg { quadrat: number; seiten: Seite[]; punkte: Ort[] }
type P2 = [number, number];
interface Bild { o: P2; a: P2; b: P2 }
const plus = (p: P2, k: number, q: P2): P2 => [p[0] + k * q[0], p[1] + k * q[1]];
const kreuz = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const frei = (achse: number): [number, number] => (achse === 0 ? [1, 2] : achse === 1 ? [0, 2] : [0, 1]);

export function kuerzesterWeg(q: Ort, von: Ort, nach: Ort): Weg {
  let beste: Weg = { quadrat: Infinity, seiten: [], punkte: [] };
  const auf = ([ax, e]: Seite, p: Ort) => p[ax] === (e ? q[ax] : 0);
  const lege = ([ax]: Seite, bild: Bild, p: Ort): P2 => { const [i, j] = frei(ax); return plus(plus(bild.o, p[i], bild.a), p[j], bild.b); };
  const seiten: Seite[] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]];
  const start: P2 = [0, 0];
  const gehe = (f: Seite, bild: Bild, war: Seite[], kanten: [P2, P2, Ort, Ort][]) => {
    if (auf(f, nach)) {
      const ziel = lege(f, bild, nach), quadrat = ziel[0] ** 2 + ziel[1] ** 2;
      if (quadrat < beste.quadrat && kanten.every(([u, v]) => kreuz(start, ziel, u) * kreuz(start, ziel, v) <= 0)) {
        const knicke = kanten.map(([u, v, p, r]): Ort => { const a = kreuz(start, ziel, u), b = kreuz(start, ziel, v), t = a === b ? 0 : a / (a - b); return [0, 1, 2].map((i) => p[i] + (r[i] - p[i]) * t) as Ort; });
        beste = { quadrat, seiten: war, punkte: [von, ...knicke, nach] };
      }
    }
    if (war.length >= 5) return;
    for (const g of seiten) {
      if (g[0] === f[0] || war.some((w) => w[0] === g[0] && w[1] === g[1])) continue;
      const c = 3 - f[0] - g[0], p0 = [0, 0, 0] as Ort;
      p0[f[0]] = f[1] ? q[f[0]] : 0; p0[g[0]] = g[1] ? q[g[0]] : 0;
      const p1 = [...p0] as Ort; p1[c] = q[c];
      const u = lege(f, bild, p0), v = lege(f, bild, p1), laengs: P2 = [(v[0] - u[0]) / q[c], (v[1] - u[1]) / q[c]];
      // nach außen: auf f in Richtung der neuen Seite; dort läuft die alte Achse von f weg
      const w = frei(f[0])[0] === g[0] ? bild.a : bild.b, hinaus: P2 = g[1] ? w : [-w[0], -w[1]], weiter: P2 = f[1] ? [-hinaus[0], -hinaus[1]] : hinaus;
      const [i, j] = frei(g[0]), a = i === c ? laengs : weiter, b = j === c ? laengs : weiter;
      gehe(g, { o: plus(plus(u, -p0[i], a), -p0[j], b), a, b }, [...war, g], [...kanten, [u, v, p0, p1]]);
    }
  };
  for (const f of seiten) if (auf(f, von)) {
    const [i, j] = frei(f[0]);
    gehe(f, { o: [-von[i], -von[j]], a: [1, 0], b: [0, 1] }, [f], []);
  }
  return beste;
}
/** Gitterpunkte der hellen Seiten: vorn, oben und rechts */
export const hell = (q: Ort, p: readonly number[]): boolean => p.every((n, i) => Number.isInteger(n) && n >= 0 && n <= q[i]) && (p[1] === 0 || p[2] === q[2] || p[0] === q[0]);
export const hellePunkte = (q: Ort): Ort[] => { const out: Ort[] = []; for (let x = 0; x <= q[0]; x++) for (let y = 0; y <= q[1]; y++) for (let z = 0; z <= q[2]; z++) if (hell(q, [x, y, z])) out.push([x, y, z]); return out; };

const komma = (n: number) => (Math.round(n * 10) / 10).toString().replace(".", ",");
/** „√73 ≈ 8,5“ bzw. „9“ */
export const laengeText = (quadrat: number): string => { const w = Math.sqrt(quadrat); return Number.isInteger(w) ? String(w) : `√${quadrat} ≈ ${komma(w)}`; };
const ort = (p: Ort) => `(${p.join(" | ")})`;

knobelArt("ameise", {
  leer: () => ({ art: "ameise", zucker: null }),
  istStand: (w) => w.zucker === null || (Array.isArray(w.zucker) && w.zucker.length === 3 && w.zucker.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => !s.zucker || hell(b.quader, s.zucker),
  fehlt: (_, s) => (s.zucker ? null : "Leg zuerst den Zucker auf den Quader."),
  brettText: (b) => `Quader ${b.quader[0]} breit, ${b.quader[1]} tief, ${b.quader[2]} hoch. Punkte zählen von links, nach hinten, nach oben. ${b.ameisen.map((a, i) => `${b.namen?.[i] ? `Ameise ${b.namen[i]}` : "Ameise"} bei ${ort(a)}${b.laengen ? `, Weg genau ${b.laengen[i]}` : ""}`).join("; ")}. Zucker auf einem Gitterpunkt vorn, oben oder rechts.${b.laengen ? "" : " Der kürzeste Weg soll so lang wie möglich sein."}`,
  standText: (_, s) => (s.zucker ? `Zucker bei ${ort(s.zucker)}` : "leer"),
  nachbarn: (b, l) => (l.zucker ? hellePunkte(b.quader).filter((p) => p.reduce((s, n, i) => s + Math.abs(n - l.zucker![i]), 0) === 1).map((zucker) => ({ ...l, zucker })) : []),
  teile: (s) => (s.zucker ? [s.zucker.join("|")] : []),
  maengel: (b) => (b.quader.every((n) => n >= 1 && n <= 12) && b.ameisen.every((a) => a.every((n, i) => Number.isInteger(n) && n >= 0 && n <= b.quader[i]) && a.some((n, i) => n === 0 || n === b.quader[i])) ? [] : ["Ameise: Sie sitzt nicht auf dem Quader."]),
});

/** Jede Ameise läuft genau so weit wie verlangt */
knobelRegel("ameise.laenge", (v: Versuch) => {
  const b = v.brett as Brett as AmeiseBrett, zucker = (v.stand as AmeiseStand).zucker!, w = b.ameisen.map((a) => kuerzesterWeg(b.quader, a, zucker).quadrat), gut = w.map((q, i) => q === b.laengen![i] ** 2);
  if (!gut.includes(false)) return null;
  if (w.length === 1) return `Der kürzeste Weg ist ${laengeText(w[0])} lang. Gesucht ist ${b.laengen![0]}.`;
  const wer = b.namen!.map((n) => (/[sxzß]$/.test(n) ? `${n}’` : `${n}s`));
  if (gut.includes(true)) { const i = gut.indexOf(false); return `${wer[i]} Weg ist ${laengeText(w[i])} lang, gesucht ist ${b.laengen![i]}. ${wer[1 - i]} Weg passt.`; }
  return b.laengen![0] === b.laengen![1] ? `${b.namen![0]} läuft ${laengeText(w[0])} und ${b.namen![1]} ${laengeText(w[1])}. Gesucht ist ${b.laengen![0]}.` : `${b.namen![0]} läuft ${laengeText(w[0])} statt ${b.laengen![0]}, ${b.namen![1]} ${laengeText(w[1])} statt ${b.laengen![1]}.`;
});
/** So weit wie möglich: antwortet „es geht noch weiter“ (kein Fehlversuch). Daten: quadrat = größte Weite */
knobelRegel("ameise.weit", (v: Versuch, d) => {
  const b = v.brett as Brett as AmeiseBrett, w = kuerzesterWeg(b.quader, b.ameisen[0], (v.stand as AmeiseStand).zucker!).quadrat;
  return w >= Number(d.quadrat) ? null : `${w ? `Das sind ${laengeText(w)}` : "Der Zucker liegt schon da"}. Es geht noch weiter.`;
});
