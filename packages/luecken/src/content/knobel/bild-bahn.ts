// Bild „bahn“ in einer Kartenanordnung: der Preis nach jeder Prozentkarte als Achterbahn, mit Decke, Boden und Fähnchen. Dazu die Prozentkarten.
import { knobelKartenBild } from "./arten";
import { bruch, istGanz, mal, NULL, vergleiche, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Karte, KartenBrett, Teil } from "./typen";

export interface Bahn { /** Preis am Anfang in € */ start: number; hoechstens?: number; mindestens?: number; /** Fähnchen: nach so vielen Karten wieder der Anfangspreis */ station?: number; /** oberer Rand der Zeichnung in €, wenn es keine Decke gibt */ skala?: number }
declare module "./typen" {
  interface KartenBilder { bahn: Bahn }
  interface KartenFormen { prozent: true }
}

/** Karte „+25 %“ bzw. „−40 %“ */
export const prozentKarte = (p: number): Karte => ({ text: prozentText(p), wert: p, form: "prozent" });
export const prozentText = (p: number): string => `${p < 0 ? "−" : "+"}${Math.abs(p)} %`;
/** „+60 %, −50 % und +25 %“ */
export const prozentListe = (liste: readonly number[]): string => { const t = liste.map(prozentText); return t.length < 2 ? t.join("") : `${t.slice(0, -1).join(", ")} und ${t[t.length - 1]}`; };
/** Preise nach jeder Karte, vorn der Anfang; hört am ersten leeren Platz auf */
export function bahnPreise(start: number, prozente: readonly (number | null)[]): Bruch[] {
  const lauf: Bruch[] = [bruch(start)];
  for (const p of prozente) { if (p === null) break; lauf.push(mal(lauf[lauf.length - 1], bruch(100 + p, 100))); }
  return lauf;
}
/** „126,72 €“; „≈ 33,33 €“, wenn auf Cent gerundet */
export function preisText(preis: Bruch, einheit = " €"): string {
  const cent = mal(preis, [100, 1]), genau = istGanz(cent), wert = Math.round(cent[0] / cent[1]);
  return `${genau ? "" : "≈ "}${wert % 100 === 0 ? String(wert / 100) : `${Math.floor(wert / 100)},${String(wert % 100).padStart(2, "0")}`}${einheit}`;
}
/** im Satz: „etwa 33,33 €“ */
const etwa = (preis: Bruch): string => preisText(preis).replace("≈", "etwa");
const alle = (v: Versuch): (number | null)[] => Array.from({ length: v.plaetze }, (_, i) => v.wert(i));

knobelKartenBild("bahn", (b) => `Darüber der Preis nach jeder Karte als Bahn, Anfang ${b.start} €${b.hoechstens === undefined ? "" : `, höchstens ${b.hoechstens} €`}${b.mindestens === undefined ? "" : `, mindestens ${b.mindestens} €`}${b.station ? `, nach Karte ${b.station} wieder ${b.start} €` : ""}.`);

const hoechster = (lauf: readonly Bruch[]): Bruch => lauf.reduce((a, b) => (vergleiche(b, a) > 0 ? b : a), NULL);
/** höchster Preis bisher in €, auf Cent. Daten: start */
knobelMessung("bahn.hoechster", (v, d) => { const lauf = bahnPreise(Number(d.start), alle(v)), [z, n] = hoechster(lauf); return lauf.length > 1 ? Math.round((z / n) * 100) / 100 : null; });
/** die ersten Karten als Text: „+60 %, −50 % und +25 %“. Daten: nach */
knobelMessung("bahn.vorn", (v, d) => { const k = alle(v).slice(0, Number(d.nach)); return k.some((p) => p === null) || !k.length ? null : prozentListe(k as number[]); });
/** Kein Preis über hoechstens oder unter mindestens. Daten: start, hoechstens?, mindestens? */
knobelRegel("bahn.grenzen", (v, d) => {
  const lauf = bahnPreise(Number(d.start), alle(v));
  for (let i = 1; i < lauf.length; i++) {
    const satz = `Nach der ${i}. Karte kostet das Rad ${etwa(lauf[i])}.`;
    if (typeof d.hoechstens === "number" && vergleiche(lauf[i], bruch(d.hoechstens)) > 0) return `${satz} Erlaubt sind höchstens ${d.hoechstens} €.`;
    if (typeof d.mindestens === "number" && vergleiche(lauf[i], bruch(d.mindestens)) < 0) return `${satz} Erlaubt sind mindestens ${d.mindestens} €.`;
  }
  return null;
});
/** Nach so vielen Karten wieder der Anfangspreis. Daten: start, nach */
knobelRegel("bahn.station", (v, d) => {
  const preis = bahnPreise(Number(d.start), alle(v))[Number(d.nach)];
  return preis && vergleiche(preis, bruch(Number(d.start))) === 0 ? null : `Nach der ${Number(d.nach)}. Karte kostet das Rad ${preis ? etwa(preis) : "?"}, gesucht sind genau ${Number(d.start)} €.`;
});
/** Der höchste Preis ist so niedrig wie möglich (mit weiter: true angeben). Daten: start, ziel (Bestwert in Cent) */
knobelRegel("bahn.flach", (v, d) => {
  const oben = hoechster(bahnPreise(Number(d.start), alle(v)));
  return vergleiche(oben, bruch(Number(d.ziel), 100)) <= 0 ? null : `Dein höchster Preis ist ${etwa(oben)}. Es geht noch niedriger.`;
});

/** Kartenkette mit Achterbahn darüber: nebeneinander, am Handy die Karten in zwei Reihen zu drei */
export function bahnBrett(prozente: readonly number[], bahn: Bahn): KartenBrett {
  const n = prozente.length, bild = { art: "bahn" as const, ...bahn }, jeReihe = Math.ceil(n / 2), name = (i: number) => `${i + 1}`;
  const reihe = (breite: number, x: (i: number) => number, y: (i: number) => number, hoch: number): Teil[] => [{ k: "bild", x: 0, y: 0, b: breite, h: hoch, bild }, ...prozente.map((_, i): Teil => ({ k: "platz", x: x(i), y: y(i), name: name(i) }))];
  const breit = n + 1.4, schritt = (breit - 1) / n, schmal = 6.72, links = (schmal - jeReihe * 1.3 + 0.3) / 2;
  return {
    art: "karten", breite: breit, hoehe: 4.75, karten: prozente.map(prozentKarte),
    teile: reihe(breit, (i) => 0.5 + (i + 1) * schritt - 0.5, () => 3.75, 3.65),
    schmal: { breite: schmal, hoehe: 5.65, teile: reihe(schmal, (i) => links + (i % jeReihe) * 1.3, (i) => 3.5 + Math.floor(i / jeReihe) * 1.1, 3.4) },
  };
}
