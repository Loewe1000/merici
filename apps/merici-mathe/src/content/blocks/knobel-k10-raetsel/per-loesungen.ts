// knobel-per-loesungen: Im Takt. Lichtstrahlen einschalten, bis der laufende Punkt den gesuchten Rhythmus piept: Winkel mit gleichem Sinus oder Kosinus.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { HOEHEN, type TaktBrett, type TaktStand, winkelVon } from "@schule/luecken/src/content/knobel/art-takt";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reihung, ziffer } from "./fassungen";

/** Pausen von Ton zu Ton (Ziffern ab 0 bis z), in Stufe 3 davor der feste Strahl (0 bis 8 waagerecht von oben, 9 bis 17 senkrecht von rechts) */
const RAETSEL: Record<Level, string> = {
  1: "11a 228 255 336 444 1218 1416 2226 2343 2424 1155 2244 11118 11262 11343 11424 12144 12216 13314 22224 22233 22323 112116 121242 121323 122214",
  2: "21153 41151 41511 42213 51123 24312 115221 241311 113142 111225 113412 111711 211125 112143 122322 224112 142221 3121122 4111212 3221121 2121114 2312121 2121213",
  3: `266147 3445335 b236571 2156543 b14161b 013f122 b416337 6456513 d3444333 c5264151 e1561416 c4161228 24241661 55155152 37141614 74424163 e6251532 gc411411 16164241 55155242
    f5335431 67236321 3151124a 67471221 16336141 f3921612 44134831 74241517 c1614822 71614174 11b24114 f1413447`,
};
const MASKEN = Array.from({ length: 18 }, (_, i) => winkelVon(i).reduce((m, w) => m | (1 << w), 0));

/** alle erlaubten Schaltungen, die diesen Rhythmus ergeben, gleich wo er anfängt */
function suche(schlaege: number, rhythmus: readonly number[], strahlen: number, hoechstens: number, fest?: number): number[][] {
  const je = 24 / schlaege, ziele = new Set(Array.from({ length: 24 }, (_, d) => rhythmus.reduce((m, r) => m | (1 << ((r * je + d) % 24)), 0))), out: number[][] = [];
  const tiefer = (ab: number, an: number[], maske: number) => {
    if (an.length > (fest === undefined ? 0 : 1) && ziele.has(maske)) out.push(an);
    if (an.length < hoechstens) for (let i = ab; i < strahlen; i++) if (i !== fest) tiefer(i + 1, [...an, i], maske | MASKEN[i]);
  };
  tiefer(0, fest === undefined ? [] : [fest], fest === undefined ? 0 : MASKEN[fest]);
  return out.sort((a, b) => a.length - b.length);
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), schlaege = level === 3 ? 24 : 12;
  let abstand = [...(level === 3 ? eintrag.slice(1) : eintrag)].map(ziffer), fest = level === 3 ? ziffer(eintrag[0]) : undefined;
  if (fest !== undefined) {
    // acht Lagen: eine Spiegelung kehrt den Rhythmus um, eine Vierteldrehung nicht
    if (coin(rng)) { fest = fest < 9 ? 8 - fest : fest; abstand = abstand.reverse(); }
    if (coin(rng)) { fest = fest < 9 ? fest : 26 - fest; abstand = [...abstand].reverse(); }
    if (coin(rng)) fest = fest < 9 ? fest + 9 : 17 - fest;
  }
  const anfang = Math.floor(rng() * abstand.length), gedreht = [...abstand.slice(anfang), ...abstand.slice(0, anfang)], rhythmus = gedreht.slice(0, -1).reduce((r, p) => [...r, r.at(-1)! + p], [0]);
  const richtungen = level === 1 ? 1 : 2, hoechstens = level === 1 ? 3 : 4;
  const brett: TaktBrett = { art: "takt", schlaege, rhythmus, richtungen, hoechstens, ...(fest === undefined ? {} : { fest }) };
  const alle = suche(schlaege, rhythmus, 9 * richtungen, hoechstens, fest), stand = (l: number[]): TaktStand => ({ art: "takt", an: Array.from({ length: 9 * richtungen }, (_, i) => (l.includes(i) ? 1 : 0)) }), eigen = alle[0];
  // ein Strahl der Lösung, der nicht am Rand liegt
  const verrat = (l: number[]) => { const i = l.find((k) => k !== fest && k % 9 !== 0 && k % 9 !== 8) ?? l.find((k) => k !== fest)!; return `ist der ${i < 9 ? "waagerechte" : "senkrechte"} Strahl ${HOEHEN[i % 9]} an.`; };
  const { tipp, mehr } = tippDrei(alle, eigen, stand, (l) => `Bei jeder Lösung ${verrat(l)}`, (l) => `Bei einer Lösung ${verrat(l)}`);
  const hoehen = (von: number) => reihung(eigen.filter((i) => Math.floor(i / 9) === von).map((i) => HOEHEN[i % 9]));
  return knobelAufgabe({
    frage: `Ein Punkt läuft gleichmäßig im Kreis. Berührt er einen Strahl, piept es. ${level === 3 ? "Ein Strahl ist schon an. Schalte höchstens drei dazu" : `Schalte höchstens ${level === 1 ? "drei" : "vier"} Strahlen ein`}, sodass dieser Rhythmus entsteht.`,
    regelzeile: `Der Rhythmus wiederholt sich in jeder Runde. Wo er anfängt, ist egal.${level === 1 ? "" : " Treffen sich zwei Strahlen am Kreis, piept es nur einmal."}`,
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    regeln: [{ r: "takt.hoechstens" }, { r: "takt.rhythmus" }],
    tipps: [
      ["Die meisten Strahlen piepen zweimal je Runde. Welche nur einmal?", "Waagerechte Strahlen treffen zwei Winkel mit gleichem Sinus. Was haben die zwei Winkel eines senkrechten Strahls gemeinsam?", "Der feste Strahl piept zweimal. Welche zwei Pieptöne im Rhythmus haben genau diesen Abstand?"][level - 1],
      ["Suche eine Stelle, von der aus der Rhythmus vorwärts und rückwärts gleich klingt. Sie gehört ganz nach oben oder ganz nach unten.", "Male den Rhythmus als Punkte auf einen Kreis. Drehe ihn, bis sich Punkte genau waagerecht oder senkrecht gegenüberliegen.", "Lege den Rhythmus so auf den Kreis, dass zwei Punkte auf dem festen Strahl liegen. Die übrigen müssen sich waagerecht oder senkrecht gegenüberliegen."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Paare", text: "Ein Strahl liefert zwei Winkel, die sich am Kreis gegenüberliegen. Ganz am Rand ist es nur einer." },
      { titel: "Drehen", text: "Man dreht den Rhythmus auf dem Kreis, bis jeder Piepton auf einem Strahl liegt." },
      { titel: "Strahlen", text: [eigen.some((i) => i < 9) ? `Waagerecht auf Höhe ${hoehen(0)}.` : "", eigen.some((i) => i > 8) ? `Senkrecht bei ${hoehen(1)}.` : ""].filter(Boolean).join(" ") },
    ],
    ueberraschung: ["Drehst du alle Vorzeichen deiner Höhen um, entsteht derselbe Rhythmus noch einmal.", "Nur mit den waagerechten Strahlen ginge dieser Rhythmus nicht.", "Drehst du alle Strahlen um 90° weiter, klingt es genauso."][level - 1],
  });
}

export const perLoesungen = raetselBlock("knobel-per-loesungen", erzeuge);
