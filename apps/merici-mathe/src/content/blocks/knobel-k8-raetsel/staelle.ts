// knobel-lgs-huehner: Köpfe und Beine. Tiere mit 2, 4, 6 und 8 Beinen so auf Ställe verteilen, dass Köpfe und Beine zusammenpassen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { BEINE, beine, koepfe, tierliste } from "@schule/luecken/src/content/knobel/art-staelle";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";

/** Hühner, Kaninchen, Käfer, Spinnen (in Stufe 2 dazu „+2“ = so viele Köpfe mehr links), dann ein passender linker Stall, in Stufe 3 auch der mittlere */
const LISTEN = [`6222 5210 | 5211 4200 | 5232 5120 | 4323 4220 | 6141 6020 | 7311 6200 | 5133 5030 | 5313 4310 | 7212 6110 | 6123 5120 | 7131 6110 | 7230 6200 | 5112
  4110 | 4122 4020 | 6321 5300 | 5412 4400 | 6120 5100 | 3513 3410 | 6042 6011 | 4302 3300 | 5115 5102 | 7014 6011 | 3312 3210 | 6105 6002 | 6240 6110 |
  6402 5300 | 3213 3201 | 6024 6002 | 4221 4110 | 6303 6101 | 3414 3401 | 7032 6020 | 4023 4011 | 6021 5010`, `7214+2 6200 | 7025+2 7001 | 6215+2 6110 | 7113+2 6100 | 7106+2 7001 | 6114+2 6010 | 7133+2 7010 | 5213+1 4200 | 6232+1 5200 | 5314+1 4300 | 5125+1
  5020 | 6124+1 5110 | 6313+1 5200 | 7204+1 5200 | 6205+1 6001 | 6151+1 6010 | 5132+1 5010 | 5105+1 5001 | 4315+1 4210 | 6023+1 5010 | 7103+1 5100 |
  7150+1 6100 | 5233+1 5110 | 4113+1 4010 | 7231+1 6100 | 4214+1 4110 | 6131+1 5100 | 6212+1 5100 | 7042+1 6010 | 7015+1 6001 | 5112+1 4100 | 7312+1
  6100 | 6043+1 6001 | 5206+1 5101 | 5024+1 5001 | 7123+1 6010`, `5304 1002 1201 | 5061 0030 2011 | 3141 0011 1020 | 3114 0002 1011 | 7062 1021 2030 | 0522 0002 0120 | 7440 0310 3020 | 1362 0012 0130 | 1527 0013 0212
  | 7116 1012 2102 | 0444 0003 0040 | 5250 0120 2020 | 4227 0022 2003 | 5520 0210 1300 | 6033 1002 2011 | 1413 0002 0201 | 5034 0021 2002 | 3630 0120
  0400 | 0447 0004 0041 | 7410 0300 3010 | 7113 1011 2101 | 6603 0301 2201 | 4224 0021 2002 | 0552 0012 0130 | 2172 0012 0130 | 3711 0201 0400 | 2337
  0013 0212 | 3063 0012 1021 | 2361 0021 0220 | 5037 0022 2003 | 7305 1102 3002 | 0363 0003 0040 | 6306 0202 2102 | 4605 0202 0401`].map((l) => l.split("|").map((e) => e.trim().split(/\s+/)));
const ziffern = (t: string) => [...t.slice(0, 4)].map(Number);
const alleStaelle = (t: readonly number[]): number[][] => t.reduce<number[][]>((l, n) => l.flatMap((s) => Array.from({ length: n + 1 }, (_, k) => [...s, k])), [[]]);
const ohne = (a: readonly number[], b: readonly number[]) => a.map((n, i) => n - b[i]);

/** Zahl der Lösungen: Köpfe und Beine links (und in der Mitte) stehen fest, der Rest folgt */
const wieViele = merke((tiere: string, k: number, b: number, k2: number): number => {
  const passt = (t: readonly number[], kopf: number) => alleStaelle(t).filter((s) => koepfe(s) === kopf && beine(s) === b), links = passt(ziffern(tiere), k);
  return k2 ? links.reduce((n, s) => n + passt(ohne(ziffern(tiere), s), k2).length, 0) : links.length;
});
const rechnung = (s: readonly number[]) => `${s.flatMap((n, i) => (n ? [`${n} · ${BEINE[i]}`] : [])).join(" + ")} = ${beine(s)}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const [t, l, m] = pick(rng, LISTEN[level - 1]), tiere = ziffern(t), links = ziffern(l), mitte = m ? ziffern(m) : null, rechts = ohne(ohne(tiere, links), mitte ?? [0, 0, 0, 0]), mehr = Number(t.split("+")[1] ?? 0), K = koepfe(tiere), B = beine(tiere), k = koepfe(links), b = beine(links);
  const einer = wieViele(t.slice(0, 4), k, b, mitte ? koepfe(mitte) : 0) === 1, stall = (ort: string, s: readonly number[]) => ({ titel: ort, text: `${ort} ${einer ? "" : "zum Beispiel "}${tierliste(s)}`, rechnung: [rechnung(s)] });
  return knobelAufgabe({
    frage: level === 1 ? "Verteile alle Tiere auf zwei Ställe. Links sollen doppelt so viele Köpfe sein wie rechts, aber in beiden Ställen gleich viele Beine."
      : level === 2 ? `Verteile alle Tiere auf zwei Ställe. Links soll${mehr === 1 ? " ein Kopf" : `en ${mehr} Köpfe`} mehr sein als rechts, rechts aber doppelt so viele Beine wie links.`
        : "Verteile alle Tiere auf drei Ställe mit gleich vielen Beinen. In der Mitte soll ein Tier mehr sein als links, rechts eins mehr als in der Mitte.",
    brett: { art: "staelle", tiere, staelle: level === 3 ? 3 : 2 }, regeln: [{ r: "staelle.beine", mal: level === 2 ? 2 : 1 }, { r: "staelle.koepfe", mal: level === 1 ? 2 : 1, mehr }], loesung: { art: "staelle", staelle: mitte ? [links, mitte, rechts] : [links, rechts] }, formeln: true, ablauf: { dauer: 2.4 },
    tipps: ["Alle Tiere müssen in einen Stall. Zähle zuerst alle Köpfe und alle Beine.",
      level === 1 ? "Links müssen dann viele Tiere mit wenigen Beinen stehen. Tausche zwei Tiere, dann ändern sich nur die Beine." : level === 2 ? "Teile die Beine in drei gleiche Teile. Und wie teilst du die Köpfe auf, wenn links mehr sein sollen?" : "Teile die Köpfe und die Beine durch 3. Was heißt das für den mittleren Stall?",
      `Links sind es ${k} Tiere mit zusammen ${b} Beinen.`],
    weg: level === 1
      ? [{ titel: "Köpfe und Beine", text: `Zusammen sind es ${K} Köpfe und ${B} Beine. Also gehören nach links ${k} Köpfe, nach rechts ${K - k}, und in jeden Stall ${b} Beine.` }, stall("Links", links), stall("Rechts", rechts)]
      : level === 2
        ? [{ titel: "Beine", text: `Zusammen sind es ${K} Köpfe und ${B} Beine. Rechts sind doppelt so viele Beine, also links ${b} und rechts ${B - b}.` }, { titel: "Köpfe", text: `Bei den Köpfen lässt du ${mehr === 1 ? "den einen zusätzlichen" : `die ${mehr} zusätzlichen`} erst weg`, rechnung: [`${K} − ${mehr} = ${K - mehr}`] }, { titel: "Aufteilen", text: `Auf jeder Seite sind das ${K - k}, links kommt der Rest dazu, also ${k}.` }, stall("Links", links), stall("Rechts", rechts)]
        : [{ titel: "Beine", text: `Zusammen sind es ${K} Köpfe und ${B} Beine. In jeden Stall gehören ${b} Beine.` }, { titel: "Köpfe", text: `In die Mitte gehört genau ein Drittel der Tiere, also ${K / 3}. Links sind es dann ${k} und rechts ${K / 3 + 1}.` }, { titel: "Links anfangen", text: `Fang links an, dort gibt es die wenigsten Möglichkeiten. Links ${einer ? "" : "zum Beispiel "}${tierliste(links)}`, rechnung: [rechnung(links)] }, stall("In der Mitte", mitte!), stall("Rechts", rechts)],
    ueberraschung: level === 1 ? "Rechts hat ein Tier im Durchschnitt genau doppelt so viele Beine wie links." : level === 2 ? "Weniger Tiere und trotzdem doppelt so viele Beine." : "Gleich viele Beine, und trotzdem sind die Ställe verschieden voll.",
  });
}

export const staelle = raetselBlock("knobel-lgs-huehner", erzeuge);
