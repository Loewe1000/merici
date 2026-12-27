// Brettart „fahrtenschreiber“: oben das Tempo eines Autos über der Zeit, unten ein Stadtplan. Kreuzungen der Reihe nach antippen, die Fahrt wächst mit.
// Das Auto hält nur, wo es abbiegt. Der Weg einer Etappe ist die Fläche unter der Tempokurve zwischen zwei Halten.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface FahrtenschreiberBrett {
  art: "fahrtenschreiber";
  /** Straßen: senkrecht bei xs, waagerecht bei ys (Kästchen im Plan) */
  xs: number[]; ys: number[];
  /** fehlende Straßenstücke: Nummer in xs, Nummer in ys, w = nach rechts, s = nach oben, z. B. "02w" */
  fehlt: string[];
  /** Ecken der Tempokurve in Kästchen: 10 s breit, 5 m/s hoch */
  tempo: Zelle[];
  /** Kreuzung, an der es losgeht; fehlt = unbekannt */
  start?: number;
  /** so viele Meter ist ein Kästchen im Plan breit; fehlt = unbekannt */
  meter?: number;
}
export interface FahrtenschreiberStand { art: "fahrtenschreiber"; /** Kreuzungen: Nummer in ys mal Zahl der xs plus Nummer in xs */ weg: number[] }
declare module "./typen" {
  interface BrettArten { fahrtenschreiber: FahrtenschreiberBrett }
  interface StandArten { fahrtenschreiber: FahrtenschreiberStand }
}
type Plan = Pick<FahrtenschreiberBrett, "xs" | "ys" | "fehlt">;

/** so viele Meter ist ein Kästchen der Tempokurve wert: 10 s mal 5 m/s */
export const METER = 50;
export const ort = (b: Plan, k: number): Zelle => [b.xs[k % b.xs.length], b.ys[Math.floor(k / b.xs.length)]];
export const punktText = (b: Plan, k: number): string => `(${ort(b, k).join("\u00a0|\u2060\u00a0")})`;
/** Etappen der Kurve: von, bis (Kästchen), Fläche in Kästchen */
export function etappen(tempo: readonly Zelle[]): { von: number; bis: number; flaeche: number }[] {
  const out: { von: number; bis: number; flaeche: number }[] = [];
  let von = 0, flaeche = 0;
  tempo.slice(1).forEach(([t, v], i) => { const [s, u] = tempo[i]; flaeche += ((t - s) * (u + v)) / 2; if (v === 0) { if (flaeche) out.push({ von, bis: t, flaeche }); von = t; flaeche = 0; } });
  return out;
}
/** Stück von a nach b ohne Lücke? Beide liegen auf derselben Straße. */
export function frei(b: Plan, von: number, bis: number): boolean {
  const n = b.xs.length, [i, j, k, l] = [von % n, Math.floor(von / n), bis % n, Math.floor(bis / n)];
  if (von === bis || (i !== k && j !== l)) return false;
  for (let x = Math.min(i, k); x < Math.max(i, k); x++) if (b.fehlt.includes(`${x}${j}w`)) return false;
  for (let y = Math.min(j, l); y < Math.max(j, l); y++) if (b.fehlt.includes(`${i}${y}s`)) return false;
  return true;
}
export const quer = (b: Plan, von: number, bis: number): boolean => Math.floor(von / b.xs.length) === Math.floor(bis / b.xs.length);
/** Länge eines Stücks in Kästchen des Plans */
export const laenge = (b: Plan, von: number, bis: number): number => { const [x, y] = ort(b, von), [u, v] = ort(b, bis); return Math.abs(x - u) + Math.abs(y - v); };
/** erste Etappe, deren Länge nicht zur Kurve passt (ohne Maßstab: nicht zur ersten); −1 = alle passen */
export function falscheEtappe(b: FahrtenschreiberBrett, s: FahrtenschreiberStand): number {
  const e = etappen(b.tempo), l = s.weg.slice(1).map((k, i) => laenge(b, s.weg[i], k));
  return e.findIndex((q, i) => (b.meter ? (l[i] ?? 0) * b.meter !== q.flaeche * METER : (l[i] ?? 0) * e[0].flaeche !== l[0] * q.flaeche));
}

knobelArt("fahrtenschreiber", {
  leer: (b) => ({ art: "fahrtenschreiber", weg: b.start === undefined ? [] : [b.start] }),
  istStand: (w) => Array.isArray(w.weg) && w.weg.length <= 12 && w.weg.every((k) => Number.isInteger(k) && k >= 0 && k < 81),
  passt: (b, s) => s.weg.length <= etappen(b.tempo).length + 1 && s.weg.every((k, i) => k < b.xs.length * b.ys.length && (i === 0 ? b.start === undefined || k === b.start : frei(b, s.weg[i - 1], k))) && (b.start === undefined || s.weg.length > 0),
  fehlt: (b, s) => { const n = etappen(b.tempo).length, da = Math.max(0, s.weg.length - 1); return da === n ? null : `Deine Fahrt hat ${da === 1 ? "1 Etappe" : `${da} Etappen`}, der Fahrtenschreiber zeigt ${n}.`; },
  brettText: (b) => `Straßen senkrecht bei x = ${b.xs.join(", ")}, waagerecht bei y = ${b.ys.join(", ")}. ${b.fehlt.length ? `Lücken: ${b.fehlt.map((f) => `von (${b.xs[+f[0]]} | ${b.ys[+f[1]]}) nach ${f[2] === "w" ? "rechts" : "oben"}`).join(", ")}. ` : ""}${b.meter ? `Ein Kästchen ist ${b.meter} m breit. ` : ""}${b.start === undefined ? "" : `Start ${punktText(b, b.start)}. `}Tempo (Zeit in s | Tempo in m/s): ${b.tempo.map(([t, v]) => `(${t * 10} | ${v * 5})`).join(", ")}.`,
  standText: (b, s) => s.weg.map((k) => punktText(b, k)).join(", ") || "noch keine Fahrt",
  nachbarn: (b, l) => { const w = l.weg.slice(0, -1), n = l.weg.at(-2)!; return Array.from({ length: b.xs.length * b.ys.length }, (_, k) => k).filter((k) => k !== l.weg.at(-1) && frei(b, n, k) && quer(b, n, k) !== quer(b, w.at(-2)!, n)).map((k) => ({ art: "fahrtenschreiber" as const, weg: [...w, k] })); },
  teile: (s) => s.weg.slice(1).map((k, i) => `${s.weg[i]}-${k}`),
});

/** An jedem Halt wird abgebogen */
knobelRegel("fahrtenschreiber.biegt", (v) => {
  const b = v.brett as Brett as FahrtenschreiberBrett, w = (v.stand as FahrtenschreiberStand).weg, i = w.findIndex((k, n) => n > 1 && quer(b, w[n - 2], w[n - 1]) === quer(b, w[n - 1], k));
  return i < 0 ? null : `Nach Etappe ${i - 1} biegt deine Fahrt nicht ab. Das Auto hält nur, wo es abbiegt.`;
});
/** Alle Längen passen zur Tempokurve */
knobelRegel("fahrtenschreiber.laenge", (v) => {
  const b = v.brett as Brett as FahrtenschreiberBrett, s = v.stand as FahrtenschreiberStand, i = falscheEtappe(b, s);
  if (i < 0) return null;
  return b.meter ? `Etappe ${i + 1} ist im Plan ${laenge(b, s.weg[i], s.weg[i + 1]) * b.meter} m lang. Das passt nicht zum Fahrtenschreiber.` : `Etappe 1 und Etappe ${i + 1} passen im Verhältnis nicht zum Fahrtenschreiber.`;
});
