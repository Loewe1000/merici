// Form „brote“ des Zahlenbretts: je Feld eine Sorte Stücke (Hälften, Drittel …), der Wert ist die Zahl der Brote, die so geschnitten werden.
// Alle Brote zusammen sind der Vorrat. Gerecht verteilt wird erst nach „Prüfen“.
import { knobelForm } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface BroteAngabe { kinder: number; /** in so viele Stücke wird ein Brot der Sorte geschnitten; 1 = ganz */ sorten: number[] }
declare module "./typen" {
  interface ZahlenFormen { brote: true }
  interface ZahlenBrett { brote?: BroteAngabe }
}

const NAMEN: Record<number, string> = { 1: "ganze Brote", 2: "Hälften", 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 8: "Achtel", 9: "Neuntel", 10: "Zehntel", 12: "Zwölftel", 15: "Fünfzehntel", 16: "Sechzehntel", 18: "Achtzehntel", 20: "Zwanzigstel", 24: "Vierundzwanzigstel", 30: "Dreißigstel" };
/** „8 Drittel“, „1 Hälfte“, „2 ganze Brote“ */
export const stuecke = (n: number, anzahl: number): string => `${anzahl} ${anzahl === 1 && n === 2 ? "Hälfte" : anzahl === 1 && n === 1 ? "ganzes Brot" : NAMEN[n]}`;
export const sortenName = (n: number): string => NAMEN[n];

export interface Verteilt { n: number; brote: number; stuecke: number; jeKind: number; rest: number }
/** jede Sorte auf die Kinder verteilt: Stücke je Kind und was übrig bleibt */
export function verteile(brett: ZahlenBrett, stand: Stand): Verteilt[] {
  const { kinder, sorten } = brett.brote!, texte = stand.art === "zahlen" ? stand.texte : [];
  return sorten.map((n, i) => { const brote = Number(texte[i]) || 0, s = n * brote; return { n, brote, stuecke: s, jeKind: Math.floor(s / kinder), rest: s % kinder }; });
}
const von = (v: { brett: { art: string }; stand: Stand }) => (v.brett.art === "zahlen" && (v.brett as ZahlenBrett).brote ? verteile(v.brett as ZahlenBrett, v.stand) : []);
/** kleinstes Stück als Zahl der Teile; null = noch nichts geschnitten */
const kleinstes = (alle: readonly Verteilt[]) => Math.max(0, ...alle.filter((s) => s.brote).map((s) => s.n)) || null;
const verschieden = (alle: readonly Verteilt[]) => alle.every((s) => s.rest === 0 && s.jeKind <= 1);

knobelForm("zahlen", "brote", {
  brettText: (brett) => `${brett.vorrat?.summe} Brote für ${brett.brote!.kinder} Kinder. Je Sorte einstellen, wie viele Brote so geschnitten werden: ${brett.brote!.sorten.map(sortenName).join(", ")}.`,
  standText: (brett, s) => verteile(brett, s).filter((x) => x.brote).map((x) => (x.n === 1 ? `${x.brote} ganz` : `${x.brote} in ${sortenName(x.n)}`)).join(", ") || "nichts geschnitten",
  maengel: (brett) => (brett.brote && brett.brote.sorten.length === brett.felder.length && brett.brote.sorten.every((n) => NAMEN[n]) ? [] : ["Brote: je Feld eine Sorte mit Namen"]),
});

/** Teile des kleinsten Stücks (12 für 1/12), für „bestes“ mit richtung klein */
knobelMessung("brote.kleinstes", (v) => kleinstes(von(v)));
/** Zeile für den Zettel: „1/2 + 1/4 + 1/6“, nur wenn lauter verschiedene Stücke gerecht verteilt sind */
knobelMessung("brote.zeile", (v) => { const alle = von(v); return verschieden(alle) ? alle.filter((s) => s.brote).sort((a, b) => a.n - b.n).map((s) => (s.n === 1 ? "1" : `1/${s.n}`)).join(" + ") : null; });

/** Die Stücke jeder Sorte lassen sich gerecht verteilen */
knobelRegel("brote.gehtAuf", (v) => {
  const s = von(v).find((x) => x.rest);
  return s ? `${stuecke(s.n, s.stuecke)} lassen sich nicht gerecht auf ${(v.brett as ZahlenBrett).brote!.kinder} Kinder verteilen.` : null;
});
/** Daten: zahl = so viele Stücke für jedes Kind, hoechstens: true = auch weniger */
knobelRegel("brote.stuecke", (v, d) => {
  const ist = von(v).reduce((a, s) => a + s.jeKind, 0), soll = Number(d.zahl);
  return (d.hoechstens ? ist <= soll : ist === soll) ? null : `Jedes Kind bekommt ${ist === 1 ? "ein Stück" : `${ist} Stücke`}, gesucht sind ${d.hoechstens ? "höchstens " : ""}${soll}.`;
});
/** Kein Kind bekommt zwei gleich große Stücke. Daten: drei: true = Satz für drei Stücke */
knobelRegel("brote.verschieden", (v, d) => {
  const s = von(v).find((x) => x.jeKind > 1);
  return s ? `Jedes Kind bekommt ${stuecke(s.n, s.jeKind)}. ${d.drei ? "Alle drei" : "Alle"} Stücke sollen verschieden groß sein.` : null;
});
