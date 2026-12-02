// Rechnen für die Messgeräte (t: "skala"): Striche einer Skala, Ablesegenauigkeit, Form der Oszilloskop-Kurve, Nonius.
// Reine Funktionen ohne Darstellung, damit der Selbsttest sie prüft und Generator (skala.ts) und Ansicht (ui/content/skala.tsx) dasselbe meinen.
import type { SkalaGeraet } from "../types";

const clean = (v: number) => Number(v.toPrecision(12));

/** Zahl in deutscher Schreibweise mit Minuszeichen */
export const deZahl = (v: number) => String(clean(v)).replace(".", ",").replace("-", "−");

export interface Strich { i: number; wert: number; art: "klein" | "mittel" | "gross" }

/** Striche von min bis max im Abstand teil: groß = Zahl steht daran (jeder zahlenJe-te), mittel = die Mitte dazwischen (bei geradem zahlenJe) */
export function striche(min: number, max: number, teil: number, zahlenJe: number): Strich[] {
  const n = Math.round((max - min) / teil);
  const out: Strich[] = [];
  for (let i = 0; i <= n; i++) out.push({ i, wert: clean(min + i * teil), art: i % zahlenJe === 0 ? "gross" : zahlenJe % 2 === 0 && i % (zahlenJe / 2) === 0 ? "mittel" : "klein" });
  return out;
}

/** Wert eines kleinen Skalenteils, wie es das Kind bestimmen soll (beim Zeigerinstrument des eingestellten Bereichs) */
export function skalenteil(g: SkalaGeraet): number {
  switch (g.art) {
    case "zeiger": { const b = g.bereiche[g.bereich]; return clean(b.max / b.teile); }
    case "thermometer": case "messzylinder": case "kraftmesser": return g.teil;
    case "lineal": return 0.1;
    case "messschieber": return 0.1;
    case "oszilloskop": return 0.2;
  }
}

/** Messwert, den das Gerät anzeigt (Länge beim Lineal: bis − von) */
export function messwert(g: SkalaGeraet): number {
  switch (g.art) {
    case "lineal": return clean(g.bis - g.von);
    case "oszilloskop": return g.kurve.amplitude * g.spannung;
    default: return g.wert;
  }
}

/** Periodendauer in s aus Kästchen und Zeitbasis */
export const periodendauer = (g: Extract<SkalaGeraet, { art: "oszilloskop" }>) => clean(g.kurve.periode * g.zeit);

/** Kurve des Oszilloskops in Einheiten von Kästchen: y(x) mit x in Kästchen von der Bildmitte links (0 bis 10), y nach oben */
export function oszillogramm(k: Extract<SkalaGeraet, { art: "oszilloskop" }>["kurve"], x: number): number {
  const u = (((x - (k.phase ?? 0)) / k.periode) % 1 + 1) % 1;
  switch (k.form) {
    case "sinus": return k.amplitude * Math.sin(2 * Math.PI * u);
    case "dreieck": return k.amplitude * (u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4);
    case "rechteck": return u < 0.5 ? k.amplitude : -k.amplitude;
  }
}

/** Nonius mit 10 Teilen (Ablesung 0,1 mm): Teilstrich der Hauptskala vor der Null in mm und der Strich des Nonius, der mit einem Hauptstrich fluchtet */
export function noniusLesen(wert: number): { ganz: number; strich: number } {
  const zehntel = Math.round(wert * 10);
  return { ganz: Math.floor(zehntel / 10), strich: zehntel % 10 };
}
