// Brettart „komma“: In einer Rechnung fehlen die Kommas. Antippen einer Ziffer setzt das Komma dahinter, je Zahl höchstens eins.
import { knobelArt } from "./arten";
import { gleich, kommaText, NULL, rechneGenau, vergleiche, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface KommaBrett {
  art: "komma";
  /** Zahlen ohne Komma: ["193", "4", "599", "5218"] */
  zahlen: string[];
  /** Zeichen dazwischen, genau ein „=“: ["·", "=", "−"] */
  zeichen: string[];
}
/** vor = Ziffern vor dem Komma je Zahl; 0 = kein Komma */
export interface KommaStand { art: "komma"; vor: number[] }
declare module "./typen" {
  interface BrettArten { komma: KommaBrett }
  interface StandArten { komma: KommaStand }
}

export const mitKomma = (zahl: string, vor: number): string => (vor ? `${zahl.slice(0, vor)},${zahl.slice(vor)}` : zahl);
/** „1,93 · 4 = 59,9 − 52,18“ */
export const rechnungMitKommas = (brett: KommaBrett, vor: readonly number[]): string => brett.zahlen.map((z, i) => `${i ? `${brett.zeichen[i - 1]} ` : ""}${mitKomma(z, vor[i] ?? 0)}`).join(" ");
/** Wert beider Seiten, genau */
export const seiten = (brett: KommaBrett, vor: readonly number[]): [Bruch, Bruch] => { const [l, r] = rechnungMitKommas(brett, vor).split(" = ").map((s) => rechneGenau(s) ?? NULL); return [l, r]; };
/** Komma hinter die Ziffer setzen (stelle = Ziffern davor); steht es dort schon, geht es weg */
export const setzeKomma = (brett: KommaBrett, stand: KommaStand, zahl: number, vor: number): KommaStand => (vor < 1 || vor >= brett.zahlen[zahl].length ? stand : { art: "komma", vor: stand.vor.map((v, i) => (i === zahl ? (v === vor ? 0 : vor) : v)) });

knobelArt("komma", {
  leer: (brett) => ({ art: "komma", vor: brett.zahlen.map(() => 0) }),
  istStand: (w) => Array.isArray(w.vor) && w.vor.length <= 10 && w.vor.every((v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 10),
  passt: (brett, s) => s.vor.length === brett.zahlen.length && s.vor.every((v, i) => v < brett.zahlen[i].length),
  fehlt: (_, s) => (s.vor.some(Boolean) ? null : "Setz zuerst ein Komma."),
  brettText: (brett) => `Rechnung, aus der Kommas fehlen: ${rechnungMitKommas(brett, [])}.`,
  standText: (brett, s) => rechnungMitKommas(brett, s.vor),
  nachbarn: (brett, l) => l.vor.flatMap((v, i) => Array.from({ length: brett.zahlen[i].length }, (_, k) => k).filter((k) => k !== v).map((k) => ({ art: "komma" as const, vor: l.vor.map((q, j) => (j === i ? k : q)) }))),
  teile: (s) => s.vor.map((v, i) => `${i}:${v}`),
  verraet: (brett, l, tipp) => tipp.includes(rechnungMitKommas(brett, l.vor)),
  maengel: (brett) => (brett.zeichen.length === brett.zahlen.length - 1 && brett.zeichen.filter((z) => z === "=").length === 1 ? [] : ["Komma: Zeichen und Zahlen passen nicht zusammen."]),
});

const komma = (v: Versuch) => (v.brett.art === "komma" && v.stand.art === "komma" ? { brett: v.brett, vor: v.stand.vor } : null);
/** Zahl der gesetzten Kommas */
knobelMessung("komma.anzahl", (v) => komma(v)?.vor.filter(Boolean).length ?? null);
/** Beide Seiten haben denselben Wert */
knobelRegel("komma.gleich", (v) => {
  const k = komma(v);
  if (!k) return "Die Rechnung fehlt.";
  const [l, r] = seiten(k.brett, k.vor), minus = vergleiche(l, NULL) < 0 ? "Links" : vergleiche(r, NULL) < 0 ? "Rechts" : null;
  if (minus) return `${minus} wird mehr abgezogen, als da ist.`;
  return gleich(l, r) ? null : `Links kommt ${kommaText(l)} heraus, rechts ${kommaText(r)}. Beide Seiten sollen gleich sein.`;
});
/** genau so viele Kommas (für den Satz nach dem Lösen). Daten: anzahl */
knobelRegel("komma.genau", (v, d) => (komma(v)?.vor.filter(Boolean).length === d.anzahl ? null : "Es sind andere Kommas."));
