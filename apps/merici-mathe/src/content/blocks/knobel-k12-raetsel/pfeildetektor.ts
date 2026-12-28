// knobel-qvek-senkrecht: Der Pfeildetektor. Zwei Sonden melden je Pfeil nur das Vorzeichen des Skalarprodukts, zusammen müssen sie jeden Pfeil verraten.
// Fassungen: Achsen vertauschen und spiegeln, Pfeile neu benennen. Die Lösungen sucht der Generator selbst, über alle Paare verschiedener Vorzeichenmuster.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { pfeilName, WINKELWORT, winkelart, type SondenBrett } from "@schule/luecken/src/content/knobel/art-sonden";
import { ortText, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { raumlage, raumpunkte } from "./raumlage";

const BIS = 3;
/** je Pfeil drei Ziffern, um 2 erhöht */
const RAETSEL: Record<Level, string> = {
  1: `312331113221322 323111211321313 111332212122312 232311111122112 211313332123323 322211213233311 132123233113122 323112233333332 331112223113133
    313233113212111 322311113223123 133321131211132 111122211132131 123233121231333 112313311122321 211332321322112 223332233331323 331313311321221
    223311221321111 223231123133322 223112211131121 321311212211313 313332322131232 322221311331211 233211212312223 233332333132311 112323311111213
    322132332233311 311123113122211 212321111113211`,
  2: `323021434124322122303 243023132223343101030 434120301430023033030 322300211144341133120 241310233130104413214 003324213340201030114
    223013133430210021431 132021401314010411043 203132412131304334401 212304340122120133041 340014304011441303233 001403120223124241104
    231041324214334310341 123331010423143001401 233414410131221210034 344104012114234230430 344313310320132300333 301014314430144122102
    031012223410401010312 100332134144131434311 443032234101324441010 312430134303033333142 221331334410414113342 120443143140101413323
    132302311343301312430 321410212134310103243 032343401333434014411 331431301134033243100 333142032403001330210 013221112313430302114`,
  3: `431123112441130332342143124 312021143211313013011101301 431012434130121033232322103 140232223030410234212114120 223012324021113043300441432
    033434011231101131341430303 232314203241302133110401144 432003403100301031433300221 321041112314332034243431342 134214023304410324332110221
    243212203034344130302441122 043433431411313021121031333 111414110221333034132014140 241243012430233401031001123 011234030110231214300432310
    041401203241013223311231102 241342430334331143332312313 434021223414234433211143300 223232114131334302432001041 111221430034311214141230411
    103321134322010403114130434 433014030234102410310423341 110104021314324340120113124 333300110231430324010332124 134012211443344131322120232
    120212104340141313243403023 322401431101134331034303132 213211001434032003344441403 323303324201133210230141143 223332410030303234122141012`,
};
/** auf so vielen Pfeilen steht die erste Sonde der Musterlösung senkrecht */
const SENKRECHT: Record<Level, readonly number[]> = { 1: [1, 2], 2: [2, 3], 3: [3] };
// alle Sonden, die mit den kleinsten Zahlen und wenigen Minuszeichen zuerst
const kosten = (v: V3): number => v.reduce((s, n) => s + Math.abs(n) * 10 + (n < 0 ? 1 : 0), 0);
const SONDEN = Array.from({ length: (2 * BIS + 1) ** 3 }, (_, i): V3 => [i % 7, Math.floor(i / 7) % 7, Math.floor(i / 49)].map((n) => n - BIS) as V3).filter((v) => v.some((n) => n)).sort((a, b) => kosten(a) - kosten(b));

/** Paar mit möglichst kleinen Zahlen; je Vorzeichenmuster genügt die einfachste Sonde */
function einfachstesPaar(pfeile: readonly V3[], senkrecht: readonly number[]): [V3, V3] {
  const muster = new Map<string, { v: V3; m: number[] }>();
  for (const v of SONDEN) { const m = pfeile.map((p) => winkelart(v, p)), k = m.join(); if (!muster.has(k)) muster.set(k, { v, m }); }
  const alle = [...muster.values()].filter(({ m }) => [-1, 0, 1].every((z) => m.filter((x) => x === z).length <= 3));
  let gut: [V3, V3] | null = null, preis = Infinity;
  for (const a of alle) {
    if (!senkrecht.includes(a.m.filter((x) => x === 0).length)) continue;
    for (const b of alle) if (kosten(a.v) + kosten(b.v) < preis && new Set(a.m.map((x, i) => 3 * x + b.m[i])).size === pfeile.length) { gut = [a.v, b.v]; preis = kosten(a.v) + kosten(b.v); }
  }
  return gut!;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const lage = raumlage(rng, -2, 2), pfeile = shuffle(rng, raumpunkte(pick(rng, RAETSEL[level].split(/\s+/)), 2).map(lage)), n = zahlwort(pfeile.length), sonden = einfachstesPaar(pfeile, SENKRECHT[level]), [s1, s2] = sonden;
  const brett: SondenBrett = { art: "sonden", pfeile, bis: BIS }, recht = pfeile.flatMap((p, i) => (winkelart(s1, p) === 0 ? [pfeilName(i)] : []));
  return knobelAufgabe({
    frage: `Einer der ${n} Pfeile liegt verdeckt in der Kiste. Stell zwei Sonden so ein, dass ihre Lampen immer verraten, welcher es ist.`,
    regelzeile: "Jede Sonde ist ein Vektor. Sie meldet nur, ob sie mit dem Pfeil einen spitzen, rechten oder stumpfen Winkel bildet.",
    brett, loesung: { art: "sonden", sonden }, formeln: true, ablauf: { dauer: 4 }, regeln: [{ r: "sonden.trennen" }],
    tipps: [
      "Eine Lampe kennt drei Meldungen. Wie viele Pfeile dürfen bei der ersten Sonde höchstens dieselbe Meldung haben?",
      level === 3 ? "Zwei Lampen haben nur neun verschiedene Bilder. Jede Sonde muss also auf genau drei Pfeilen senkrecht stehen, und diese drei liegen in einer Ebene."
        : `Du brauchst nur das Vorzeichen des Skalarprodukts. Such eine Sonde, die auf ${level === 1 ? "einem oder zwei" : "zwei oder drei"} Pfeilen genau senkrecht steht.`,
      `Bei einer Lösung ist eine Sonde ${ortText(s1)}.`,
    ],
    weg: [
      { titel: "Meldungen", text: "Das Vorzeichen des Skalarprodukts verrät die Meldung: positiv heißt spitz, 0 heißt recht, negativ heißt stumpf." },
      { titel: "Höchstens drei gleiche", text: "Jede Meldung darf bei einer Sonde höchstens dreimal vorkommen, denn die zweite Sonde kann nur drei Pfeile trennen." },
      { titel: "Erste Sonde", text: `Sonde 1 ist ${ortText(s1)}. Sie steht senkrecht auf ${reihung(recht)}.` },
      { titel: "Zweite Sonde", text: `Sonde 2 ist ${ortText(s2)}. Zusammen melden sie:\n${pfeile.map((p, i) => `${pfeilName(i)}: ${sonden.map((s) => WINKELWORT(winkelart(s, p))).join(", ")}`).join("\n")}` },
    ],
    ueberraschung: level === 1 ? "Die Länge der Pfeile spielt keine Rolle. Zwei Vorzeichen genügen, um alle fünf auseinanderzuhalten."
      : level === 2 ? "Ohne die Meldung „recht“ ginge es nicht: Zwei Lampen mit nur zwei Meldungen trennen höchstens vier Pfeile."
        : "Jedes der neun Lampenbilder kommt genau einmal vor. Einen zehnten Pfeil könnten zwei Sonden nicht mehr unterscheiden.",
  });
}
export const pfeildetektor = raetselBlock("knobel-qvek-senkrecht", erzeuge);
