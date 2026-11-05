/**
 * Welt-Generatoren der Level mit variabler Welt (nur dort, wo das Reagieren auf Unbekanntes das Lernziel ist):
 * Wege mit Steintoren, Schilf, Karotten und Eis. Die Welten entstehen als Karte im Levelformat
 * (docs/LEVELFORMAT.md) und werden zu einer `Round` wie bei den anderen Garten-Generatoren.
 */
import { fromCode } from "../code.ts";
import type { Round, Ctx, Generator } from "../gardenRounds.ts";
import { range, word } from "../gardenRounds.ts";
import { rundeZuFall } from "../levelFormat/karte.ts";
import type { Ziel } from "../levelFormat/schema.ts";
import type { Value } from "../engine.ts";

/** Ein Feld des Wegs: frei, Karotte, Wasserfeld mit Schilf, Steintor auf Land oder über Wasser. */
export type Feld = "frei" | "karotte" | "schilf" | "tor" | "torWasser";

const TOR_LAND = ["R", "S", "T"] as const;
const TOR_WASSER = ["X", "Y", "Z"] as const;
const RUEBE = ["r", "s", "t"] as const;

/**
 * Karte eines geraden Wegs nach rechts. Die Felder 1 bis n liegen hinter dem Start, das letzte trägt die Fahne.
 * Vor jedem Steintor liegt in der Reihe darunter eine Nische mit seiner Riegelrübe (am Feld vor dem Tor).
 * Höchstens drei Tore; ein Tor steht nie direkt hinter einem Wasserfeld.
 */
export function weg(felder: readonly Feld[]): string[] {
  const n = felder.length;
  const breite = n + 3;
  const oben: string[] = Array(breite).fill("~");
  const nische: string[] = Array(breite).fill("~");
  oben[1] = ">";
  let tore = 0;
  felder.forEach((feld, i) => {
    const x = i + 2;
    const letzte = i === n - 1;
    if (letzte) oben[x] = "F";
    else if (feld === "frei") oben[x] = ".";
    else if (feld === "karotte") oben[x] = "k";
    else if (feld === "schilf") oben[x] = "=";
    else {
      if (tore >= 3) throw new Error("Höchstens drei Steintore");
      if (felder[i - 1] === "schilf") throw new Error("Ein Tor steht nie direkt hinter Wasser");
      oben[x] = feld === "tor" ? TOR_LAND[tore] : TOR_WASSER[tore];
      nische[x - 1] = RUEBE[tore];
      tore++;
    }
  });
  return [Array(breite).fill("~").join(""), oben.join(""), nische.join(""), Array(breite).fill("~").join("")];
}

/** Eine Runde aus einer Karte und einer Musterlösung (Python). */
export function runde(
  karte: string[],
  loesung: string,
  extra: { erwartet?: Ziel; description?: string; startwerte?: Record<string, Value> } = {},
): Round {
  const { fall, probleme } = rundeZuFall({
    name: "Zufallswelt",
    karte,
    ...(extra.erwartet ? { erwartet: extra.erwartet } : {}),
    ...(extra.startwerte ? { startwerte: extra.startwerte } : {}),
  });
  if (probleme.length) throw new Error(probleme.map((p) => p.meldung).join(" "));
  return {
    world: fall.world,
    start: fall.start,
    goal: fall.goal,
    carrots: fall.carrots,
    ...(fall.bridges ? { bridges: fall.bridges } : {}),
    ...(fall.babies ? { babies: fall.babies } : {}),
    ...(fall.nest ? { nest: fall.nest } : {}),
    ...(fall.burrows ? { burrows: fall.burrows } : {}),
    ...(fall.turnips ? { turnips: fall.turnips } : {}),
    expected: fall.expected ?? { position: fall.goal, collected: "all" },
    ...(fall.initialVariables ? { initialVariables: fall.initialVariables } : {}),
    solution: fromCode(loesung, "python"),
    nutria: true,
    ...(extra.description ? { description: extra.description } : {}),
  };
}

/** Die Nische bei einem zu: nach rechts abbiegen, Rübe fressen, umdrehen, zurück und wieder nach vorn schauen. */
export const NISCHE = "right()\nmove()\ncollect()\nleft()\nleft()\nmove()\nright()";
const einruecken = (text: string, stufen: number) =>
  text
    .split("\n")
    .map((zeile) => "    ".repeat(stufen) + zeile)
    .join("\n");
export const nische = (stufen: number) => einruecken(NISCHE, stufen);

/** Zufällige Auswahl von `anzahl` verschiedenen Feldnummern aus 0..max (sortiert). */
function ziehen(c: Ctx, max: number, anzahl: number, verboten: (i: number) => boolean = () => false): number[] {
  const frei = range(0, max).filter((i) => !verboten(i));
  const gewaehlt: number[] = [];
  while (gewaehlt.length < Math.min(anzahl, frei.length)) {
    const i = c.int(0, frei.length - 1);
    gewaehlt.push(frei.splice(i, 1)[0]);
  }
  return gewaehlt.sort((a, b) => a - b);
}

/** Felder eines Wegs der Länge n: an den gewählten Stellen steht `art`, sonst ist das Feld frei. */
function felderMit(n: number, belegung: Record<number, Feld>): Feld[] {
  return Array.from({ length: n }, (_, i) => belegung[i] ?? "frei");
}

/** Steintore an zufälligen Stellen (nicht auf dem letzten Feld). */
function torStellen(c: Ctx, n: number, anzahl: number, vorher: (i: number) => boolean = () => false): number[] {
  return ziehen(c, n - 2, anzahl, (i) => vorher(i) || (i > 0 && false));
}

const pluralTor = (k: number) => (k === 1 ? "ein Steintor" : `${word(k)} Steintore`);

// ------------------------------------------------------------ Kapitel 6

/** Tor zu? Dann erst die Rübe holen. */
export const torOeffnen: Generator = (c) => {
  const n = c.sweep(range(5, 9));
  const k = c.int(1, 3);
  const stellen = torStellen(c, n, k);
  const belegung: Record<number, Feld> = {};
  for (const i of stellen) belegung[i] = "tor";
  const loesung = `for _ in range(${n}):\n    if gate_closed_ahead():\n${nische(2)}\n    move()`;
  return runde(weg(felderMit(n, belegung)), loesung, {
    description: `Bringe Nutrotto zur Fahne. Der Weg ist ${word(n)} Felder lang, dazwischen stehen ${pluralTor(k)}. Die Riegelrübe jedes Tors wächst in einer Nische rechts neben dem Feld davor. Ist vorne ein Tor zu, hole erst die Rübe.`,
  });
};

/** Karotten sammeln und Tore öffnen: zwei Sensoren, zwei Aktionen. */
export const ernteUndTore: Generator = (c) => {
  const n = c.sweep(range(6, 10));
  const k = c.int(1, 2);
  const stellen = torStellen(c, n, k);
  const belegung: Record<number, Feld> = {};
  for (const i of stellen) belegung[i] = "tor";
  const moeglich = range(0, n - 2).filter((i) => !(i in belegung));
  const karotten = ziehen(c, moeglich.length - 1, c.int(2, Math.min(4, moeglich.length))).map((j) => moeglich[j]);
  for (const i of karotten) belegung[i] = "karotte";
  const loesung = `for _ in range(${n}):\n    if gate_closed_ahead():\n${nische(2)}\n    if carrot_ahead():\n        collect()\n    move()`;
  return runde(weg(felderMit(n, belegung)), loesung, {
    description: `Sammle alle Karotten und erreiche die Fahne. Der Weg ist ${word(n)} Felder lang. Dazwischen liegen Karotten und ${pluralTor(k)}. Ist vorne ein Tor zu, hole erst die Rübe aus der Nische rechts neben dem Feld davor.`,
  });
};

/** Wasser mit Schilf oder Tor oder nichts: eine Sonst-wenn-Kette. */
export const schilfOderTor: Generator = (c) => {
  const n = c.sweep(range(6, 9));
  const belegung: Record<number, Feld> = {};
  const tore = ziehen(c, n - 2, c.int(1, 2));
  for (const i of tore) belegung[i] = "tor";
  const schilf = ziehen(c, n - 2, c.int(1, 3), (i) => i in belegung || i + 1 in belegung ? true : false);
  for (const i of schilf) belegung[i] = "schilf";
  // Kein Tor direkt hinter Wasser
  for (const i of Object.keys(belegung).map(Number))
    if (belegung[i] === "tor" && belegung[i - 1] === "schilf") belegung[i - 1] = "frei";
  const loesung = `for _ in range(${n}):\n    if water_ahead():\n        build()\n    else:\n        if gate_closed_ahead():\n${nische(3)}\n    move()`;
  return runde(weg(felderMit(n, belegung)), loesung, {
    description: `Erreiche die Fahne auf dem ${word(n)} Felder langen Weg. Vor Nutrotto liegt entweder ein Wasserfeld mit Schilf, ein Steintor oder ein freies Feld. Baue die Brücke, hole die Rübe oder tu nichts. Die Rübe wächst in einer Nische rechts neben dem Feld davor.`,
  });
};

/** Steintor über Wasser (kippt als Brücke), Schilf und Karotten. */
export const ruebeUeberWasser: Generator = (c) => {
  const n = c.sweep(range(7, 10));
  const belegung: Record<number, Feld> = {};
  const tore = ziehen(c, n - 2, c.int(1, 2));
  for (const i of tore) belegung[i] = "torWasser";
  const schilf = ziehen(c, n - 2, 1, (i) => i in belegung || i + 1 in belegung);
  for (const i of schilf) belegung[i] = "schilf";
  const frei = range(0, n - 2).filter((i) => !(i in belegung));
  const karotten = ziehen(c, frei.length - 1, c.int(1, 2)).map((j) => frei[j]);
  for (const i of karotten) belegung[i] = "karotte";
  const loesung = `for _ in range(${n}):\n    if water_ahead():\n        build()\n    else:\n        if gate_closed_ahead():\n${nische(3)}\n    if carrot_ahead():\n        collect()\n    move()`;
  return runde(weg(felderMit(n, belegung)), loesung, {
    description: `Sammle alle Karotten und erreiche die Fahne. Der Weg ist ${word(n)} Felder lang. Wasserfelder mit Schilf überbrückst du, ein Steintor über dem Wasser kippt als Brücke, wenn Nutrotto die Rübe in der Nische rechts davor frisst.`,
  });
};

// ------------------------------------------------------------ Kapitel 8 bis 10

/** Gerader Weg mit Jungtieren auf den gewählten Feldern, am Ende die Fahne und dahinter das Nest. */
function jungtierWeg(n: number, stellen: number[]): string[] {
  const oben: string[] = Array(n + 4).fill("~");
  oben[1] = ">";
  for (let i = 0; i < n; i++) oben[i + 2] = i === n - 1 ? "F" : ".";
  oben[n + 2] = "N";
  stellen.forEach((i, nummer) => {
    oben[i + 2] = String(nummer + 1);
  });
  const rand = "~".repeat(n + 4);
  return [rand, oben.join(""), rand];
}

/** Wie viele Jungtiere sitzen am Weg? Zählen mit einer Variablen. */
export const jungtiereZaehlen: Generator = (c) => {
  const n = c.sweep(range(4, 8));
  const k = c.int(1, 3);
  const stellen = ziehen(c, n - 2, k);
  const loesung = `anzahl = 0\nwhile not at_goal():\n    move()\n    if baby_here():\n        collect()\n        anzahl += 1\nmove()\nput_down()\nausgeben(anzahl)`;
  return runde(jungtierWeg(n, stellen), loesung, {
    erwartet: { position: false, babiesInNest: "all", output: [k], variables: { anzahl: k } },
    description: `Gehe zur Fahne und nimm unterwegs jedes Jungtier auf den Rücken. Der Weg ist ${word(n)} Felder lang, es sitzen höchstens drei darauf. Das Nest liegt hinter der Fahne. Zähle die Jungtiere in anzahl und gib den Zähler am Ende aus.`,
  });
};

/** Jungtiere mit Nummern: Zählschleife von 1 bis n, n steht als Startwert bereit. */
export const jungtiereMitNummern: Generator = (c) => {
  const n = c.sweep(range(1, 3));
  const oben: string[] = Array(n + 4).fill("~");
  oben[1] = ">";
  for (let i = 0; i < n; i++) oben[i + 2] = String(i + 1);
  oben[n + 2] = "N";
  const rand = "~".repeat(n + 4);
  const loesung = `for i in range(1, n + 1):\n    ausgeben(i)\n    move()\n    collect()\nmove()\nput_down()`;
  return runde([rand, oben.join(""), rand], loesung, {
    erwartet: { position: false, babiesInNest: "all", output: range(1, n) },
    startwerte: { n },
    description: `Der Wert n nennt die Zahl der Jungtiere am Weg (${n === 1 ? "diesmal 1" : `1 bis 3, diesmal ${n}`}). Bringe alle ins Nest am Ende des Wegs. Gib vor jedem Sammeln die Nummer von 1 bis n aus. Nutze eine zählende Schleife.`,
  });
};

/** Jede zweite Karotte: indexabhängige Auswahl; n steht als Startwert bereit. */
export const jedeZweiteKarotte: Generator = (c) => {
  const n = c.sweep(range(4, 13));
  const oben: string[] = Array(n + 3).fill("~");
  oben[1] = ">";
  for (let i = 1; i <= n; i++) oben[i + 1] = "k";
  oben[n + 2] = "F";
  const rand = "~".repeat(n + 3);
  const gerade = range(1, n).filter((i) => i % 2 === 0);
  const loesung = `for i in range(1, n + 1):\n    if i % 2 == 0:\n        collect()\n    move()\nmove()`;
  return runde([rand, oben.join(""), rand], loesung, {
    erwartet: {
      collected: gerade.length,
      collectedPoints: gerade.map((i) => ({ x: i + 1, z: 1 })),
    },
    startwerte: { n },
    description: `Die Startvariable n nennt die Zahl der Karotten am Weg (diesmal ${n}). Sammle nur die Karotten mit geraden Nummern ein: die 2., die 4. und so weiter. Nutze den Zählindex und erreiche die Fahne.`,
  });
};

/** Ein eigener Befehl für jede Lage: Brücke, Tor, Schritt, Karotte. */
export const expeditionWechselweg: Generator = (c) => {
  const n = c.sweep(range(7, 10));
  const belegung: Record<number, Feld> = {};
  const tore = ziehen(c, n - 2, c.int(1, 2));
  for (const i of tore) belegung[i] = c.chance(0.5) ? "torWasser" : "tor";
  const schilf = ziehen(c, n - 2, c.int(1, 2), (i) => i in belegung || i + 1 in belegung);
  for (const i of schilf) belegung[i] = "schilf";
  const frei = range(0, n - 2).filter((i) => !(i in belegung));
  const karotten = ziehen(c, frei.length - 1, c.int(1, 2)).map((j) => frei[j]);
  for (const i of karotten) belegung[i] = "karotte";
  const loesung = `def weiter():\n    if water_ahead():\n        build()\n    if gate_closed_ahead():\n${nische(2)}\n    if carrot_ahead():\n        collect()\n    move()\nwhile not at_goal():\n    weiter()`;
  return runde(weg(felderMit(n, belegung)), loesung, {
    description:
      "Erfinde weiter: Dein Befehl baut eine Brücke, wo Schilf wächst, holt die Rübe vor einem Steintor, geht ein Feld und sammelt eine Karotte, die dort liegt. Nutze ihn, bis Nutrotto an der Fahne steht. Alle Karotten sollen im Korb liegen.",
  });
};

export const nutriaGenerators: Record<string, Generator> = {
  "tor-oeffnen": torOeffnen,
  "ernte-und-tore": ernteUndTore,
  "schilf-oder-tor": schilfOderTor,
  "ruebe-ueber-wasser": ruebeUeberWasser,
  "jungtiere-zaehlen": jungtiereZaehlen,
  "jungtiere-mit-nummern": jungtiereMitNummern,
  "jede-zweite-karotte": jedeZweiteKarotte,
  "expedition-wechselweg": expeditionWechselweg,
};
