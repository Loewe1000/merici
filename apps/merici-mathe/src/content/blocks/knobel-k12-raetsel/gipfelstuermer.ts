// knobel-qwachs-glocke: Gipfelstürmer. Karten machen der Reihe nach etwas mit x. Neue Gipfel entstehen nur, wo „hoch 2“ etwas nach oben klappt, das unter der
// x-Achse lag. Gespeichert sind nur die Kartensätze; alle Reihenfolgen werden beim Erzeugen durchgerechnet (höchstens 2520, wenige Millisekunden).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { extrema, gerundet, gipfel, type GipfelBrett, gleichHoch, karteTex, wertVon } from "@schule/luecken/src/content/knobel/art-gipfel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reiheTex } from "./reihe";

// q = hoch 2, m = · (−1), z = · (−2), e = e hoch, 3 = + 3, -3, *3 (mal), /3 (geteilt durch)
const ZWEI = eintraege(`qqme2-4 qqm*4-35 qqme4-1 qqme/3-2 qqme-2*4 qqme/2-2 qqme*3-5 qqme*2-5 qqme-51 qqme-3*2 qqm4-52 qqme*3-4 qqme2-3 qqme-5/2 qqm-152 qqme*4-5 qqme*2-4
  qqm3-52 qqme3-4 qqme-25 qqme-3*4 qqme1-4 qqme-3/3 qqme/3-5 qqme-52 qqme-54 qqm-2*33 qqme5-3 qqme/2-1 qqme-15 qqm-4*25 qqme/2-4 qqm5/2-4 qqme-4*4
  qqme-2*3 qqme-3/2 qqme4-3 qqme3-2 qqme-21 qqm-25*4 qqme-45 qqme*3-3 qqme3-1 qqme3-5 qqm-3/34 qqme-31 qqme-12 qqme*4-1 qqm-1*25 qqme*2-1 qqme-1/3
  qqme*3-1 qqme4-2 qqm4*4-1 qqm5-4*3 qqm4-32 qqm4*4-3 qqm5-24 qqm-15/2 qqme*2-2 qqm*34-1 qqm34-1 qqm52-4 qqme/3-4 qqm-2/33 qqm*4-15 qqm-415 qqm5-3/3
  qqm53-4 qqm-24/2 qqm2-1*2 qqm-15/3 qqm-23/2 qqm1-24 qqm5-31 qqm4/2-1 qqm41-3 qqm*25-3 qqm/3-25 qqm2-35 qqm-251 qqm*4-12 qqm3-41 qqm3-25 qqm-34/2
  qqm3-42 qqm3-54 qqm*3-25 qqm/22-1 qqm3-1*4 qqm*24-2 qqm-14*2 qqm-345 qqm/2-25 qqm/23-1 qqm53-1 qqm/3-24 qqm-1/34 qqm2-1/3 qqm3*2-2 qqm-142 qqm-34*2
  qqm-321 qqm*34-3 qqm*4-45 qqm13-2 qqm-2*25 qqm5-3/2 qqm*35-1 qqm-13*2`);
const VIELE = eintraege(`qqqm-1/2-4 qqqm-2/33 qqqm*2-24 qqqm-243 qqqm2*2-5 qqqme-4-3 qqqm3-4 qqqm2-4-5 qqqm*3-2-5 qqqm-5-3 qqqm-32 qqqm/2-52 qqqm/2-42 qqqm14-2 qqqm-3-25
  qqqm-3/3-4 qqqm*35-2 qqqm5*2-2 qqqm-2-3 qqqm3/3-1 qqqm-1-3/3 qqqm/2-41 qqqm*4-25 qqqm-2-31 qqqm2*4-5 qqqm4-5 qqqm-23 qqqm-35/3 qqqm-2/21 qqqm-5*4-2
  qqqm-15/3 qqqm-3-1*4 qqqm/2-1-2 qqqm-34 qqqme1-2 qqqm-14/2 qqqm3/3-4 qqqm-45 qqqm-3-4 qqqm-2/3-1 qqqme-12 qqqm/23-5 qqqme-1-2 qqqm-35 qqqm-14/3
  qqqm3-1*4 qqqm/3-2-5 qqqm-3-51 qqqm-52/3 qqqm/34-3 qqqme-5-4 qqqm-42*3 qqqm*3-4-2 qqqm-4-5 qqqm*2-2-4 qqqm-4-53 qqqm3/3-5 qqqm2-1*3 qqqm-5-34
  qqqm2*2-4 qqqm3-5 qqqm1*4-3 qqqm-1/22 qqqm-2-3/3 qqqm/2-32 qqqm/23-2 qqqm/2-3-1 qqqm-4-31 qqqme-4-2 qqqm3-1/2 qqqm-3-42 qqqme-3-5 qqqm-2/2-4 qqqm/34-2
  qqqm/3-45 qqqm*3-1-2 qqqm/2-31 qqqm-1*35 qqqm2*3-5 qqqm-23-5 qqqm/2-3-2 qqqm4/3-5 qqqm-35/2 qqqm-2/25 qqqm/2-2-5 qqqm-21-4 qqqm-354 qqqm5-23 qqqm4-3-2
  qqqm-231 qqqm*2-13 qqqm-1/3-5 qqqm/3-25 qqqm-5*2-2 qqqm-24/2 qqqm2-1/3 qqqm-4/3-5 qqqm-2/3-4 qqqm*3-24 qqqm-31/3 qqqm2-5-3 qqqm*3-5-1 qqqm-3-1*2
  qqqm2/3-3 qqqm1-5/3 qqqm-5-3/2 qqqm-35-4 qqqme-2-3 qqqm/3-3-5 qqqm-1-4/3`);
const GLEICH = eintraege(`qqqm1-2/2 qqqz-5-3-2 qqqm-321 qqqz-1-3-2 qqqm-4/2-2 qqqm-3-41 qqqz/3-2-1 qqqm-23-4 qqqz2-1-3 qqqm-2*4-4 qqqm-1-43 qqqm-43-5 qqqm-3-5-4 qqqz-2-4*4
  qqqz-43-1 qqqm-4*3-2 qqqz-2-31 qqqm13-2 qqqm-1-2-3 qqqm-4-2-5 qqqm-2-51 qqqm-1-2-4 qqqm-4/3-2 qqqm-25-3 qqqm-2-13 qqqm-34-5 qqqm1-4-2 qqqz-213
  qqqz-2/34 qqqz-1-2-4 qqqz4-2-1 qqqm53-4 qqqz-4-2/2 qqqm-5-2-3 qqqz-45-2 qqqm-32-1 qqqm-4-25 qqqm-4-3-2 qqqm-1/2-2 qqqz5-2-1 qqqm3-25 qqqm-2*24
  qqqm-2*2-4 qqqz4/2-2 qqqz3-5-4 qqqm4-1-5 qqqz-4-3-5 qqqz-2*3-4 qqqz-1/2-2 qqqz4-35 qqqz4-31 qqqz1-4-3 qqqz-534 qqqz-2-34 qqqz-2-4*2 qqqz*24-2 qqqz14-2
  qqqz4-2*4 qqqm-532 qqqz4-5-3 qqqz1-2-4 qqqz43-2 qqqz-3-4-2 qqqz-2-43 qqqz-5-4-2 qqqz/3-2-4 qqqz-23-5 qqqz4-2*3 qqqz-5-14 qqqz1-5-2 qqqz-2-3/3`);
const ZEICHEN: Record<string, string> = { q: "hoch 2", m: "· (−1)", z: "· (−2)", e: "e hoch", "-": "− ", "*": "· ", "/": ": " };
export const kartenVon = (eintrag: string): string[] => eintrag.match(/[qmze]|[-*/]?\d/g)!.map((z) => (ZEICHEN[z[0]] ? ZEICHEN[z[0]] + z.slice(1) : `+ ${z}`));
const WO = ["erster", "zweiter", "dritter", "vierter", "fünfter", "sechster", "siebter"], WORT = ["", "", "zwei", "drei", "vier"], Q = "$\\square^2$";

/** alle verschiedenen Reihenfolgen */
export function reihen(karten: readonly string[]): string[][] {
  const sorten = [...new Set(karten)], uebrig = sorten.map((s) => karten.filter((k) => k === s).length), out: string[][] = [], w: string[] = [];
  const weiter = () => {
    if (w.length === karten.length) { out.push([...w]); return; }
    sorten.forEach((s, i) => { if (!uebrig[i]) return; uebrig[i]--; w.push(s); weiter(); w.pop(); uebrig[i]++; });
  };
  weiter();
  return out;
}
/** alles gut zu sehen: Hoch- und Tiefpunkte weit genug auseinander */
function sichtbar(w: readonly string[]): boolean {
  const p = extrema(w), y = p.map((q) => q.y), h = Math.max(...y) - Math.min(...y);
  return p.every((q, i) => Math.abs(q.x) < 6.3 && Math.abs(q.y) < 1e4 && (!i || (q.x - p[i - 1].x > 0.32 && Math.abs(q.y - p[i - 1].y) > 0.07 * h)));
}

function erzeuge(level: Level, rng: Rng): Draft {
  let karten = shuffle(rng, kartenVon(pick(rng, level === 1 ? ZWEI : level === 2 ? VIELE : GLEICH)));
  const alle = reihen(karten).map((w) => ({ w, g: gipfel(w) })), meiste = level === 1 ? 2 : level === 2 ? Math.max(...alle.map((x) => x.g.length)) : 3;
  const loesungen = alle.filter(({ g }) => g.length === meiste && (level < 3 || gleichHoch(g))).map((x) => x.w), gut = loesungen.filter(sichtbar), eigen = pick(rng, gut.length ? gut : loesungen);
  // einfach der Reihe nach getippt soll es keine Lösung sein
  for (let i = 0; i < karten.length && loesungen.some((w) => w.every((k, j) => k === karten[j])); i++) karten = [...karten.slice(1), karten[0]];
  const brett: GipfelBrett = { art: "gipfel", karten, ...(level === 3 ? { hoehen: true as const } : {}) };
  const stand = (w: readonly string[]) => { const da = new Set<number>(); return { art: "gipfel" as const, faecher: [w.map((k) => { const i = karten.findIndex((x, j) => x === k && !da.has(j)); da.add(i); return i; })] }; };
  // Tipp 3: der Platz der letzten Karte mit + oder −
  const platz = (w: readonly string[]) => { const i = w.map((k) => /^[+−]/.test(k)).lastIndexOf(true); return `liegt die Karte $${karteTex(w[i])}$ an ${WO[i]} Stelle.`; };
  const drei = tippDrei(loesungen, eigen, stand, (w) => `In jeder Lösung ${platz(w)}`, (w) => `Bei einer Lösung ${platz(w)}`);
  const zahl = (x: number) => gerundet(x).replace("−", "-").replace(",", "{,}"), g = gipfel(eigen), mitte = level === 3 ? eigen.reduce<number[]>((l, _, i) => [...l, wertVon(eigen.slice(0, i + 1), g[1].x)], [g[1].x]) : [];
  return knobelAufgabe({
    frage: `Die Karten machen der Reihe nach etwas mit $x$. Lege alle so, dass der Graph ${level === 1 ? "genau zwei Gipfel hat" : level === 2 ? "so viele Gipfel wie möglich hat" : "genau drei Gipfel hat und alle drei gleich hoch sind"}.`,
    regelzeile: "Ein Gipfel ist ein Hochpunkt. In das Kästchen $\\square$ kommt, was bis dahin entstanden ist.",
    brett, regeln: [level === 2 ? { r: "gipfel.meiste", soll: meiste, weiter: true } : { r: "gipfel.genau", soll: meiste, ...(level === 3 ? { gleich: true } : {}) }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? `Lege erst nur eine Karte ${Q}, dann noch eine. Wann entsteht dabei etwas Neues, wann bleibt es bei einem Tal?` : level === 2 ? `Schau dir nach jeder Karte ${Q} an, wie viele Täler und Gipfel dazugekommen sind. Was war davor anders, wenn nichts dazukam?` : "Bau erst einen Graphen mit drei Gipfeln, egal wie hoch. Welche beiden sind von selbst gleich hoch?",
      level === 1 ? `Die Karte ${Q} klappt nach oben, was unter der $x$-Achse liegt. Vor der zweiten muss also ein Teil des Graphen darunter liegen.` : level === 2 ? `Die Karte ${Q} klappt nach oben, was unter der $x$-Achse liegt. Damit es sich lohnt, muss der Graph vorher so oft wie möglich durch die $x$-Achse gehen.` : "Der Graph ist achsensymmetrisch, es kommt also nur auf den mittleren Gipfel an. Rechne seine Stelle Karte für Karte durch und vergleiche mit einem äußeren.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Kettenregel", text: `Die Ableitung ist nur dort 0, wo eine Karte ${Q} eine 0 bekommt. Jede dieser Karten klappt nach oben, was unter der $x$-Achse liegt.` },
      ...(level === 2 ? [{ titel: "Viele Nullstellen", text: `Vor jeder Karte ${Q} soll der Graph die $x$-Achse darum möglichst oft schneiden.` }] : level === 3 ? [{ titel: "Der mittlere Gipfel", text: "Der Graph ist achsensymmetrisch, die äußeren Gipfel sind von selbst gleich hoch. Der mittlere durchläuft diese Werte und muss dieselbe Höhe erreichen.", rechnung: [`$${reiheTex(mitte.map(zahl))}$`] }] : []),
      { titel: "Reihenfolge", text: "Diese Reihenfolge passt.", rechnung: [`$${reiheTex(eigen.map(karteTex))}$`] },
      { titel: "Hochpunkte", text: "Gerundet liegen die Hochpunkte hier.", rechnung: g.map((p) => `$(${zahl(p.x)} \\mid ${zahl(p.y)})$`) },
    ],
    ueberraschung: level === 1 ? `Hoch- und Tiefpunkte entstehen nur dort, wo eine Karte ${Q} eine 0 bekommt. Das ist die Kettenregel.` : level === 2 ? `Mehr als ${WORT[meiste]} Gipfel gehen mit diesen Karten nicht.${meiste < 4 ? ` Auch mit anderen Zahlen wären bei drei Karten ${Q} nie mehr als vier möglich.` : ` Mit drei Karten ${Q} sind es nie mehr als vier, egal mit welchen Zahlen.`}` : "Die drei Gipfel sind nicht nur ungefähr, sondern genau gleich hoch. Zwei davon sind es immer, der dritte nur in ganz wenigen Reihenfolgen.",
  });
}
export const gipfelstuermer = raetselBlock("knobel-qwachs-glocke", erzeuge);
