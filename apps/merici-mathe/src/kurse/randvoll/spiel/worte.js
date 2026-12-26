// Alle Sätze des Spiels und die Rechnung in der Zeile unter der Bühne (HTML).
import { bruch, formel } from "../../spielwerk/satz.js";
import * as R from "./regeln.js";

export const alsHtml = (b) => (b.n === 1 ? String(b.z) : bruch(b.z, b.n));
export const kelleHtml = (k) => (k.dezimal ? k.text : bruch(k.z, k.n));
export const liter = (html) => `<span class="eng"><span class="mathe">${html}</span> Liter</span>`;
/** 1/3 in einem Text als richtiger Bruch */
export const mitBruch = (text) => text.replace(/(\d+)\/(\d+)/g, (_, z, n) => formel(bruch(z, n)));
const plus = '<span class="op">+</span>', gleich = '<span class="op">=</span>';
/** Gleichungskette, die an den Zeichen umbrechen darf, wenn das Bedienfeld schmal ist */
const kette = (glieder, zeichen = gleich) => glieder.map((g, i) => formel((i ? zeichen : "") + g)).join("<wbr>");
/** Satz hinter der Rechnung, im schmalen Bedienfeld in einer eigenen Zeile */
const dann = (text) => ` <span class="dann">${text}</span>`;
const zusammen = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));
const WORTE = ["kein", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
export const wort = (n) => WORTE[n] ?? String(n);

/** Schon zusammengezählte Kellen: nur Dezimalzahlen bleiben Dezimalzahl, sonst Bruch mit Hauptnenner */
const wert = (kellen) => (kellen.length === 1 ? kelleHtml(kellen[0])
  : kellen.every((k) => k.dezimal) ? R.alsDezimal(R.summe(kellen)) : alsHtml(R.alsBruch(R.summe(kellen), R.hauptnenner(kellen))));
/** Letzter Schritt der Rechnung im Krug: 5/6 + 1/12 = 10/12 + 1/12 = 11/12 */
export function schritt(kellen) {
  const vor = kellen.slice(0, -1), neu = kellen.at(-1), n = R.hauptnenner(kellen), a = wert(vor), b = kelleHtml(neu),
    a2 = alsHtml(R.alsBruch(R.summe(vor), n)), b2 = alsHtml(R.alsBruch(neu.w, n)), um = !kellen.every((k) => k.dezimal) && (a !== a2 || b !== b2);
  return [a + plus + b, ...(um ? [a2 + plus + b2] : []), wert(kellen)];
}
/** Gemeinsamer Nenner für die Kellen und das Fassungsvermögen */
export const nennerUeber = (e) => R.kgv(R.hauptnenner(e.kellen), R.gekuerzt(e.fasst).n);
export const satz = {
  /** modus: siehe anschrieb in regeln.js */
  gegossen(e, modus) {
    const neu = liter(kelleHtml(e.kellen.at(-1))), n = e.kellen.length;
    if (n === 1) return `${neu} im leeren Krug.`;
    if (!modus) return kette(schritt(e.kellen));
    if (modus === "nie" || n === 2) return `${neu} dazugegossen.`;
    return `${kette(schritt(e.kellen.slice(0, -1)))}.${dann(`Dazu ${e.kellen.at(-1).z === 1 ? "kommt" : "kommen"} ${neu}.`)}`;
  },
  voll(e) {
    const ganz = alsHtml(R.gekuerzt(e.fasst));
    if (e.kellen.length === 1) return `${liter(ganz)}, der Krug ist genau voll.`;
    const k = schritt(e.kellen);
    return `${kette([...k, ...(k.at(-1) === ganz ? [] : [ganz])])}.${dann("Der Krug ist genau voll.")}`;
  },
  ueber(e) {
    const n = nennerUeber(e), t = e.kellen.map((k) => alsHtml(R.alsBruch(k.w, n))), viel = R.alsBruch(e.summe - e.fasst, n),
      wie = viel.z === 1 ? "ist" : "sind", menge = liter(alsHtml(viel)),
      links = e.kellen.length > 1 ? `${kette(t, plus)}<wbr>${formel(gleich + alsHtml(R.alsBruch(e.summe, n)))}.`
        : `${kette([...new Set([kelleHtml(e.kellen[0]), t[0]])])} Liter.`;
    return links + dann(e.fasst === R.GANZ ? `Das ${wie} ${menge} zu viel.`
      : `Nur ${liter(alsHtml(R.alsBruch(e.fasst, n)))} passen, ${menge} ${wie} zu viel.`);
  },
  haengt: (k) => `${liter(kelleHtml(k))} wartet am Haken.`,
  vomHaken: (k) => `Jetzt gießt du ${liter(kelleHtml(k))} vom Haken.`,
  vonSchiene: (k) => `Jetzt gießt du ${liter(kelleHtml(k))} von der Schiene.`,
  hakenVoll: () => "Am Haken hat nur eine Kelle Platz.",
  letzteHaengt: (k) => `Jetzt ist nur noch ${liter(kelleHtml(k))} vom Haken da.`,
};
const krugwort = (n) => (n === 1 ? "ein Krug" : `${wort(n)} Krüge`);
/** Der Zug, nach dem das Ziel nicht mehr zu schaffen war */
export function gekippt(p) {
  const z = p.zuege[p.tot - 1], neu = liter(kelleHtml(z.kellen.at(-1))), vor = z.kellen.slice(0, -1);
  if (z.art === "haken") return `Zu schaffen war es, bis ${neu} an den Haken kam.`;
  if (!vor.length) return `Zu schaffen war es, bis ${neu} in einen leeren Krug kam.`;
  return `Zu schaffen war es, bis ${neu} in den Krug mit ${liter(wert(vor))} kam.`;
}
/** Warum es nicht gereicht hat und wo es gekippt ist */
export function verloren(p) {
  const fehlt = p.ziel - p.voll, n = R.rest(p), uebrig = [...(p.haken ? [p.haken] : []), ...p.folge.slice(p.i)], aus = [],
    keine = fehlt === 1 ? "wird kein Krug" : `werden keine ${wort(fehlt)} Krüge`;
  if (!n) aus.push(`Alle Kellen sind leer. Es ${fehlt === 1 ? "fehlt" : "fehlen"} noch ${krugwort(fehlt)}.`);
  else if (fehlt > n) {
    const kommt = n === 1 ? "kommt nur noch eine Kelle" : `kommen nur noch ${wort(n)} Kellen`;
    aus.push(`Es fehlen noch ${krugwort(fehlt)}, aber es ${kommt}.`);
  } else if (n > 5) aus.push(`Mit den ${wort(n)} Kellen, die noch da sind, ${keine} mehr genau voll.`);
  else {
    const l = `${zusammen(uebrig.map((k) => formel(kelleHtml(k))))} Liter`;
    aus.push(`Übrig ${n === 1 ? "ist" : "sind"} nur ${l}, damit ${keine} mehr genau voll.`);
  }
  if (p.tot) aus.push(gekippt(p));
  return aus;
}
