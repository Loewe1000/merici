// knobel-aehn-staebe: Karte auf der Karte. Auf einer Landkarte liegt dieselbe Karte in klein; an einer einzigen Stelle liegt ein Ort über sich selbst.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ablesen, aufKarte, ecken, type KleineKarte, type LandkarteBrett, type LandkarteStand, mitArtikel, type OrtArt, passend } from "@schule/luecken/src/content/knobel/art-landkarte";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt, retry, sample, shuffle } from "../util-knobel5";
import { ort, type P } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

const ORTE: OrtArt[] = ["Turm", "Mühle", "Brunnen", "Eiche", "Haus", "Zelt"];
/** So liegt die kleine Karte (Nummern wie in KleineKarte) */
const LAGE = ["", "eine Vierteldrehung nach links gedreht", "auf dem Kopf", "eine Vierteldrehung nach rechts gedreht", "gewendet, oben bleibt oben", "gewendet und hochkant", "gewendet und auf dem Kopf", "gewendet und hochkant"];
const weit = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** sechs Orte, gut verteilt und nicht an der gesuchten Stelle */
function orte(rng: Rng, B: number, H: number, nadel: P): LandkarteBrett["orte"] {
  const alle: P[] = Array.from({ length: (B - 1) * (H - 1) }, (_, i) => [1 + (i % (B - 1)), 1 + Math.floor(i / (B - 1))]);
  return retry(() => {
    const p: P[] = [];
    for (const q of sample(rng, alle, alle.length)) if (p.length < 6 && weit(q, nadel) >= 1 && p.every((r) => weit(r, q) >= 2)) p.push(q);
    return p.length === 6 && new Set(p.map((q) => Math.floor((q[0] * 3) / (B + 1)))).size === 3 ? p.map((bei, i) => ({ art: ORTE[i], bei })) : null;
  });
}

function stechen(level: 1 | 2, rng: Rng): Draft {
  const lage = level === 1 ? 0 : pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 9]), faktor = lage >= 8 ? 5 : level === 1 && rng() < 0.25 ? 3 : 2, B = faktor === 3 ? 9 : 10, H = 6;
  // gesuchte Stelle auf einem halben Kästchen, die kleine Karte bleibt ganz auf der großen
  const { nadel, klein } = retry(() => { const p: P = [randInt(rng, 2, 2 * B - 2) / 2, randInt(rng, 2, 2 * H - 2) / 2], k = passend({ breit: B, hoch: H, faktor }, lage, p); return ecken({ breit: B, hoch: H, faktor }, k).every((e) => aufKarte({ breit: B, hoch: H, faktor }, e)) ? { nadel: p, klein: k } : null; });
  const brett: LandkarteBrett = { art: "landkarte", breit: B, hoch: H, orte: orte(rng, B, H, nadel), bach: randInt(rng, 3, B - 3) + 0.5, faktor, klein };
  const [x, y] = nadel, liegt = lage >= 8 ? "liegt die kleine Karte schräg" : lage >= 4 ? "ist die kleine Karte ein Spiegelbild" : "liegt die kleine Karte verdreht";
  return knobelAufgabe({
    frage: level === 1 ? "Auf der Landkarte liegt dieselbe Karte noch einmal, nur kleiner. Stich eine Nadel durch beide, sodass sie auf beiden denselben Ort trifft." : `Jetzt ${liegt}. Stich die Nadel so, dass sie auf beiden Karten denselben Ort trifft.`,
    regelzeile: "Die kleine Karte zeigt genau dasselbe wie die große.",
    brett, loesung: { art: "landkarte", nadel, karte: null }, formeln: true, ablauf: { dauer: 2.6 }, regeln: [{ r: "landkarte.nadel" }],
    tipps: [
      level === 1 ? "Stich irgendwo ein. Welchen Ort trifft die Nadel auf der kleinen Karte, welchen auf der großen?" : "Die Stelle, die du suchst, liegt in der kleinen Karte. Wo liegt diese kleine Karte auf sich selbst noch einmal?",
      level === 1 ? "Merk dir den Ort, den die Nadel auf der großen Karte trifft. Such ihn auf der kleinen und stich dort. Wohin wandert die Stelle?" : "Stell dir auf der kleinen Karte eine noch kleinere vor und darauf wieder eine. Sie ziehen sich um eine Stelle zusammen.",
      `Die Nadel steckt ${2 * y === H ? "genau auf halber Höhe" : `in der ${2 * y > H ? "oberen" : "unteren"} Hälfte`} der großen Karte, bei x = ${fmt(x)}.`,
    ],
    weg: [
      { titel: "Einstechen", text: `Irgendwo in der kleinen Karte einstechen und ablesen, welchen Ort die Nadel auf der großen Karte trifft.${level === 2 ? " Dabei hilft der Rand, denn dieser Ort liegt meist verdeckt." : ""}` },
      { titel: "Nachrücken", text: `Diesen Ort auf der kleinen Karte suchen${level === 2 ? ", dabei auf ihre Lage achten," : ""} und dort neu einstechen.` },
      { titel: "Wiederholen", text: `Der Abstand zur gesuchten Stelle wird jedes Mal kleiner, er ist nur noch ${faktor === 2 ? "halb so groß" : faktor === 3 ? "ein Drittel so groß" : "knapp halb so groß"}. So landet man bei`, rechnung: [ort(nadel)] },
    ],
    ueberraschung: level === 1 ? "So eine Stelle gibt es immer, egal wie die kleine Karte liegt, solange sie nicht über den Rand ragt." : "Auf jeder Karte liegt wieder eine kleinere. Alle zusammen schrumpfen auf die Stelle mit der Nadel.",
  });
}

/** zwei oder drei der sechs Orte sollen frei bleiben */
const AUSWAHL = Array.from({ length: 64 }, (_, m) => [0, 1, 2, 3, 4, 5].filter((i) => (m >> i) & 1)).filter((l) => l.length === 2 || l.length === 3);

function legen(rng: Rng): Draft {
  const B = 10, H = 6, faktor = 2, karte = { breit: B, hoch: H, faktor } as const;
  const { nadel, da, frei, loesungen } = retry(() => {
    const p: P = [randInt(rng, 2, 8), randInt(rng, 1, 5)], lagen = [0, 1, 2, 3, 4, 5, 6, 7].map((l) => passend(karte, l, p)).filter((k) => ecken(karte, k).every((e) => aufKarte(karte, e)));
    if (lagen.length < 4) return null;
    const o = orte(rng, B, H, p);
    // wie weit liegt ein Ort außerhalb (+) oder innerhalb (−) der kleinen Karte?
    const tabelle = lagen.map((k) => o.map(({ bei }) => { const [x, y] = ablesen(karte, k, bei); return Math.max(-x, x - B, -y, y - H) / faktor; })), aussen = (k: KleineKarte, i: number) => tabelle[lagen.indexOf(k)][i];
    for (const nr of shuffle(rng, AUSWAHL)) {
      const gut = lagen.filter((k) => nr.every((i) => aussen(k, i) > 0));
      if (gut.length < 1 || gut.length > 2 || gut.some((k) => k.lage === 0 || nr.some((i) => aussen(k, i) < 1))) continue;
      // die übrigen Lagen verdecken einen Ort deutlich, und jeder umrandete Ort schließt etwas aus
      if (lagen.every((k) => gut.includes(k) || nr.some((i) => aussen(k, i) <= -0.5)) && nr.every((i) => lagen.some((k) => aussen(k, i) <= -0.5))) return { nadel: p, da: o, frei: nr, loesungen: gut };
    }
    return null;
  });
  const start: KleineKarte = { lage: 0, mitte: [nadel[0] > 5 ? 2.5 : 7.5, nadel[1] > 3 ? 1.5 : 4.5] }, brett: LandkarteBrett = { art: "landkarte", breit: B, hoch: H, orte: da, bach: randInt(rng, 3, B - 3) + 0.5, faktor, klein: start, nadel, frei };
  const stand = (k: KleineKarte): LandkarteStand => ({ art: "landkarte", nadel: null, karte: { lage: k.lage, mitte: [k.mitte[0], k.mitte[1]] } }), eigen = pick(rng, loesungen), liste = frei.map((i) => mitArtikel(da[i].art)), klein = (s: string) => s.replace(/^D/, "d");
  const { tipp, mehr } = tippDrei(loesungen, eigen, stand, (k) => `Bei der Lösung liegt die kleine Karte ${LAGE[k.lage]}.`, (k) => `Bei einer Lösung liegt die kleine Karte ${LAGE[k.lage]}.`);
  return knobelAufgabe({
    frage: "Diesmal steckt die Nadel schon. Drehe, wende und verschiebe die kleine Karte, bis die Nadel auf beiden denselben Ort trifft.",
    regelzeile: `Die kleine Karte bleibt ganz auf der großen. ${liste[0]}${liste.length === 3 ? `, ${klein(liste[1])}` : ""} und ${klein(liste.at(-1)!)} auf der großen Karte müssen sichtbar bleiben.`,
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 2.6 }, regeln: [{ r: "landkarte.nadel" }, { r: "landkarte.rand" }, { r: "landkarte.frei" }],
    tipps: ["Wo steckt die Nadel auf der großen Karte? Such diesen Ort auf der kleinen.", "Leg genau diesen Ort der kleinen Karte unter die Nadel. Probiere das für jede Drehung, auch gewendet.", tipp], ...mehr,
    weg: [
      { titel: "Den Ort ablesen", text: "Auf der großen Karte steckt die Nadel bei", rechnung: [ort(nadel)] },
      { titel: "Acht Lagen", text: "Vier Drehungen, und jede auch gewendet. In jeder Lage diesen Ort der kleinen Karte unter die Nadel schieben. Dafür gibt es immer genau einen Platz." },
      { titel: "Aussortieren", text: "Die ungedrehte Karte verdeckt einen Ort, der sichtbar bleiben soll. Andere ragen über den Rand." },
      { titel: "Eine Lösung", text: `Die kleine Karte liegt ${LAGE[eigen.lage]}, ihre Mitte bei`, rechnung: [ort([eigen.mitte[0], eigen.mitte[1]])] },
    ],
    ueberraschung: "Wie du die kleine Karte auch drehst oder wendest, es passt immer genau eine Stelle, nur ragt sie manchmal über den Rand.",
  });
}

export const aehnStaebe = raetselBlock("knobel-aehn-staebe", (level: Level, rng: Rng) => (level === 3 ? legen(rng) : stechen(level, rng)));
