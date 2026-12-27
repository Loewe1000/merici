// knobel-rat-mauer: Die Plus-Minus-Mauer. Unten Vorzeichen kippen, darüber ist jeder Stein das Produkt der zwei darunter.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { mauerLoesungen, minusSteine, zeichenWorte, type VorzeichenmauerBrett } from "@schule/luecken/src/content/knobel/art-vorzeichenmauer";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Stufe 1 und 2: verlangte Steine als Reihe (0 = unterste), Stelle (ab 0), Zeichen. Stufe 3: feste Steine unten als Stelle, Zeichen */
const MAUERN: Record<Level, string> = {
  1: "10-21+31-40- 12-20+30+40- 10-12-13-40+ 10+11-13-40+ 11+21-31-40- 13+22-30-31+ 12+21+30-31- 10+11-21-31- 13+21-30+40- 13-21-22+30+ 13-20-30+31- 13-20-21+40+ 10+20-30-31+ 10-11+21-31- 10-11+30-40+ 13-21+30-40- 11+22+31-40- 12-13-20+31+ 10+21-30-31+ 12+20-21-31- 13-20-22+30+ 13-20-22+31+ 12-22+30-40- 12-13+21-30- 12-21+22+30- 10-13-20+30+ 10+21-31+40- 12+20-22-31+ 11+21+22-30- 10+20-21-31+",
  2: "13+14-21-24-42-60+ 10-21+24-31+32-40- 11+20-21-41-50+60- 11+21-22-23+42-50- 13+20-21-31-33+41- 10+22+23-31-40-42- 10-20-24-33+41+50+ 11-20+22+24-30+32- 11+23+33-41+42-50- 11+21-23-33-42-60+ 12+20+23+24-30-32- 10+12-22+33-41-42- 15+21+23-32+42-50+ 12+15+21-23-24-30- 10-15+20+23-31+40- 14-20-23+32+42+50+ 10+11-22+24+30-41+ 10+12-20-23+24-51+ 15-21+31-41+42-60+ 11+15+24-30-40-42- 10+13-20-21+24+33- 14+20+21-33+40-50+ 10-21-24+33+40+42- 12-20+21+24-41+51- 10-20-31+40+41+51+ 12+21-33+40-42-51+ 11+20-24+31-33-42- 13+21-24-42+51-60- 12-14+20-23-24+50+ 15-21+24-30-31-41+",
  3: "0+3- 1-4+ 3+5+ 0-6+ 4+7- 3-6+ 2+5- 1+4- 0+2+ 4-7+ 3+7+ 0+6- 2+3+ 0+4+ 0-3+ 1+6+ 5+7+ 1-7+ 1+5+ 1+7- 2+4+ 5+6+ 2-5+ 3+6- 4+5+ 2+6+ 1+2+ 5-6- 2-3+ 0-4+",
};

function erzeuge(level: Level, rng: Rng): Draft {
  const text = pick(rng, MAUERN[level].split(" ")), m = (z: string) => (z === "-" ? 1 : 0), steine = level === 1 ? 5 : level === 2 ? 7 : 8;
  const brett: VorzeichenmauerBrett = { art: "vorzeichenmauer", steine, ...(level === 3
    ? { fest: text.match(/../g)!.map((s): [number, number] => [Number(s[0]), m(s[1])]) }
    : { ringe: text.match(/.../g)!.map((s): [number, number, number] => [Number(s[0]), Number(s[1]), m(s[2])]) }) };
  const loesungen = mauerLoesungen(brett).sort((a, b) => a[0] - b[0]), unten = loesungen[0], beste = minusSteine(unten), istFest = (i: number) => brett.fest?.some((f) => f[0] === i);
  // drei Plätze nebeneinander mit möglichst wenigen festen Steinen
  const ab = Array.from({ length: steine - 2 }, (_, i) => steine - 3 - i).sort((a, b) => [0, 1, 2].filter((k) => istFest(a + k)).length - [0, 1, 2].filter((k) => istFest(b + k)).length)[0];
  const tipp3 = (u: number[]): string => (level === 3 ? `Auf den Plätzen ${ab + 1} bis ${ab + 3} unten liegt in ${loesungen.length > 1 ? "einer" : "der"} besten Mauer ${zeichenWorte(u.slice(ab, ab + 3))}.` : `Bei einer Lösung beginnt die unterste Reihe mit ${zeichenWorte(u.slice(0, level + 1))}.`);
  return knobelAufgabe({
    frage: level === 3 ? "Zwei Steine unten liegen fest. Drehe die anderen so um, dass in der ganzen Mauer möglichst viele Minussteine stehen." : "Drehe in der untersten Reihe Vorzeichen um, bis alle umrandeten Steine stimmen.",
    regelzeile: "Jeder Stein ist das Produkt der zwei Steine darunter.",
    brett, formeln: true, ablauf: { dauer: 1.6, ...(level === 3 ? { wann: "geloest" as const } : {}) }, loesung: { art: "vorzeichenmauer", unten },
    regeln: level === 3 ? [{ r: "vorzeichenmauer.meiste", beste, weiter: true }] : [{ r: "vorzeichenmauer.ringe" }],
    ...(level === 3 ? { anzeige: [{ name: "Minussteine", wert: { m: "vorzeichenmauer.minus" }, bisher: "gross" as const }] } : { weiterspielen: true }),
    tipps: [
      level === 1 ? "Wann ist ein Stein Minus? Vergleiche die zwei Steine darunter." : level === 2 ? "Drehe unten nur einen Stein um. Welche Steine in der dritten Reihe ändern sich, welche nicht?" : "Schau auf ein kleines Dreieck aus drei Steinen. Können alle drei Minus sein?",
      level === 1 ? "Unter einem Minusstein liegen zwei verschiedene Vorzeichen, unter einem Plusstein zwei gleiche. Geh damit von oben nach unten."
        : level === 2 ? "Der mittlere von drei Steinen zählt zwei Reihen höher doppelt und fällt weg. Dort zählen nur die zwei äußeren."
          : "Minus, Minus, Plus im Wechsel gibt sehr viele Minussteine. Finde die Stelle, wo die festen Steine stören.",
      tipp3(unten),
    ],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((u) => ({ loesung: { art: "vorzeichenmauer" as const, unten: u }, tipp: tipp3(u) })) } : {}),
    weg: level === 3
      ? [
        { titel: "Kleines Dreieck", text: "In einem kleinen Dreieck sind nie alle drei Steine Minus. Am dichtesten ist darum das Muster Minus, Minus, Plus." },
        { titel: "Feste Steine", text: `Fest liegt:\n${brett.fest!.map(([s, z]) => `Platz ${s + 1} ist ${z ? "Minus" : "Plus"}`).join(", ")}.` },
        { titel: "Beste Mauer", text: `Mit ${beste} Minussteinen lautet die unterste Reihe:\n${zeichenWorte(unten)}.` },
      ]
      : [
        level === 1 ? { titel: "Von oben nach unten", text: "Zwei gleiche Zeichen geben Plus, zwei verschiedene geben Minus." } : { titel: "Zwei Reihen auf einmal", text: "Zwei Reihen höher zählen nur die zwei äußeren Steine, vier Reihen höher auch nur die zwei äußeren von fünf." },
        { titel: "Mit Plus anfangen", text: `Fängt die unterste Reihe mit Plus an, folgt:\n${zeichenWorte(unten)}.` },
        { titel: "Zweite Lösung", text: "Sind unten alle Zeichen umgedreht, stimmt es auch." },
      ],
    ueberraschung: level === 3 ? `${beste} von 36 Steinen sind Minus. In einem kleinen Dreieck aus drei Steinen können nie alle drei Minus sein.` : "Drehe jetzt die ganze unterste Reihe um. Darüber ändert sich kein einziger Stein.",
  });
}

export const plusMinusMauer = raetselBlock("knobel-rat-mauer", erzeuge);
