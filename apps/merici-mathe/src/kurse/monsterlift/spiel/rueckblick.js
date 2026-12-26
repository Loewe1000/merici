// Rückblick nach einer verlorenen Schicht: Welche Fahrt war die entscheidende, und was sagen die eigenen Notizen dazu? Ohne DOM.
import { formel, mit, op } from "../../spielwerk/satz.js";
import { eindeutig, paare, tiefe } from "./regeln.js";
import { ROEMISCH } from "./tafel.js";
import { paarText, probe, XY } from "./tipps.js";

/**
 * p: verlorene Partie, jede eigene Fahrt trägt glaubt: { x, y } (Notizen beim Losfahren). nummern: Zeilennummer je Eintrag in p.gefahren.
 * Ergebnis: { text (HTML), zeilen: [Nummern zum Hervorheben] }. Verrät keine Gewichte, die das Kind nicht selbst notiert hat.
 */
export function rueckblick(p, nummern) {
  const { lage, gefahren } = p,
    n = (i) => ROEMISCH[nummern[i]],
    bis = (i) => ({ lage, gefahren: gefahren.slice(0, i) }),
    leer = gefahren.map((f, i) => i).filter((i) => !gefahren[i].alt && !gefahren[i].gold); // Fahrten ohne Gold
  for (const i of leer.toReversed()) {
    const f = gefahren[i], { x, y } = f.glaubt ?? {};
    if (!x || !y) continue;
    // Schon vor der Fahrt hätte die Probe gezeigt, dass etwas nicht stimmt, sonst zeigt es die Fahrt selbst
    const j = gefahren.findIndex((g, k) => k <= i && g.r * x + g.b * y !== g.d);
    if (j < 0) return {
      text: `Deine Notizen stimmen, die Ladung passte nicht:<br>${probe({ a: f.r, b: f.b }, { x, y })}<br>Bei ${mit(f.d, "m")} liegt kein Gold.`,
      zeilen: [nummern[i]] };
    const g = gefahren[j];
    return {
      text: `Notiert hattest du ${formel(`<i class="v">x</i>${op("=")}${x}`)} und ${formel(`<i class="v">y</i>${op("=")}${y}`)}. Probe in Zeile ${
        n(j)}:<br>${probe({ a: g.r, b: g.b }, { x, y })}<br>Gemessen waren es ${mit(g.d, "m")}.`,
      zeilen: [nummern[j]] };
  }
  const zuFrueh = leer.findLast((i) => eindeutig(bis(i)));
  if (zuFrueh !== undefined) {
    const vor = gefahren.slice(0, zuFrueh), a = 0, b = vor.findIndex((g) => g.r * vor[0].b !== vor[0].r * g.b);
    return lage.kennt
      ? { text: `Aus Zeile ${n(0)} kannst du y schon ausrechnen. Danach musst du nicht mehr messen.`, zeilen: [nummern[0]] }
      : { text: `Aus Zeile ${n(a)} und Zeile ${n(b)} kannst du beide Gewichte ausrechnen. Danach musst du nicht mehr messen.`,
        zeilen: [nummern[a], nummern[b]] };
  }
  const doppelt = leer.find((i) => gefahren[i].neu === false);
  if (doppelt !== undefined) {
    const f = gefahren[doppelt], j = gefahren.findIndex((g) => g.r * f.b === f.r * g.b);
    return { text: `Zeile ${n(doppelt)} ist ein Vielfaches von Zeile ${n(j)}. Diese Fahrt hat nichts Neues verraten.`,
      zeilen: [nummern[j], nummern[doppelt]] };
  }
  const i = leer[0], f = gefahren[i], K = paare(bis(i));
  if (i && K.length > 1 && K.length < 9) {
    const trifft = K.filter(([x, y]) => lage.gold.includes(tiefe({ x, y }, f.r, f.b))).length,
      wie = trifft ? `nur bei ${trifft} davon` : "bei keinem davon";
    return { text: `Zu Zeile ${n(0)} passen die Paare ${XY}:<br>${paarText(K)}<br>Zeile ${n(i)} trifft ${
      wie} Gold.`, zeilen: [nummern[0], nummern[i]] };
  }
  return { text: `${leer.length === 1 ? "Eine Fahrt hat" : leer.length + " Fahrten haben"} kein Gold getroffen, das war eine zu viel.`,
    zeilen: leer.map((k) => nummern[k]) };
}
