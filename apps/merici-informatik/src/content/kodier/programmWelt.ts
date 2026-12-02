/**
 * Programm mit Welt (Algorithmik), ohne Oberfläche: kleine Nutrotto-Programme bauen, in einer kleinen Gartenwelt mit der
 * Kurs-Engine ausführen und aus dem Lauf die Lösung berechnen (Endfeld, Blickrichtung, gesammelte Karotten, Schleifendurchläufe).
 * Lösungen werden immer berechnet, nie festgeschrieben. Läuft im Browser und auf dem Server (Tests) gleich.
 *
 * Gedacht für die Anzeige `{ art: "programm", … }` (aufgaben.ts; Darstellung in ui/exercise/kodier/ProgrammWelt.tsx).
 *
 * Felder heißen hier immer „Spalte“ und „Zeile“, gezählt ab 1 von links und von oben (so steht es auch an der Welt).
 * Beispiel (Format S: Wo steht Nutrotto am Ende?):
 *   const programm = [vor(), vor(), rechtsDrehen(), wiederhole(3, vor())];
 *   const karte = karteFuerProgramm(programm, { blick: 1, rand: 1 });   // Startfeld und Blick stehen in der Karte
 *   const lauf = laufe(karte, programm);                                // lauf.ende, lauf.blick, lauf.karotten, lauf.schleifen …
 *   reiz: { art: "programm", programm, welt: { karte } }
 *   richtig ist die Option mit feldText(lauf.ende)
 */
import {
  createExecution,
  type Direction,
  type Expression,
  type Instruction,
  type Program,
  type Task,
  type Value,
  type WorldState,
} from "@schule/kurse/src/course/engine.ts";
import { toCode } from "@schule/kurse/src/course/code.ts";
import { collect, left, move, repeat, right } from "@schule/kurse/src/course/courseMaps.ts";
import { karteLesen } from "@schule/kurse/src/course/levelFormat/karte.ts";
import type { Weltbeschreibung } from "./aufgaben";

// ---------------------------------------------------------------------------
// Bausteine für Programme (Namen wie die Blöcke)

export const vor = (): Instruction => move();
export const linksDrehen = (): Instruction => left();
export const rechtsDrehen = (): Instruction => right();
export const sammeln = (): Instruction => collect();
/** „wiederhole n mal“ */
export const wiederhole = (anzahl: number, ...rumpf: Instruction[]): Instruction => repeat(anzahl, rumpf);

/** Bedingungen der Welt: Weg frei vor Nutrotto, Karotte vor Nutrotto, Fahne auf dem eigenen Feld */
export type Bedingung = "path" | "carrot" | "goal";
/** „wenn Bedingung dann … sonst …“ */
export const wenn = (bedingung: Bedingung, dann: Program, sonst: Program = []): Instruction => ({ type: "if", condition: bedingung, then: dann, otherwise: sonst });
/** „solange Bedingung“; `nicht: true` dreht die Bedingung um („solange nicht …“) */
export const solange = (bedingung: Bedingung, rumpf: Program, nicht = false): Instruction => ({ type: "while", condition: bedingung, ...(nicht ? { negate: true } : {}), body: rumpf });

// ---------------------------------------------------------------------------
// Felder und Blickrichtungen

/** Ein Feld der Welt: Spalte von links und Zeile von oben, beide ab 1 */
export interface Feld {
  spalte: number;
  zeile: number;
}
export const feldText = (f: Feld): string => `Spalte ${f.spalte}, Zeile ${f.zeile}`;
export const gleichesFeld = (a: Feld, b: Feld): boolean => a.spalte === b.spalte && a.zeile === b.zeile;

/** Blickrichtung wie in der Engine: 0 oben, 1 rechts, 2 unten, 3 links */
export type Blick = Direction;
export const BLICK_NAMEN = ["nach oben", "nach rechts", "nach unten", "nach links"] as const;
export const blickText = (b: Blick): string => BLICK_NAMEN[b];

/** Die Engine zählt ab 0 (x Spalte, z Zeile) */
const feldVon = (p: { x: number; z: number }): Feld => ({ spalte: p.x + 1, zeile: p.z + 1 });

// ---------------------------------------------------------------------------
// Welt und Lauf

export interface Gartenwelt {
  karte: readonly string[];
  /** Die Aufgabe der Kurs-Engine zur Karte (alle Blöcke erlaubt, Ziel: die Fahne, falls es eine gibt) */
  task: Task;
  breite: number;
  hoehe: number;
  start: Feld;
  blick: Blick;
  fahne?: Feld;
  karotten: Feld[];
}

const BLOECKE = ["move", "left", "right", "collect", "repeat", "if", "while", "senseAhead", "senseHere"];

/** Liest eine Karte (Zeichen siehe `Weltbeschreibung`) und baut die Engine-Aufgabe dazu; eine fehlerhafte Karte wirft. */
export function gartenwelt(karte: readonly string[]): Gartenwelt {
  const k = karteLesen(karte);
  if (k.probleme.length) throw new Error(`Karte fehlerhaft: ${k.probleme.map((p) => p.meldung).join(" ")}`);
  if (!k.start) throw new Error("Die Karte braucht ein Startfeld (^ > v <).");
  const task = {
    id: "programm-welt",
    title: "Programm mit Welt",
    subtitle: "",
    description: "",
    concept: "",
    difficulty: 1,
    world: k.world,
    start: k.start,
    // Ohne Fahne gibt es kein Ziel; die Engine bewertet dann nur, ob das Programm ohne Absturz läuft.
    goal: k.goal ?? { x: k.start.x, z: k.start.z },
    carrots: k.carrots,
    available: BLOECKE,
    hint: "",
    starter: [],
    solution: [],
    optimalSteps: 1,
    expected: k.goal ? undefined : { position: false as const, collected: 0 },
  } as Task;
  return {
    karte,
    task,
    breite: karte[0].length,
    hoehe: karte.length,
    start: feldVon(k.start),
    blick: k.start.direction,
    fahne: k.goal ? feldVon(k.goal) : undefined,
    karotten: k.carrots.map(feldVon),
  };
}

export interface Lauf {
  /** Das Feld, auf dem Nutrotto am Ende steht (bei einem Absturz: wo er stehen blieb) */
  ende: Feld;
  blick: Blick;
  blickText: string;
  /** Gesammelte Karotten */
  karotten: number;
  /** Karotten, die zu Beginn in der Welt liegen */
  karottenInWelt: number;
  /** Ausgeführte Befehle (vorwärts, drehen, sammeln zählen je einmal) */
  befehle: number;
  /** Besuchte Felder in der Reihenfolge, mit dem Startfeld zuerst */
  weg: Feld[];
  /**
   * Wie oft jede Schleife des Programms insgesamt durchlaufen wurde, in der Reihenfolge, in der die Schleifen im Programm
   * stehen (von oben nach unten, innere nach der äußeren). Eine Schleife in einer Wiederholung zählt alle Durchläufe zusammen.
   * Bei „solange“ zählt jeder Durchlauf des Rumpfs, nicht die Prüfung.
   */
  schleifen: number[];
  /** Nutrotto steht am Ende auf der Fahne (false, wenn es keine Fahne gibt) */
  fahneErreicht: boolean;
  /** Die Engine meldet „geschafft“: Fahne erreicht und alle Karotten gesammelt. Ohne Fahne in der Karte gilt das Ziel „keine Karotte sammeln“, dann ist der Wert nur für Welten mit Fahne aussagekräftig. */
  erfolg: boolean;
  /** Das Programm ist abgestürzt (Fels, Wasser, Rand der Welt, fehlende Karotte …): Code und Text der Engine */
  fehler?: { code: string; text: string };
}

/** Kopie des Programms mit einer Kennung je Befehl (für das Zählen der Durchläufe); die Schleifen in Programmreihenfolge */
function kennzeichne(programm: Program): { programm: Program; schleifen: { id: string; art: "repeat" | "while" | "for" }[] } {
  const schleifen: { id: string; art: "repeat" | "while" | "for" }[] = [];
  let n = 0;
  const gehe = (p: Program): Program =>
    p.map((knoten) => {
      const id = `k${n++}`;
      if (knoten.type === "repeat" || knoten.type === "while" || knoten.type === "for") schleifen.push({ id, art: knoten.type });
      if (knoten.type === "repeat" || knoten.type === "while" || knoten.type === "for") return { ...knoten, id, body: gehe(knoten.body) } as Instruction;
      if (knoten.type === "if") return { ...knoten, id, then: gehe(knoten.then), otherwise: gehe(knoten.otherwise) } as Instruction;
      return { ...knoten, id } as Instruction;
    });
  return { programm: gehe(programm), schleifen };
}

/** Führt das Programm mit der Kurs-Engine aus und liest den Lauf aus. `welt`: eine Karte oder eine fertige Gartenwelt. */
export function laufe(welt: Gartenwelt | readonly string[], programm: Program): Lauf {
  const w = "task" in welt ? welt : gartenwelt(welt);
  const { programm: markiert, schleifen } = kennzeichne(programm);
  const zaehler = new Map<string, number>();
  const iterator = createExecution(w.task, markiert);
  let schritt = iterator.next();
  while (!schritt.done) {
    const id = schritt.value.activeId;
    if (id) zaehler.set(id, (zaehler.get(id) ?? 0) + 1);
    schritt = iterator.next();
  }
  const zustand: WorldState = schritt.value;
  const absturz = zustand.status === "error" && zustand.error && zustand.error.code !== "goal" && zustand.error.code !== "carrot_crushed";
  const ende = feldVon(zustand);
  return {
    ende,
    blick: zustand.direction,
    blickText: blickText(zustand.direction),
    karotten: zustand.collected.length,
    karottenInWelt: w.karotten.length,
    befehle: zustand.steps,
    weg: zustand.visited.map(feldVon),
    // Das Rumpfende der Zählschleife kennt jede Wiederholung einmal; „solange“ prüft einmal mehr, als der Rumpf läuft.
    schleifen: schleifen.map((s) => Math.max(0, (zaehler.get(s.id) ?? 0) - (s.art === "while" ? 1 : 0))),
    fahneErreicht: !!w.fahne && gleichesFeld(ende, w.fahne),
    erfolg: zustand.status === "success",
    ...(absturz ? { fehler: { code: zustand.error!.code, text: zustand.error!.message } } : {}),
  };
}

// ---------------------------------------------------------------------------
// Karten aus Programmen bauen

export interface KartenOptionen {
  /** Blickrichtung am Start (Standard: nach rechts) */
  blick?: Blick;
  /** Freie Felder rund um den Weg (Standard 1) */
  rand?: number;
  /** Fahne am Ende des Weges (Standard: nein) */
  fahne?: boolean;
  /** Die Felder, vor denen das Programm sammelt, bekommen eine Karotte (Standard: ja) */
  karotten?: boolean;
  /** Mindestens so viele Spalten und Zeilen, die Welt wächst nach rechts und unten */
  mindestens?: { breite?: number; hoehe?: number };
}

const SCHRITT: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const START_ZEICHEN = ["^", ">", "v", "<"] as const;

/** Der Weg eines Programms aus lauter Wiederholungen mit fester Zahl, Drehen, Gehen und Sammeln, auf einem unbegrenzten Raster */
function trocken(programm: Program, blick: Blick): { wege: [number, number][]; karotten: [number, number][]; ende: [number, number] } {
  let x = 0;
  let y = 0;
  let b: number = blick;
  const wege: [number, number][] = [[0, 0]];
  const karotten: [number, number][] = [];
  const gehe = (p: Program) => {
    for (const k of p) {
      if (k.type === "repeat" && typeof k.count === "number") for (let i = 0; i < k.count; i++) gehe(k.body);
      else if (k.type === "move") {
        x += SCHRITT[b][0];
        y += SCHRITT[b][1];
        wege.push([x, y]);
      } else if (k.type === "left") b = (b + 3) % 4;
      else if (k.type === "right") b = (b + 1) % 4;
      else if (k.type === "collect") karotten.push([x + SCHRITT[b][0], y + SCHRITT[b][1]]);
      else throw new Error(`karteFuerProgramm kennt nur wiederhole, vor, drehen und sammeln, nicht „${k.type}“.`);
    }
  };
  gehe(programm);
  return { wege, karotten, ende: [x, y] };
}

/**
 * Eine offene Karte (lauter Weg) um den Weg des Programms herum, mit Nutrotto am Startfeld. Das Programm darf nur
 * wiederhole (feste Zahl), vor, links, rechts und sammeln enthalten. Das Startfeld liegt nie in einer Ecke fest, sondern
 * ergibt sich aus dem Weg: Die Karte ist das Rechteck um alle Felder des Weges plus `rand`.
 */
export function karteFuerProgramm(programm: Program, optionen: KartenOptionen = {}): string[] {
  const blick = optionen.blick ?? 1;
  const rand = optionen.rand ?? 1;
  const { wege, karotten, ende } = trocken(programm, blick);
  const alle = [...wege, ...karotten];
  const minX = Math.min(...alle.map((p) => p[0])) - rand;
  const minY = Math.min(...alle.map((p) => p[1])) - rand;
  const breite = Math.max(Math.max(...alle.map((p) => p[0])) + rand - minX + 1, optionen.mindestens?.breite ?? 0);
  const hoehe = Math.max(Math.max(...alle.map((p) => p[1])) + rand - minY + 1, optionen.mindestens?.hoehe ?? 0);
  const raster = Array.from({ length: hoehe }, () => Array.from({ length: breite }, () => "."));
  const setze = (p: readonly [number, number], zeichen: string) => {
    raster[p[1] - minY][p[0] - minX] = zeichen;
  };
  if (optionen.karotten !== false) for (const k of karotten) setze(k, "k");
  if (optionen.fahne) setze(ende, "F");
  setze([0, 0], START_ZEICHEN[blick]);
  return raster.map((zeile) => zeile.join(""));
}

/** Eine Karte aus Text bearbeiten: `aendere(karte, spalte, zeile, zeichen)` setzt ein Feld (Spalte und Zeile ab 1) */
export function setzeFeld(karte: readonly string[], f: Feld, zeichen: string): string[] {
  return karte.map((zeile, z) => (z === f.zeile - 1 ? zeile.slice(0, f.spalte - 1) + zeichen + zeile.slice(f.spalte) : zeile));
}

/** Das Zeichen auf einem Feld der Karte */
export const zeichenAn = (karte: readonly string[], f: Feld): string => karte[f.zeile - 1]?.[f.spalte - 1] ?? "";

// ---------------------------------------------------------------------------
// Falsche Programme: kleine Änderungen am richtigen

export interface Mutation {
  programm: Program;
  /** Stabile Art des Fehlers (ohne Zahlen): zaehlfehler, drehrichtung, drehung-vergessen, schritt-vergessen, schritt-doppelt */
  art: "zaehlfehler" | "drehrichtung" | "drehung-vergessen" | "schritt-vergessen" | "schritt-doppelt";
  /** Ein Satz für das Kind, was bei diesem Programm schiefgeht (ohne die Lösung zu nennen) */
  hinweis: string;
}

const HINWEIS: Record<Mutation["art"], string> = {
  zaehlfehler: "Hier läuft eine Wiederholung einmal zu oft oder zu selten. Zähle die Durchläufe nach.",
  drehrichtung: "Hier ist eine Drehung vertauscht: links und rechts sind verwechselt.",
  "drehung-vergessen": "In diesem Programm fehlt eine Drehung. Nutrotto geht dann weiter geradeaus.",
  "schritt-vergessen": "In diesem Programm fehlt ein Schritt.",
  "schritt-doppelt": "In diesem Programm steht ein Schritt zu viel.",
};

const kopie = (p: Program): Program => structuredClone(p);

/** Alle Befehle des Programms in Programmreihenfolge, als Liste (Behälter, Stelle) zum Ändern an einer Kopie */
function stellen(p: Program): { liste: Program; i: number }[] {
  const aus: { liste: Program; i: number }[] = [];
  const gehe = (liste: Program) => {
    liste.forEach((k, i) => {
      aus.push({ liste, i });
      if (k.type === "repeat" || k.type === "while" || k.type === "for") gehe(k.body);
      if (k.type === "if") {
        gehe(k.then);
        gehe(k.otherwise);
      }
    });
  };
  gehe(p);
  return aus;
}

/**
 * Alle Programme, die sich durch genau eine kleine Änderung ergeben (Wiederholzahl ±1, Drehrichtung getauscht, Drehung oder
 * Schritt gestrichen, Schritt verdoppelt). Der Aufrufer führt sie mit `laufe` aus und nimmt die, die zum Zweck taugen
 * (z. B. endet anders, stürzt nicht ab).
 */
export function mutationen(programm: Program): Mutation[] {
  const aus: Mutation[] = [];
  const anzahl = stellen(programm).length;
  for (let n = 0; n < anzahl; n++) {
    const original = stellen(programm)[n];
    const k = original.liste[original.i];
    const mach = (art: Mutation["art"], aendere: (liste: Program, i: number) => void) => {
      const p = kopie(programm);
      const s = stellen(p)[n];
      aendere(s.liste, s.i);
      if (p.length) aus.push({ programm: p, art, hinweis: HINWEIS[art] });
    };
    if (k.type === "repeat" && typeof k.count === "number") {
      mach("zaehlfehler", (l, i) => ((l[i] as { count: number }).count = (k.count as number) + 1));
      if (k.count > 1) mach("zaehlfehler", (l, i) => ((l[i] as { count: number }).count = (k.count as number) - 1));
    } else if (k.type === "left" || k.type === "right") {
      mach("drehrichtung", (l, i) => (l[i] = k.type === "left" ? right() : left()));
      mach("drehung-vergessen", (l, i) => void l.splice(i, 1));
    } else if (k.type === "move") {
      if (original.liste.length > 1) mach("schritt-vergessen", (l, i) => void l.splice(i, 1));
      mach("schritt-doppelt", (l, i) => void l.splice(i, 0, move()));
    }
  }
  return aus;
}

// ---------------------------------------------------------------------------
// Texte (Screenreader, Lehrkraft-Ansicht, Antworten)

const BEDINGUNG_TEXT: Record<string, string> = {
  path: "der Weg vor Nutrotto frei ist",
  carrot: "vor Nutrotto eine Karotte liegt",
  goal: "Nutrotto auf der Fahne steht",
};

/** Ein Programm in Worten, wie man es vorlesen würde: „vorwärts, rechts drehen, wiederhole 3 mal (vorwärts)“ */
export function programmBeschreibung(programm: Program): string {
  const teil = (k: Instruction): string => {
    switch (k.type) {
      case "move":
        return "vorwärts";
      case "left":
        return "links drehen";
      case "right":
        return "rechts drehen";
      case "collect":
        return "sammeln";
      case "repeat":
        return `wiederhole ${typeof k.count === "number" ? k.count : "…"} mal (${programmBeschreibung(k.body)})`;
      case "while": {
        const text = BEDINGUNG_TEXT[k.condition as string] ?? "…";
        return `solange ${k.negate ? "nicht " : ""}${text} (${programmBeschreibung(k.body)})`;
      }
      case "if": {
        const text = BEDINGUNG_TEXT[k.condition as string] ?? "…";
        return `wenn ${text} (${programmBeschreibung(k.then)})${k.otherwise.length ? ` sonst (${programmBeschreibung(k.otherwise)})` : ""}`;
      }
      case "set":
        return `${k.name} auf ${ausdruckText(k.value)} setzen`;
      case "change":
        return `${k.name} um ${ausdruckText(k.value)} erhöhen`;
      default:
        return k.type;
    }
  };
  return programm.map(teil).join(", ");
}

/** Das Programm als Python-Text (deutsche Befehlsnamen, wie im Kurs) */
export const programmPython = (programm: Program): string => toCode(programm, "python", "de");

/** Eine Welt in Worten: Größe, Nutrotto, Fahne, Karotten, Felsen und Wasser */
export function weltText(karte: readonly string[]): string {
  const welt = gartenwelt(karte);
  const felder = (zeichen: string) => {
    const liste: Feld[] = [];
    karte.forEach((zeile, z) => [...zeile].forEach((c, x) => c === zeichen && liste.push({ spalte: x + 1, zeile: z + 1 })));
    return liste;
  };
  const aufzaehlung = (name: string, liste: Feld[]) => (liste.length ? ` ${name}: ${liste.map((f) => `Spalte ${f.spalte}, Zeile ${f.zeile}`).join("; ")}.` : "");
  return (
    `Welt von oben, ${welt.breite} Spalten und ${welt.hoehe} Zeilen. Nutrotto steht auf ${feldText(welt.start)} und schaut ${blickText(welt.blick)}.` +
    (welt.fahne ? ` Die Fahne steht auf ${feldText(welt.fahne)}.` : "") +
    aufzaehlung(welt.karotten.length === 1 ? "Karotte" : "Karotten", welt.karotten) +
    aufzaehlung("Felsen", felder("#")) +
    aufzaehlung("Wasser", felder("~"))
  );
}

/** Die Anzeige „programm“ als Text */
export function programmAnzeigeText(a: { programm?: Program; welt?: Weltbeschreibung }): string {
  return [a.programm ? `Programm: ${programmBeschreibung(a.programm)}.` : "", a.welt ? weltText(a.welt.karte) : ""].filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Variablen (ergänzt für Jahrgang 9, Algorithmen: Zähler und Wertzuweisungen)

/** „setze Name auf Wert“ (Wertzuweisung `name = wert`); der Wert ist eine Zahl oder ein Ausdruck */
export const setze = (name: string, wert: Expression): Instruction => ({ type: "set", name, value: wert });
/** „ändere Name um Wert“ (`name += wert`) */
export const aendere = (name: string, um: Expression): Instruction => ({ type: "change", name, value: um });
/** Der aktuelle Wert einer Variablen, zum Rechnen */
export const wertVon = (name: string): Expression => ({ kind: "var", name });
/** Eine Rechnung: `rechne("+", wertVon("a"), 2)` ergibt „a + 2“ */
export const rechne = (op: "+" | "-" | "*", links: Expression, rechts: Expression): Expression => ({ kind: "binary", op, left: links, right: rechts });

/** Ein Ausdruck als Text („a + 2“) */
export function ausdruckText(e: Expression): string {
  if (typeof e === "number" || typeof e === "string" || typeof e === "boolean") return String(e);
  if (Array.isArray(e)) return "[…]";
  if (e.kind === "var") return e.name;
  if (e.kind === "binary") return `${ausdruckText(e.left)} ${e.op} ${ausdruckText(e.right)}`;
  if (e.kind === "builtin" && e.name === "collected") return "gesammelte Karotten";
  return "…";
}

/** Ein Lauf mit den Werten aller Variablen am Ende (Zahlen) */
export interface LaufMitVariablen extends Lauf {
  variablen: Record<string, Value>;
}

/**
 * Wie `laufe`, mit freigeschalteten Variablen und Rechenblöcken („setze“, „ändere“, + − ×) und den Werten am Ende. Eine Variable muss gesetzt sein,
 * bevor sie gelesen oder geändert wird. `welt` darf fehlen: Dann läuft das Programm in einer winzigen Welt (nur Nutrotto).
 */
export function laufeMitVariablen(programm: Program, welt: Gartenwelt | readonly string[] = [">"]): LaufMitVariablen {
  const w0 = "task" in welt ? welt : gartenwelt(welt);
  const w: Gartenwelt = { ...w0, task: { ...w0.task, available: [...w0.task.available, "set", "change", "math"] } };
  const lauf = laufe(w, programm);
  const iterator = createExecution(w.task, programm);
  let schritt = iterator.next();
  while (!schritt.done) schritt = iterator.next();
  return { ...lauf, variablen: schritt.value.variables };
}
