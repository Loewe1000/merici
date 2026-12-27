// knobel-per-zeiger: Zeiger an Zeiger. Die Zahl der Blätter kommt nicht von den Karten selbst, sondern davon, wie oft ein Zeiger den anderen einholt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { fluegel, ggt, mitMinus, type ZeichnerBrett } from "@schule/luecken/src/content/knobel/art-zeichner";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** Karten mit Minus | ohne Minus = gesuchte Zahl je Maschine */
const ZWEI = eintraege(`6321|457=7 86542|37=4 63|12457=8 51|23478=7 76|12348=5 8543|167=7 32|14567=8 8732|146=7 85|12467=7 64321|58=8 754|1268=9 8743|156=7 721|4568=4 85432|67=7 8641|257=4
  7631|245=8 841|2357=5 76432|58=9 87652|14=5 85421|36=8 8752|346=8 8421|357=5 652|3478=8 87632|15=5 8632|147=5 87642|35=9 5432|678=5 8641|235=9 821|3567=3 7654|238=4
  87643|12=3 43|12578=9`);
const DREI = eintraege(`97621|1589=7 831|134578=4 94321|1589=3 871|235678=5 985432|156=3 9874|34678=3 8752|23457=5 7|23456789=3 765421|346=5 7431|13459=3 7652|23468=5 975431|357=3 9831|14589=4
  7652|13458=5 32|1345689=4 876521|239=5 76542|1468=5 987432|569=4 751|123689=3 965432|379=4 8321|13568=3 765431|129=3 87531|4578=4 87542|2389=5 6541|12357=4 987|125679=5
  965432|137=4 943|235679=4 97642|1568=7 97653|1289=7 861|126789=7 75431|1567=6`);
const MASCHINEN = eintraege(`854|24579=23 952|12379=34 875321|16=27 9761|4567=25 7654|2589=37 987|12347=25 862|14579=35 987543|29=23 9542|5679=25 731|23567=25 952|34578=34 821|13489=35 71|234567=23
  98651|178=47 96542|147=23 985321|35=27 9741|3568=35 7431|1378=34 98754|238=34 95431|356=24 7532|1378=45 652|14679=35 861|13679=27 9541|3679=45 87431|257=56 97651|179=26
  7632|2567=24 6321|1359=24 975|12349=27 76543|179=24 9862|1457=37 75421|178=36`);

/** Auswahlen aus den Karten, die zur Zahl passen (ohne Reihenfolge) */
export function gruppen(karten: number[], zeiger: number, ziel: number): number[][] {
  const out: number[][] = [];
  const weiter = (g: number[], ab: number) => { if (g.length === zeiger) { if (fluegel(g.map((k) => karten[k])) === ziel) out.push(g); return; } for (let k = ab; k < karten.length; k++) weiter([...g, k], k + 1); };
  weiter([], 0);
  return out;
}
const und = (z: string[]) => `${z.slice(0, -1).join(", ")} und ${z[z.length - 1]}`;

function erzeuge(level: Level, rng: Rng): Draft {
  // Fassung: alle Drehrichtungen umgekehrt
  const [vorn, hinten] = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : MASCHINEN).split("="), [minus, plus] = vorn.split("|"), um = coin(rng) ? -1 : 1, karten = [...[...minus].map((z) => -Number(z)), ...[...plus].map(Number)].map((z) => z * um).sort((a, b) => a - b), ziel = [...hinten].map(Number), zeiger = level === 1 ? 2 : 3;
  const brett: ZeichnerBrett = { art: "zeichner", zeiger, karten, ziel }, je = ziel.map((z) => gruppen(karten, zeiger, z)), alle = level === 3 ? je[0].flatMap((a) => je[1].filter((b) => !b.some((k) => a.includes(k))).map((b) => [a, b])) : je[0].map((a) => [a]), eigen = pick(rng, alle);
  const stand = (g: number[][]) => ({ art: "zeichner" as const, plaetze: g.flat() }), t = (k: number) => mitMinus(karten[k]);
  const drei = tippDrei(alle, eigen, stand,
    (g) => (level === 1 ? `Auf einem der Zeiger liegt die ${t(g[0][0])}.` : level === 2 ? `Auf den Zeigern liegen ${t(g[0][0])} und ${t(g[0][1])}.` : `In der ersten Maschine liegen ${t(g[0][0])} und ${t(g[0][1])}.`),
    (g) => (level === 1 ? `Bei einer Lösung liegt die ${t(g[0][0])} auf einem der Zeiger.` : level === 2 ? `Bei einer Lösung liegen ${t(g[0][0])} und ${t(g[0][1])} auf den Zeigern.` : `Bei einer Lösung liegen ${t(g[0][0])} und ${t(g[0][1])} in der ersten Maschine.`));
  const minusK = (n: number) => (n < 0 ? `(${mitMinus(n)})` : String(n)), unterschiede = (g: number[]) => g.slice(1).map((k, i) => `${t(k)} − ${minusK(karten[g[i]])} = ${karten[k] - karten[g[i]]}`), alleTeiler = (g: number[]) => g.map((k) => karten[k]).reduce(ggt, 0), kuerze = (g: number[], z: number) => { const teiler = alleTeiler(g); return teiler > 1 ? [`${z * teiler} : ${teiler} = ${z}`] : []; };
  const wort = level === 1 ? "Blätter" : "Flügel", regel = "Die Karte nennt die Zahl der Drehungen, bei Minus rechtsherum. Drehst du das Bild einmal ganz herum, passt es so oft auf sich, wie es Flügel hat.";
  return knobelAufgabe({
    frage: level === 1 ? `Zwei Zeiger hängen aneinander, außen sitzt ein Stift. Lege auf jeden eine Karte, sodass er eine Blume mit genau ${ziel[0]} gleichen Blättern zeichnet.` : level === 2 ? `Drei Zeiger hängen aneinander, außen sitzt ein Stift. Lege auf jeden eine Karte, sodass das fertige Bild genau ${ziel[0]} gleiche Flügel hat.` : `Zwei Zeichenmaschinen teilen sich acht Karten. Lege je drei, sodass das erste Bild genau ${ziel[0]} gleiche Flügel hat und das zweite genau ${ziel[1]}.`,
    regelzeile: level === 1 ? "Die Karte nennt die Zahl der Drehungen, bis das Bild fertig ist. Bei Minus geht es rechtsherum." : regel,
    brett, regeln: [{ r: "zeichner.fluegel" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? "Ändere nur eine Karte und vergleiche die beiden Blumen." : level === 2 ? "Suche zuerst zwei Karten, die zusammenpassen. Welche dritte stört nicht?" : "Suche für jede Maschine zuerst alle Karten, die zueinander passen. Welche werden zweimal gebraucht?",
      level === 1 ? "Ein Blatt entsteht jedes Mal, wenn ein Zeiger den anderen einholt. Bei gemeinsamem Teiler zeichnet der Stift dieselbe Blume mehrmals." : level === 2 ? `Je zwei der drei Karten brauchen einen Unterschied, der durch ${ziel[0]} teilbar ist.` : `In der ersten Maschine sind alle Unterschiede durch ${ziel[0]} teilbar, in der zweiten durch ${ziel[1]}.`,
      drei.tipp,
    ], ...drei.mehr,
    weg: level === 3 ? [
      { titel: "Gruppen", text: `Karten sortieren, deren Unterschiede durch ${ziel[0]} oder durch ${ziel[1]} teilbar sind.` },
      { titel: "Streit", text: "Karten, die in beide Gruppen passen, dorthin legen, wo sonst eine fehlt." },
      { titel: "Erste Maschine", text: `Es passen ${und(eigen[0].map(t))}, denn`, rechnung: [...unterschiede(eigen[0]), ...kuerze(eigen[0], ziel[0])] },
      { titel: "Zweite Maschine", text: `Es passen ${und(eigen[1].map(t))}, denn`, rechnung: [...unterschiede(eigen[1]), ...kuerze(eigen[1], ziel[1])] },
    ] : [
      { titel: "Einholen", text: `Der Unterschied der Drehzahlen sagt, wie oft ein Zeiger den anderen einholt. So oft entsteht ein ${level === 1 ? "Blatt" : "Flügel"}.${level === 2 ? ` Alle drei Unterschiede müssen durch ${ziel[0]} teilbar sein, aber nicht alle durch eine größere Zahl.` : ""}` },
      { titel: "Kürzen", text: "Haben alle Karten einen gemeinsamen Teiler, zeichnet der Stift dasselbe Bild mehrmals. Dann durch diesen Teiler teilen." },
      { titel: "Karten", text: `Für ${ziel[0]} ${wort} passen ${und(eigen[0].map(t))}, denn`, rechnung: [...unterschiede(eigen[0]), ...(level === 1 ? kuerze(eigen[0], ziel[0]) : kuerze(eigen[0], ziel[0]))] },
    ],
    ueberraschung: level === 1 ? `Deine Blume hat ${ziel[0]} Blätter, aber auf keiner deiner Karten steht eine ${ziel[0]}.` : level === 2 ? "Vertauschst du die drei Karten, sieht das Bild anders aus, hat aber genauso viele Flügel." : "Mit genug solchen Zeigern kann ein Stift fast jedes Bild in einem Zug zeichnen.",
  });
}
export const zeichner = raetselBlock("knobel-per-zeiger", erzeuge);
