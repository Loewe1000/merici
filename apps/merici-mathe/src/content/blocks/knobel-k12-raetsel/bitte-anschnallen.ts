// knobel-qschar-knick: Bitte anschnallen. Eine Bahn aus Parabelstücken ohne Knick: Jede Steigung hängt von der vorigen ab, darum liegt die Ursache einer zu
// steilen Stelle weiter vorn. Der Generator baut eine sanfte Bahn und verstellt eine oder zwei Stützen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type AnschnallenBrett, geaendert, sanfteBahnen, steigungen } from "@schule/luecken/src/content/knobel/art-anschnallen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, randInt, sample } from "../util-knobel5";
import { oft, reihe } from "./oft";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

const HOCH = 7, STUETZEN = [7, 8, 9], AENDERN = [1, 2, 2], STEIL = [2, 2, 1], VIELE = [2, 5, 3];

function rohes(level: Level, rng: Rng): { brett: AnschnallenBrett; alle: number[][]; zuSteil: number } | null {
  const n = STUETZEN[level - 1], k = AENDERN[level - 1], steil = STEIL[level - 1], s = Array.from({ length: n }, (_, i) => (i === 0 || i === n - 1 ? 0 : randInt(rng, -steil, steil))), h = [randInt(rng, 0, HOCH)];
  for (let i = 1; i < n; i++) h.push(h[i - 1] + s[i] + s[i - 1]);
  if (Math.min(...h) < 0 || Math.max(...h) > HOCH || Math.max(...h) - Math.min(...h) < 3 || s.filter((x) => !x).length > n / 2) return null;
  // Stützen 2 bis n − 1: einige verstellen, andere bekommen ein Schloss
  const [...wahl] = sample(rng, Array.from({ length: n - 2 }, (_, i) => i + 1), k + level - 1), verstellt = wahl.slice(0, k), hoehen = h.map((x, i) => { if (!verstellt.includes(i)) return x; const y = randInt(rng, 0, HOCH - 1); return y >= x ? y + 1 : y; });
  const da = steigungen(hoehen), zuSteil = da.findIndex((x) => Math.abs(x) > steil);
  if (zuSteil < 0 || da.some((x) => Math.abs(x) > 9)) return null;
  const brett: AnschnallenBrett = { art: "anschnallen", hoehen, fest: [1, ...wahl.slice(k).map((i) => i + 1).sort((a, b) => a - b)], hoechstens: HOCH, steil, bestes: k }, alle = sanfteBahnen(brett, k), wo = alle.map((l) => geaendert(brett, l));
  // k Stützen sind wirklich nötig, und an der zu steilen Stelle selbst zu drehen hilft nicht
  if (!alle.length || alle.length > VIELE[level - 1] || wo.some((w) => w.length < k || w.every((i) => i >= zuSteil))) return null;
  if (level === 3 && wo.every((w) => w[1] - w[0] === 1) && coin(rng)) return null;
  return { brett, alle, zuSteil };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { brett, alle, zuSteil } = oft(() => rohes(level, rng)), { hoehen, steil } = brett, eigen = pick(rng, alle), wo = geaendert(brett, eigen), stand = (h: number[]) => ({ art: "anschnallen" as const, hoehen: h });
  // eine Stütze, die in jeder Lösung vorkommt, sonst die erste der jeweiligen
  const immer = wo.find((i) => alle.every((l) => l[i] !== hoehen[i])), nr = (l: number[]) => (immer ?? geaendert(brett, l)[0]) + 1, vorn = level === 1 ? "Es reicht, eine einzige Stütze zu ändern" : "Es reichen zwei Stützen";
  const drei = tippDrei(alle, eigen, stand, (l) => (level === 1 ? `${vorn}: Stütze ${nr(l)}.` : `${vorn}. Stütze ${nr(l)} gehört dazu.`), (l) => (level === 1 ? `${vorn}, zum Beispiel Stütze ${nr(l)}.` : `${vorn}. Bei einer Lösung gehört Stütze ${nr(l)} dazu.`));
  return knobelAufgabe({
    frage: `Ändere so wenige Stützen wie möglich, bis die Bahn nirgends steiler als ${steil} ist und am Ende waagerecht ankommt.`,
    regelzeile: `Zwischen zwei Stützen liegt immer ein Parabelstück, nirgends ist ein Knick. Am Start ist die Bahn waagerecht.${level > 1 ? " Stützen mit Schloss bleiben." : ""}`,
    brett, regeln: [{ r: "anschnallen.sanft" }, { r: "anschnallen.wenige", weiter: true }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.2 },
    tipps: [
      "Zieh an einer Stütze und schau, welche Steigungen sich ändern. Ändert sich auch etwas davor?",
      "Von Stütze zu Stütze gilt: Steigung vorn und Steigung hinten ergeben zusammen genau den Höhenunterschied. Geh damit vom Start aus weiter und such die Stelle, ab der es schiefgeht.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Parabelstück", text: "Bei einem Parabelstück ist die mittlere Steigung der Mittelwert der Steigungen an den Enden. Die Stützen stehen 2 auseinander, darum gilt:", rechnung: ["Steigung vorn + Steigung hinten = Höhenunterschied"] },
      { titel: "Eine hängt an der anderen", text: `Damit folgt jede Steigung aus der vorigen. Eine Änderung vorn schaukelt sich mit wechselndem Vorzeichen durch die ganze Bahn. Vorher waren es:`, rechnung: [reihe(steigungen(hoehen))] },
      { titel: "Ändern", text: "So passt es:", rechnung: wo.map((i) => `Stütze ${i + 1} von ${hoehen[i]} auf ${eigen[i]}`) },
      { titel: "Probe", text: "Die Steigungen sind dann:", rechnung: [reihe(steigungen(eigen))] },
    ],
    ueberraschung: level === 1 ? `Die zu steile Stelle lag erst an Stütze ${zuSteil + 1}, geändert hast du eine weiter vorn.` : level === 2 ? "Hebst du eine Stütze um 1, ändern sich alle Steigungen hinter ihr um 2, abwechselnd nach oben und nach unten."
      : "Eine Änderung klingt nie ab, sie schaukelt gleich stark bis zum Ende. Darum setzt man glatte Kurven meist aus Stücken dritten Grades zusammen.",
  });
}
export const bitteAnschnallen = raetselBlock("knobel-qschar-knick", erzeuge);
