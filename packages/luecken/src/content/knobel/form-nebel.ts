// Form „nebel“ des Zahlenbretts: Zu sechs Zeiten (Minute 0, 10, … 50) kommen Nebelstöße auf die Bühne, dazwischen verschwindet ein fester Anteil.
// Direkt nach jedem Stoß darf der Nebel nicht zu dicht sein, vor jedem nächsten Zeitpunkt und in Minute 60 nicht zu dünn. Gerechnet wird ungerundet.
import { knobelForm } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface NebelAngabe {
  /** was nach 10 Minuten übrig ist; "wurzel" = √0,5 (halb in 20 Minuten) */ bleibt: number | "wurzel";
  /** Stärke je Stoß */ stoss: number; min: number; max: number;
  /** feste Zahl von Stößen */ gesamt?: number;
}
declare module "./typen" {
  interface ZahlenFormen { nebel: true }
  interface ZahlenBrett { nebel?: NebelAngabe }
}

export const faktor = (n: NebelAngabe): number => (n.bleibt === "wurzel" ? Math.SQRT1_2 : n.bleibt);
export interface Zacke { minute: number; vor: number; nach: number }
/** Stärke vor und nach jedem Stoß, zuletzt Minute 60 */
export function verlaufVon(n: NebelAngabe, stoesse: readonly number[]): Zacke[] {
  const q = faktor(n), out: Zacke[] = [];
  let ist = 0;
  stoesse.forEach((s, i) => { const vor = ist, nach = vor + s * n.stoss; out.push({ minute: i * 10, vor, nach }); ist = nach * q; });
  out.push({ minute: stoesse.length * 10, vor: ist, nach: ist });
  return out;
}
const KLEIN = 1e-9;
/** erste Stelle, an der der Nebel zu dünn oder zu dicht ist */
export function verstoss(n: NebelAngabe, stoesse: readonly number[]): { i: number; art: "duenn" | "dicht"; wert: number } | null {
  for (const [i, z] of verlaufVon(n, stoesse).entries()) {
    if (i > 0 && z.vor < n.min - KLEIN) return { i, art: "duenn", wert: z.vor };
    if (z.nach > n.max + KLEIN) return { i, art: "dicht", wert: z.nach };
  }
  return null;
}
export const stoesseVon = (stand: Stand): number[] => (stand.art === "zahlen" ? stand.texte.map((t) => Number(t) || 0) : []);
/** gerundet, aber nie so, dass es aussieht, als wäre die Grenze eingehalten */
const wertText = (x: number, grenze: number): string => { for (const s of [0, 1, 2]) { const t = x.toFixed(s); if (Number(t) !== grenze || s === 2) return t.replace(".", ","); } return ""; };
const angabe = (v: { brett: unknown }) => (v.brett as ZahlenBrett).nebel!, summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

knobelForm("zahlen", "nebel", {
  fehlt: (_, s) => (summe(stoesseVon(s)) ? null : "Verteil zuerst Nebelstöße."),
  brettText: (brett) => { const n = brett.nebel!; return `Nebelmaschine: Stöße in Minute 0, 10, 20, 30, 40, 50 (je 0 bis ${Math.max(...brett.felder.map((f) => f.bis ?? 0))}), ein Stoß bringt ${n.stoss}. ${n.bleibt === "wurzel" ? "Halb in 20 Minuten" : `Nach 10 Minuten sind noch ${Math.round(n.bleibt * 100)} % da`}. Erlaubt: ${n.min} bis ${n.max}, eine Stunde lang.${brett.felder.some((f) => f.fest !== undefined) ? ` Pause in Minute ${brett.felder.flatMap((f, i) => (f.fest !== undefined ? [i * 10] : [])).join(" und ")}.` : ""}${n.gesamt ? ` Genau ${n.gesamt} Stöße.` : ""}`; },
  standText: (_, s) => `Stöße ${stoesseVon(s).join(", ")}`,
  maengel: (brett) => (brett.nebel && brett.felder.length === 6 && brett.felder.every((f) => f.stell === "stufen") ? [] : ["Nebel: sechs Felder mit Stufen"]),
});
knobelMessung("nebel.gesamt", (v) => summe(stoesseVon(v.stand)));
knobelRegel("nebel.gesamt", (v) => { const ist = summe(stoesseVon(v.stand)), soll = angabe(v).gesamt!; return ist === soll ? null : `${ist === 1 ? "Es ist 1 Stoß" : `Es sind ${ist} Stöße`} verteilt, es sollen ${soll} sein.`; });
/** Der Nebel bleibt eine Stunde lang im erlaubten Bereich */
knobelRegel("nebel.band", (v) => {
  const n = angabe(v), f = verstoss(n, stoesseVon(v.stand));
  if (!f) return null;
  const min = f.i * 10, text = f.art === "dicht" ? `In Minute ${min} steigt die Nebelstärke auf ${wertText(f.wert, n.max)}. Es sollen höchstens ${n.max} sein.` : `${min === 60 ? "In" : "Kurz vor"} Minute ${min} ist die Nebelstärke nur ${wertText(f.wert, n.min)}. Es sollen mindestens ${n.min} sein.`;
  return f.i < 6 ? { text, stellen: [[f.i]] } : text;
});
