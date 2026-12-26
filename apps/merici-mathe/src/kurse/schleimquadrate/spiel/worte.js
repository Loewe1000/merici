// Alle Sätze und Formeln des Spiels
import { quadrat } from "./regeln.js";
import { formel, zahl } from "../../spielwerk/satz.js";

/** Wurzel mit Dach */
export const wurzel = (t) => `<span class="wz"><span class="wd">${t}</span></span>`;
export const flaeche = (a) => formel(zahl(a));
/** Breite: 5,2 oder 2√5 */
export const breiteRoh = (b) => (Array.isArray(b) ? b[0] + wurzel(b[1]) : zahl(b));
export const breite = (b) => formel(breiteRoh(b));
/** 5,2² = 27,04 */
export const quadratText = (b) => formel(`${Array.isArray(b) ? `(${breiteRoh(b)})` : zahl(b)}<sup>2</sup> = ${zahl(quadrat(b))}`);
export const seite = (a) => formel(wurzel(zahl(a)));
const cm = "\u202fcm",
  cm2 = `\u202fcm<sup>2</sup>`;
export const mitCm = (html) => `<span class="eng">${html}${cm}</span>`;
export const mitCm2 = (html) => `<span class="eng">${html}<span class="mathe">${cm2}</span></span>`;
const viele = (n, eins, mehr) => `${n} ${n === 1 ? eins : mehr}`;
export const zuege = (n) => viele(n, "Zug", "Züge");
export const plopps = (n) => (n ? viele(n, "Plopp", "Plopps") : "keinen Plopp");

const PLATTEN = (n) => (n > 1 ? "beide Platten einrasten" : "die Platte einrastet");
export const ziel = (N, lab) => `Bring einen Schleim ins Freie, in höchstens ${N} Zügen. Das Tor geht auf, sobald ${PLATTEN(lab.platten.length)}.`;
export const gewaehlt = (a) => `Fläche ${mitCm2(flaeche(a))}, Seite ${mitCm(seite(a))}. Tippe auf eine Kammer daneben.`;
export const steckt = (e) => `${seite(e.a)} ist größer als ${breite(e.breite)}, denn ${quadratText(e.breite)} ist kleiner als ${flaeche(e.a)}.`;
/** knapp = lohnt die genaue Rechnung */
export const passtDurch = (e, knapp) =>
  knapp ? `Passt, denn ${quadratText(e.breite)} ist größer als ${flaeche(e.a)}.` : `${mitCm(seite(e.a))} passt durch ${mitCm(breite(e.breite))}.`;
export const vereint = (e, summe) =>
  Number.isInteger(Math.sqrt(summe))
    ? `Aus ${flaeche(e.a)} und ${flaeche(e.dazu)} wird ${flaeche(summe)}. Die Seite ist ${formel(wurzel(zahl(summe)) + " = " + Math.sqrt(summe))}.`
    : `Aus ${flaeche(e.a)} und ${flaeche(e.dazu)} wird ${flaeche(summe)}. Die Seite ist ${seite(summe)}.`;
export const gepumpt = (vor, nach) => `Doppelte Seite, vierfache Fläche: Aus ${flaeche(vor)} wird ${flaeche(nach)}. Die Pumpe ist jetzt leer.`;
export const geschnitten = (vor, nach) => `Halbe Fläche: Aus ${flaeche(vor)} wird ${flaeche(nach)}. Das Messer schneidet kein zweites Mal.`;
export const rastet = (e, s, offen, uebrig) =>
  `Die Platte rastet ein, denn ${quadratText(s)} und der Schleim hat ${flaeche(e.danach)}. ` +
  `${offen ? "Das Tor ist offen." : uebrig === 1 ? "Eine fehlt noch." : ""}`;
export const zuKlein = (e, s) => `Die Platte ist nicht ganz bedeckt, denn ${quadratText(s)} und der Schleim hat nur ${flaeche(e.danach)}.`;
export const torZu = (lab, st) => {
  const n = lab.platten.filter((_, i) => !(st.an & (1 << i))).length;
  const eine = lab.platten.length > 1 ? "noch eine" : "die";
  return "Das Tor ist noch zu. " + (n > 1 ? "Beide Platten müssen erst einrasten." : `Erst muss ${eine} Platte einrasten.`);
};
export const aufgebraucht = (N) => `Alle ${N} Züge sind verbraucht. Nimm Züge zurück und plane kürzer.`;
const SACK = {
  eng: "so passt er durch keinen Spalt seiner Kammer",
  tor: "so groß kommt er nicht mehr ins Freie",
  platte: "so groß kommt er nicht mehr zur Platte",
  sonst: "damit ist das Ziel nicht mehr zu erreichen",
};
const LEER = { pumpe: "die Pumpe ist leer. So geht es nicht mehr auf", messer: "das Messer ist benutzt. So geht es nicht mehr auf" };
/** Antwort von sackgasse() in tipps.js */
export const sackgasse = ({ e, art, geraet }) =>
  `Sackgasse: Aus ${flaeche(e.a)}${e.dazu ? " und " + flaeche(e.dazu) : ""} wurde ${flaeche(e.danach)}, ` +
  `und ${(art === "sonst" && LEER[geraet]) || SACK[art]}. Nimm Züge zurück.`;

export const KARTEN = {
  platten:
    "Dieses Labor hat zwei Platten. Eine Platte bleibt eingerastet, auch wenn der Schleim wieder geht. " +
    "Erst wenn beide Lampen am Tor grün sind, ist es offen.",
  terme:
    `Viele Breiten stehen jetzt als Terme da. ${breite([2, 5])} heißt ${formel("2 · " + wurzel(5))}. ` +
    `Zum Vergleichen quadrierst du beide Faktoren:<br>${formel(`(2${wurzel(5)})<sup>2</sup> = 4 · 5 = 20`)}`,
  pumpe: "Wer in die Kammer mit der Pumpe rutscht, wird aufgepumpt: Seine Seite verdoppelt sich. Das geht nur einmal, danach ist die Pumpe leer.",
  messer: "Wer in die Kammer mit dem Messer rutscht, wird halbiert: Die halbe Fläche bleibt ein Quadrat, der Rest läuft ab. Das geht nur einmal.",
};
