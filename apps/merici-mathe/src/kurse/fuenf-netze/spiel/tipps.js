// Tippstufen 2 und 3: rechnet aus dem jetzigen Stand der Partie, kennt weder DOM noch Szene.
import { gehtNoch, guterWurf } from "./loeser.js";
import { NETZE, alsPunkt } from "./regeln.js";

/**
 * Was hilft als Nächstes? wahl: Netz in der Hand (−1 = keines).
 * { art: "fertig" | "verloren" | "warten" } oder { art: "wurf", nr: Netz, nummern: Würmchen, pfosten: zwei benachbarte Ecken }.
 * Die beiden anderen Ecken gibt die Funktion nicht heraus.
 */
export function rat(pa, wahl = -1) {
  if (pa.gefangen >= pa.lage.ziel) return { art: "fertig" };
  const w = guterWurf(pa, wahl);
  if (!w) return { art: gehtNoch(pa) ? "warten" : "verloren" };
  // Die längste Seite sagt am meisten über die Lage des Netzes
  const lang = (i) => (w.ecken[(i + 1) % 4][0] - w.ecken[i][0]) ** 2 + (w.ecken[(i + 1) % 4][1] - w.ecken[i][1]) ** 2,
    i = [0, 1, 2, 3].reduce((a, b) => (lang(b) > lang(a) ? b : a));
  return { art: "wurf", nr: w.nr, nummern: w.nummern, pfosten: [w.ecken[i], w.ecken[(i + 1) % 4]] };
}

const SONST = {
  fertig: "Das Ziel ist schon erreicht. Du kannst weiterfangen oder auf „Fertig“ drücken.",
  verloren: "Mit den übrigen Netzen ist das Ziel nicht mehr zu schaffen. Drücke auf „Neustart“.",
  weg: "Mit den übrigen Netzen ist das Ziel nicht mehr zu schaffen. Nimm die Pfosten weg und drücke auf „Neustart“.",
  warten: "Gerade landet keine Gruppe günstig. Wirf ein Netz aus, das du nicht brauchst. Danach zieht der Schwarm zurück.",
};
const sonst = (t, stehen) => SONST[t.art === "verloren" && stehen ? "weg" : t.art];
/** „Diese 4 Würmchen“, „Diese 3 Falter“ oder gemischt „Diese 4 Tiere“ */
function gruppe(pa, nummern) {
  const n = nummern.length, arten = new Set(nummern.map((nr) => pa.wuermer[nr].s));
  if (arten.size > 1) return `Diese ${n} Tiere`;
  const wort = arten.has(1) ? "Falter" : "Würmchen";
  return n === 1 ? (arten.has(1) ? "Dieser Falter" : "Dieses Würmchen") : `Diese ${n} ${wort}`;
}
/** Stufe 2: eine gute Gruppe und das Netz dazu. stehen: Es stecken noch Pfosten im Feld */
export function tippGruppe(pa, t, stehen = false) {
  if (t.art !== "wurf") return sonst(t, stehen);
  const eins = t.nummern.length === 1;
  return pa.lage.pfeile
    ? `${gruppe(pa, t.nummern)} ${eins ? "landet" : "landen"} beim nächsten Fang günstig für das ${NETZE[pa.netze[t.nr].art].netz}.`
    : `${gruppe(pa, t.nummern)} ${eins ? "passt" : "passen zusammen"} in das ${NETZE[pa.netze[t.nr].art].netz}.`;
}
/** Stufe 3: zwei Pfosten dieses Netzes */
export function tippPfosten(pa, t, stehen = false) {
  if (t.art !== "wurf") return sonst(t, stehen);
  const [a, b] = t.pfosten.map((p) => `<span class="mathe">${alsPunkt(p)}</span>`);
  return `Nimm das ${NETZE[pa.netze[t.nr].art].netz}. Zwei benachbarte Pfosten gehören nach ${a} und ${b}. Die anderen beiden findest du.`;
}
