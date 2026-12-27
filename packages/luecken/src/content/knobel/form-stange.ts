// Form „stange“ des Zahlenbretts: je Feld ein Vogel auf einer Stange von 0 bis 1. In Runde k sitzen die ersten k Vögel, in jedem der k gleich
// langen Teile soll genau einer sein. Gerechnet wird mit ganzen Zahlen (Zehntel bzw. Hundertstel).
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { bruch, bruchText } from "./bruch";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

declare module "./typen" { interface ZahlenFormen { stange: true } }

export interface RundenFehler { runde: number; /** Teil der Stange (ab 0) mit keinem oder mehreren Vögeln */ teil?: number; zahl?: number; /** Vogel (ab 1) auf einer Grenze */ vogel?: number; text: string }
export const stangenSchritte = (brett: ZahlenBrett): number => 10 ** (brett.felder[0]?.komma ?? 2);
/** Plätze als ganze Zahlen; null = der Vogel sitzt noch nicht */
export const vogelPlaetze = (brett: ZahlenBrett, stand: Stand): (number | null)[] => { const n = stangenSchritte(brett); return stand.art === "zahlen" ? stand.texte.map((t) => { const z = feldZahl(t); return z === null ? null : Math.round(z * n); }) : []; };
export const grenze = (i: number, k: number): string => bruchText(bruch(i, k));

/** Stimmt diese Runde? Sonst der erste Fehler: erst Vögel auf einer Grenze, dann Teile ohne oder mit mehreren Vögeln */
export function pruefeRunde(plaetze: readonly number[], runde: number, schritte: number): RundenFehler | null {
  const da = plaetze.slice(0, runde), auf = da.findIndex((p) => (p * runde) % schritte === 0);
  if (auf >= 0) return { runde, vogel: auf + 1, text: `Der ${auf + 1}. Vogel sitzt in Runde ${runde} genau auf der Grenze ${grenze((da[auf] * runde) / schritte, runde)}.` };
  for (let teil = 0; teil < runde; teil++) {
    const zahl = da.filter((p) => Math.floor((p * runde) / schritte) === teil).length;
    if (zahl !== 1) return { runde, teil, zahl, text: `Runde ${runde}: Zwischen ${grenze(teil, runde)} und ${grenze(teil + 1, runde)} ${zahl ? `sitzen ${zahl} Vögel, es soll einer sein.` : "sitzt kein Vogel."}` };
  }
  return null;
}
export function ersterFehler(plaetze: readonly number[], schritte: number): RundenFehler | null {
  for (let k = 2; k <= plaetze.length; k++) { const f = pruefeRunde(plaetze, k, schritte); if (f) return f; }
  return null;
}

knobelForm("zahlen", "stange", {
  brettText: (brett) => `Stange von 0 bis 1. ${brett.felder.length} Vögel landen nacheinander auf ${stangenSchritte(brett) === 10 ? "Zehnteln" : "Hundertsteln"}. Fest: ${brett.felder.flatMap((f, i) => (f.fest ? [`${i + 1}. Vogel bei ${f.fest}`] : [])).join(", ") || "keiner"}.`,
  standText: (_, s) => s.texte.map((t, i) => `${i + 1}. Vogel ${t || "?"}`).join(", "),
  fehlt: (_, s) => { const leer = s.texte.filter((t) => feldZahl(t) === null).length; return leer ? (leer === 1 ? "Ein Vogel sitzt noch nicht." : `${leer} Vögel sitzen noch nicht.`) : undefined; },
  maengel: (brett) => (brett.felder.every((f) => f.vorn && f.komma === brett.felder[0].komma) ? [] : ["Stange: alle Felder mit fester 0 vor dem Komma und gleich vielen Stellen"]),
});

/** In jeder Runde sitzt in jedem Teil genau einer, keiner auf einer Grenze */
knobelRegel("stange.runden", (v) => {
  if (v.brett.art !== "zahlen") return null;
  const plaetze = vogelPlaetze(v.brett, v.stand);
  return plaetze.some((p) => p === null) ? "Ein Vogel sitzt noch nicht." : ersterFehler(plaetze as number[], stangenSchritte(v.brett))?.text ?? null;
});
