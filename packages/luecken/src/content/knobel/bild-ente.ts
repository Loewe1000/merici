// Zeitungsente: Meldungen über Säulen, deren Namen fehlen („entenblatt“ = die Meldungen, „besucher“ = die Säulen über den Namenskarten).
// Eine Meldung vergleicht zwei Säulen: „Bad: 20 % weniger als Kino“, „Bad: 40 % von Museum“.
import { knobelKartenBild } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Karte, KartenBrett, Teil } from "./typen";

export type Meldung = [erster: string, zweiter: string, art: "mehr" | "weniger" | "von", prozent: number];
declare module "./typen" {
  interface KartenBilder { entenblatt: { meldungen: Meldung[]; saeulen: number[] }; besucher: { saeulen: number[] } }
  interface KartenFormen { schild: true }
}
export const vergleichText = ([, zweiter, art, p]: Meldung): string => `${p} % ${art === "von" ? "von" : `${art} als`} ${zweiter}`;
export const meldungText = (m: Meldung): string => `${m[0]}: ${vergleichText(m)}`;
export const hundertstel = ([, , art, p]: Meldung): number => (art === "mehr" ? 100 + p : art === "weniger" ? 100 - p : p);
/** Stimmt die Meldung, wenn die beiden Säulen so hoch sind? */
export const stimmt = (m: Meldung, x: number, y: number): boolean => 100 * x === hundertstel(m) * y;
/** was wirklich gilt, wenn die Säulen so hoch sind: „48 %“, „20 % mehr“, „gleich viel“. Ganze Prozent, außer es sähe dann aus wie die Meldung */
export function istText(m: Meldung, x: number, y: number): string {
  const [, , art, p] = m, wert = (100 * x) / y - (art === "von" ? 0 : 100), betrag = Math.abs(wert), ganz = Math.round(betrag), genau = Math.abs(ganz - betrag) < 1e-9 || (ganz !== p && ganz > 0);
  const zahl = genau ? String(ganz) : betrag.toFixed(1).replace(".", ",");
  return art === "von" ? `${zahl} %` : wert === 0 ? "gleich viel" : `${zahl} % ${wert > 0 ? "mehr" : "weniger"}`;
}
/** Höhe zu jedem Namen, nach den gelegten Karten */
export function hoehen(v: Versuch, saeulen: readonly number[]): Map<string, number> { const m = new Map<string, number>(); saeulen.forEach((h, i) => { const n = v.text(i); if (n) m.set(n, h); }); return m; }
export const falsche = (v: Versuch, meldungen: readonly Meldung[], saeulen: readonly number[]): number[] => { const h = hoehen(v, saeulen); return meldungen.flatMap((m, i) => (stimmt(m, h.get(m[0]) ?? -1, h.get(m[1]) ?? -2) ? [] : [i])); };

knobelKartenBild("entenblatt", (b) => `Meldungen: ${b.meldungen.map(meldungText).join("; ")}.`);
knobelKartenBild("besucher", (b) => `Säulen von links: ${b.saeulen.join(", ")} Besucher.`);
/** Genau so viele Meldungen stimmen. Daten: soll */
knobelRegel("ente.zahl", (v, d) => {
  const t = v.brett.art === "karten" ? v.brett.teile.find((q) => q.k === "bild" && q.bild.art === "entenblatt") : undefined;
  if (t?.k !== "bild" || t.bild.art !== "entenblatt") return "Es fehlen die Meldungen.";
  const alle = t.bild.meldungen.length, gut = alle - falsche(v, t.bild.meldungen, t.bild.saeulen).length;
  return gut === d.soll ? null : `${gut === 0 ? "Keine" : gut} von ${alle} Meldungen ${gut === 1 || gut === 0 ? "stimmt" : "stimmen"}, gesucht sind genau ${Number(d.soll)}.`;
});

const schild = (text: string): Karte => ({ text, form: "schild" });
/** Säulen mit Namensplätzen, die Zeitung daneben (je Meldung zwei Zeilen) bzw. hoch und am Handy darüber (eine Zeile) */
export function entenBrett(saeulen: number[], namen: readonly string[], meldungen: Meldung[]): KartenBrett {
  const n = saeulen.length, zh = meldungen.length * 0.52 + 0.62, KB = 1.3, KH = 0.86, KS = 0.95;
  const teile = (zx: number, zy: number, zb: number, zhoch: number, sx: number, sy: number, sb: number, sh: number, kh: number): Teil[] => [
    { k: "bild", x: zx, y: zy, b: zb, h: zhoch, bild: { art: "entenblatt", meldungen, saeulen } },
    { k: "bild", x: sx, y: sy, b: sb, h: sh, bild: { art: "besucher", saeulen } },
    ...saeulen.map((h, i): Teil => ({ k: "platz", x: sx + ((i + 0.5) * sb) / n - KB / 2, y: sy + sh + 0.08, b: KB, h: kh, name: `unter der Säule ${h}` })),
  ];
  return {
    art: "karten", breite: 11.6, hoehe: 4.6, karteB: KB, karteH: KH, karten: namen.map(schild), fehlt: "Eine Säule hat noch keinen Namen.",
    teile: teile(0, 0.1, 4.5, meldungen.length * 0.74 + 0.62, 4.75, 0, 6.85, 3.6, KH),
    schmal: { breite: 7.05, hoehe: zh + 3.49, karteB: KB, karteH: KS, teile: teile(0.05, 0, 6.95, zh, 0, zh + 0.1, 7.05, 2.3, KS) },
  };
}
