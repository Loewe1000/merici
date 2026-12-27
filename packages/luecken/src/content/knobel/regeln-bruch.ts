// Messungen und Regeln mit genauen Brüchen (bruch.ts), für Karten und Zahlenfelder. Angemeldet über fach.ts.
import { bruchText, kommaText, rechneGenau, vergleiche, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, satz, type Versuch } from "./regeln";

/**
 * Genauer Wert einer Rechnung. Karten: teile = Folge aus Platznummern und festen Zeichen, [0, "+", 1]; jede Karte zählt als eine Zahl in Klammern.
 * Zahlen: term mit den Namen der Felder; „a/b“ heißt hier a durch b, z. B. "a/b + c/d". null = es fehlt etwas oder es wird durch 0 geteilt.
 */
export function genauVon(v: Versuch, d: Record<string, unknown>): Bruch | null {
  if (Array.isArray(d.teile)) {
    const werte = d.teile.map((t) => (typeof t === "number" ? v.genau(t) : null));
    if (d.teile.some((t, i) => typeof t === "number" && !werte[i])) return null;
    return rechneGenau(d.teile.map((t, i) => { const w = werte[i]; return w ? `(${bruchText(w)})` : String(t); }).join(" "));
  }
  if (v.brett.art !== "zahlen") return null;
  return rechneGenau(String(d.term ?? ""), Object.fromEntries(v.brett.felder.map((f) => [f.name, v.genau(f.name)])));
}
const zielVon = (d: Record<string, unknown>, name: string): Bruch => {
  const wert = rechneGenau(String(d[name]));
  if (!wert) throw new Error(`Knobelbrett: „${String(d[name])}“ ist keine Zahl (${name})`);
  return wert;
};
/** Schreibweise in Meldungen: Kommazahl, wenn das Ziel eine ist oder d.komma gesetzt ist, sonst Bruch (gemischt: 2 1/3) */
const schreibe = (d: Record<string, unknown>) => (b: Bruch): string => (d.komma === true || [d.ziel, d.von, d.bis].some((x) => typeof x === "string" && x.includes(",")) ? kommaText(b) : bruchText(b, d.gemischt === true));
const nameAus = (d: Record<string, unknown>) => (typeof d.name === "string" ? d.name : "Der Wert");

/** Genaues Ergebnis als Text: „7/12“, „−3/4“, „2“. Daten: teile bzw. term (siehe genauVon), gemischt: true = „2 1/3“, komma: true = „0,35“ */
knobelMessung("genau", (v, d) => { const w = genauVon(v, d); return w && schreibe(d)(w); });
/** Genaues Ergebnis gleich ziel („3/4“, „−2“, „0,35“). Daten: teile bzw. term, ziel, name („Die Summe“), satz ({ist}, {soll}), gemischt, komma */
knobelRegel("genauGleich", (v, d) => {
  const ist = genauVon(v, d), soll = zielVon(d, "ziel"), text = schreibe(d);
  return ist && vergleiche(ist, soll) === 0 ? null : satz(d.satz, ist && text(ist), text(soll), ist ? `${nameAus(d)} ist {ist}, gesucht ist {soll}.` : `${nameAus(d)} geht so nicht.`);
});
/** Genaues Ergebnis echt zwischen von und bis (eine Grenze darf fehlen); mit: true = Grenzen erlaubt. Daten: teile bzw. term, von, bis, name */
knobelRegel("genauZwischen", (v, d) => {
  const ist = genauVon(v, d);
  if (!ist) return `${nameAus(d)} geht so nicht.`;
  const rand = d.mit === true ? 0 : 1, text = schreibe(d);
  if (d.von !== undefined && vergleiche(ist, zielVon(d, "von")) < rand) return satz(d.zuwenig, text(ist), text(zielVon(d, "von")), `${nameAus(d)} ist {ist}. Das ist zu klein.`);
  if (d.bis !== undefined && vergleiche(ist, zielVon(d, "bis")) > -rand) return satz(d.zuviel, text(ist), text(zielVon(d, "bis")), `${nameAus(d)} ist {ist}. Das ist zu groß.`);
  return null;
});
