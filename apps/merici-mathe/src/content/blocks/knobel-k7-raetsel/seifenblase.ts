// knobel-kons-schatz: Die Seifenblase. Mitten finden, von denen aus eine wachsende Blase alles im selben Moment berührt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { beruehrt, type SetzenBrett } from "@schule/luecken/src/content/knobel/art-setzen";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { BRETT, ort, punkte } from "./gitterpunkte";

/** Nadeln (Stufe 1 zwei, sonst eine), Wände als je zwei Punkte, dann alle Mitten; Tipp 3 nennt die erste */
const RAETSEL: Record<Level, string> = {
  1: `0310a0a7.53 53713037.51 44863037.81 33609097.63 042200a0.02 456703a3.65 26a201a1.76 15446067.10 16456067.11 17809097.43 26538087.56 24a005a5.50
    033006a6.33 14520007.57 214506a6.71 278147a1.10 20970007.54 21870167.90 67a50527.50 60a20220.57 309650a5.27 054787a5.50 40a20220.57 026080a2.57
    056787a5.50`,
  2: `4402a2.0724436487 6206a6.2264a2 85a0a7.51838795 644047.54626690 546067.11175355 5604a4.365576 456067.11434755 0402a2.032447 1100a0.012145
    526067.155153 370660.2655a6 520167.304374 7630a7.076587 440440.263362 8367a3.127492 320167.2143a1 242097.023346 352097.134457 8147a1.107290
    8460a4.157395 230347.123492 350660.2644a6`,
  3: `5307a76397.1355 2466900226.4045 2200a004a4.0242 140007a0a7.5157 3302264076.2145 6400a074a0.2462 7200a004a4.5292 3300076067.3036 4420276067.4246
    4520276067.4347 4300074285.2347 6430379097.6167 5316406690.4561 4400a00034.4284 63a0a72562.6783 65202766a3.4561 4310177077.4046 5210175194.3256
    7577a10137.5156 6567910327.4146 6414773093.4385`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [links, rechts] = pick(rng, RAETSEL[level].split(/\s+/)).split("."), p = punkte(links), nadeln = p.slice(0, level === 1 ? 2 : 1), w = p.slice(nadeln.length), alle = punkte(rechts), M = alle[0];
  const waende = Array.from({ length: w.length / 2 }, (_, i) => ({ von: w[2 * i], bis: w[2 * i + 1] })), quer = ({ von: a, bis: b }: (typeof waende)[0]) => [b[0] - a[0], b[1] - a[1]];
  const [u, v] = [quer(waende[0]), quer(waende.at(-1)!)], parallel = u[0] * v[1] === u[1] * v[0], linie = parallel ? "Mittellinie zwischen den Wänden" : "Winkelhalbierenden der Wände";
  const brett: SetzenBrett = { ...BRETT, zeigt: "blasen", linien: waende, fest: nadeln.map((bei) => ({ bei })), ...(level === 3 ? {} : { gesucht: level === 1 ? 1 : 3 }), wort: ["Mitte", "Mitten"] };
  const r = beruehrt(brett, M).r, weit = Math.abs(r - Math.round(r)) < 1e-9 ? fmt(Math.round(r)) : `etwa ${fmt(Math.round(r * 10) / 10)}`;
  return knobelAufgabe({
    frage: `Eine Seifenblase wächst, bis sie anstößt. Sie soll ${["beide Nadeln und die Wand im selben Moment berühren. Wo ist ihre Mitte?", "Nadel und Wand im selben Moment berühren. Setze drei mögliche Mitten.", "die Nadel und beide Wände im selben Moment berühren. Setze alle möglichen Mitten."][level - 1]}`,
    brett, loesung: { art: "setzen", punkte: level === 2 ? alle.slice(0, 3) : alle }, regeln: [{ r: "setzen.blasen", ...(level === 3 ? { alle: alle.length } : {}) }], formeln: true, ablauf: { dauer: 2.4 },
    tipps: [
      ["Vergiss zuerst die Wand. Wo ist es zu beiden Nadeln gleich weit?", "Beginne zwischen Nadel und Wand. Wohin geht es von dort weiter?", "Lass zuerst die Nadel weg. Wo ist es zu beiden Wänden gleich weit?"][level - 1],
      ["Wandere auf der Mittelsenkrechten der Nadeln. Vergleiche dabei Nadel und Wand.", "Geh zur Seite, dann wird der Weg zur Nadel länger. Entferne dich im gleichen Maß von der Wand.", `Wandere auf der ${linie}. Hast du eine Stelle, geh über die Nadel hinaus weiter.`][level - 1],
      [`Die Mitte hat die x-Koordinate ${M[0]}.`, `Eine Mitte liegt bei ${ort(M)}.`, `Eine der Mitten hat die x-Koordinate ${M[0]}.`][level - 1],
    ],
    weg: level === 1 ? [
      { titel: "Nur die Nadeln", text: "Gleich weit von beiden Nadeln ist es überall auf ihrer Mittelsenkrechten." },
      { titel: "Dann die Wand", text: `Auf dieser Linie geht man die Gitterpunkte durch und vergleicht mit der Wand. Bei ${ort(M)} sind es bis zu den Nadeln und bis zur Wand ${weit} Kästchen.` },
    ] : level === 2 ? [
      { titel: "Dazwischen anfangen", text: "Eine Mitte liegt genau zwischen Nadel und Wand oder dicht daneben." },
      { titel: "Zur Seite gehen", text: "Seitlich davon wird der Weg zur Nadel länger. Darum muss auch der Abstand zur Wand mitwachsen." },
      { titel: "Auf beiden Seiten", text: `Auf der anderen Seite der Nadel geht es genauso weiter. Es passen ${alle.map(ort).join(", ").replace(/, (?=[^,]*$)/, " und ")}.` },
    ] : [
      { titel: "Nur die Wände", text: `Gleich weit von beiden Wänden ist es auf der ${linie}.` },
      { titel: "Dann die Nadel", text: `Auf dieser Linie sucht man eine Stelle, die von der Nadel genauso weit weg ist. Bei ${ort(M)} sind es überall ${weit} Kästchen.` },
      { titel: "Auf der anderen Seite", text: `Jenseits der Nadel gibt es noch eine Stelle, nämlich ${ort(alle[1])}.` },
    ],
    ueberraschung: ["Die Blase liegt an der Wand an. Der Weg von der Mitte dorthin steht genau senkrecht auf der Wand.", "Alle möglichen Mitten zusammen bilden keine Gerade, sondern einen Bogen. Er heißt Parabel.", "Mehr als diese zwei Blasen gibt es nicht."][level - 1],
  });
}

export const seifenblase = raetselBlock("knobel-kons-schatz", erzeuge);
