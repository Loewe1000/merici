// Brettart „wippe“: Steine auf den Plätzen 1 bis 8 eines Bretts, der Drehpunkt sitzt unter dem gesuchten Mittelwert. Höchster Turm = Modalwert,
// Strecke vom ersten bis zum letzten Stein = Spannweite. Verschoben zählt als Unterschied der Mengen: Wer zwei Steine tauscht, hat nichts verschoben.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, zeig } from "./regeln";
import type { Stand } from "./typen";

export interface WippeBrett { art: "wippe"; plaetze: number; /** Platz jedes Steins am Anfang, aufsteigend */ steine: number[]; /** Drehpunkt = gesuchter Mittelwert */ mittel: number; /** Pfeil über dem Platz, auf dem der höchste Turm stehen soll */ pfeil?: number; /** die Spannweite zählt: nach „Prüfen“ als Klammer zeigen */ spanne?: true }
export interface WippeStand { art: "wippe"; /** Platz jedes Steins */ lage: number[] }
declare module "./typen" {
  interface BrettArten { wippe: WippeBrett }
  interface StandArten { wippe: WippeStand }
}

/** Zahl der Steine je Platz; Stelle 0 bleibt leer */
export const tuerme = (lage: readonly number[], plaetze: number): number[] => { const t = Array.from({ length: plaetze + 1 }, () => 0); for (const p of lage) t[p]++; return t; };
export const verschobenZahl = (brett: WippeBrett, lage: readonly number[]): number => { const a = tuerme(brett.steine, brett.plaetze), b = tuerme(lage, brett.plaetze); return a.reduce((s, n, i) => s + Math.max(0, n - b[i]), 0); };
/** Übergewicht: positiv = rechts zu schwer */
export const uebergewicht = (brett: WippeBrett, lage: readonly number[]): number => lage.reduce((a, b) => a + b, 0) - brett.mittel * lage.length;
export const hoechste = (lage: readonly number[], plaetze: number): number[] => { const t = tuerme(lage, plaetze), h = Math.max(...t); return t.flatMap((n, i) => (n === h ? [i] : [])); };
export const spannweite = (lage: readonly number[]): number => Math.max(...lage) - Math.min(...lage);
const verschiebe = (s: WippeStand, stein: number, platz: number): WippeStand => ({ art: "wippe", lage: s.lage.map((p, i) => (i === stein ? platz : p)) });
export const schiebeStein = (brett: WippeBrett, s: WippeStand, stein: number, platz: number): WippeStand => (platz < 1 || platz > brett.plaetze || s.lage[stein] === undefined || s.lage[stein] === platz ? s : verschiebe(s, stein, platz));

knobelArt("wippe", {
  leer: (brett) => ({ art: "wippe", lage: [...brett.steine] }),
  istStand: (w) => Array.isArray(w.lage) && w.lage.length > 0 && w.lage.length <= 20 && w.lage.every((p) => typeof p === "number" && Number.isInteger(p) && p >= 1 && p <= 20),
  passt: (brett, s) => s.lage.length === brett.steine.length && s.lage.every((p) => p <= brett.plaetze),
  fehlt: (brett, s) => (verschobenZahl(brett, s.lage) ? null : "Verschiebe zuerst einen Stein."),
  brettText: (brett) => `Wippe mit den Plätzen 1 bis ${brett.plaetze}, Drehpunkt unter der ${brett.mittel}. Steine auf ${brett.steine.join(", ")}.`,
  standText: (_, s) => `Steine auf ${[...s.lage].sort((a, b) => a - b).join(", ")}`,
  nachbarn: (brett, l) => l.lage.flatMap((p, i) => [p - 1, p + 1].filter((q) => q >= 1 && q <= brett.plaetze).map((q) => verschiebe(l, i, q))),
  teile: (s) => s.lage,
  maengel: (brett) => (brett.steine.every((p) => p >= 1 && p <= brett.plaetze) ? [] : ["Wippe: ein Stein liegt neben dem Brett"]),
});

const wippe = (v: { brett: { art: string }; stand: Stand }): { brett: WippeBrett; lage: number[] } | null => (v.stand.art === "wippe" ? { brett: v.brett as WippeBrett, lage: v.stand.lage } : null);
/** Zahl der verschobenen Steine */
knobelMessung("wippe.verschoben", (v) => { const w = wippe(v); return w && verschobenZahl(w.brett, w.lage); });

/** Daten: zahl = genau so viele verschoben */
knobelRegel("wippe.verschoben", (v, d) => { const w = wippe(v), n = w ? verschobenZahl(w.brett, w.lage) : 0; return n === d.zahl ? null : `Du hast ${n} ${n === 1 ? "Stein" : "Steine"} verschoben, es sollen genau ${d.zahl} sein.`; });
/** Mittelwert genau über dem Drehpunkt */
knobelRegel("wippe.gerade", (v) => {
  const w = wippe(v), u = w ? uebergewicht(w.brett, w.lage) : 0;
  if (!w || u === 0) return null;
  const summe = w.lage.reduce((a, b) => a + b, 0), hundertstel = (summe * 100) / w.lage.length, rund = Math.round(hundertstel) / 100;
  return `Die Wippe kippt nach ${u > 0 ? "rechts" : "links"}. Der Mittelwert ist ${Number.isInteger(hundertstel) ? "" : "etwa "}${zeig(rund)}, gesucht ist ${w.brett.mittel}.`;
});
/** Daten: ziel = dort allein steht der höchste Turm */
knobelRegel("wippe.turm", (v, d) => {
  const w = wippe(v), h = w ? hoechste(w.lage, w.brett.plaetze) : [];
  if (h.length === 1) return h[0] === d.ziel ? null : `Der höchste Turm steht auf der ${h[0]}, gesucht ist die ${d.ziel}.`;
  return `Es gibt mehrere höchste Türme. Allein der auf der ${d.ziel} soll der höchste sein.`;
});
/** Daten: ziel */
knobelRegel("wippe.spannweite", (v, d) => { const w = wippe(v), s = w ? spannweite(w.lage) : 0; return s === d.ziel ? null : `Die Spannweite ist ${s}, gesucht ist ${d.ziel}.`; });
