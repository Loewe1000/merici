// knobel-kreis-hippokrates: Spuren am Pol. Ein gleich langer Schritt führt innen viel weiter herum als außen; der Weg geht über den passenden Kreis.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { fischBei, type Pol, type PolarBrett, polarLauf } from "@schule/luecken/src/content/knobel/art-polar";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, randInt } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** Kreis und Winkel als „3330“ = Kreis 3, 330°. Start>Ziel/höchstens Schritte */
const EINER = eintraege(`3330>3270/5 4300>30/5 1300>3240/5 360>1120/5 2150>290/5 1270>40/5 4330>2180/5 1270>230/5 1240>2180/5 490>460/5 4120>10/5 4330>4180/5 330>3240/5 2330>4300/5 2150>4300/5
  3270>2180/5 3210>2240/5 40>160/6 2180>3330/6 2270>3240/6 360>2210/6 40>1150/6 10>1240/6 130>4240/6 430>10/6 2330>2240/6 1300>390/6 1180>3210/6 390>160/6 3150>1300/6
  290>260/6`);
/** Start>Höhle~Fisch */
const UMWEG = eintraege(`1345>3315~115 1135>4285~3285 1255>4210~4180 1300>4345~1105 445>10~475 1165>4105~10 1270>475~430 130>475~490 3270>3120~330 275>375~3255 2135>375~2225 3135>3165~2270
  3210>2150~130 360>2120~130 10>4285~3225 4270>145~1180 4300>2165~245 4330>3255~4225 4255>145~1225 4285>3105~4345 1180>4330~10 445>4195~4240 4345>245~2135 3315>30~3270
  2300>1330~3345 3225>375~4345 3180>3105~460 3315>2225~3180 2150>4270~2180 2270>1240~360 2345>115~1315 345>4255~430`);
/** erster Bär Start>Ziel & zweiter Bär */
const ZWEI = eintraege(`2270>3270&3180>4240 1120>1240&2270>2180 3300>3120&4150>4120 2180>1240&3240>290 1210>2330&2240>390 160>360&2120>430 3270>1270&4120>230 390>3150&460>4120
  3240>1120&4330>2330 3210>390&4240>4180 20>3240&3300>4300 2150>230&390>3240 260>2300&3150>390 1240>2300&2300>30 1150>390&230>4180 1240>30&230>4180 130>3210&2210>4210
  1240>20&230>3300 3150>190&40>230 3300>1180&4330>2300 30>3120&4210>4180 2180>1240&330>290 2180>160&3210>2210 260>30&3330>4150`);

const ort = (t: string): Pol => [Number(t[0]), Number(t.slice(1))];
const rund = (g: number) => ((g % 360) + 360) % 360;
/** alle Schrittfolgen, die ankommen; ohne umwege kehrt keine sofort wieder um */
export function folgen(b: PolarBrett, umwege = false): number[][] {
  const out: number[][] = [], bis = b.hoechstens;
  const da = (f: number[]) => b.baeren.every((x, i) => { const l = polarLauf(b, f, i), e = l[l.length - 1]; return e[0] === x.ziel[0] && rund(e[1] - x.ziel[1]) === 0 && (!b.fisch || fischBei(b, l) !== null); });
  const weiter = (f: number[], kreise: number[]) => {
    if (f.length && b.baeren.every((x, i) => x.ziel[0] === kreise[i]) && da(f)) out.push(f);
    if (f.length === bis) return;
    for (let s = 0; s < 4; s++) {
      if (!umwege && f.length && (f[f.length - 1] ^ 1) === s) continue;
      const neu = s > 1 ? kreise : kreise.map((k) => k + (s ? 1 : -1));
      if (neu.every((k) => k > 0 && k < 5) && Math.abs(neu[0] - b.baeren[0].ziel[0]) <= bis - f.length - 1) weiter([...f, s], neu);
    }
  };
  weiter([], b.baeren.map((x) => x.start[0]));
  return out;
}
const ZAHL = ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal"], WANN = ["ersten", "zweiten", "dritten", "vierten", "fünften", "letzten"], WOHIN = ["zum Pol", "nach außen", "links herum", "rechts herum"];
/** Kreise, auf denen der erste Bär herumläuft, mit Drehrichtung */
const boegen = (b: PolarBrett, f: number[], baer = 0) => polarLauf(b, f, baer).slice(0, -1).flatMap(([k], i) => (f[i] > 1 ? [{ k, w: (f[i] === 2 ? 1 : -1) * (b.grad / k) }] : []));
function hinweis(b: PolarBrett, f: number[]): string {
  if (b.baeren.length > 1) { const i = f.findIndex((s) => s > 1); const erst = WOHIN[f[i]], dann = WOHIN[f[f.length - 1]]; return erst === dann ? `geht es im ${WANN[i]} und im letzten Schritt ${erst}.` : `geht es im ${WANN[i]} Schritt ${erst} und im letzten ${dann}.`; }
  const k = boegen(b, f).map((x) => x.k), andere = k.find((x) => x !== k[0]);
  return andere ? `geht er zuerst auf dem ${k[0]}0\u2011m\u2011Kreis herum, dann auf dem ${andere}0\u2011m\u2011Kreis.` : `geht er nur auf dem ${k[0]}0\u2011m\u2011Kreis herum, und zwar ${ZAHL[k.length]}.`;
}
/** „180° + 120° = 300°“ */
const summe = (w: number[]) => `${w.map((x, i) => `${i ? (x < 0 ? " − " : " + ") : x < 0 ? "−" : ""}${Math.abs(x)}°`).join("")}${w.length > 1 ? ` = ${String(w.reduce((a, x) => a + x, 0)).replace("-", "−")}°` : ""}`;

function erzeuge(level: Level, rng: Rng): Draft {
  // jede Karte gedreht (um Vielfache von 30°) und gespiegelt
  const text = pick(rng, level === 1 ? EINER : level === 2 ? UMWEG : ZWEI), dreh = 30 * randInt(rng, 0, 11), um = coin(rng), hin = ([k, g]: Pol): Pol => [k, rund((um ? -g : g) + dreh)];
  const [weg, zusatz] = text.split(/[/~&]/), baer = (t: string) => { const [a, z] = t.split(">").map(ort); return { start: hin(a), ziel: hin(z) }; };
  const brett: PolarBrett = { art: "polar", hoechstens: level === 1 ? Number(zusatz) : 6, grad: level === 2 ? 180 : 360, baeren: level === 3 ? [baer(weg), baer(zusatz)] : [baer(weg)], ...(level === 2 ? { fisch: hin(ort(zusatz)) } : {}) };
  const alle = folgen(brett), kurz = Math.min(...alle.map((f) => f.length)), eigen = pick(rng, alle.filter((f) => f.length === kurz)), stand = (f: number[]) => ({ art: "polar" as const, schritte: f });
  const offen = (f: number[]) => `Bei einer Lösung ${hinweis(brett, f)}`, klar = folgen(brett, true).every((f) => hinweis(brett, f) === hinweis(brett, eigen));
  const drei = tippDrei(alle, eigen, stand, (f) => (klar ? `${level === 3 ? "Es geht" : "Er geht"} ${hinweis(brett, f).slice(8)}` : offen(f)), offen), hoechstens = ["", "", "", "", "vier", "fünf", "sechs"][brett.hoechstens], m = level === 2 ? "31,4" : "62,8";
  const drehungen = [1, 2, 3, 4].map((k) => `${brett.grad}°${k > 1 ? ` : ${k} = ${brett.grad / k}°` : ""} (${k}0\u2011m\u2011Kreis)`);
  return knobelAufgabe({
    frage: level === 1 ? `Der Eisbär will zum Fisch. Führe ihn mit höchstens ${hoechstens} Schritten hin.` : level === 2 ? "Der Eisbär will in die Höhle und unterwegs den Fisch holen. Führe ihn mit höchstens sechs Schritten hin." : "Beide Eisbären machen dieselben Schritte. Bring mit höchstens sechs Schritten jeden zu seinem Fisch.",
    regelzeile: `Auf den Kreisen geht es immer ${m} m weit (gerundet). In der Mitte und außen ist Wasser.`,
    brett, regeln: [{ r: "polar.ziel" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3 },
    tipps: [
      level === 1 ? `Wie weit kommt der Bär mit ${m} m auf dem kleinsten Kreis herum, wie weit auf dem größten?` : level === 2 ? "Auf welchem Kreis liegt der Fisch? Dort muss der Bär entlang." : "Beide laufen gleich weit. Wer von beiden dreht sich dabei weiter herum?",
      level === 1 ? "Rechne für jeden Kreis aus, um wie viel Grad ein Schritt herumführt. Suche dann eine Summe, die passt." : level === 2 ? "Zähle, wie viele Schritte zum Pol und nach außen du sicher brauchst. Die übrigen bleiben für die Kreise." : "Zum Pol und nach außen gehen beide gleich. Achte darauf, wie sich der Winkel zwischen ihnen mit jedem Bogen ändert.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Schritte in Grad", text: `Ein Schritt ist ${m} m lang. Der Umfang ist 2 · π · Radius, also führt ein Schritt herum um`, rechnung: drehungen },
      level === 3 ? { titel: "Beide Winkel zugleich", text: "Links herum zählt plus, rechts herum minus. Bei dieser Lösung drehen sich die Bären mit und ohne Schal um", rechnung: [summe(boegen(brett, eigen).map((x) => x.w)), summe(boegen(brett, eigen, 1).map((x) => x.w))] }
        : { titel: "Winkel zusammensetzen", text: `Links herum zählt plus, rechts herum minus. Bis ${level === 2 ? "zur Höhle" : "zum Fisch"} passt`, rechnung: [summe(boegen(brett, eigen).map((x) => x.w))] },
      { titel: "Reihenfolge", text: `Die Schritte so ordnen, dass jeder Bogen auf seinem Kreis liegt${level === 2 ? " und einer über den Fisch führt" : ""}: ${eigen.map((s) => WOHIN[s]).join(", ")}.` },
    ],
    ueberraschung: level === 1 ? "Auf dem 10\u2011m\u2011Kreis wäre jeder Schritt eine ganze Runde." : level === 2 ? "Viermal so weit weg vom Pol, nur ein Viertel der Drehung." : "Halber Abstand zum Pol heißt bei gleich langem Weg doppelter Winkel.",
  });
}
export const polarkreis = raetselBlock("knobel-kreis-hippokrates", erzeuge);
