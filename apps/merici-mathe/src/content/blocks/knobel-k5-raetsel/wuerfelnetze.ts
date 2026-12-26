// knobel-geo-wuerfelnetze: Zahlenkarten auf ein Würfelnetz legen, bis nach dem Falten jede Ecke stimmt.
import { eckenBrett, gegenueber, knobelAufgabe, legung, WUERFELNETZE, wuerfelEcken, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { coin, type Draft, fmt, pick, raetselBlock, randInt, sample, shuffle } from "../util-knobel5";

/** ein Netz, zufällig gespiegelt; Stufe 1 nur die sechs mit einer Reihe aus vier Flächen */
function netzFuer(level: Level, rng: Rng): Zelle[] {
  const netz = pick(rng, level === 1 ? WUERFELNETZE.slice(0, 6) : WUERFELNETZE), [sx, sy] = [coin(rng), coin(rng)];
  const breit = Math.max(...netz.map((z) => z[0])), hoch = Math.max(...netz.map((z) => z[1]));
  return netz.map(([x, y]): Zelle => [sx ? breit - x : x, sy ? hoch - y : y]);
}

/** Stufe 3: drei Paare aus den Karten 1 bis 7 mit den Unterschieden 1, 2 und 4; die drei kleineren Zahlen ergeben zusammen ab */
export const sprungPaare = (ab: number): [number, number][][] => {
  const out: [number, number][][] = [];
  for (let p = 1; p <= 6; p++) for (let q = 1; q <= 5; q++) for (let r = 1; r <= 3; r++) if (p + q + r === ab && new Set([p, p + 1, q, q + 2, r, r + 4]).size === 6) out.push([[p, p + 1], [q, q + 2], [r, r + 4]]);
  return out;
};

function paareFuer(level: Level, rng: Rng, ab: number): [number, number][] {
  if (level === 2) return [[1, 2], [3, 4], [5, 6]];
  if (level === 3) return pick(rng, sprungPaare(ab));
  const [a, b, c] = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3);
  // manchmal liegt eine Zahl viermal im Vorrat: ein leichterer Einstieg
  return coin(rng, 0.25) ? [[a, a], [a, a], [b, b]] : [[a, a], [b, b], [c, c]];
}

const FRAGE = (level: Level, ab: number) => (level === 1 ? "Lege die sechs Karten auf das Netz. Falte im Kopf: Alle acht Ecken des Würfels sollen dieselbe Summe haben."
  : level === 2 ? "Lege 1 bis 6 auf das Netz. Keine Ecke des Würfels darf mehr als 12 ergeben."
    : `Lege sechs der Karten 1 bis 7 auf das Netz. An den acht Ecken sollen die Summen ${ab} bis ${ab + 7} stehen, jede genau einmal.`);

function erzeuge(level: Level, rng: Rng): Draft {
  const netz = netzFuer(level, rng), gegen = gegenueber(netz), ab = pick(rng, [7, 8, 9, 10]);
  const paare = shuffle(rng, paareFuer(level, rng, ab)).map((p) => (coin(rng) ? p : [p[1], p[0]] as [number, number]));
  const seiten = netz.map(() => 0);
  netz.map((_, i) => i).filter((i) => i < gegen[i]).forEach((i, k) => { [seiten[i], seiten[gegen[i]]] = paare[k]; });
  const platz = randInt(rng, 0, 5), fest = seiten[platz];
  const b = eckenBrett({ netz, zahlen: level === 3 ? [1, 2, 3, 4, 5, 6, 7] : [...seiten].sort((x, y) => x - y), fest: { platz, zahl: fest }, ziel: level === 1 ? "gleich" : level === 2 ? { hoechstens: 12 } : { ab } });
  const ecken = wuerfelEcken(netz).map((e) => e.map((i) => seiten[i])).sort((x, y) => x[0] + x[1] + x[2] - y[0] - y[1] - y[2]), kleinste = ecken[0], groesste = ecken[7];
  const plus = (e: readonly number[]) => `${e.map(fmt).join(" + ")} = ${fmt(e[0] + e[1] + e[2])}`;
  const vier = paare.find(([x, y]) => Math.abs(x - y) === 4);
  return knobelAufgabe({
    ...b,
    frage: FRAGE(level, ab),
    loesung: legung(b.brett, seiten),
    tipps: level === 1 ? [
      "Geh am Würfel von einer Ecke zur nächsten. Welche Zahl ändert sich?",
      "Suche im Netz Flächen, die sich nach dem Falten nicht berühren.",
      `In einer Lösung liegt gegenüber der festen ${fmt(fest)} wieder eine ${fmt(fest)}.`,
    ] : level === 2 ? [
      "Angenommen, 5 und 6 berühren sich. Welche Zahl müsste an beiden Enden dieser Kante liegen?",
      "An der größten Ecke liegt aus jedem Gegenüber-Paar die größere Zahl. Mache diese drei Zahlen möglichst klein.",
      fest >= 5 ? "In einer Lösung liegen 3 und 4 gegenüber." : "In einer Lösung liegen 5 und 6 gegenüber.",
    ] : [
      "Geh am Würfel von einer Ecke zur nächsten. Wie viele der drei Zahlen ändern sich dabei?",
      "Nur eine Zahl ändert sich, sie springt auf die gegenüberliegende. Acht Summen in einer Reihe brauchen die Sprünge 1, 2 und 4.",
      `In einer Lösung liegen ${fmt(Math.min(...vier!))} und ${fmt(Math.max(...vier!))} gegenüber.`,
    ],
    weg: level === 1 ? [
      { titel: "Von Ecke zu Ecke", text: "Geht man eine Kante weiter, bleiben zwei Zahlen. Die dritte springt auf die gegenüberliegende Fläche." },
      { titel: "Gleiche Summen", text: "Soll die Summe gleich bleiben, müssen gegenüber gleiche Zahlen liegen. Dann hat jede Ecke dieselbe Summe.", rechnung: [plus(kleinste)] },
    ] : level === 2 ? [
      { titel: "5 und 6", text: "Berühren sich 5 und 6, dann gibt es an ihrer Kante zwei Ecken. Beide bräuchten die 1. Also liegen 5 und 6 gegenüber." },
      { titel: "3 und 4", text: "Die 6 trifft an ihren Ecken nun auf zwei der Zahlen 1 bis 4. Berühren sich 3 und 4, ergibt eine Ecke mehr als 12. Also liegen auch sie gegenüber." },
      { titel: "Größte Ecke", text: "Gegenüber liegen 1 und 2, 3 und 4, 5 und 6. An der größten Ecke treffen sich 6, 4 und 2.", rechnung: [plus([...groesste].sort((x, y) => y - x))] },
    ] : [
      { titel: "Von Ecke zu Ecke", text: "Geht man eine Kante weiter, springt eine Zahl auf die gegenüberliegende. Die Summe ändert sich um den Unterschied der beiden." },
      { titel: "Drei Sprünge", text: "Mit den Sprüngen 1, 2 und 4 kommt man auf alles von 0 bis 7. Genau solche Paare liegen hier gegenüber.", rechnung: paare.map((p) => [Math.min(...p), Math.max(...p)]).sort((x, y) => x[1] - x[0] - y[1] + y[0]).map(([x, y]) => `${y} − ${x} = ${y - x}`) },
      { titel: "Kleinste Ecke", text: `An der kleinsten Ecke liegt aus jedem Paar die kleinere Zahl. Von dort geht es bis ${ab + 7}.`, rechnung: [plus(kleinste), `${ab} + 1 + 2 + 4 = ${ab + 7}`] },
    ],
    ueberraschung: level === 1 ? "Mit sechs verschiedenen Zahlen kann das nie klappen."
      : level === 2 ? "Jetzt ist auch keine Ecke kleiner als 9. Beim gewöhnlichen Spielwürfel gehen die Ecken von 6 bis 15."
        : "Mit 1, 2 und 4 bekommst du jede Zahl von 1 bis 7. Genau so zählen Computer.",
  });
}

export const achtEcken = raetselBlock("knobel-geo-wuerfelnetze", erzeuge);
