// Digitaluhr aus Balkenziffern, darunter ihr Bild im Spiegel und auf dem Kopf (halbe Drehung). Vier Zahlenfelder mit je einer Ziffer.
import { knobelForm } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { ZahlenBrett } from "./typen";

export type UhrBild = "spiegel" | "kopf";
declare module "./typen" { interface ZahlenFormen { digitaluhr: true } interface ZahlenBrett { /** nur form „digitaluhr“: Bilder unter der Uhr, von links nach rechts */ uhrBilder?: ("spiegel" | "kopf")[] } }

export const uhrBrett = (bilder: UhrBild[]): ZahlenBrett => ({ art: "zahlen", form: "digitaluhr", uhrBilder: bilder, felder: ["a", "b", "c", "d"].map((name, i) => ({ name, titel: `${i + 1}. Ziffer`, stellen: 1, genau: true as const })) });

const SPIEGEL: Record<string, string> = { 0: "0", 1: "1", 2: "5", 5: "2", 8: "8" }, KOPF: Record<string, string> = { 0: "0", 1: "1", 2: "2", 5: "5", 6: "9", 8: "8", 9: "6" };
/** Minuten seit Mitternacht; null = keine Uhrzeit */
export const minutenVon = (ziffern: readonly string[]): number | null => { const h = Number(ziffern[0] + ziffern[1]), m = Number(ziffern[2] + ziffern[3]); return ziffern.length === 4 && ziffern.every((z) => /^\d$/.test(z)) && h < 24 && m < 60 ? 60 * h + m : null; };
/** die vier Ziffern im Bild, von links nach rechts gelesen; null = eine davon ist keine Ziffer mehr */
export function uhrImBild(ziffern: readonly string[], bild: UhrBild): string[] | null {
  const neu = [...ziffern].reverse().map((z) => (bild === "spiegel" ? SPIEGEL : KOPF)[z]);
  return neu.every((z) => z !== undefined) ? neu : null;
}
export const alsUhr = (ziffern: readonly string[]): string => `${ziffern[0]}${ziffern[1]}:${ziffern[2]}${ziffern[3]}`;
export const dauerText = (minuten: number): string => {
  const h = Math.floor(minuten / 60), m = minuten % 60, teile = [...(h ? [h === 1 ? "1 Stunde" : `${h} Stunden`] : []), ...(m ? [m === 1 ? "1 Minute" : `${m} Minuten`] : [])];
  return teile.join(" und ");
};
const WO: Record<UhrBild, string> = { spiegel: "im Spiegel", kopf: "auf dem Kopf" }, gross = (s: string) => s[0].toUpperCase() + s.slice(1);

const ziffernVon = (v: Versuch): string[] => (v.stand.art === "zahlen" ? v.stand.texte : []);
/** eigene Uhr und Bilder gültig? Sonst die Meldung dazu */
function lies(v: Versuch, bilder: readonly UhrBild[]): string | { uhr: number; text: string; bilder: { minuten: number; text: string }[] } {
  const ziffern = ziffernVon(v), uhr = minutenVon(ziffern);
  if (uhr === null) return `${alsUhr(ziffern)} ist keine Uhrzeit.`;
  const da: { minuten: number; text: string }[] = [];
  for (const b of bilder) {
    const bild = uhrImBild(ziffern, b), minuten = bild && minutenVon(bild);
    if (minuten === null) return `${gross(WO[b])} steht keine Uhrzeit.`;
    da.push({ minuten, text: alsUhr(bild!) });
  }
  return { uhr, text: alsUhr(ziffern), bilder: da };
}

knobelForm("zahlen", "digitaluhr", {
  fehlt: (_, s) => (s.texte.every((t) => t !== "") ? null : "Stelle zuerst alle vier Ziffern ein."),
  brettText: (b) => `Digitaluhr aus Balkenziffern mit vier Ziffern, darunter dieselbe Uhr ${(b.uhrBilder ?? []).map((q) => WO[q]).join(" und ")}.`,
  standText: (_, s) => alsUhr(s.texte.map((t) => t || "_")),
});

/** das Bild zeigt dieselbe Zeit, und sie liegt zwischen von und bis Uhr. Daten: bild, von, bis */
knobelRegel("uhr.gleich", (v, d) => {
  const l = lies(v, [d.bild as UhrBild]);
  if (typeof l === "string") return l;
  if (l.bilder[0].minuten !== l.uhr) return `${gross(WO[d.bild as UhrBild])} steht ${l.bilder[0].text}, auf der Uhr ${l.text}. Beides soll gleich sein.`;
  return l.uhr > 60 * (d.von as number) && l.uhr < 60 * (d.bis as number) ? null : `${l.text} liegt nicht zwischen ${d.von} und ${d.bis} Uhr.`;
});
const abstand = (um: number) => `Das sind ${dauerText(Math.abs(um))} ${um > 0 ? "später" : "früher"}.`;
/** links (Spiegel) minus rechts (Kopf). Daten: minuten (negativ = früher) */
knobelRegel("uhr.links", (v, d) => {
  const l = lies(v, ["spiegel", "kopf"]);
  if (typeof l === "string") return l;
  const um = l.bilder[0].minuten - l.bilder[1].minuten;
  return um === d.minuten ? null : um === 0 ? "Links und rechts steht dieselbe Zeit." : `Links ist es ${l.bilder[0].text}, rechts ${l.bilder[1].text}. ${abstand(um)}`;
});
/** Bild minus Uhr. Daten: bild, minuten */
knobelRegel("uhr.spaeter", (v, d) => {
  const l = lies(v, [d.bild as UhrBild]);
  if (typeof l === "string") return l;
  const um = l.bilder[0].minuten - l.uhr;
  return um === d.minuten ? null : um === 0 ? "Beide zeigen dieselbe Zeit." : `Auf der Uhr steht ${l.text}, ${WO[d.bild as UhrBild]} ${l.bilder[0].text}. ${abstand(um)}`;
});
/** die Uhr selbst zeigt eine Zeit in diesem Fenster (volle Stunden). Daten: von, bis, text („vor 10 Uhr“) */
knobelRegel("uhr.fenster", (v, d) => { const uhr = minutenVon(ziffernVon(v)); return uhr !== null && uhr >= 60 * (d.von as number) && uhr < 60 * (d.bis as number) ? null : `Die Uhr zeigt ${alsUhr(ziffernVon(v))}. Sie soll eine Zeit ${d.text} zeigen.`; });
