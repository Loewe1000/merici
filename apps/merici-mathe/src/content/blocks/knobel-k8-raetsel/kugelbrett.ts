// knobel-zuf-pascal: Das Kugelbrett. Weichen in ein Nagelbrett bauen, bis in jedem Fach die verlangte Zahl Kugeln landet.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type KugelbrettBrett, kugelZahlen, nagelNr, nagelOrt, nagelZahl } from "@schule/luecken/src/content/knobel/art-kugelbrett";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";

/** Verlangte Kugeln je Fach, dann die Weichen einer Lösung: Nummer des Nagels (reihenweise ab 0) und Richtung; die erste steht in Tipp 3 */
const RAETSEL: Record<Level, string> = {
  1: `0224-5R0R 2132-3L2R 0422-4L0R 1502-5R4L 0251-4R3R 1520-5L4L 1160-4R2L 4121-3L1L 2240-4R0L 4220-3L0L 0332-5R1R 0521-3R1L 0611-4L1R 2411-4L1L 2222-2R1L 1214-5R2R 1142-4R2R
    2051-4R3L 1250-5L2R 2330-5L1L 2312-5R1L 4211-4L1L3L 2204-5R1L2R 4112-5R1L3L 2402-5R1L4L 4022-3L1L2R 2042-4R2R3L 4130-5L1L3L 0314-5R2R3R 1304-5R2R4L 2114-5R2R3L 4031-4R1L3L
    2150-5L2R3L 1124-5R2R4R 0512-5R1L3R`,
  2: `24424-9R1L2R 24352-7L2R3L 14344-5R2R4L 24622-8L1L2R 44521-6L1L4L 22822-9R1L7R 26422-5R1L4L 26242-7L1L2R 44440-4R0L3L 23362-8R5R6L 21562-6L2R4R 26611-8L1L4L 26431-8R1L4L
    23722-8L2R3L 46231-7L1L3L 06352-7L1R5R 16540-8R4L5L 13660-7L2L4R 22660-4R2L3L 05362-8R5R6R 06442-6R1L2R 43630-6L1L5L 03562-6R2R4R 42640-6L0L4R 17062-8R5R7L 02752-7R2R6R
    22570-9L2R6L 07711-8L1L6R 21760-6L2L4R 05722-9R1L3R 28330-7L1L5L 08242-7L0R4L 06811-8L1R4L 22921-7R1L4L 02284-8R0R5R 12580-9L2R4R`,
  3: `286682-8R1L2R7L 464882-8R1L2R6L 446882-aL1L2R8R 268682-cL1L2R8R 246884-7R1L2R5R 268484-cL1L2R5R 256784-8L2R3L5R 266864-eR1L2R8R 229982-bR5R6L8R 464972-bL2R3L6L 287942-bL2R3L8L
    283982-bL5R6L8R 187664-eR5R7L8R 4a8442-5R1L3L4L 268a42-bL1L7R9R 2648a2-dR1L2RcR 2a3872-bL2R3L7L 28a462-cL1L2R7L 27a544-9R1L5R8L 22a882-bR1L2R8R 2882a2-dR1L2R7L 22cc22-dL1L2RbR
    275a62-cR1L5R8R 4aa521-8L1L3L4L 22bb42-aL2R4R8L 48a451-cL1L3L4R 143aa4-cR2R5R8R 246b72-eR3L7R8R 11a8a2-bR2R7L8R 27b462-cL1L5R8R 48a721-8L1L3L4R 245b82-bL2R4R6L 223bc2-aL2R4R8R
    242ac2-8R2R3L4R 22c682-cL2R4RaL 28c352-cL3L7L9R`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, RAETSEL[level].split(/\s+/)).split("-"), quer = coin(rng), ziel = quer ? ziffern(vorn).reverse() : ziffern(vorn), reihen = level + 2, weichen = Array.from({ length: hinten.length / 2 }, (_, i): [number, number] => { const nr = parseInt(hinten[2 * i], 36), [q, p] = nagelOrt(nr); return [quer ? nagelNr(q, q - p) : nr, (hinten[2 * i + 1] === "L") !== quer ? 1 : 2]; }), [tipp] = weichen, [r, k] = nagelOrt(tipp[0]);
  const naegel = Array.from({ length: nagelZahl(reihen) }, (_, i) => weichen.find((w) => w[0] === i)?.[1] ?? 0), brett: KugelbrettBrett = { art: "kugelbrett", reihen, ziel, weichen: weichen.length, tipp: tipp[0] }, { nagel } = kugelZahlen(reihen, naegel), wohin = (w: number) => (w === 1 ? "links" : "rechts");
  // von unten nach oben: was an jeder Reihe ankommen muss, und welche Nägel dort Weichen sind
  const zeilen = Array.from({ length: reihen }, (_, i) => reihen - 1 - i).map((q) => { const an = weichen.filter((w) => nagelOrt(w[0])[0] === q).sort((a, b) => a[0] - b[0]); return { q, kommen: Array.from({ length: q + 1 }, (_, i) => nagel[nagelNr(q, i)]), an: an.map((w) => `Nagel\u00a0${nagelOrt(w[0])[1] + 1} schickt alle nach ${wohin(w[1])}`) }; });
  return knobelAufgabe({
    frage: `${["Acht", "Sechzehn", "Zweiunddreißig"][level - 1]} Kugeln fallen durch das Brett. Baue ${weichen.length} Weichen ein, sodass in jedem Fach im Schnitt die gezeigte Zahl landet.`,
    regelzeile: "Nagel: mit der Wahrscheinlichkeit 1/2 nach links, sonst nach rechts. Weiche: immer in Pfeilrichtung.",
    brett, loesung: { art: "kugelbrett", naegel }, regeln: [{ r: "kugelbrett.passt" }], formeln: true, ablauf: { dauer: 2.4 + 0.3 * level }, anzeige: [{ name: "Weichen", wert: { m: "kugelbrett.weichen" }, ziel: weichen.length }],
    tipps: [
      ["Lass die Kugeln erst einmal ohne Weichen fallen. Welche Fächer bekommen zu viel, welche zu wenig?", "Ins linke Fach fallen Kugeln nur vom linken Nagel der letzten Reihe. Wie viele waren dort?", "Welche Fächer sind für ein Brett ohne Weichen viel zu voll? Von dort nach oben denken."][level - 1],
      ["Fange unten an. Von welchen Nägeln kann eine Kugel ins äußerste Fach fallen?", "Rechne von unten nach oben zurück. Wo passt „die Hälfte links, die Hälfte rechts“ nicht?", "Schreibe an die Nägel der letzten Reihe, wie viele Kugeln ankommen müssen. Dann dasselbe für die Reihe darüber."][level - 1],
      `Bei einer Lösung schickt Nagel\u00a0${k + 1} in Reihe\u00a0${r + 1} alle nach ${wohin(tipp[1])}.`,
    ],
    weg: [
      { titel: "Von unten nach oben", text: "Das äußerste Fach bekommt nur von einem Nagel Kugeln. Von dort rechnet man Reihe für Reihe zurück, wie viele Kugeln ankommen müssen." },
      ...zeilen.filter((s) => s.q > 0 || s.an.length).map((s) => ({ titel: `Reihe ${s.q + 1}`, text: `${s.q === 0 ? `Hier kommen alle ${2 ** reihen} an` : `Hier müssen ${s.kommen.slice(0, -1).join(", ")} und ${s.kommen.at(-1)} ankommen`}. ${s.an.length ? `${s.an.join(", ")}.` : "Ohne Weiche teilt sich alles zur Hälfte."}` })),
    ],
    ueberraschung: `Ohne Weichen landen im Schnitt ${["1, 3, 3 und 1 Kugel", "1, 4, 6, 4 und 1 Kugel", "1, 5, 10, 10, 5 und 1 Kugel"][level - 1]} in den Fächern.`,
  });
}

export const kugelbrett = raetselBlock("knobel-zuf-pascal", erzeuge);
