// knobel-qlgs-raetsel: Am Scanner vorbei. Gesucht ist eine Änderung des Koffers, die auf jedem Strahl die Summe 0 hat: eine Lösung des homogenen Gleichungssystems.
// Fassungen: Koffer spiegeln, quadratische auch kippen. Dabei tauschen die schrägen Richtungen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { fachText, type ScannerBrett, strahlen } from "@schule/luecken/src/content/knobel/art-scanner";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Fächer zeilenweise, x = Kugel in einem roten Fach; fünf Zeilen. Stufe 2: vorn die schräge Richtung
const ZWEI = eintraege(`00x0100010111110100000x00 0010000001010x1001000110x 001010000011110011001x00x x10010010000000x101000101 100110x00001010x101011010 00101010000100110x1101x00
  0110001100x1000x100011011 10101x01001x1000010110001 10100x10011011x0010101000 101111100x010x10000000100 0110x110010011001x0000000 00000000010111011000x00x1
  101101x101111000000x10000 0011010101000011001000xx0 0001000111011000110x10x10 x01100111000x011000000110 001000000110x10011000x100 00001010x110010010x000100
  1000x101001x0110000001010 010000001011100x001011x01 001001010111001101x10000x 00xx100010011111110010000 1010x1100x010000001100100 10101001100110010xx000011
  x10010110000100x000010101 0111011x00010000011x00100 000011x0011000x1001011101 00010010010x000100010101x 000100x01000111001x000100 1x011000110x0000000101100`);
const SCHRAEG = eintraege(`e0x11000011111000100011001 e101x011010110110100000100 e0000000001011101011110x10 d100x000010011100010001101 d011100001000x001001100011 e0110011110100101000101x01
  e1000100x10100000111011100 e0010110010x00011101101000 e10010001111010001000001x1 d011010010101010001x001010 e11000000x0010110100110100 e00x0110111001101001110100
  e1000x01100111101101000100 d0000001011010011100010x10 e000101100101111x000010110 d10010111011101001x0000101 d011110010000001x010010111 e0011000001100111x10001011
  d10000000x1111101111010010 e1x00000011111010011100000 d100110111011100010010x001 e0x10001110101101100001011 d0100000011011x00110101101 e11110000x0010111000100001
  e0001110001100001x01001100 e001x111100010100000110101 e0001001001001101011000x01 e010100010100x101000110001 dx001010110100000010011100 d100011100100x011100111100`);
const ALLE = eintraege(`0000x1111000000011101001001110 01011011111010100x0000011 00x1011000011110101000010 11101011x100100001110100001100 110101011010001000111x010 0x00101011100001010100100
  001010001111110010x010011 00010111010100011110100010x010 101x011100000010101011011 00x0100001010100001011111 010110010010001011001x010 000011101011111010000x01110101
  0110x0111100010001000100001010 1100110011100x0001001111011010 100011011010010101x00100001110 1010110001010100001x11001 10100001001001100010011x011000
  11101000x1110000001000011 10111x0011011100001101100 00010111010101111001001110x010 01011000011001110010011101x101 0011111010101001000101111x0110 11010011010010x1010000111
  000101001111100000x101101 101100101010101111010x00010010 110010011010000x10110001001101 10111010110110001x011100010110 00110x0000010101001101100 01001001111x0000001111001
  1110010101x0111001101000101010`);

/** alle Koffer mit denselben Zählungen und leeren roten Fächern: Fach für Fach, solange kein Strahl zu viel hat oder zu wenig werden kann */
function koffer(b: ScannerBrett): number[][] {
  const alle = strahlen(b), durch = b.kugeln.map((_, i) => alle.flatMap((s, k) => (s.faecher.includes(i) ? [k] : []))), offen = alle.map((s) => s.faecher.reduce((q, i) => q + b.kugeln[i], 0)), platz = alle.map((s) => s.faecher.length), out: number[][] = [], w: number[] = [];
  const weiter = (i: number) => {
    if (i === b.kugeln.length) { out.push([...w]); return; }
    for (const k of b.rot.includes(i) ? [0] : [0, 1]) {
      for (const s of durch[i]) { offen[s] -= k; platz[s]--; }
      if (durch[i].every((s) => offen[s] >= 0 && offen[s] <= platz[s])) { w.push(k); weiter(i + 1); w.pop(); }
      for (const s of durch[i]) { offen[s] += k; platz[s]++; }
    }
  };
  weiter(0);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, level === 1 ? ZWEI : level === 2 ? SCHRAEG : ALLE), z = level === 2 ? roh.slice(1) : roh, n = z.length / 5, quer = coin(rng), hoch = coin(rng), kippen = n === 5 && coin(rng);
  const f = z.split("").map((_, i) => { const x = i % n, y = Math.floor(i / n), a = kippen ? y : x, c = kippen ? x : y; return z[(hoch ? 4 - c : c) * n + (quer ? n - 1 - a : a)]; });
  // eine einzelne Spiegelung vertauscht die schrägen Richtungen, Kippen nicht
  const richtungen = level === 1 ? "zs" : level === 3 ? "zsde" : `zs${(quer !== hoch) === (roh[0] === "d") ? "e" : "d"}`;
  const brett: ScannerBrett = { art: "scanner", spalten: n, kugeln: f.map((c) => (c === "0" ? 0 : 1)), rot: f.flatMap((c, i) => (c === "x" ? [i] : [])), richtungen };
  const alle = koffer(brett), weg = (k: number[]) => k.flatMap((x, i) => (x < brett.kugeln[i] ? [i] : [])), neu = (k: number[]) => k.flatMap((x, i) => (x > brett.kugeln[i] ? [i] : [])), wenig = Math.min(...alle.map((k) => neu(k).length)), eigen = pick(rng, alle.filter((k) => neu(k).length === wenig));
  const satz = (k: number[]) => { const q = neu(k); return `kommt eine Kugel nach ${fachText(brett, q[0])} und eine nach ${fachText(brett, q.at(-1)!)}. Insgesamt wandern ${q.length} Kugeln.`; };
  const drei = tippDrei(alle, eigen, (kugeln) => ({ art: "scanner" as const, kugeln }), (k) => `Es ${satz(k)}`, (k) => `Bei einer Lösung ${satz(k)}`), zwei = brett.rot.length > 1;
  return knobelAufgabe({
    frage: `Der Scanner zählt die Kugeln entlang jedes Strahls. Räume den Koffer um, sodass sich keine Zählung ändert, aber ${zwei ? "die zwei roten Fächer leer sind" : "das rote Fach leer ist"}.`,
    regelzeile: `Strahlen laufen durch jede Zeile${level === 1 ? " und jede Spalte" : level === 3 ? ", jede Spalte und schräg in beide Richtungen" : `, jede Spalte und schräg nach rechts ${richtungen[2] === "e" ? "oben" : "unten"}`}. In jedes Fach passt eine Kugel.`,
    brett, regeln: [{ r: "scanner.rot" }, { r: "scanner.still" }], loesung: { art: "scanner", kugeln: eigen }, formeln: true, ablauf: { dauer: level === 1 ? 2.4 : 3.6 },
    tipps: [
      `Nimm ${zwei ? "eine Kugel aus einem roten Fach" : "die Kugel aus dem roten Fach"}. Welche Strahlen merken das, und was brauchen sie zum Ausgleich?`,
      "Betrachte nur die Änderung. Notiere −1, wo eine Kugel verschwindet, und +1, wo eine dazukommt. Auf jedem Strahl muss die Summe 0 sein.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Nur die Änderung", text: "Man schreibt statt der Kugeln nur die Änderungen auf, −1 für weg und +1 für neu. Auf jedem Strahl müssen sie sich aufheben." },
      { titel: "Kreis schließen", text: "Vom roten Fach aus zieht jede Änderung die nächste nach sich, bis sich der Kreis schließt." },
      { titel: "Diese Kugeln verschwinden", text: weg(eigen).map((i) => fachText(brett, i)).join("\n") },
      { titel: "Diese kommen dazu", text: neu(eigen).map((i) => fachText(brett, i)).join("\n") },
    ],
    ueberraschung: level === 1 ? "Zu deinen Zählungen gehören mindestens zwei Koffer. Das Gleichungssystem dahinter hat keine eindeutige Lösung." : level === 2 ? "Auch drei Richtungen genügen nicht, um in den Koffer zu sehen." : "Selbst vier Richtungen genügen nicht. Ein Computertomograf misst deshalb aus Hunderten von Richtungen und löst ein riesiges Gleichungssystem.",
  });
}
export const amScannerVorbei = raetselBlock("knobel-qlgs-raetsel", erzeuge);
