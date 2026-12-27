// Form „gaeste“ des Zahlenbretts: Eintrittskarten erfinden. Zwölf Gäste, der n-te kommt n-mal im Monat, jeder nimmt die billigste Karte. Je Karte zwei
// Felder: Beitrag und Preis je Besuch, ganze Euro. Wer welche Karte nimmt, steht erst nach „Prüfen“ da.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export type Kartenfarbe = "rot" | "gelb" | "lila" | "blau";
export interface GaesteAngabe {
  /** Karten in der Reihenfolge der Felder */
  karten: Kartenfarbe[];
  /** Ring je Gast: Nummer der Karte oder null */
  ringe?: (number | null)[];
  /** Einnahme mit der gelben Karte, bei gleichem Preis bleibt ein Gast bei den anderen */
  ziel?: number;
}
declare module "./typen" {
  interface ZahlenFormen { gaeste: true }
  interface ZahlenBrett { gaeste?: GaesteAngabe }
}

export const GAESTE = 12;
export const KARTENNAME: Record<Kartenfarbe, string> = { rot: "Rot", gelb: "Gelb", lila: "Lila", blau: "Blau" };
const RINGWORT: Record<Kartenfarbe, string> = { rot: "roten", gelb: "gelben", lila: "lila", blau: "blauen" };
export type Tarif = readonly [beitrag: number | null, preis: number | null];
export const tarife = (stand: Stand): Tarif[] => { const w = stand.art === "zahlen" ? stand.texte.map(feldZahl) : []; return Array.from({ length: w.length / 2 }, (_, i) => [w[2 * i], w[2 * i + 1]]); };
export const kosten = ([beitrag, preis]: Tarif, besuche: number): number => beitrag! + preis! * besuche;
/** Karten, die für diesen Gast am billigsten sind (mehrere = gleich teuer) */
export function billigste(alle: readonly Tarif[], besuche: number): number[] { const k = alle.map((t) => kosten(t, besuche)), min = Math.min(...k); return k.flatMap((x, i) => (x === min ? [i] : [])); }
/** Nummer der Karte je Gast, null = Gleichstand. Mit ziel bleibt er dann bei der ersten fremden Karte. */
export function wahlen(brett: ZahlenBrett, stand: Stand): (number | null)[] {
  const g = brett.gaeste!, alle = tarife(stand), gelb = g.karten.indexOf("gelb");
  return Array.from({ length: GAESTE }, (_, i) => { const b = billigste(alle, i + 1); return b.length === 1 ? b[0] : g.ziel === undefined ? null : b.find((k) => k !== gelb)!; });
}
export function einnahme(brett: ZahlenBrett, stand: Stand): number { const gelb = brett.gaeste!.karten.indexOf("gelb"), karte = tarife(stand)[gelb]; return wahlen(brett, stand).reduce<number>((a, w, i) => a + (w === gelb ? kosten(karte, i + 1) : 0), 0); }

knobelForm("zahlen", "gaeste", {
  brettText: (brett) => { const g = brett.gaeste!; return `Eintrittskarten mit Beitrag und Preis je Besuch in ganzen Euro: ${g.karten.map((k, i) => `${KARTENNAME[k]} ${brett.felder[2 * i].fest !== undefined ? `${brett.felder[2 * i].fest} € und ${brett.felder[2 * i + 1].fest} € je Besuch` : "gesucht"}`).join("; ")}. Zwölf Gäste, der erste kommt 1-mal, der zwölfte 12-mal.${g.ringe ? ` Ringe: ${g.ringe.map((r, i) => `${i + 1} ${r === null ? "ohne" : KARTENNAME[g.karten[r]]}`).join(", ")}.` : ""}${g.ziel ? ` Einnahme mit Gelb mindestens ${g.ziel} €.` : ""}`; },
  standText: (brett, s) => tarife(s).flatMap(([b, p], i) => (brett.felder[2 * i].fest !== undefined ? [] : [`${KARTENNAME[brett.gaeste!.karten[i]]} ${b ?? "?"} € und ${p ?? "?"} € je Besuch`])).join("; "),
  maengel: (brett) => (brett.gaeste && brett.felder.length === 2 * brett.gaeste.karten.length && (!brett.gaeste.ringe || brett.gaeste.ringe.length === GAESTE) && (!!brett.gaeste.ringe !== (brett.gaeste.ziel !== undefined)) ? [] : ["Gäste: je Karte zwei Felder, dazu zwölf Ringe oder ein Ziel"]),
});

/** Jeder Gast nimmt die Karte seines Rings, ein Gast ohne Ring nie eine erfundene (Gleichstand ist dort erlaubt); stellen = [[Gast]] */
knobelRegel("gaeste.ringe", (v) => {
  const brett = v.brett as ZahlenBrett, g = brett.gaeste!, alle = tarife(v.stand), w = wahlen(brett, v.stand), eigene = (k: number) => brett.felder[2 * k].fest === undefined;
  for (let i = 0; i < GAESTE; i++) {
    const soll = g.ringe![i], b = billigste(alle, i + 1), name = (k: number) => KARTENNAME[g.karten[k]];
    if (soll === null ? b.length > 1 || !eigene(b[0]) : w[i] === soll) continue;
    if (b.length > 1 && soll !== null) return { text: `Für Gast ${i + 1} kosten ${b.slice(0, 2).map(name).join(" und ")} gleich viel. Er soll ${name(soll)} nehmen.`, stellen: [[i]] };
    return { text: soll === null ? `Gast ${i + 1} nimmt ${name(b[0])}. Er hat keinen ${RINGWORT[g.karten[b[0]]]} Ring.` : `Gast ${i + 1} nimmt ${name(b[0])}. Er soll ${name(soll)} nehmen.`, stellen: [[i]] };
  }
  return null;
});
/** genug eingenommen */
knobelRegel("gaeste.einnahme", (v) => { const brett = v.brett as ZahlenBrett, ziel = brett.gaeste!.ziel!, e = einnahme(brett, v.stand), gelb = brett.gaeste!.karten.indexOf("gelb"); return e >= ziel ? null : !wahlen(brett, v.stand).includes(gelb) ? "Kein Gast nimmt deine Karte." : `Du nimmst ${e} € ein. Gesucht sind mindestens ${ziel} €.`; });
knobelMessung("gaeste.einnahme", (v) => einnahme(v.brett as ZahlenBrett, v.stand));
/** Zeile für den Zettel: „8 € und 4 € → 371 €“ */
knobelMessung("gaeste.zeile", (v) => { const brett = v.brett as ZahlenBrett, [b, p] = tarife(v.stand)[brett.gaeste!.karten.indexOf("gelb")]; return `${b} € und ${p} € → ${einnahme(brett, v.stand)} €`; });
