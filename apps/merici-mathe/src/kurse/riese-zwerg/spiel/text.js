// Zahlen, Rechnungen und Sätze als HTML.
// wie: { bruch: Größen als Brüche statt Dezimalzahlen, unecht: Brüche über 1 als 3/2 statt 1 1/2 }
import { bruch as satzBruch, mit, op, zahl } from "../../spielwerk/satz.js";
import { bogen, lies, stellen, wert } from "./regeln.js";

/** Größe als Zahl: [3, 2] → 1 1/2, 3/2 oder 1,5 */
export function zahlHtml(h, { bruch, unecht } = {}) {
  const [z, n] = h;
  if (n === 1 || (!bruch && stellen(h) !== null)) return zahl(wert(h));
  const g = unecht ? 0 : Math.floor(z / n);
  return (g || "") + satzBruch(z - g * n, n);
}
export const meter = (h, wie) => mit(zahlHtml(typeof h === "string" ? lies(h) : h, wie), "m");
/** Zahl eines Bogens, so wie sie im Level steht: 3/4 bleibt ein Bruch, 0.1 wird 0,1 */
const bogenZahl = (b) => (b.schreib.includes("/") ? satzBruch(...b.schreib.split("/")) : zahl(wert(b.zahl)));
export function bogenHtml(text) {
  const b = bogen(text);
  return `<span class="mathe eng bz">${op(b.durch ? ":" : "·")}${bogenZahl(b)}</span>`;
}
export const bogenWort = (text) => (bogen(text).durch ? "geteilt durch " : "mal ") + bogen(text).schreib.replace(".", ",");
export function rechnungHtml(vorher, text, nachher, wie) {
  const links = `<span class="mathe eng">${meter(vorher, wie)}${bogenHtml(text)}</span>`;
  return nachher ? `${links} <span class="mathe eng">${op("=")}<b>${meter(nachher, wie)}</b></span>` : links;
}

/** Schild an einer Station */
export function grenzeHtml([art, a, b], wie) {
  const m = (t) => `<span class="mathe">${meter(t, wie)}</span>`;
  if (art === "mauer") return `ab ${m(a)}`;
  if (art === "loch") return `bis ${m(a)}`;
  if (art === "teich") return `<span class="mathe">${zahlHtml(lies(a), wie)}</span> bis ${m(b)}`;
  return `genau ${m(a)}`;
}
const NAME = { loch: "Loch", teich: "Teich", kirsche: "Kirsche" },
  gross = (a) => (wert(lies(a)) < 0.9 ? "Zaun" : wert(lies(a)) < 30 ? "Mauer" : "Berg");
/** Zeile in der Leiste: „Mauer ab 5 m“ */
export const hindernisHtml = (station, wie) => `${NAME[station[0]] ?? gross(station[1])} ${grenzeHtml(station, wie)}`;
/** „An der Mauer“, „Am Loch“ */
const wo = ([art, a]) => (art === "mauer" ? { Zaun: "Am Zaun", Mauer: "An der Mauer", Berg: "Am Berg" }[gross(a)] : art === "kirsche" ? "An der Kirsche" : `Am ${NAME[art]}`);
const vor = ([art, a]) => (art === "mauer" ? { Zaun: "den Zaun", Mauer: "die Mauer", Berg: "den Berg" }[gross(a)] : { loch: "das Loch", teich: "den Teich", kirsche: "die Kirsche" }[art]);
const ueber = (a) => (wert(lies(a)) < 0.9 ? "Über den Zaun" : wert(lies(a)) < 30 ? "Über die Mauer" : "Über den Berg");
/** Warum geht es hier nicht weiter? wer: "" oder "kleine"/"große" */
export function grundHtml([art, a, b], h, grund, wer, wie) {
  const m = (t) => `<span class="mathe">${meter(t, wie)}</span>`,
    er = wer ? `Der ${wer} Wichtel` : "Der Wichtel",
    ist = `${er} ist ${m(h)} groß.`;
  if (art === "mauer") return `${ist} ${ueber(a)} kommt er erst ab ${m(a)}.`;
  if (art === "loch") return `${ist} Durch das Loch passt er nur bis ${m(a)}.`;
  if (art === "teich")
    return grund === "klein" ? `${ist} Bis zum ersten Blatt springt er erst ab ${m(a)}.` : `${ist} Die Blätter tragen ihn nur bis ${m(b)}.`;
  return `Die Kirsche hängt in ${m(a)} Höhe. ${er} ist ${m(h)} groß, also zu ${grund === "klein" ? "klein" : "groß"}.`;
}

// ---- Tipps, Stufe 2 und 3 (die Lage dazu kommt aus tipps.js)
const reihe = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} und ${l.at(-1)}`);
export function tippHinHtml(t, wie) {
  if (t.art === "sackgasse")
    return t.passt
      ? "Hier passt zwar noch ein Bogen, aber danach geht es nicht weiter. Geh eine Etappe zurück."
      : "Hier passt kein Bogen mehr. Geh eine Etappe zurück und nimm dort einen anderen.";
  const m = (h) => `<span class="mathe">${meter(h, wie)}</span>`,
    [, a, b] = t.station,
    er = t.wer === null ? "Er" : t.wer ? "Der kleine Wichtel" : "Der große Wichtel",
    ist = `${wo(t.station)}: ${er} ist jetzt ${m(t.h)} groß`,
    soll = {
      wachsen: ` und muss mindestens ${m(a)} groß werden.`,
      schrumpfen: ` und darf höchstens ${m(a)} groß sein.`,
      nichtkleiner: `. Das reicht schon, er darf nur nicht unter ${m(a)} schrumpfen.`,
      nichtgroesser: `. Er passt schon hindurch, er darf nur nicht über ${m(a)} wachsen.`,
      zwischen: ` und muss danach zwischen ${m(a)} und ${m(b ?? a)} groß sein.`,
      genau: ` und muss genau ${m(a)} groß werden.`,
    }[t.soll];
  return `${ist}${soll} ${t.zahl === 1 ? `Von den ${t.von} Bögen schafft das nur einer.` : `Das schaffen ${t.zahl} der ${t.von} Bögen.`}`;
}
export function tippTeilHtml(t, wie) {
  const m = (h) => `<span class="mathe">${meter(h, wie)}</span>`;
  if (t.art === "zurueck") return `Geh ${t.weit === 1 ? "eine Etappe" : `${t.weit} Etappen`} zurück. Nimm dort nicht noch einmal ${bogenHtml(t.bogen)}.`;
  if (t.art === "nimm")
    return `Nimm ${bogenHtml(t.bogen)}. Aus ${reihe(t.hs.map(m))} werden ${reihe(t.neu.map(m))}, das passt ${{ mauer: "für", loch: "durch", teich: "für", kirsche: "für" }[t.station[0]]} ${vor(t.station)}.`;
  if (t.art === "selbst")
    return `Mehr verrät das Spiel in diesem Garten nicht. Rechne einen Bogen nach dem anderen aus, zuerst ${rechnungHtml(t.h, t.bogen, null, wie)}, und vergleiche mit „${grenzeHtml(t.station, wie)}“.`;
  const [erster] = t.boegen,
    warum = erster.grund
      ? ` Aus ${m(erster.h)} würden mit ${bogenHtml(erster.bogen)} ${m(erster.neu)}, das ist zu ${erster.grund === "klein" ? "klein" : "groß"}.`
      : ` Mit ${bogenHtml(erster.bogen)} kommt er hier vorbei, aber danach fehlt der passende Bogen.`;
  return `${t.boegen.length > 1 ? "Diese Bögen kannst" : "Diesen Bogen kannst"} du streichen: ${reihe(t.boegen.map((x) => bogenHtml(x.bogen)))}.${warum}`;
}
