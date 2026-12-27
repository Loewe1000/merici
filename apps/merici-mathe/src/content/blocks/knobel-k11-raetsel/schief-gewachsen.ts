// knobel-k11-symmetrie: Schief gewachsen. Mit möglichst wenigen neuen Nullstellen soll ein Graph symmetrisch werden. Wo die Mitte liegt, muss man selbst finden.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ergaenzungen, mitte2, type UmklappenBrett, type UmklappenStand } from "@schule/luecken/src/content/knobel/art-umklappen";
import { mitteText, RAND } from "@schule/luecken/src/content/knobel/nullstellen";
import type { Level, Rng } from "../../types";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { coin, type Draft, fmt, pick, raetselBlock, randInt } from "../util-knobel5";

/** gegebene Nullstellen (doppelte zweimal) und eine kleinste Ergänzung. Je Zeichen eine Stelle, 0 = −8, 8 = 0, g = 8 */
const RAETSEL: Record<Level, string> = {
  1: `
    269ac:03, 2368a:49, 2389g:af, 2679c:58, 027be:3c, 469de:5c, 23469:8a, 2357c:9b, 249be:7g, 0167b:5c, 236ac:09, 137be:0d, 257ce:09, 679bf:3c, 69ceg:24,
    3579e:0b, 17cde:02, 4569d:ce, 69aef:5b, 1369a:2b, 8bdef:79, 689cg:2a, 1578f:9b, 0578b:9g, 128df:3e, 378dg:09, 128ae:6f, 028de:3g`,
  2: `
    349beg:27f, 0268ab:14c, 0378bd:16e, 479def:35b, 379beg:24f, 259bdf:37g, 01378d:6be, 249aef:38g, 1279ac:45d, 167ade:048, 6acdef:578, 01678a:4de,
    1237be:0cd, 3569fg:2cd, 1479de:05a, 2349af:8eg, 01689b:34c, 01236a:9bc, 5acefg:468, 01268b:4ac, 168abc:024, 579afg:4bd, 1358dg:0bf, 35789g:0bd,
    2348cg:0de, 158bdg:03f, 2578ef:19b, 248bcg:05e`,
  3: `
    06699ad:25f, 449bef:37e, 044588b:17c, 44559ac:29a, 3899abb:77f, 11558899a:022, 133778b:6bd, 1344abb:3ad, 2399acc:003, 568899f:2bc, 5669bdd:8ae,
    89aadg:258, 35588bc:12a, 588aafg:23d, 3558cdd:6af, 799abff:338, 9bbdffg:677, 0023367:699, 26889bb:69f, 3357799aa:225, 4667eef:5dg, 01138dd:6be,
    1334478:055, 01188df:3fg, 118cffgg:004, 24899c:77e, 0455bbe:2cg, 117889d:3ff`,
};
const stellen = (s: string) => [...s].map((z) => parseInt(z, 36) - RAND);

function erzeuge(level: Level, rng: Rng): Draft {
  const [g, l] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(":").map(stellen), quer = coin(rng) ? -1 : 1, werte = [...g, ...l].map((x) => quer * x);
  // verschieben, solange dadurch keine kürzere Ergänzung auf die Achse rückt
  const lege = (um: number) => g.map((x) => quer * x + um).sort((a, b) => a - b), wunsch = randInt(rng, -RAND - Math.min(...werte), RAND - Math.max(...werte)), um = ergaenzungen(lege(wunsch))[0]?.length === l.length ? wunsch : 0;
  const gegeben = lege(um), brett: UmklappenBrett = { art: "umklappen", gegeben, dazu: l.length }, alle = ergaenzungen(gegeben), eigen = pick(rng, alle), stand = (neu: number[]): UmklappenStand => ({ art: "umklappen", neu });
  const zusammen = (neu: number[]) => [...gegeben, ...neu].sort((a, b) => a - b), ganz = zusammen(eigen), punkt = ganz.length % 2 === 1, m2 = mitte2(ganz), zahl = l.length === 2 ? "zwei" : "drei";
  const mitte = (neu: number[]) => { const m = mitteText(mitte2(zusammen(neu)), 2); return punkt ? `der Punkt (${m} | 0)` : `die Achse x = ${m}`; };
  const drei = tippDrei(alle, eigen, stand, (n) => `Es reichen ${zahl}. Die Mitte ist ${mitte(n)}.`, (n) => `Es reichen ${zahl}. Bei einer Lösung ist die Mitte ${mitte(n)}.`);
  const paare = [...new Set(ganz)].filter((x) => 2 * x < m2).map((x) => `${fmt(x)} und ${fmt(m2 - x)}${ganz.filter((y) => y === x).length > 1 ? " (doppelt)" : ""}`), inMitte = ganz.filter((x) => 2 * x === m2).length;
  return knobelAufgabe({
    frage: "Setze möglichst wenige Nullstellen dazu, sodass der Graph symmetrisch wird. Die Achse oder der Punkt darf überall liegen.",
    regelzeile: `$f(x)$ ist ein Produkt aus Klammern $(x − a)$, eine für jede Nullstelle $a$. Die Höhen sind gestaucht.${level === 3 ? " Berührt der Graph die x-Achse nur, ist dort eine doppelte Nullstelle. Zweimal antippen setzt sie." : ""}`,
    brett, regeln: [{ r: "umklappen.passt" }, { r: "umklappen.wenige", weiter: true }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.4 },
    tipps: [
      "Bei einem symmetrischen Graphen hat jede Nullstelle eine Partnerin oder liegt in der Mitte. Welche könnten zusammengehören?",
      "Bilde zu je zwei Nullstellen die Mitte. Suche eine Mitte, bei der möglichst wenige Nullstellen ohne Partnerin bleiben.",
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Es genügt, auf die Nullstellen zu schauen", text: "Liegen die Nullstellen symmetrisch, dann ist es der ganze Graph." },
      { titel: "Die beste Mitte", text: `Bei der Mitte ${mitteText(m2, 2)} bleiben am wenigsten Nullstellen ohne Partnerin. Neu dazu ${eigen.length === 1 ? "kommt" : "kommen"} ${reihung(eigen.map((x) => fmt(x)))}.` },
      { titel: "Diese gehören zusammen", text: `${paare.join("; ")}.${inMitte ? ` ${mitteText(m2, 2)} liegt selbst in der Mitte.` : ""}` },
      { titel: "Achse oder Punkt?", text: `Es sind ${ganz.length} Nullstellen${new Set(ganz).size < ganz.length ? ", doppelte zweimal gezählt" : ""}, also ist der Grad ${punkt ? "ungerade" : "gerade"}. Die Symmetrie gehört zu ${punkt ? "dem Punkt" : "der Achse"} ${mitte(eigen).replace(/^(der Punkt|die Achse) /, "")}.` },
    ],
    ueberraschung: level === 1 ? "Symmetrie muss nicht an der y-Achse oder im Ursprung liegen. Verschieben ändert sie nicht."
      : level === 2 ? "Bei gerader Anzahl von Nullstellen wird es eine Achse, bei ungerader ein Punkt. Eine mehr oder weniger, und aus dem einen wird das andere."
        : "Eine doppelte Nullstelle braucht eine doppelte Partnerin oder liegt selbst in der Mitte. Sonst berührt der Graph die x-Achse auf der einen Seite und durchquert sie auf der anderen.",
  });
}

export const schiefGewachsen = raetselBlock("knobel-k11-symmetrie", erzeuge);
