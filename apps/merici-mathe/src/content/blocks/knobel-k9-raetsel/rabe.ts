// knobel-wurzel-gitter: Jedes Mal weiter. Ein Rabe besucht jeden Baum genau einmal, jeder Flug ist länger als der davor.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { baumName, flugQuadrate, type RabeBrett, rabenWege } from "@schule/luecken/src/content/knobel/art-rabe";
import { laengeText } from "@schule/luecken/src/content/knobel/laengen";
import type { Level, Rng } from "../../types";
import { zahlwort } from "../knobel-k5-raetsel/suche";
import { type P, punkte } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { eintraege, spiegelung } from "./fassungen";

/** Bäume auf 5 mal 4 Gitterpunkten. Ab Stufe 2 gibt es genauso viele verschiedene Längen wie Flüge oder eine mehr */
const RAETSEL: Record<Level, string> = {
  1: `0242114130 1323331242 4322324241 2312324241 2201113100 1343123140 2333223140 1222420010 0322412040 4312220110 0343124241 0312412040 1242411020
    3302321030 0333430140 0302224221 2332113110 1323422140 3302123231 0312324230 0313323040 1312324230 0232114140 0343420030 0343012030 0141002030
    0222211030 4322314130 0222320121 1312322140`,
  2: `23432221314110 03433201411030 32112141002030 23334302122231 23021222324220 03123211311020 03230121411030 03130212321110 23224211213110 33432232112110
    02122221314120 23021232112100 13231222012130 23431201214110 33224221314110 33120111211020 03234312324130 23330222011110 13021232012100 23024211213110
    43122221310030 13232232422131 03123201214110 23334322112131 03022201112110 43223221314140 23022201112120 02122211212030 03231232014110 23330222213110`,
  3: `0222321121311040 1332011121310010 1332423141203040 1323021222324231 0313122221313040 3302223201312030 2332112131102040 1312321121410020
    1323122232310010 1211213141002030 1333122221314140 1312223221310010 2333220121311020 0313023201113110 0323223242012110 1332011131002030
    1312223242113130 0212221121313040 1323330212221020 0212222131203040 0313233322112110 3312223201214120 1333123211213140 1323223231410010
    3302122201211020 0312220111210010 3312221121311030 2333224221314120 3312220121411020 1333123211213130`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const baeume = (punkte(pick(rng, eintraege(RAETSEL[level]))).map(spiegelung(rng, 4, 3)) as P[]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const wege = rabenWege(baeume), weg = wege[0], n = baeume.length, fluege = n - 1, name = (w: readonly number[]) => w.map(baumName).join(" → ");
  const paare = new Map<number, string[]>();
  baeume.forEach((_, i) => baeume.slice(i + 1).forEach((_, k) => { const [q] = flugQuadrate(baeume, [i, i + 1 + k]); paare.set(q, [...(paare.get(q) ?? []), `${baumName(i)} und ${baumName(i + 1 + k)}`]); }));
  const laengen = [...paare.keys()].sort((a, b) => a - b), geflogen = flugQuadrate(baeume, weg), alle = laengen.length === fluege;
  // seltenste Länge, die der gezeigte Weg auch benutzt (bei Gleichstand die größte)
  const selten = geflogen.reduce((a, q) => (paare.get(q)!.length <= paare.get(a)!.length ? q : a)), wieOft = paare.get(selten)!, einmal = laengen.some((q) => paare.get(q)!.length === 1);
  const kette = geflogen.map(laengeText).join(" < "), brett: RabeBrett = { art: "rabe", xMax: 4, yMax: 3, baeume, ...(level === 1 ? { laengen: true as const } : {}) };
  const b = (i: number | undefined) => baumName(i ?? 0), anfang = (w: number[]) => (level === 3 ? `Der letzte Flug geht von ${b(w.at(-2))} nach ${b(w.at(-1))}.` : `Der Rabe startet bei ${b(w[0])} und fliegt zuerst zu ${b(w[1])}.`);
  const drei = tippDrei(wege, weg, (w) => ({ art: "rabe", weg: w }), anfang, (w) => (level === 3 ? `Bei einer Lösung geht der letzte Flug von ${b(w.at(-2))} nach ${b(w.at(-1))}.` : `Bei einer Lösung startet der Rabe bei ${b(w[0])} und fliegt zuerst zu ${b(w[1])}.`));
  return knobelAufgabe({
    frage: "Besuche mit dem Raben jeden Baum genau einmal. Jeder Flug soll länger sein als der Flug davor.",
    regelzeile: level === 1 ? "An jeder Linie stehen Nummer und Länge des Flugs." : "2 zur Seite und 1 nach oben sind √(2² + 1²) = √5.",
    brett, formeln: true, ablauf: { dauer: Math.min(3.8, 0.6 + 0.48 * fluege) }, regeln: [{ r: "rabe.weiter" }], anzeige: [{ name: "Bäume", wert: { m: "rabe.baeume" }, ziel: n }], loesung: { art: "rabe", weg },
    tipps: level === 1
      ? ["Welcher Flug ist der längste? Such dafür zwei Bäume, die weit auseinander stehen.", "Plane rückwärts vom letzten Flug aus. Für den ersten Flug bleiben Bäume, die dicht beieinander stehen.", drei.tipp]
      : ["Wie viele Flüge braucht der Rabe? Und wie viele verschiedene Längen gibt es zwischen den Bäumen überhaupt?",
        alle ? `Es gibt hier nur ${zahlwort(laengen.length)} verschiedene Längen, also kommt jede genau einmal vor. ${einmal ? "Fang mit einer Länge an, die es nur zwischen zwei Bäumen gibt." : "Fang mit den Längen an, die es selten gibt."}` : `Es gibt hier nur ${zahlwort(laengen.length)} verschiedene Längen, und du brauchst ${zahlwort(fluege)}. Höchstens eine fällt also weg.`, drei.tipp],
    ...drei.mehr,
    weg: level === 1 ? [
      { titel: "Von beiden Enden her", text: "Der letzte Flug ist der längste, der erste der kürzeste. Von beiden Enden her bleiben wenige Möglichkeiten." },
      { titel: "Längen vergleichen", text: "Von zwei Wurzeln ist die mit der größeren Zahl darunter länger. Eine ganze Zahl schreibt man dafür auch als Wurzel.", rechnung: ["3 = √9 < √10"] },
      { titel: "Eine Reihenfolge, die passt", text: `Der Rabe fliegt ${name(weg)}. Die Längen wachsen jedes Mal.`, rechnung: [kette] },
    ] : [
      { titel: "Längen zählen", text: `${n} Bäume brauchen ${zahlwort(fluege)} Flüge. Zwischen ihnen gibt es nur ${zahlwort(laengen.length)} verschiedene Längen. ${alle ? "Jede kommt also genau einmal vor." : "Höchstens eine fällt weg."}`, rechnung: [laengen.map(laengeText).join(" < ")] },
      { titel: "Seltene Längen zuerst", text: wieOft.length === 1 ? `Die Länge ${laengeText(selten)} gibt es nur zwischen ${wieOft[0]}. Solche Flüge legt man zuerst fest.` : `Die Länge ${laengeText(selten)} gibt es nur ${zahlwort(wieOft.length)}-mal. Solche Flüge legt man zuerst fest.` },
      { titel: "Eine Reihenfolge, die passt", text: `Der Rabe fliegt ${name(weg)}. Die Längen wachsen jedes Mal.`, rechnung: [kette] },
    ],
    ueberraschungen: level === 1
      ? [{ text: "Am knappsten war es bei dir von {1} auf {2}. Das sieht man mit bloßem Auge kaum.", wenn: [{ r: "rabe.knapp", unter: 0.3 }], werte: [{ m: "rabe.knapp", was: 0 }, { m: "rabe.knapp", was: 1 }] }, { text: "Am knappsten war es bei dir von {1} auf {2}. Zusammen ist dein Rabe etwa {3} Kästchen weit geflogen.", werte: [{ m: "rabe.knapp", was: 0 }, { m: "rabe.knapp", was: 1 }, { m: "rabe.strecke" }] }]
      : level === 2 ? [{ text: `Zwischen diesen ${n} Bäumen gibt es ${(n * fluege) / 2} Strecken, aber nur ${laengen.length} verschiedene Längen.` }]
        : [{ text: `Acht Bäume lassen sich auf ${(40320).toLocaleString("de-DE").replace(".", "\u202f")} Arten der Reihe nach besuchen. Passend ${wege.length === 1 ? "ist nur eine davon" : `sind nur ${zahlwort(wege.length)} davon`}.` }],
  });
}

export const rabe = raetselBlock("knobel-wurzel-gitter", erzeuge);
