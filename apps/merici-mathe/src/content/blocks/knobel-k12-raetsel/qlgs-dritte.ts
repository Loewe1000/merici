// knobel-qlgs-dritte: Spielverderber. Du und der Computer füllt abwechselnd die Lücken eines Gleichungssystems; er will genau eine Lösung, du nicht.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ausgang, type Einsatz, type GegenzugBrett, type GegenzugStand, gleichungText, grund, partie, ROEMISCH, spielVon, variablen } from "@schule/luecken/src/content/knobel/art-gegenzug";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, sample, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** Zahlen vor den Variablen, Gleichung für Gleichung, _ = Lücke. Zeilen und Spalten werden noch vertauscht, die rechten Seiten gewürfelt. */
const RAETSEL: Record<Level, string> = {
  1: `_2_/_0_/___ _33/___/__0 ___/_0_/_11 ___/_2_/01_ ___/30_/2__ ___/1_2/0__ ___/_12/_0_ ___/0__/31_ 02_/___/_1_ ___/1__/2_0 ___/1_1/__0 0_3/___/__1 ___/__1/0_3 2__/___/3_0 __2/3__/__0 ___/2_0/_1_
    __1/___/_02 __3/_2_/_0_ __0/___/1_1 _2_/02_/___ ___/_1_/0_3 ___/_2_/0_1 __0/1__/__1 __3/01_/___ _02/2__/___ 01_/__3/___ _2_/___/___ ___/__1/___ ___/1__/___ __2/___/___`,
  2: `_11/1_1/___ _32/__2/3__ 3_3/___/_11 22_/_2_/2__ 33_/_32/___ __2/2_2/1__ ___/_2_/121 3_1/3__/_3_ __3/__1/1_1 2__/23_/__2 _3_/2__/1_1 331/1__/___ ___/212/2__ 232/___/2__ __1/___/232 3__/1_1/_1_
    __2/31_/3__ 1_1/_2_/__3 _22/___/1_3 12_/3_3/___ __2/__2/1_3 _22/___/31_ _2_/_1_/3_3 __2/___/132 312/_1_/___ ___/2__/123 23_/1__/3__ 1__/___/312 _1_/12_/_3_ 3_1/__3/__2`,
  3: `__3_/1113/_11_/1__2 23_3/2_3_/___1/2_33 _21_/1_1_/_3_2/_211 _3__/2122/__2_/_111 _311/_333/2___/3_3_ 2_23/____/__11/3232 __11/_22_/11_2/22__ _3_1/33_1/___1/13_3 2_2_/_332/_112/___1 2331/122_/__2_/1___
    22__/12__/12_2/__11 _2__/_1_3/_113/2_22 _222/311_/___1/21__ _31_/2_3_/2_33/31__ __23/12_1/_2_1/13__ _22_/322_/2322/____ __1_/2___/22_3/1131 ___3/323_/1113/1___ 3_21/_2_3/2_1_/__21 1___/11__/_12_/3133
    _3__/_3__/2111/232_ ___1/33_2/1_12/_3_1 13_1/2_11/2___/32__ _121/2_11/_11_/_1__ 1___/12__/333_/2_33 _231/____/1321/_32_ 31__/32__/_322/3_2_ 3_31/__23/___3/11_2 _332/23_1/1__3/1___ 2__1/2___/_231/121_`,
};
type Feld = (number | null)[];

/** Zeilen- oder Spaltenpaar, das zusammenpasst (gleiche Zahlen, Lücken an denselben Stellen) und außerhalb gerade viele Lücken lässt */
function paar(m: Feld, n: number): { quer: boolean; i: number; j: number } | null {
  const R = Array.from({ length: n }, (_, i) => i), leer = m.filter((v) => v === null).length;
  for (const quer of [true, false]) for (const i of R) for (const j of R) {
    const an = (l: number, k: number) => (quer ? m[l * n + k] : m[k * n + l]);
    if (i >= j || !R.every((k) => an(i, k) === an(j, k))) continue;
    const drin = 2 * R.filter((k) => an(i, k) === null).length;
    if (drin >= 2 && (leer - drin) % 2 === 0) return { quer, i, j };
  }
  return null;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, RAETSEL[level].split(/\s+/)).split("/").map((r) => [...r].map((z) => (z === "_" ? null : Number(z)))), n = roh.length, zeilen = shuffle(rng, roh.map((_, i) => i)), spalten = shuffle(rng, roh.map((_, i) => i)), VA = variablen(n);
  const brett: GegenzugBrett = { art: "gegenzug", koeffizienten: zeilen.map((y) => spalten.map((x) => roh[y][x])), rechts: sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], n), du: level === 1 ? [0] : [1, 2, 3], computer: [1, 2, 3] };
  const spiel = spielVon(brett), stand = (zuege: Einsatz[]): GegenzugStand => ({ art: "gegenzug", zuege }), start = brett.koeffizienten.flat(), alsZug = (z: number, v: number): Einsatz => [Math.floor(z / n), z % n, v];
  /** Partie zu Ende spielen: im Gegenstück antworten, wenn ein Paar zusammenpasst, sonst der erste sichere Zug */
  const spieleAb = (erster: Einsatz): Einsatz[] => {
    const p = level > 1 ? paar(start.map((v, z) => (z === erster[0] * n + erster[1] ? erster[2] : v)), n) : null, zuege = [erster];
    for (let da = partie(brett, zuege)!; !da.voll; da = partie(brett, zuege)!) {
      const [y, x, v] = da.zuege.at(-1)!, linie = p?.quer ? y : x, quer = p?.quer ? x : y;
      if (p && (linie === p.i || linie === p.j)) { const g = linie === p.i ? p.j : p.i; zuege.push(p.quer ? [g, quer, v] : [quer, g, v]); }
      else if (p) zuege.push(alsZug(da.feld.findIndex((w, z) => w === null && ![p.i, p.j].includes(p.quer ? Math.floor(z / n) : z % n)), 1));
      else { const [z, w] = spiel.gute(da.zuege.map(([a, b, c]): [number, number] => [a * n + b, c]))[0]; zuege.push(alsZug(z, w)); }
    }
    return zuege;
  };
  const erste = spiel.gute([]).map(([z, v]) => alsZug(z, v)), passend = erste.filter(([y, x, v]) => paar(start.map((w, z) => (z === y * n + x ? v : w)), n)), eigen = spieleAb(pick(rng, level > 1 && passend.length ? passend : erste));
  const da = partie(brett, eigen)!, feld = da.feld as number[], aus = ausgang(feld, brett.rechts), p = level > 1 ? paar(start.map((v, z) => (z === eigen[0][0] * n + eigen[0][1] ? eigen[0][2] : v)), n) : null;
  const wo = ([y, x, v]: Einsatz) => `eine ${v} in Gleichung ${ROEMISCH[y]} vor $${VA[x]}$`;
  const { tipp, mehr } = tippDrei(erste.map(spieleAb), eigen, stand, (z) => (erste.length === 1 ? `Dein erster Zug: ${wo(z[0])}. Nur damit kannst du sicher gewinnen.` : wo(z[0])), (z) => `Bei einer Lösung setzt du zuerst ${wo(z[0])}.`);
  // endet die Musterpartie mit dem geplanten Paar, nennt der Weg genau dieses
  const paarGleich = p && Array.from({ length: n }, (_, k) => (p.quer ? feld[p.i * n + k] === feld[p.j * n + k] : feld[k * n + p.i] === feld[k * n + p.j])).every(Boolean);
  return knobelAufgabe({
    frage: `Du und der Computer füllt abwechselnd die Lücken, ${level === 1 ? "du immer mit 0" : "jeder mit 1, 2 oder 3"}. Er will, dass das System am Ende genau eine Lösung hat. Verdirb es ihm.`,
    regelzeile: `Du beginnst${level === 1 ? ". Der Computer setzt 1, 2 oder 3." : spiel.leer.length % 2 ? " und setzt auch die letzte Zahl." : ", der Computer setzt die letzte Zahl."}`,
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 2.6 },
    regeln: [{ r: "gegenzug.verdorben" }],
    tipps: [
      level === 1 ? "Ohne genau eine Lösung hat ein System keine oder unendlich viele. Welche Nullen führen dazu?" : "Eine Null gibt es hier nicht. Wodurch kann eine Gleichung trotzdem überflüssig werden?",
      level === 1 ? "Es reicht, wenn eine Variable ganz verschwindet. Es reicht auch, wenn in zwei Gleichungen nur noch dieselbe Variable steht." : "Mach zwei Gleichungen links gleich. Setzt der Computer in die eine, antworte in der anderen. Mit zwei Spalten geht es genauso.",
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Erster Zug", text: `Setze zuerst ${da.zuege[0][2]} in Gleichung ${ROEMISCH[da.zuege[0][0]]} vor $${VA[da.zuege[0][1]]}$.` },
      { titel: "Plan", text: level === 1 ? "Setze jede weitere Null so, dass du zwei Wege zugleich offen hast. Der Computer kann nur einen zumachen." : p ? `Nach deinem ersten Zug passen ${p.quer ? `die Gleichungen ${ROEMISCH[p.i]} und ${ROEMISCH[p.j]}` : `die Spalten von $${VA[p.i]}$ und $${VA[p.j]}$`} zusammen. Setzt der Computer dort, setzt du dieselbe Zahl ins Gegenstück. Setzt er woanders, setzt du auch woanders.` : "Halte zwei Gleichungen oder zwei Spalten gleich und antworte immer im Gegenstück." },
      { titel: "Am Ende", text: "So sieht das System am Ende zum Beispiel aus:", rechnung: brett.rechts.map((r, y) => gleichungText(feld.slice(y * n, y * n + n), r)) },
      { titel: "Ergebnis", text: `${paarGleich ? (p.quer ? `${ROEMISCH[p.i]} und ${ROEMISCH[p.j]} sind links gleich.` : `Vor $${VA[p.i]}$ und $${VA[p.j]}$ stehen überall dieselben Zahlen.`) : (grund(feld)?.text ?? "Eine Gleichung lässt sich aus den anderen zusammensetzen.")} Das System hat ${aus.art === "keine" ? "keine Lösung" : "unendlich viele Lösungen"}.` },
    ],
    ueberraschung: ["Die Zahlen rechts vom Gleichheitszeichen entscheiden nur noch, ob es keine oder unendlich viele Lösungen sind.", "Zwei gleiche Spalten verderben das System genauso wie zwei gleiche Gleichungen.", "Wer immer im Gegenstück antwortet, gewinnt sogar bei 100 leeren Gleichungen mit 100 Variablen, wenn der Computer beginnt."][level - 1],
  });
}

export const qlgsDritte = raetselBlock("knobel-qlgs-dritte", erzeuge);
