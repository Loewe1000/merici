// knobel-geburtstag: Im richtigen Moment. Ein gemischter Stapel, bei welchen Ständen hört man auf? Der Stapel hat ein Gedächtnis: Vom letzten Feld
// rückwärts löst sich der Knoten, einfache Regeln („ab +1 aufhören“) verfehlen das Ziel immer.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { besterPlan, feldName, feldZahlen, type HalteplanBrett, letztesFeld, mitVorzeichen, punkteIn, strom } from "@schule/luecken/src/content/knobel/art-halteplan";
import { alsZahl, type Bruch, bruch, mal, minus, vergleiche } from "@schule/luecken/src/content/knobel/bruch";
import { knapp } from "@schule/luecken/src/content/knobel/knapp";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// rote Karten, schwarze Karten, Punkte je rote, Minuspunkte je schwarze, Ziel in Hundertsteln. Alle Punkte dürfen mit derselben Zahl malgenommen werden.
const LISTEN = [
  eintraege(`331180 231120 322520 323760 421325 2432100 332325 244350 4225120 2453225 33355 245450 4237225 246525 335825 4311165 3432310 3443325 5225250 3453610
  5237440`),
  eintraege(`341130 252175 431210 521375 253210 521410 4323150 255375 4335148 3454350 3465380 4358300 531260 442325 3532180 3543175 4434100 3554150 533790 533810
  3565150 44581 451144 5423125 5434275 45452 4565525 544790 5457400 5458210`),
  eintraege(`231132 321335 232332 321420 233465 241118 331228 421268 33134 421440 2432104 332382 2443122 243410 25115 341210 521374 431328 521458 342350 253280
  431410 254388 531265 44135 3531204 3532145 352322 3543175 4434146`),
];
const FAKTOREN = [1, 2, 3, 4, 5, 10];

/** alle Pläne, die das Ziel erreichen: Jede Entscheidung gegen den besten Plan kostet einen festen Betrag, zusammen höchstens luft */
function plaene(b: HalteplanBrett, luft: Bruch): number[][] {
  const { weiter, wert } = besterPlan(b), ende = letztesFeld(b), out: number[][] = [];
  const geh = (f: number, stopp: number[], rest: Bruch): void => {
    if (out.length >= 24) return;
    if (f === ende) { out.push(stopp); return; }
    const da = strom(b, stopp).da[f];
    if (!da[0]) { geh(f + 1, stopp, rest); return; }
    for (const [plan, w] of [[[...stopp, f], bruch(punkteIn(b, f))], [stopp, weiter[f]]] as [number[], Bruch][]) { const r = minus(rest, mal(da, minus(wert[f], w))); if (r[0] >= 0) geh(f + 1, plan, r); }
  };
  geh(0, [], luft);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, LISTEN[level - 1]), [rot, schwarz, plus1, minus1] = ziffern(eintrag.slice(0, 4)), gross = Math.max(plus1, minus1), k = pick(rng, FAKTOREN.filter((f) => f * gross <= 20 || (f === 10 && gross <= 3)));
  const ziel = (Number(eintrag.slice(4)) * k) / 100, brett: HalteplanBrett = { art: "halteplan", rot, schwarz, punkte: [plus1 * k, -minus1 * k], ...(level === 3 ? { bombe: true as const } : {}) }, ende = letztesFeld(brett);
  const { stopp: eigen, weiter, wert } = besterPlan(brett), mittel = wert[0], alle = plaene(brett, minus(mittel, bruch(Math.round(ziel * 100), 100)));
  // Tipp 3: ein Feld, an dem die Lösung gegen das Gefühl geht
  const merkwuerdig = (stopp: number[]): string => {
    const da = strom(brett, stopp).da, tief = stopp.find((f) => punkteIn(brett, f) <= 0), hoch = da.findIndex((p, f) => p[0] > 0 && f !== ende && !stopp.includes(f) && punkteIn(brett, f) > 0);
    return tief !== undefined ? `hörst du bei ${feldName(brett, tief)} auf, obwohl du nicht im Plus bist.` : hoch >= 0 ? `hörst du bei ${feldName(brett, hoch)} noch nicht auf, obwohl du im Plus bist.` : `hörst du bei ${feldName(brett, stopp[0])} auf.`;
  };
  const drei = tippDrei(alle, eigen, (stopp) => ({ art: "halteplan", stopp }), (l) => `${alle.length > 1 ? "Bei jeder Lösung" : "Bei der Lösung"} ${merkwuerdig(l)}`, (l) => `Bei einer Lösung ${merkwuerdig(l)}`);
  // Beispiel fürs Zurückrechnen: noch eine rote und eine schwarze Karte im Stapel
  const f = ende - 1 - (rot + 1), hier = punkteIn(brett, f), dann = weiter[f], lohnt = vergleiche(dann, bruch(hier)), ganz = punkteIn(brett, ende), zahl = (b: Bruch) => knapp(alsZahl(b), hier);
  return knobelAufgabe({
    frage: `Du deckst den gemischten Stapel Karte für Karte auf. Lege fest, bei welchen Ständen du aufhörst, sodass du im Mittel mindestens ${knapp(ziel)} ${ziel === 1 ? "Punkt" : "Punkte"} hast.`,
    regelzeile: level === 3 ? "Rot führt nach rechts, Schwarz nach unten. Die Bombe beendet alles mit 0 Punkten, das Feld unten rechts mit seinem Stand."
      : "Rot führt nach rechts, Schwarz nach unten, im Feld steht dein Punktestand. Tippst du ein Feld an, hörst du dort auf.",
    brett, regeln: [{ r: "halteplan.mittel", ziel }], loesung: { art: "halteplan", stopp: eigen }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Sieh dir zuerst die Felder ganz am Ende an, wo nur noch eine Karte fehlt. Lohnt sie sich noch?",
      `Rechne rückwärts: Vergleiche in jedem Feld deinen Stand mit dem Mittel aus dem, was ${level === 3 ? "danach kommt. Die Bombe zählt als 0" : "nach der nächsten Karte kommt"}.`,
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Vom Ende her", text: `Bei ${feldName(brett, f)} (Stand ${mitVorzeichen(hier)}) ${level === 3 ? "sind noch eine rote Karte, eine schwarze und die Bombe" : "sind noch eine rote und eine schwarze Karte"} da. Weiter aufdecken bringt im Mittel ${zahl(dann)}, also ${lohnt > 0 ? "lohnt es sich" : lohnt < 0 ? "ist Aufhören besser" : "ist beides gleich gut"}.` },
      { titel: "Feld für Feld", text: "So geht es Reihe für Reihe zurück bis zum Anfang. Jedes Feld bekommt den besseren der beiden Werte." },
      { titel: "Ein Plan", text: "Du hörst zum Beispiel hier auf:", rechnung: eigen.map((x) => { const [r, s] = feldZahlen(brett, x); return `${r} rot, ${s} schwarz: Stand ${mitVorzeichen(punkteIn(brett, x))}`; }) },
      { titel: "Probe", text: "Jeder Stand zählt so oft, wie du dort landest. Im Mittel sind das:", rechnung: [mittel[1] === 1 ? `$${mittel[0]}$` : `$\\frac{${mittel[0]}}{${mittel[1]}} ${100 % mittel[1] ? "\\approx" : "="} ${knapp(alsZahl(mittel)).replace(",", "{,}")}$`] },
    ],
    ueberraschung: level === 3 ? "Tief im Minus ist die Bombe sogar willkommen: Sie setzt dich auf 0."
      : ganz >= 0 ? `Wer alles aufdeckt, hat immer genau ${ganz}. Alles darüber bringt nur der richtige Moment.` : `Wer alles aufdeckt, landet immer bei ${mitVorzeichen(ganz)}. Nur weil du den Moment wählst, bist du im Mittel im Plus.`,
  });
}
export const imRichtigenMoment = raetselBlock("knobel-geburtstag", erzeuge);
