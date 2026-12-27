// knobel-zuf-mindestens: Sturm über den Inseln. Holzbrücken so bauen, dass man mit genau der verlangten Wahrscheinlichkeit noch hinüberkommt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type BrueckenBrett, PLAETZE, zwischen } from "@schule/luecken/src/content/knobel/art-bruecken";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";

/** Plätze der Steinbrücken, Holzbrücken einer Lösung (die erste steht in Tipp 3), Zahl der Nächte, in denen man hinüberkommt */
const RAETSEL: Record<Level, string> = {
  1: `023ac-76b-3 126ac-439-3 023b-415-5 236b-109-3 256a-43b-3 459a-60b-5 1457b-209-3 027c-516-5 056b-214-5 139b-425-5 4578c-309-5 01346-728-5 12458-607-5 0269a-718-5 2369b-54a-3
    0256-314-5 457bc-309-5 1268c-439-3 12457-86b-3 059c-214-5 478ab-103-5 4578b-309-5 456ac-109-3 2358-104-5 126ab-87c-3 0489a-76b-3 279c-103-3 07ab-215-3 0378-216-5 1569a-87c-3`,
  2: `05b-3124-7 1468-735b-11 489-2013-3 589c-6047-7 269b-814c-9 016a-7258-13 25689-301b-7 347b-825a-13 0467c-5128-13 247c-8059-3 79a-806b-5 026c-7158-11 247-3015-7 789c-2013-3
    24c-3015-7 57b-4039-5 048-a15c-3 69ac-7258-7 367a-5248-11 014c-935a-7 247ac-3019-11 578b-2019-5 0189-a45c-9 16bc-7458-9 13c-4025-7 1236c-845a-7 59a-601b-5 05ac-937b-3
    2489c-706b-11 26ab-4019-11`,
  3: `789-20145-7 157c-3029a-15 29b-4015a-11 39c-6127a-9 03c-5148a-15 1237-a56bc-9 567-31249-9 125a-6049b-19 023a-867bc-9 1247-956ab-7 03a-4128c-15 67a-20134-7 08b-31267-17
    13b-40259-17 07a-5128c-13 18bc-6239a-9 46c-7358b-21 128-4035a-19 16b-4029a-13 037c-624ab-7 156b-4029a-25 0ab-5128c-13 145-7368c-19 47a-20135-15 018a-7349b-7 268-30179-21
    05c-6349b-13 157b-8049c-7 2ac-3017b-11 03ab-7148c-11`,
};

/** Plätze, wenn man die Karte waagerecht bzw. senkrecht spiegelt */
const QUER = [2, 1, 0, 5, 4, 3, 8, 7, 6, 10, 9, 12, 11], HOCH = [6, 7, 8, 3, 4, 5, 0, 1, 2, 11, 12, 9, 10];
const kurz = (p: number): string => PLAETZE[p].map((o) => "LABCDEFR"[o]).join("");
/** Weg von links nach rechts aus Stücken: hintereinander malnehmen, nebeneinander über das Gegenteil. Zähler mit gemeinsamem Nenner 2 hoch exp */
function rechne(stein: readonly number[], holz: readonly number[]): { titel: string; text: string; rechnung: string[] }[] | null {
  const gruppe = Array.from({ length: 8 }, (_, i) => i), chef = (i: number): number => (gruppe[i] === i ? i : chef(gruppe[i]));
  for (const p of stein) gruppe[chef(PLAETZE[p][0])] = chef(PLAETZE[p][1]);
  const L = chef(0), R = chef(7), bruch = (z: number, n: number) => `${z}/${n}`, name = (s: string[]) => (s.length === 1 ? s[0] : `der Weg über ${s.join(", ")}`), Gross = (s: string) => s[0].toUpperCase() + s.slice(1);
  let kanten = holz.map((p) => ({ a: chef(PLAETZE[p][0]), b: chef(PLAETZE[p][1]), z: 1, n: 2, s: [kurz(p)] })).filter((k) => k.a !== k.b);
  const schritte: { titel: string; text: string; rechnung: string[] }[] = [];
  for (;;) {
    const grad = (o: number) => kanten.filter((k) => k.a === o || k.b === o), ende = kanten.find((k) => [k.a, k.b].some((o) => o !== L && o !== R && grad(o).length === 1));
    if (ende) { kanten = kanten.filter((k) => k !== ende); continue; }
    const paar = kanten.flatMap((k, i) => kanten.slice(0, i).filter((q) => (q.a === k.a && q.b === k.b) || (q.a === k.b && q.b === k.a)).map((q) => [q, k] as const))[0];
    if (paar) {
      const [q, k] = paar, n = q.n * k.n, z = n - (q.n - q.z) * (k.n - k.z);
      schritte.push({ titel: "Nebeneinander", text: `${Gross(name(q.s))} und ${name(k.s)} liegen nebeneinander. Es klappt nur dann nicht, wenn beides ausfällt.`, rechnung: [`1 − ${bruch(q.n - q.z, q.n)} · ${bruch(k.n - k.z, k.n)} = ${bruch(z, n)}`] });
      kanten = [...kanten.filter((x) => x !== q && x !== k), { a: q.a, b: q.b, z, n, s: [...q.s, ...k.s] }];
      continue;
    }
    const mitte = kanten.flatMap((k) => [k.a, k.b]).find((o) => o !== L && o !== R && grad(o).length === 2);
    if (mitte === undefined) break;
    const [q, k] = grad(mitte), z = q.z * k.z, n = q.n * k.n;
    schritte.push({ titel: "Hintereinander", text: `${Gross(name(q.s))} und ${name(k.s)} liegen hintereinander. Beides muss halten.`, rechnung: [`${bruch(q.z, q.n)} · ${bruch(k.z, k.n)} = ${bruch(z, n)}`] });
    kanten = [...kanten.filter((x) => x !== q && x !== k), { a: q.a === mitte ? q.b : q.a, b: k.a === mitte ? k.b : k.a, z, n, s: [...q.s, ...k.s] }];
  }
  return kanten.length === 1 ? schritte : null;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [s, h, z] = pick(rng, RAETSEL[level].split(/\s+/)).split("-"), quer = coin(rng), hoch = coin(rng), um = (p: number) => { const q = quer ? QUER[p] : p; return hoch ? HOCH[q] : q; }, stein = ziffern(s).map(um), holz = ziffern(h).map(um), n = 2 ** holz.length, ziel = `${z}/${n}`, brett: BrueckenBrett = { art: "bruecken", stein, holz: holz.length };
  const plaetze = [...holz].sort((a, b) => a - b), schritte = rechne(stein, plaetze);
  return knobelAufgabe({
    frage: `Baue ${holz.length} Holzbrücken. Am Morgen sollst du mit der Wahrscheinlichkeit ${ziel} noch vom linken zum rechten Ufer kommen.`,
    regelzeile: "Jede Holzbrücke bricht nachts mit der Wahrscheinlichkeit 1/2. Steinbrücken halten immer.", brett, loesung: { art: "bruecken", holz: plaetze }, regeln: [{ r: "bruecken.naechte", ziel: Number(z) }], formeln: true, ablauf: { dauer: 3.6 },
    anzeige: [{ name: "Holzbrücken", wert: { m: "bruecken.holz" }, ziel: holz.length }],
    tipps: [
      ["Was ist besser: zwei Brücken hintereinander oder zwei Wege nebeneinander?", "Ist die gesuchte Chance größer als 1/2? Dann braucht es zwei Wege nebeneinander.", "Keine der fünf Brücken darf überflüssig sein. Woran siehst du das am Nenner?"][level - 1],
      ["Hintereinander halbiert die Chance. Zwei Wege nebeneinander versagen nur, wenn beide brechen.", "Zerlege die Chance rückwärts: Welche Chance fehlt noch, wenn eine einzelne Brücke hintereinander oder daneben kommt?", "Zerlege rückwärts. Unter 1/2 kann eine Brücke stehen, durch die alles muss. Dahinter ist die Chance dann doppelt so groß."][level - 1],
      `Bei einer Lösung steht Holz ${zwischen(holz[0]).replace(/Insel /g, "Insel\u00a0")}.`,
    ],
    weg: [
      { titel: "Eine Lösung", text: `Holz steht bei ${plaetze.map(kurz).join(", ").replace(/, (?=[^,]*$)/, " und ")}. ${plaetze.some((p) => /[LR]/.test(kurz(p))) ? "L ist das linke Ufer, R das rechte. " : ""}Steinbrücken halten immer, ihre Inseln gehören zusammen.` },
      ...(schritte ?? [{ titel: "Nächte zählen", text: `Eine Brücke verbindet hier zwei Wege quer, deshalb zählt man die ${n} gleich wahrscheinlichen Nächte. In ${z} davon bleibt ein Weg.` }]),
    ],
    ueberraschung: [`Drei Holzbrücken, das sind acht gleich wahrscheinliche Nächte. In genau ${z} davon kommst du hinüber.`, "Mit vier Holzbrücken lässt sich jede Chance von 1/16 bis 15/16 bauen, wenn die Inseln passend liegen.", `Mit nur vier Holzbrücken lässt sich ${ziel} nie erreichen.`][level - 1],
  });
}

export const sturm = raetselBlock("knobel-zuf-mindestens", erzeuge);
