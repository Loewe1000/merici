// knobel-parabel-nebenbed: Der Flummi. Landestellen setzen, damit der Ball über alle Mauern und unter allen Lampen durch genau ins Ziel hüpft.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ersterStoss, flughoehe, gleichLang, type HuepferBrett, spruengeVon } from "@schule/luecken/src/content/knobel/art-huepfer";
import type { Level, Rng } from "../../types";
import { merke, reihe } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";

/** Strecke, dann je Mauer Stelle und Höhe, nach der Lücke die Lampen; ab 10 mit Buchstaben. Jedes gibt es auch von rechts nach links. */
const RAETSEL: Record<Level, string> = {
  1: `
    c1368 35, c5476 67, c53b5 62, c12aa 7b, c6496 72, c3676 52, c26b4 85, c2664 52, c3664 45, c5877 6b, c125a 32, c75b3 a5, c4578 6a, c4279 67, c4266 52, c28b3 3a,
    c1682 5c, c42aa 67, c2468 34, c14b4 85, c14b4 a7, c4279 52, c2676 38, c3973 62, c14a5 97, c128c 7b, c26b4 45, c4874 69, c6484 72, c4578 5a`,
  2: `
    f4cb2 38e3, f56d6 45b6, f13bb 35ab, f6ad4 42a7, f84c9 7792, f8cc3 57a8, f136a 359c, f568b 226b, f3c94 67b2, f99b5 22a9, f5585 7697, f47e4 2269, f6ce3 3788, f4cc3 67d2,
    f39d6 57c8, g1574f2 57, g1573f3 57, g1396e6 d8, g1272de 98, g3986f2 56, g4868e8 5a, g4875e7 5a, g2662e8 45, g2665f2 46, g1286b5 a2, g249ac2 a8, g1498f2 86, g14a6f3 e6,
    g567bd6 6b, g29c3f2 e3`,
  3: `
    gb8f2 1262, g62a8 53d2, g1263 72c6, g67f2 42e3, g5395 4275, g78c2 52d3, g44c4 35e3, g2564 82d2, g94f2 23a2, g12a8 23b6, g4577 a2f2, g6795 23e2, g38d3 27c2, g6497 22f2,
    g98d2 77e3, h3279 5697, h3695 1282, ha9da 2342, h4585 3557, h48a6 7282, h8bg2 67f3, h7ad3 43c2, h5cg2 4bf3, h78e6 67f5, h629a 5372, h6ce2 92f3, h4794 5682, h85c7 2342,
    h6386 77c7, h83c9 92d9`,
};
const paare = (s: string): [number, number][] => { const z = ziffern(s); return Array.from({ length: z.length / 2 }, (_, i) => [z[2 * i], z[2 * i + 1]]); };
const ZAHL = ["null", "eins", "zwei", "drei", "vier", "fünf"];

/** alle Pläne aus Landestellen; wahr = dieser zählt */
function plaene(laenge: number, spruenge: number, zaehlt: (stellen: number[]) => boolean): number[][] {
  const out: number[][] = [];
  const weiter = (bisher: number[]) => {
    if (bisher.length === spruenge - 1) { if (zaehlt(bisher)) out.push(bisher); return; }
    for (let x = (bisher.at(-1) ?? 0) + 1; x < laenge; x++) weiter([...bisher, x]);
  };
  weiter([]);
  return out;
}
const loesungen = merke((json: string) => { const b = JSON.parse(json) as HuepferBrett; return plaene(b.laenge, b.spruenge, (s) => !ersterStoss(b, s) && !(b.verschieden && gleichLang(b, s))); });
const verschiedene = merke((laenge: number, spruenge: number) => plaene(laenge, spruenge, (s) => !gleichLang({ laenge } as HuepferBrett, s)).length);
/** Längen, die zusammen die Strecke ergeben, alle verschieden, der Größe nach */
const laengen = merke((laenge: number, n: number) => { const out: number[][] = [], w = (l: number[], rest: number) => { if (l.length === n) { if (!rest) out.push(l); return; } for (let k = (l.at(-1) ?? 0) + 1; k <= rest; k++) w([...l, k], rest - k); }; w([], laenge); return out; });
const binom = (n: number, k: number): number => (k ? (binom(n - 1, k - 1) * n) / k : 1);

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(" "), laenge = ziffern(vorn[0])[0], um = coin(rng), spruenge = level + 2;
  const lies = (s: string) => paare(s).map(([x, h]): [number, number] => [um ? laenge - x : x, h]).sort((a, b) => a[0] - b[0]);
  const brett: HuepferBrett = { art: "huepfer", laenge, spruenge, mauern: lies(vorn.slice(1)), lampen: lies(hinten), ...(level === 3 ? { verschieden: true } : {}) };
  const alle = loesungen(JSON.stringify(brett)), eigen = alle[0], wege = spruengeVon(brett, eigen), hoch = brett.mauern.reduce((a, b) => (b[1] > a[1] ? b : a)), passt = laengen(laenge, 5);
  // Tipp 3 nennt den Sprung über die höchste Mauer
  const sprung = (s: number[]) => spruengeVon(brett, s).find(([a, b]) => a < hoch[0] && hoch[0] < b)!;
  const drei = tippDrei(alle, eigen, (stellen) => ({ art: "huepfer", stellen }), (s) => `Ein Sprung geht von ${sprung(s)[0]} bis ${sprung(s)[1]}.`, (s) => `Bei einer Lösung geht ein Sprung von ${sprung(s)[0]} bis ${sprung(s)[1]}.`);
  const zahl = alle.length === 1 ? "kommt nur einer durch" : `kommen nur ${ZAHL[alle.length]} durch`;
  return knobelAufgabe({
    frage: level === 1 ? "Bring den Flummi in drei Sprüngen von 0 nach 12, über die Mauern und unter der Lampe durch. Setze seine Landestellen."
      : `Bring den Flummi in ${level === 2 ? "vier" : "fünf verschieden langen"} Sprüngen von 0 nach ${laenge}, über die Mauern und unter den Lampen durch.`,
    regelzeile: "y = (x − a) · (b − x) ist der Sprung von a nach\u00a0b. Berühren ist erlaubt.",
    brett, regeln: [{ r: "huepfer.flug" }], loesung: { art: "huepfer", stellen: eigen }, formeln: true, ablauf: { dauer: 3.2 },
    tipps: [
      level === 3 ? `Welche fünf verschiedenen Längen ergeben zusammen ${laenge}?` : "Wie hoch fliegt ein kurzer Sprung, wie hoch ein langer? Und wo ist er am höchsten?",
      level === 3 ? `Es geht nur mit den Längen ${passt.map((l) => reihe(l)).join(" oder mit ")}. Welche davon kommt über die Mauer bei x = ${hoch[0]}?`
        : `Über der Mauer bei x = ${hoch[0]} ist er so hoch wie Abstand zum Absprung mal Abstand zur Landung. Welche Landestellen schaffen ${hoch[1]}?`,
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Höhe über einer Stelle", text: "Sie ist Abstand zum Absprung mal Abstand zur Landung. Ein langer Sprung ist in der Mitte sehr hoch." },
      ...(level === 3 ? [{ titel: "Fünf verschiedene Längen", text: `Zusammen sind sie ${laenge} lang. Das geht nur so:`, rechnung: passt.map((l) => l.join(" + ")) }] : []),
      { titel: "Landestellen", text: `Mauern verlangen lange Sprünge, Lampen kurze oder eine Landung in der Nähe. Der Flummi landet bei ${reihe(eigen)}.` },
      { titel: "Nachrechnen", text: "Höhe an jedem Hindernis:", rechnung: [...brett.mauern.map(([x, h]) => ({ x, h, z: "≥" })), ...brett.lampen.map(([x, h]) => ({ x, h, z: "≤" }))].sort((a, b) => a.x - b.x).map(({ x, h, z }) => { const s = wege.find(([a, b]) => a < x && x < b), y = flughoehe(wege, x); return s ? `(${x} − ${s[0]}) · (${s[1]} − ${x}) = ${y} ${z} ${h}` : `0 ${z} ${h}`; }) },
    ],
    ueberraschung: level === 1 ? "Doppelt so weit heißt viermal so hoch. Ein Sprung von 4 wird 4 hoch, einer von 8 wird 16 hoch."
      : level === 2 ? `Von ${binom(laenge - 1, 3)} möglichen Plänen ${zahl}.` : `Von ${verschiedene(laenge, 5)} Plänen mit fünf verschiedenen Sprüngen ${zahl}.`,
  });
}

export const flummi = raetselBlock("knobel-parabel-nebenbed", erzeuge);
