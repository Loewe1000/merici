// knobel-aehn-schatten: Der Flaschengeist. Rote Steine verdoppeln ihn und seinen Abstand zum Stein, blaue halbieren beides. Am Ende sitzt er auf dem Umriss.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type GeistBrett, geistEinwand, type GeistStand, gestreckt, type Lage, steinPasst, steinVon, type Zauber } from "@schule/luecken/src/content/knobel/art-geist";
import type { Level, Rng } from "../../types";
import { merke, reihe } from "../knobel-k5-raetsel/suche";
import { GITTER, ort, type P, punkte, ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { spiegelung } from "./fassungen";

/** Rote Steine, blaue Steine (nicht in Stufe 3), Start und Umriss als x, y, Größe. Jedes gibt es auch gespiegelt. */
const RAETSEL: Record<Level, string> = {
  1: `
    4362 458324 414 242, 5372 843486 412 541, 8464 869545 214 442, 2151 724463 004 432, 1544 649453 124 632, 2674 355362 334 522, 3344 624115 234 412, 8463 142571 522 141,
    3412 715482 322 621, 6694 144675 722 331, 5191 445382 204 522, 6242 733564 114 432, 2181 454254 422 541, 5315 354433 424 342, 3163 714233 312 521, 7131 534474 504 532,
    3423 145472 122 521, 1154 745272 122 521, 2674 114624 432 104, 5445 517584 242 634, 2326 548646 122 431, 3313 519426 222 431, 9684 625143 732 511, 4194 654382 522 124,
    7281 954313 512 541, 5645 963136 442 234, 5483 921174 422 214, 4474 557126 532 451, 4354 818495 322 731, 3566 322421 442 114, 3111 724551 212 531, 5241 731354 312 234`,
  2: `
    234185 455463 104 634, 556222 534284 004 424, 633352 547622 424 034, 611374 939163 114 324, 654452 766325 432 142, 317445 636534 324 104, 553483 165243 432 132,
    638675 444625 632 042, 135376 426285 034 534, 864615 659444 234 004, 255255 634494 234 534, 536424 844682 204 334, 315376 334435 514 134, 931366 553585 414 224,
    615445 657223 432 642, 357586 842693 442 232, 844154 823463 434 504, 827543 842173 422 612, 244472 139133 134 404, 656334 548183 324 614, 163154 354262 224 524,
    425312 336462 424 134, 846271 537341 612 202, 665425 468533 204 604, 952644 638465 232 732, 134394 655473 414 534, 719373 627664 624 134, 114214 623381 114 524,
    125481 845272 024 504, 669444 326425 624 304, 452352 654321 434 304, 412354 321421 422 232`,
  3: `
    6385 741 411, 4466 641 351, 1596 532 352, 2543 541 411, 6541 852 012, 1575 512 352, 2633 622 222, 4375 152 712, 7563 352 712, 2481 652 022, 5111 211 251, 3583 052 832,
    6296 641 351, 6244 241 731, 7461 012 542, 8322 042 602, 4176 421 131, 4224 822 202, 9633 742 112, 7326 112 642, 4145 211 651, 7196 621 131, 4386 531 701, 2543 521 251,
    1486 622 142, 8246 202 642, 7333 221 641, 3495 112 752, 5652 531 251, 3163 421 461, 6615 112 442, 7324 531 751`,
};

/** alle Zugfolgen, die auf dem Umriss enden; in Stufe 3 für jeden Platz des blauen Steins */
const loesungen = merke((json: string): GeistStand[] => {
  const b = JSON.parse(json) as GeistBrett, out: GeistStand[] = [];
  for (const stein of b.frei ? GITTER.filter((p) => steinPasst(b, p)) : [null]) {
    const steine: Zauber[] = [...b.rot.map((_, i): Zauber => [0, i]), ...(b.frei ? [[1, 0] as Zauber] : b.blau.map((_, i): Zauber => [1, i]))], orte = steine.map((z) => steinVon(b, { stein }, z)!);
    const weiter = (lage: Lage, zuege: Zauber[]) => {
      if (zuege.length && lage.every((n, i) => n === b.ziel[i])) out.push({ art: "geist", zuege, ...(b.frei ? { stein } : {}) });
      if (zuege.length < b.zuege) steine.forEach((z, i) => { const neu = gestreckt(lage, orte[i], z[0] ? 0.5 : 2); if (!geistEinwand(b, neu)) weiter(neu, [...zuege, z]); });
    };
    weiter(b.start, []);
  }
  return out;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(" "), um = spiegelung(rng, 10, 7), [start, ziel] = teile.slice(-2).map((s): Lage => { const [x, y, g] = ziffern(s), a = um([x, y]), b = um([x + g, y + g]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), g]; });
  const brett: GeistBrett = { art: "geist", xMax: 10, yMax: 7, rot: punkte(teile[0]).map(um), blau: level === 3 ? [] : punkte(teile[1]).map(um), ...(level === 3 ? { frei: true } : {}), start, ziel, zuege: level === 1 ? 3 : 4 };
  const alle = loesungen(JSON.stringify(brett)), eigen = alle[0], farbe = (z: Zauber) => (z[0] ? "blau" : "rot"), wo = (s: GeistStand, z: Zauber) => ort(steinVon(brett, s, z) as P);
  // Stufe 3: je Platz des blauen Steins ein Tipp
  const tippAlle = level === 3 ? alle.filter((s, i) => alle.findIndex((q) => String(q.stein) === String(s.stein)) === i) : alle;
  const satz = (s: GeistStand) => (level === 3 ? `liegt der blaue Stein bei ${ort(s.stein as P)}` : `geht der erste Zug mit dem ${farbe(s.zuege[0])}en Stein bei ${wo(s, s.zuege[0])}`);
  const drei = tippDrei(tippAlle, eigen, (s) => s, (s) => `Bei jeder Lösung ${satz(s)}.`, (s) => `Bei einer Lösung ${satz(s)}.`);
  let lage = start;
  const schritte = eigen.zuege.map((z) => { lage = gestreckt(lage, steinVon(brett, eigen, z)!, z[0] ? 0.5 : 2); return { zug: `${farbe(z)} bei ${wo(eigen, z)}`, groesse: fmt(lage[2]) }; });
  return knobelAufgabe({
    frage: ["Bring den Geist mit 3 Zügen genau auf den Umriss. Tippe dafür die Steine an.", "Der Umriss ist genauso groß wie der Geist, nur woanders. Bring ihn mit 4 Zügen dorthin.", "Den blauen Stein legst du selbst hin. Bring den Geist dann mit 4 Zügen genau auf den Umriss."][level - 1],
    regelzeile: "Rot: Der Geist wird doppelt so groß und rückt doppelt so weit vom Stein weg. Blau: beides halb.",
    brett, regeln: [{ r: "geist.amZiel" }], loesung: eigen, formeln: true, ablauf: { dauer: level === 1 ? 3 : 4, wann: "geloest" },
    tipps: [
      ["Wie oft musst du halbieren und wie oft verdoppeln, damit die Größe stimmt?", "Wie viele rote und wie viele blaue Züge müssen es sein, damit die Größe am Ende stimmt?", "Was passiert, wenn du an einem Stein halbierst und gleich danach an einem anderen verdoppelst?"][level - 1],
      ["Halbiere an dem Stein, zu dem der Geist hin soll. Schau, wohin die Ecke links unten rutscht.", "Halbiere an einem Stein und verdopple dann an einem anderen. Vergleiche die Lage vorher und nachher mit der Strecke zwischen den Steinen.", "Erst Blau, dann Rot verschiebt den Geist um den Weg vom roten zum blauen Stein. Zwei solche Schritte müssen zum Umriss führen."][level - 1],
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      ["Größe zuerst", "Zweimal Blau, zweimal Rot", "Weg zum Umriss ablesen"].map((titel, i) => ({ titel, text: ["Aus den Größen folgt, wie viele rote und blaue Züge nötig sind.", "Nur dann ist der Geist am Ende so groß wie am Anfang.", `Der Geist muss von ${ort([start[0], start[1]])} nach ${ort([ziel[0], ziel[1]])}. Die Größe bleibt, also zweimal Blau und zweimal Rot.`][i] }))[level - 1],
      ["Vom Umriss aus rückwärts", "Zwei Züge sind eine Verschiebung", "Platz für den Stein"].map((titel, i) => ({ titel, text: ["Vor einem roten Zug war der Geist halb so groß und näher am Stein, vor einem blauen doppelt so groß und weiter weg. Vorwärts und rückwärts treffen sich.", "Erst Blau, dann Rot verschiebt um den Weg vom roten zum blauen Stein. Erst Rot, dann Blau nur um die Hälfte davon.", "Die Wege von den roten Steinen zum blauen müssen zusammen den Weg zum Umriss ergeben. Erst Rot, dann Blau verschiebt nur um die Hälfte."][i] }))[level - 1],
      { titel: "So passt es", text: `Nacheinander: ${schritte.map((s) => s.zug).join(", dann ")}. Danach ist der Geist jeweils ${reihe(schritte.map((s) => s.groesse))} breit.` },
    ],
    ueberraschung: ["Verdoppeln und Halbieren ändern Größe und Platz, die Winkel des Geistes aber nie.", "Erst Blau, dann Rot verschiebt den Geist doppelt so weit wie mit denselben Steinen erst Rot, dann Blau.", "Zweimal verdoppelt, zweimal halbiert: Der Geist ist genauso groß wie am Anfang."][level - 1],
  });
}

export const flaschengeist = raetselBlock("knobel-aehn-schatten", erzeuge);
