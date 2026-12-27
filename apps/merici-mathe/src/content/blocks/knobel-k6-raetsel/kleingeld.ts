// knobel-klassenfahrt: Zu viel Kleingeld. Am Automaten so bezahlen, dass danach möglichst wenige Münzen im Geldbeutel sind.
import { knobelAufgabe, type Stand } from "@schule/luecken/src/content/knobel";
import { euro, muenze, wechselgeld, type MuenzBrett } from "@schule/luecken/src/content/knobel/art-muenzen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";

/** „Preise: Münzen“ in Cent */
const liste = (text: string) => text.split("|").map((s) => { const [preise, muenzen] = s.split(":"); return { preise: preise.trim(), muenzen: muenzen.trim() }; });
const SIEBEN = liste(`125: 200 200 50 50 10 10 5 | 165: 200 100 100 10 10 10 5 | 180: 200 100 100 50 10 10 10 | 125: 200 20 20 20 10 10 5 | 120: 200 100 100 100 50 20 20
  | 145: 200 100 100 100 50 20 10 | 330: 200 200 200 20 10 5 5 | 100: 200 100 100 20 20 20 10 | 295: 200 100 100 50 20 10 5 | 365: 200 200 200 50 20 10 5
  | 260: 200 100 100 100 20 10 10 | 200: 200 100 100 50 20 10 10 | 415: 200 200 200 100 100 50 5 | 205: 200 200 200 50 50 20 5
  | 280: 200 200 200 20 20 10 5 | 180: 200 50 20 20 20 10 10 | 270: 200 200 200 20 10 10 5 | 285: 200 200 50 50 50 20 10 | 170: 200 100 100 20 10 5 5
  | 200: 200 200 100 20 10 5 5 | 160: 200 50 20 20 20 5 5 | 200: 200 100 50 20 20 10 5 | 190: 200 100 100 50 50 20 10 | 190: 200 200 20 10 10 5 5
  | 290: 200 200 200 50 50 20 10 | 190: 200 100 100 50 10 5 5 | 145: 200 100 50 50 50 5 5 | 300: 200 200 100 50 5 5 5 | 245: 200 50 50 20 10 5 5
  | 200: 200 100 50 20 10 5 5 | 140: 200 200 200 50 20 5 5 | 175: 200 50 50 20 20 10 5 | 165: 200 100 50 50 5 5 5 | 175: 200 50 20 10 10 5 5
  | 150: 200 50 50 20 20 10 5 | 290: 200 200 100 50 20 5 5 | 180: 200 200 50 20 10 5 5 | 150: 200 100 100 100 50 50 10 | 255: 200 200 100 100 100 20 5
  | 160: 200 50 50 10 10 5 5 | 185: 200 200 50 20 10 10 5 | 195: 200 100 100 50 20 10 5 | 250: 200 50 50 20 10 10 5 | 150: 200 200 20 20 10 5 5
  | 130: 200 20 20 10 5 5 5`);
const NEUN = liste(`450: 200 200 200 50 50 20 10 10 5 | 205: 200 50 20 20 20 10 10 10 5 | 295: 200 200 100 50 50 20 10 5 5 | 285: 200 100 100 50 50 50 10 10 5
  | 210: 200 200 100 20 10 10 10 5 5 | 120: 200 100 100 50 50 50 20 20 10 | 400: 200 200 100 50 20 20 10 5 5 | 385: 200 200 200 100 100 20 20 10 10
  | 340: 200 200 100 100 100 50 20 5 5 | 245: 200 200 100 100 50 50 10 10 5 | 115: 200 100 100 50 20 10 10 10 5 | 105: 200 100 100 50 50 50 20 20 10
  | 275: 200 200 100 100 20 10 10 10 5 | 115: 200 200 100 100 100 20 20 20 5 | 440: 200 200 100 100 50 20 10 5 5 | 250: 200 200 100 100 50 50 10 10 5
  | 195: 200 100 100 50 20 10 10 10 5 | 210: 200 200 200 50 50 10 10 5 5 | 290: 200 200 100 100 50 10 10 10 5 | 370: 200 200 100 100 20 10 10 10 5
  | 295: 200 200 200 100 20 20 20 10 10 | 105: 200 200 100 100 20 20 20 10 10 | 225: 200 200 100 100 50 50 10 5 5 | 150: 200 100 50 50 20 10 10 5 5
  | 125: 200 200 100 100 50 50 50 10 5 | 165: 200 200 50 50 20 20 20 10 5 | 205: 200 50 50 50 20 20 20 10 5 | 105: 200 100 50 50 20 10 10 5 5
  | 155: 200 200 200 100 100 100 50 50 10 | 280: 200 100 100 20 20 10 10 5 5 | 280: 200 200 200 100 100 50 10 5 5 | 210: 200 200 100 100 20 10 10 10 5
  | 150: 200 200 200 100 50 50 50 10 10 | 230: 200 200 50 50 50 20 20 10 5 | 205: 200 200 200 100 50 20 20 10 5 | 195: 200 200 100 20 20 20 10 10 5
  | 150: 200 50 20 20 10 10 10 5 5 | 200: 200 200 100 100 20 10 10 10 5 | 465: 200 200 200 100 100 20 20 10 5 | 200: 100 100 50 50 50 20 10 10 5
  | 190: 200 50 20 20 20 10 10 5 5 | 310: 200 200 100 20 20 20 10 10 5 | 190: 200 50 20 20 20 10 10 10 5 | 245: 200 100 100 50 50 20 10 5 5
  | 305: 200 200 100 20 20 20 10 10 5`);
const DOPPELT = liste(`80 120: 100 100 100 50 20 20 10 10 | 105 185: 200 100 50 50 20 10 5 5 | 270 140: 200 200 100 50 50 10 10 10 | 75 110: 200 100 100 100 50 20 10 5
  | 145 135: 200 100 50 20 10 10 5 5 | 150 190: 200 100 50 20 10 10 5 5 | 145 105: 200 200 50 50 20 20 5 5 | 85 355: 200 200 50 50 20 10 10 5
  | 190 255: 200 200 50 50 20 20 10 5 | 230 140: 200 200 50 50 50 20 10 10 | 195 220: 200 200 100 100 20 20 20 5 | 160 215: 200 200 50 20 20 20 10 5
  | 80 160: 200 100 20 20 20 10 10 10 | 170 185: 200 100 50 50 20 20 10 5 | 190 125: 200 200 50 20 20 10 10 5 | 80 290: 200 100 100 20 20 10 10 10
  | 225 90: 200 100 100 50 50 20 10 5 | 270 195: 200 200 100 20 20 10 10 5 | 175 95: 100 100 50 50 50 20 5 5 | 140 285: 200 200 50 50 20 10 10 5
  | 105 70: 100 100 50 50 50 20 10 5 | 180 270: 200 200 200 50 20 20 5 5 | 215 155: 200 200 50 50 50 20 5 5 | 120 195: 200 100 100 50 50 20 10 5
  | 305 180: 200 200 100 50 10 10 10 5 | 235 370: 200 200 200 100 20 20 10 5 | 280 95: 200 200 100 50 20 10 10 5 | 95 135: 100 100 100 50 50 20 10 5
  | 270 90: 200 100 50 50 50 10 10 10 | 160 130: 200 100 20 20 20 10 10 10 | 190 200: 200 200 100 50 50 20 10 10 | 200 155: 200 200 100 50 20 20 10 5
  | 215 95: 200 100 50 20 20 20 5 5 | 320 175: 200 200 100 50 20 10 10 10 | 245 165: 200 200 50 20 20 10 5 5 | 130 215: 200 100 50 50 20 20 5 5
  | 350 200: 200 200 100 50 50 50 5 5 | 155 185: 200 100 50 20 10 10 5 5 | 170 300: 200 200 100 50 10 10 5 5 | 190 155: 200 100 100 50 20 10 10 5
  | 180 115: 100 100 100 20 20 10 10 5 | 245 80: 200 100 100 20 20 20 10 5 | 295 160: 200 200 100 20 20 20 10 5 | 170 245: 200 200 50 50 20 20 20 5
  | 195 170: 200 200 50 20 20 10 10 5`);

type Weg = { faecher: number[][]; danach: number; zurueck: number[][] };
/** Alle besten Arten zu bezahlen, gleiche Münzen nur einmal */
const beste = merke((preise: string, muenzen: string, schlitze: number): Weg[] => {
  const preis = preise.split(" ").map(Number), cent = muenzen.split(" ").map(Number), wege: Weg[] = [], faecher = preis.map((): number[] => []), summe = preis.map(() => 0), da = new Set<string>();
  let wenigste = 99;
  const lege = (k: number) => {
    if (k === cent.length) {
      if (summe.some((s, i) => s < preis[i])) return;
      const zurueck = summe.map((s, i) => wechselgeld(s - preis[i])), danach = cent.length - faecher.flat().length + zurueck.flat().length, art = faecher.map((f) => f.map((i) => cent[i]).join()).join("/");
      if (danach > wenigste || (danach === wenigste && da.has(art))) return;
      if (danach < wenigste) { wenigste = danach; wege.length = 0; da.clear(); }
      da.add(art);
      wege.push({ faecher: faecher.map((f) => [...f]), danach, zurueck });
      return;
    }
    for (let i = 0; i < preis.length; i++) if (faecher[i].length < schlitze) { faecher[i].push(k); summe[i] += cent[k]; lege(k + 1); faecher[i].pop(); summe[i] -= cent[k]; }
    lege(k + 1);
  };
  lege(0);
  return wege;
});
const komma = (cent: number) => (cent / 100).toFixed(2).replace(".", ",");
const eineMuenze = (cent: number) => `eine Münze zu ${muenze(cent)}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const { preise, muenzen: text } = pick(rng, level === 1 ? SIEBEN : level === 2 ? NEUN : DOPPELT), preis = preise.split(" ").map(Number), muenzen = text.split(" ").map(Number), schlitze = level === 2 ? 5 : 4, zwei = level === 3;
  const wege = beste(preise, text, schlitze), muster = wege.find((w) => w.zurueck.flat().length) ?? wege[0], stand = (w: Weg): Stand => ({ art: "muenzen", faecher: w.faecher }), cent = (f: readonly number[]) => f.map((k) => muenzen[k]), summe = (f: readonly number[]) => cent(f).reduce((a, b) => a + b, 0);
  const brett: MuenzBrett = { art: "muenzen", muenzen, schlitze, automaten: preis.map((p, i) => ({ ware: i ? "Brezeln" : "Saft", preis: p })) };
  const verrat = (w: Weg): string => (zwei ? `Bei einer besten Lösung wirfst du beim Saft ${aufzaehlung(cent(w.faecher[0]).map(muenze))} ein.` : w.zurueck[0].length ? `Bei einer besten Lösung ${w.zurueck[0].length === 1 ? "kommt" : "kommen"} ${aufzaehlung(w.zurueck[0].map(eineMuenze))} zurück.` : "Bei einer besten Lösung kommt nichts zurück.");
  const plus = (i: number) => (muster.zurueck[i].length ? [komma(preis[i]), ...muster.zurueck[i].map(komma)] : cent(muster.faecher[i]).map(komma)).join(" + ") + ` = ${komma(summe(muster.faecher[i]))}`, eine = muster.zurueck[0].length === 1, betrag = euro(summe(muster.faecher[0]));
  const einwurf = (i: number) => aufzaehlung(cent(muster.faecher[i]).map(muenze));
  return knobelAufgabe({
    frage: zwei ? "Bezahle Saft und Brezeln mit jeweils höchstens 4 Münzen. Danach sollst du möglichst wenige Münzen haben."
      : `Der Saft kostet ${euro(preis[0])}. Wirf höchstens ${schlitze} Münzen ein. Danach sollst du möglichst wenige Münzen haben.`,
    brett, loesung: stand(muster), formeln: true,
    regeln: [{ r: "muenzen.bezahlt" }, { r: "bestes", wert: { m: "muenzen.danach" }, ziel: muster.danach, richtung: "klein", satz: "Du hast danach {ist} Münzen. Es geht mit weniger." }],
    regelzeile: zwei ? "Zurück kommen immer so wenige Münzen wie möglich. Rückgeld kannst du nicht wieder einwerfen." : "Der Automat gibt immer so wenige Münzen wie möglich zurück.",
    anzeige: [{ name: "Münzen danach", wert: { m: "muenzen.danach" }, bisher: "klein", erst: "geprueft" }],
    ablauf: { dauer: 1.8 },
    tipps: [
      ...(level === 1 ? ["Wirf einmal mehr ein als nötig. Was kommt zurück?", `Zähle zum Preis ${eine ? "eine einzelne Münze" : "zwei Münzen"} dazu. Kannst du diesen Betrag einwerfen?`] as const
        : level === 2 ? ["Wie viele Münzen wirst du los, wie viele kommen zurück?", `Zähle zum Preis ${eine ? "eine einzelne Münze" : "zwei Münzen"} dazu. Kannst du diesen Betrag mit 5 Münzen legen?`] as const
          : ["Beide Automaten zusammen nehmen acht Münzen. Wie viele kommen dann zurück?", muster.zurueck.every((z) => z.length === 1) ? "Zähle zu jedem Preis eine einzelne Münze dazu. Welche dieser Beträge kannst du mit vier Münzen legen?" : "Fang mit einem Automaten an. Bei welchen Beträgen gibt er höchstens eine Münze zurück?"] as const),
      verrat(muster),
    ],
    tippJeLoesung: wege.map((w) => ({ loesung: stand(w), tipp: verrat(w) })),
    weg: zwei
      ? preis.map((_, i) => ({ titel: i ? "Brezeln" : "Saft", text: `Wirf ${einwurf(i)} ein. ${muster.zurueck[i].length ? `Zurück ${muster.zurueck[i].length === 1 ? "kommt" : "kommen"} ${aufzaehlung(muster.zurueck[i].map(eineMuenze))}.` : "Das passt genau."}`, rechnung: [plus(i)] }))
      : [
        { titel: "Viel loswerden, wenig zurückbekommen", text: `Wer ${schlitze} Münzen einwirft und nur ${eine ? "eine" : "wenige"} zurückbekommt, wird am meisten los.` },
        { titel: `Preis plus ${eine ? "eine Münze" : "Wechselgeld"}`, text: `${eine ? "Kommt" : "Kommen"} ${aufzaehlung(muster.zurueck[0].map(eineMuenze))} zurück, dann wirfst du ${betrag} ein.`, rechnung: [plus(0)] },
        { titel: "Geht das mit deinen Münzen?", text: `Ja, mit ${einwurf(0)}. Danach hast du ${muster.danach} Münzen.` },
      ],
    ueberraschung: "Weniger Münzen gehen nicht.",
    ueberraschungen: [{ text: "Zu viel eingeworfen und trotzdem am wenigsten Kleingeld übrig.", wenn: [{ r: "muenzen.zuviel" }] }],
  });
}

export const kleingeld = raetselBlock("knobel-klassenfahrt", erzeuge);
