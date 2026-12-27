// Form „zug“ des Zahlenbretts: Ein Zug fährt auf einem Rundkurs von 1 m, jede Fahrt ist √k m lang. Gesucht ist eine Zahl von Fahrten, nach der er fast
// genau am Bahnhof (ziel 0) oder an der Brücke hält. Gefahren wird erst nach „Prüfen“, die alten Haltestellen bleiben als Marken stehen.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface ZugAngabe { /** jede Fahrt √k Meter */ k: number; /** Brücke in cm hinter dem Bahnhof, 0 = Ziel ist der Bahnhof */ ziel: number; /** erlaubte Abweichung in cm */ erlaubt: number }
declare module "./typen" {
  interface ZahlenFormen { zug: true }
  interface ZahlenBrett { zug?: ZugAngabe }
}

/** Halt nach n Fahrten: cm hinter dem Bahnhof, 0 bis 100 */
export const halt = (k: number, n: number): number => (n * 100 * Math.sqrt(k)) % 100;
/** Abweichung vom Ziel in cm, kürzerer Weg: + zu weit, − zu kurz */
export function abweichung(k: number, n: number, ziel = 0): number { const x = (((n * 100 * Math.sqrt(k) - ziel) % 100) + 100) % 100; return x > 50 ? x - 100 : x; }
/** „1,22“ */
export const cm = (x: number): string => Math.abs(x).toFixed(2).replace(".", ",");
export const fahrtenVon = (stand: Stand): number | null => (stand.art === "zahlen" ? feldZahl(stand.texte[0]) : null);
export const fahrten = (n: number): string => `${n} ${n === 1 ? "Fahrt" : "Fahrten"}`;
/** „Nach 7 Fahrten fehlen noch 10,05 cm bis zum Bahnhof.“ */
export function haltSatz(zug: ZugAngabe, n: number): string {
  const d = abweichung(zug.k, n, zug.ziel);
  return d < 0 ? `Nach ${fahrten(n)} fehlen noch ${cm(d)} cm bis ${zug.ziel ? "zur Brücke" : "zum Bahnhof"}.` : `Nach ${fahrten(n)} ist der Zug ${cm(d)} cm ${zug.ziel ? "hinter der Brücke" : "zu weit"}.`;
}
const zugVon = (v: { brett: unknown }) => (v.brett as ZahlenBrett).zug!;

knobelForm("zahlen", "zug", {
  brettText: (brett) => { const z = brett.zug!; return `Zug auf einem Rundkurs von 1 m, Start am Bahnhof, jede Fahrt √${z.k} m.${z.ziel ? ` Die Brücke liegt ${z.ziel} cm hinter dem Bahnhof.` : ""} Gesucht: Zahl der Fahrten (${brett.felder[0].von} bis ${brett.felder[0].bis}), nach der er höchstens ${String(z.erlaubt).replace(".", ",")} cm neben ${z.ziel ? "der Brücke" : "dem Bahnhof"} hält.`; },
  standText: (_, s) => { const n = fahrtenVon(s); return n ? fahrten(n) : "noch keine Zahl"; },
  maengel: (brett) => (brett.zug && brett.felder.length === 1 && brett.felder[0].von === 1 && !Number.isInteger(Math.sqrt(brett.zug.k)) ? [] : ["Zug: ein Feld ab 1, k keine Quadratzahl"]),
});
/** Zeile für den Zettel: „7 | 10,05 zu kurz“, mit Brücke der Ort: „19 | 54,03“, alles in cm */
knobelMessung("zug.zeile", (v) => { const z = zugVon(v), n = fahrtenVon(v.stand)!, d = abweichung(z.k, n); return `${n} | ${z.ziel ? cm(halt(z.k, n)) : `${cm(d)} zu ${d < 0 ? "kurz" : "weit"}`}`; });
knobelMessung("zug.fahrten", (v) => fahrtenVon(v.stand)!);
knobelMessung("zug.runden", (v) => Math.round(fahrtenVon(v.stand)! * Math.sqrt(zugVon(v).k)));
/** Der Zug hält nah genug am Ziel (mit weiter: true, jeder Halt daneben ist Baumaterial) */
knobelRegel("zug.haelt", (v) => { const z = zugVon(v), n = fahrtenVon(v.stand)!; return Math.abs(abweichung(z.k, n, z.ziel)) <= z.erlaubt ? null : haltSatz(z, n); });
