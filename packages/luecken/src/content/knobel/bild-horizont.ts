// Bis zum Horizont: Zahlenkarten in einer Gleichung „☐ · x + ☐ = ☐ · x + ☐“ oder „☐ · (x − ☐) = ☐ · x + ☐“. Darüber ein Zahlenstrahl mit einer Fahne
// an der Stelle der Lösung. Keine Lösung: Die Fahne liegt neben dem Strahl. Gerechnet wird mit genauen Brüchen.
import { knobelKartenBild } from "./arten";
import { bruchText, durch, minus, mal, plus, vergleiche, alsZahl, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Karte, KartenBrett, Teil } from "./typen";

declare module "./typen" {
  interface KartenBilder {
    /** Zahlenstrahl von 0 bis bis; ab = erster Platz der Gleichung, ohne: true = diese Gleichung soll keine Lösung haben */
    horizont: { ab: number; bis: number; klammer?: true; ohne?: true };
    /** Zeichen zwischen den vier Plätzen */
    horizontzeile: { klammer?: true };
  }
}
/** [z, n] = genau eine Lösung, „keine“, „jede“ (stimmt immer); null = noch nicht alle Karten gelegt */
export type Loesungsart = Bruch | "keine" | "jede" | null;
export function loeseGleichung([a, b, c, d]: readonly (Bruch | null)[], klammer = false): Loesungsart {
  if (!a || !b || !c || !d) return null;
  const rechts = klammer ? plus(d, mal(a, b)) : minus(d, b);
  return durch(rechts, minus(a, c)) ?? (rechts[0] === 0 ? "jede" : "keine");
}
export const loesungAb = (v: Versuch, ab: number, klammer = false): Loesungsart => loeseGleichung([0, 1, 2, 3].map((i) => v.genau(ab + i)), klammer);

knobelKartenBild("horizont", (b) => `Zahlenstrahl von 0 bis ${b.bis} mit einer Fahne an der Lösung${b.ab ? " der unteren Gleichung" : ""}.`);
knobelKartenBild("horizontzeile", (b) => (b.klammer ? "Gleichung: Platz · (x − Platz) = Platz · x + Platz." : "Gleichung: Platz · x + Platz = Platz · x + Platz."));
/** Lösung als Zahl; null = keine, jede oder noch offen. Daten: ab, klammer */
knobelMessung("horizont.x", (v, d) => { const x = loesungAb(v, Number(d.ab ?? 0), !!d.klammer); return Array.isArray(x) ? alsZahl(x as Bruch) : null; });
/** Die Gleichung ab diesem Platz hat keine Lösung */
knobelRegel("horizont.keine", (v, d) => {
  const x = loesungAb(v, Number(d.ab ?? 0), !!d.klammer);
  return x === "keine" ? null : x === null ? "Es fehlen noch Karten." : x === "jede" ? "Die obere Gleichung stimmt für jede Zahl. Sie soll keine Lösung haben." : `Die obere Gleichung hat die Lösung x = ${bruchText(x as Bruch)}. Sie soll keine Lösung haben.`;
});
/** Die Gleichung hat genau eine Lösung. Daten: ab, klammer, unten */
knobelRegel("horizont.eine", (v, d) => {
  const x = loesungAb(v, Number(d.ab ?? 0), !!d.klammer), wer = d.unten ? "Die untere Gleichung" : "Diese Gleichung";
  return x === null ? "Es fehlen noch Karten." : x === "keine" ? `${wer} hat keine Lösung. Gesucht ist eine, die weit rechts liegt.` : x === "jede" ? `${wer} stimmt für jede Zahl. Gesucht ist eine Lösung weit rechts.` : null;
});
/** … und sie liegt so weit rechts wie möglich. Daten: ab, klammer, unten, ziel; mit weiter: true angeben */
knobelRegel("horizont.weit", (v, d) => {
  const x = loesungAb(v, Number(d.ab ?? 0), !!d.klammer);
  return Array.isArray(x) && vergleiche(x as Bruch, [Number(d.ziel), 1]) < 0 ? `Die Lösung${d.unten ? " unten" : ""} ist x = ${bruchText(x as Bruch)}. Es geht noch weiter nach rechts.` : null;
});

/** Orte der vier Plätze einer Zeile */
export const HORIZONT_ORTE = (klammer?: boolean): number[] => (klammer ? [0, 2.5, 4.24, 6.46] : [0, 2.4, 3.98, 6.38]);
/** Eine Gleichung (vier Plätze) oder zwei untereinander: Dann soll die obere keine Lösung haben */
export function horizontBrett(karten: readonly Karte[], { bis, klammer, zwei }: { bis: number; klammer?: true; zwei?: true }): KartenBrett {
  const orte = HORIZONT_ORTE(klammer), breite = orte[3] + 1, bild = zwei ? 1.5 : 2.6, zeile = bild + 1.1 + (zwei ? 0.18 : 0);
  return {
    art: "karten", breite, hoehe: zwei ? 2 * zeile - 0.28 : zeile - 0.1, karten: [...karten], ...(zwei ? { fehlt: "Alle acht Karten sollen liegen." } : { fehlt: "Vier Karten sollen liegen." }),
    teile: (zwei ? [0, 1] : [0]).flatMap((k): Teil[] => [
      { k: "bild", x: 0, y: k * zeile, b: breite, h: bild, bild: { art: "horizont", ab: 4 * k, bis, ...(klammer ? { klammer } : {}), ...(zwei && !k ? { ohne: true } : {}) } },
      { k: "bild", x: 0, y: k * zeile + bild, b: breite, h: 1, bild: { art: "horizontzeile", ...(klammer ? { klammer } : {}) } },
      ...orte.map((x, i): Teil => ({ k: "platz", x, y: k * zeile + bild, name: `${i + 1}${zwei ? (k ? " unten" : " oben") : ""}` })),
    ]),
  };
}
