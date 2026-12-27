// Form „dose“ des Zahlenbretts: ein Feld, die Zahl der Kekse in der Dose. Jedes Kind gibt erst dem Hund seine Kekse, dann nimmt es einen Bruchteil
// vom Rest. Ob es aufgeht, zeigt der Ablauf nach „Prüfen“.
import { knobelForm } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand } from "./typen";

export interface DoseAngabe { /** so viele Kekse bekommt der Hund von jedem Kind */ hund: number; /** das k-te Kind nimmt den so vielten Teil vom Rest */ teile: number[]; /** am Morgen wird der Rest durch so viele geteilt */ morgen?: number }
declare module "./typen" {
  interface ZahlenFormen { dose: true }
  interface ZahlenBrett { dose?: DoseAngabe }
}

const TEIL: Record<number, string> = { 2: "die Hälfte", 3: "ein Drittel", 4: "ein Viertel", 5: "ein Fünftel" };
export const teilName = (t: number): string => TEIL[t] ?? `1/${t}`;
const gross = (text: string) => text[0].toUpperCase() + text.slice(1);

export interface KeksKette {
  /** Bestand am Anfang und nach jedem halben Schritt: Anfang, nach dem Hund, nach dem 1. Kind, nach dem Hund … */
  staende: number[];
  /** hier geht es nicht weiter: Kind (ab 0; Zahl der Kinder = am Morgen) und warum */
  grund: { kind: number; art: "teil" | "leer" | "morgen"; menge: number } | null;
}
export function keksKette(anfang: number, { hund, teile, morgen }: DoseAngabe): KeksKette {
  const staende = [anfang];
  let n = anfang;
  for (let kind = 0; kind < teile.length; kind++) {
    n -= hund;
    if (n <= 0) return { staende: [...staende, Math.max(0, n)], grund: { kind, art: "leer", menge: Math.max(0, n) } };
    staende.push(n);
    if (n % teile[kind]) return { staende, grund: { kind, art: "teil", menge: n } };
    n -= n / teile[kind];
    staende.push(n);
  }
  return { staende, grund: morgen && n % morgen ? { kind: teile.length, art: "morgen", menge: n } : null };
}
const vonStand = (stand: Stand): number => (stand.art === "zahlen" ? Number(stand.texte[0]) || 0 : 0);

knobelForm("zahlen", "dose", {
  brettText: (brett) => `Keksdose. ${brett.dose!.teile.map((t, i) => `${i + 1}. Kind: ${brett.dose!.hund} an den Hund, dann ${teilName(t)} vom Rest`).join(". ")}${brett.dose!.morgen ? `. Am Morgen wird der Rest durch ${brett.dose!.morgen} geteilt` : ""}.`,
  standText: (_, s) => `${s.texte[0] || "?"} Kekse`,
  maengel: (brett) => (brett.dose && brett.felder.length === 1 ? [] : ["Dose: genau ein Feld"]),
});

/** Kein Keks zerbricht, die Dose wird nie leer */
knobelRegel("dose.gehtAuf", (v) => {
  if (v.brett.art !== "zahlen" || !v.brett.dose) return null;
  const { grund } = keksKette(vonStand(v.stand), v.brett.dose), wo = grund ? `${grund.kind + 1}. Kind` : "";
  if (!grund) return null;
  if (grund.art === "leer") return `Beim ${wo} ist die Dose leer. Am Ende soll noch etwas übrig sein.`;
  if (grund.art === "morgen") return `Am Morgen ${grund.menge === 1 ? "ist noch 1 Keks" : `sind noch ${grund.menge} Kekse`} da. Durch ${v.brett.dose.morgen} geht das nicht auf.`;
  return `Beim ${wo} ${grund.menge === 1 ? "ist 1 Keks" : `sind ${grund.menge} Kekse`} übrig. ${gross(teilName(v.brett.dose.teile[grund.kind]))} davon geht nicht auf.`;
});
/** Bereich, erst nach dem Film geprüft. Daten: von, bis */
knobelRegel("dose.bereich", (v, d) => { const n = vonStand(v.stand); return n >= Number(d.von) && n <= Number(d.bis) ? null : `${n} geht auf, liegt aber nicht zwischen ${d.von} und ${d.bis}.`; });
/** Zeile für den Zettel: „47: geht auf“, „23: bis zum 2. Kind“ */
knobelMessung("dose.zeile", (v) => {
  if (v.brett.art !== "zahlen" || !v.brett.dose || !vonStand(v.stand)) return null;
  const n = vonStand(v.stand), { grund } = keksKette(n, v.brett.dose);
  return `${n}: ${!grund ? "geht auf" : grund.art === "morgen" ? "bis zum Morgen" : `bis zum ${grund.kind + 1}. Kind`}`;
});
/** eingetippte Zahl, für „bestes“ */
knobelMessung("dose.anfang", (v) => vonStand(v.stand) || null);
