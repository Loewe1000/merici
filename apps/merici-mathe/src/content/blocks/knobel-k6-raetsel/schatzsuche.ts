// knobel-schatzsuche: mit wenigen Kreisen genau das Kreuz auf der Karte treffen.
import { abstand, gleicherPunkt, knobelAufgabe, type Punkt } from "@schule/luecken/src/content/knobel";
import { kreisAufbau, kreisSchnitt, kreisZug, KREUZ_GENAU, type KreiseBrett, type KreisZug } from "@schule/luecken/src/content/knobel/art-kreise";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "../knobel-k5-raetsel/suche";

/**
 * „Punkte : Kreise : Kreuz“. Punkte als x, y (Stufe 3: immer −1 | 0 und 1 | 0). Kreis = Nummer der Mitte und des Randpunkts (0 bis 9, a, b …) in der
 * Reihenfolge, in der die Punkte entstehen; Kreuz = Nummer des Schnittpunkts. + am Ende: mehrere Lösungen.
 */
export const KARTEN: Record<Level, string> = {
  1: `11.44.63:12.21:0 73.16.44:10.20:1 74.13.51:02.12:1 72.15.51:12.20:0 33.53.16:01.21:0 32.52.36:02.20:0 13.31.11:02.20:0 54.22.73:01.10:1
    31.44.11:01.10:0 63.16.71:10.20:1 65.31.53:01.12:1 52.31.75:10.21:0 66.73.24.36:23.32:0 13.46.64.72:13.30:0 16.45.22.72:10.23:0 71.12.51.73:12.23:0
    54.76.33.21:02.30:0 63.46.66.23:23.32:0 14.55.32.51:12.20:0 74.11.45.41:02.31:1 61.66.36.23:01.32:0 66.41.22.15:13.20:0 33.11.31.26:02.31:1
    15.76.12.72:10.32:0 21.62.56.14:21.30:0 75.14.73.12:02.32:1 74.14.53.72:03.12:1 16.31.13.73:12.31:0 45.74.61.66:10.23:0 61.12.15.44:01.12:0
    76.16.46.21:13.32:0 31.46.75.16:12.23:0 11.35.64.31:01.10:0 55.35.74.12:02.21:0 42.13.26.45:10.32:1 16.36.42.56:03.12:0 43.65.12.31:02.21:1
    46.23.75.16:10.32:1 55.73.51.32:13.31:0 44.15.12.66:03.31:0`,
  2: `63.21.56:10.21.32:1 11.41.65:02.21.13:1 15.33.11:02.10.31:2+ 44.25.21:02.10.30:1 31.43.51:02.10.32:2 74.26.71:10.20.32:3+ 36.61.64:10.21.04:3
    16.36.41:02.20.31:1 24.45.73:01.10.40:4 12.72.26:02.20.31:4 21.56.23:02.20.13:2+ 11.66.14:12.20.32:2 62.46.14:02.10.23:1 52.56.54:02.10.41:2
    72.16.45:02.21.32:4 34.61.64:01.12.32:2 12.14.72:01.21.32:2 52.13.15:02.10.32:3 34.56.13:01.21.31:2 26.24.71:01.21.32:2+ 51.63.24:02.10.31:4
    41.53.61:02.10.32:2 45.65.11:01.20.30:5 14.76.64:02.21.34:2 11.31.56:10.21.41:3 22.35.42:02.10.23:3+ 33.11.26:12.20.32:2 75.53.36:02.12.32:2
    75.45.43:12.20.32:4 25.66.12:01.12.32:1 32.16.14:02.10.23:3+ 12.35.55:02.10.31:3 45.66.15:01.20.30:2 14.34.71:01.20.43:2 46.31.75:02.10.40:2
    13.25.65:01.21.32:3 36.56.41:01.10.32:1 14.45.33:02.10.41:4 46.15.53:10.21.32:1 15.76.22:10.20.32:3+`,
  3: `01.10.32.05.14:7+ 01.10.30.05.14:b+ 01.10.30.05.64:b 10.01.32.15.62:7 10.01.21.04.50:9+ 10.01.31.04.42:8+ 01.10.32.41.50:d+ 01.10.30.14.42:8+
    10.01.32.45.53:6+ 10.01.21.15.70:c 10.01.21.15.62:b+ 01.10.20.05.71:c 10.01.31.15.64:b 01.10.20.05.62:b+ 10.01.23.15.60:b 01.10.23.05.61:b
    01.10.20.14.51:9+ 10.01.32.45.51:9+ 01.10.30.05.51:a+ 10.01.31.15.50:a+ 01.10.23.14.63:8 01.10.20.05.14:a+ 01.10.32.51.97:c+ 01.10.23.05.14:6+
    10.01.31.04.65:b 01.10.30.14.65:b 01.10.30.14.72:a 10.01.23.43.60:a 10.01.31.04.73:9 01.10.32.14.60:a 01.10.30.14.73:9 10.01.21.34.50:9
    10.01.31.15.73:9 01.10.30.14.70:b 01.10.20.34.51:9 01.10.20.05.41:d+ 01.10.32.45.53:6+ 01.10.32.45.50:9+ 10.01.32.04.61:a 01.10.30.05.73:9
    10.01.31.04.71:b 10.01.21.15.40:d+ 10.01.31.04.72:a 01.10.23.41.50:c+ 10.01.32.50.97:c+ 01.10.23.43.61:a 01.10.32.05.62:7 10.01.23.04.63:8`,
};
const FELD = { 1: { xMin: 0, xMax: 8, yMin: 0, yMax: 7 }, 3: { xMin: -4.69, xMax: 4.69, yMin: -3.873, yMax: 3.873 } };
const nr = (z: string) => parseInt(z, 36), name = (i: number) => String.fromCharCode(65 + i);

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, KARTEN[level].split(/\s+/)).split(":"), mehrere = teile.at(-1)!.endsWith("+"), [kreisText, kreuzText] = teile.slice(-2), feld = FELD[level === 3 ? 3 : 1];
  const start: [number, number][] = level === 3 ? [[-1, 0], [1, 0]] : teile[0].split(".").map((t) => [Number(t[0]), Number(t[1])]);
  // Kreise der Reihe nach bauen, damit die Nummern stimmen, dann alles zusammen spiegeln
  const roh: KreiseBrett = { art: "kreise", feld, punkte: start, kreuz: [0, 0], hoechstens: 9 }, zuege: KreisZug[] = [], paare = kreisText.split(".").map((k): [number, number] => [nr(k[0]), nr(k[1])]);
  for (const [m, r] of paare) { const p = kreisAufbau(roh, zuege)!.punkte; zuege.push(kreisZug(p[m], p[r])); }
  const ziel = kreisAufbau(roh, zuege)!.schnitte[nr(kreuzText.replace("+", ""))];
  const um = level < 3 && coin(rng), auf = level < 3 && coin(rng), lege = ([x, y]: Punkt): [number, number] => [um ? 8 - x : x, auf ? 7 - y : y], rund = (x: number) => Math.round(x * 1e4) / 1e4 || 0;
  const punkte = start.map(lege), kreuz = lege(ziel).map(rund) as [number, number], loesung = zuege.map(([a, b, c, d]): KreisZug => [...lege([a, b]), ...lege([c, d])].map((x) => Math.round(x * 1000) / 1000 || 0) as KreisZug);
  const n = zuege.length, brett: KreiseBrett = { art: "kreise", feld, punkte, kreuz, hoechstens: n }, bau = kreisAufbau(brett, loesung)!;
  const trifft = bau.kreise.flatMap((k, i) => (Math.abs(abstand(k.m, kreuz) - k.r) < KREUZ_GENAU ? [i] : []));
  // so heißt ein Punkt im Text: A bis D oder „Schnittpunkt der Kreise 1 und 2“
  const kreiseDurch = (p: Punkt, vor: number) => { for (let i = 0; i < vor; i++) for (let j = 0; j < i; j++) if (kreisSchnitt(bau.kreise[j], bau.kreise[i]).some((q) => abstand(q, p) < 1e-5)) return [j + 1, i + 1]; return null; };
  const wort = (p: Punkt, vor: number, art: "um" | "durch") => { const i = punkte.findIndex((q) => gleicherPunkt(q, p)), k = i < 0 ? kreiseDurch(p, vor) : null; return i >= 0 ? name(i) : `${art === "um" ? "einen" : "den"} Schnittpunkt der Kreise ${k![0]} und ${k![1]}`; };
  const kreisSatz = (i: number) => `Kreis ${i + 1} geht um ${wort(bau.kreise[i].m, i, "um")} durch ${wort(bau.kreise[i].rand, i, "durch")}.`;
  if (level === 3) brett.tipp = bau.kreise.at(-1)!.m.map(rund) as [number, number];
  if (level === 2) brett.tippKreis = loesung[0];
  const erster = bau.kreise[0], mitte = wort(erster.m, 0, "um"), rand = wort(erster.rand, 0, "durch"), letzte = punkte.findIndex((p) => gleicherPunkt(p, bau.kreise.at(-1)!.m));
  if (level === 1) brett.tipp = [erster.m[0], erster.m[1]];
  return knobelAufgabe({
    frage: level === 3 ? "Am Anfang gibt es nur zwei Punkte. Zeichne Kreise um einen Punkt durch einen anderen und triff mit höchstens 5 Kreisen genau das Kreuz."
      : `Auf der Karte darfst du nur Kreise zeichnen, immer um einen Punkt durch einen anderen. Triff mit ${n} Kreisen genau das Kreuz.`,
    regelzeile: level === 1 ? "Getroffen heißt: Zwei Kreise schneiden sich im Kreuz." : "Getroffen heißt: Zwei Kreise schneiden sich im Kreuz. Schnittpunkte darfst du als neue Punkte benutzen.",
    brett, loesung: { art: "kreise", kreise: loesung }, formeln: true, ablauf: { dauer: 2.2 },
    regeln: [{ r: "kreise.treffer" }],
    tipps: level === 1 ? [
      "Miss mit den Augen vom Kreuz zu jedem Punkt.", "Welcher Punkt ist vom Kreuz so weit weg wie von einem anderen Punkt?",
      `${mehrere ? "Bei einer Lösung hat ein Kreis seine" : "Ein Kreis hat seine"} Mitte bei ${mitte}.`,
    ] : level === 2 ? [
      "Neue Schnittpunkte darfst du auch als Mitte benutzen.", "Finde erst einen Kreis, der durch das Kreuz geht.",
      `${mehrere ? "Bei einer Lösung beginnst du mit dem" : "Zeichne zuerst den"} gestrichelten Kreis um ${mitte} durch ${rand}.`,
    ] : [
      "Beginne mit den zwei Kreisen, die überhaupt möglich sind.", "Größere Kreise brauchen Punkte, die weiter auseinander liegen.",
      `${mehrere ? "Bei einer Lösung hat ein Kreis durch das Kreuz" : "Ein Kreis durch das Kreuz hat"} seine Mitte ${letzte >= 0 ? `bei ${name(letzte)}` : "an der Stelle mit dem gestrichelten Ring"}.`,
    ],
    weg: level === 1 ? [
      ...bau.kreise.map((k, i) => { const m = wort(k.m, i, "um"), r = wort(k.rand, i, "durch"); return { titel: `Kreis ${i + 1}`, text: `Von ${m} aus sind ${r.length === 1 ? `der Punkt ${r}` : r} und das Kreuz gleich weit weg. Also geht der Kreis um ${m} durch ${r} auch durch das Kreuz.` }; }),
      { titel: "Treffer", text: "Beide Kreise gehen durch das Kreuz. Dort schneiden sie sich." },
    ] : [
      { titel: "Rückwärts denken", text: `Durch das Kreuz gehen am Ende die Kreise ${reihe(trifft.map((i) => i + 1))}. Die anderen liefern die Punkte, die dafür fehlen.` },
      ...bau.kreise.map((_, i) => ({ titel: `Kreis ${i + 1}`, text: kreisSatz(i) + (trifft.includes(i) ? " Er trifft das Kreuz." : "") })),
    ],
    ueberraschung: level === 3 ? "Auf dieser Karte lassen sich aus zwei Punkten mit 5 Kreisen 992 verschiedene Bilder zeichnen." : "Alle Punkte auf einem Kreis sind von der Mitte gleich weit weg. Darum findet der Zirkel gleiche Abstände.",
  });
}

export const schatzsuche = raetselBlock("knobel-schatzsuche", erzeuge);
