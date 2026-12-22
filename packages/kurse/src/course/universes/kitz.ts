import type { Value } from "../engine.ts";
import { UniverseError, type Universe } from "./types.ts";

/**
 * Kitzrettung: Vor der Mahd liegen Rehkitze unsichtbar im hohen Gras. Eine Drohne mit Wärmekamera sucht die Wiese
 * ab, setzt Fahnen und muss mit ihrem Akku zurück zum Landeplatz H kommen. Spalten und Reihen zählen ab 0, die
 * Wiese hat einen Rand. Die Drohne fliegt zu Koordinaten, nie schräg: Der Flug kostet Spaltenabstand plus
 * Reihenabstand mal Kosten je Schritt.
 *
 * Höhe: Unten misst `waerme()` genau ein Feld, oben den höchsten Wert der 3 × 3 Felder rundherum. In Kapitel 3 ist
 * der Flug im hohen Gras teurer (`tiefkosten`) und das Steigen kostet Akku (`steigkosten`); sonst würde sich die
 * grobe Suche von oben nicht lohnen.
 */

/** [Spalte, Reihe] */
export type KitzFeld = [number, number];
/** [Spalte, Reihe, Temperatur in °C] */
export type KitzQuelle = [number, number, number];

export type KitzBericht =
  | "melde-temp"
  | "reihe-temps"
  | "anzahl"
  | "zwei"
  | "je-reihe"
  | "max"
  | "reihen"
  | "passt"
  | "alles"
  | "bloecke"
  | "liste"
  | "messungen";

export type KitzZufall =
  | "waermebild"
  | "bahn"
  | "fahne"
  | "alarm"
  | "wiese"
  | "gross"
  | "zahl"
  | "zwei"
  | "jereihe"
  | "zurueck"
  | "hinher"
  | "groesse"
  | "solange"
  | "max"
  | "stelle"
  | "umkehr"
  | "passt"
  | "alles"
  | "hoehe"
  | "quadrat"
  | "funktion"
  | "grobfein"
  | "grosswiese"
  | "merkliste"
  | "liste"
  | "einsatz"
  | "rand";

export interface KitzSetup {
  spalten: number;
  reihen: number;
  /** Akku zu Beginn */
  akku: number;
  /** Rehkitze (35 bis 39 °C) */
  kitze: KitzQuelle[];
  /** Maulwurfshügel und Steine (20 bis 30 °C) */
  gegenstaende?: KitzQuelle[];
  /** Markierte Verdachtsstellen */
  meldestellen?: KitzFeld[];
  /** Verstellte Kamera: wird auf jeden Messwert addiert */
  kameraversatz?: number;
  /** Verändert die Temperaturen des Grases */
  salz?: number;
  bericht?: KitzBericht;
  /** In diesem Level wird nur gemeldet, Fahnen zählen als Fehler */
  ohneFahnen?: boolean;
  /** Die ersten n Spalten der Reihe 0 müssen abgesucht sein */
  pflichtSpalten?: number;
  /** Die ersten n Reihen müssen abgesucht sein (Bericht „reihen“ erwartet n) */
  pflichtReihen?: number;
  /** Akku je Schritt im hohen Gras (Standard 1); oben kostet ein Schritt immer 1 */
  tiefkosten?: number;
  /** Akku für einmal steigen (Standard 0) */
  steigkosten?: number;
  /** Nach dem Sinken darf die Drohne nicht mehr steigen */
  einAbstieg?: boolean;
  /** Werte für `naechste_eingabe()` in dieser Runde */
  inputs?: Value[];
  zufall?: KitzZufall;
}

export interface KitzState {
  spalte: number;
  reihe: number;
  hoch: boolean;
  akku: number;
  fahnen: string[];
  /** Felder, über denen die Drohne unten stand („abgesucht“) */
  abgesucht: string[];
  /** Messungen von oben: Feld der Drohne */
  oben: string[];
  spur: [number, number, boolean][];
  gelandet: boolean;
}

export const feldKey = (spalte: number, reihe: number) => `${spalte},${reihe}`;

const gras = (s: number, r: number, salz: number) => 8 + ((s * 7 + r * 13 + salz * 5 + ((s * r) % 5)) % 7);

/** Temperatur eines Feldes, so wie die Kamera sie zeigt. */
export function temperaturAn(setup: KitzSetup, s: number, r: number): number {
  const hier = (liste: KitzQuelle[] | undefined) => liste?.find((q) => q[0] === s && q[1] === r);
  const quelle = hier(setup.kitze) ?? hier(setup.gegenstaende);
  return (quelle ? quelle[2] : gras(s, r, setup.salz ?? 1)) + (setup.kameraversatz ?? 0);
}

/** Der höchste Wert der 3 × 3 Felder um (s, r); am Rand nur die vorhandenen. */
export function hoehenwert(setup: KitzSetup, s: number, r: number): number {
  let max = -Infinity;
  for (let a = Math.max(0, s - 1); a <= Math.min(setup.spalten - 1, s + 1); a++)
    for (let b = Math.max(0, r - 1); b <= Math.min(setup.reihen - 1, r + 1); b++)
      max = Math.max(max, temperaturAn(setup, a, b));
  return max;
}

/** Die Mitten der 3 × 3 Quadrate, Reihe für Reihe. */
export function quadratMitten(setup: KitzSetup): KitzFeld[] {
  const mitten: KitzFeld[] = [];
  for (let r = 1; r < setup.reihen; r += 3)
    for (let s = 1; s < setup.spalten; s += 3) mitten.push([s, r]);
  return mitten;
}

/** Kosten eines Flugmusters Reihe für Reihe, hin und her, samt Heimweg zu (0, 0). */
export const musterBedarf = (spalten: number, reihen: number) =>
  spalten * reihen - 1 + (reihen - 1) + (reihen % 2 ? spalten - 1 : 0);

/** Die Meldungen, die ein richtiges Programm ausgibt (`null`: nichts verlangt). */
export function erwarteteMeldung(setup: KitzSetup): Value[] | null {
  const hoechste = () => {
    let max = -Infinity;
    for (let s = 0; s < setup.spalten; s++)
      for (let r = 0; r < setup.reihen; r++) max = Math.max(max, temperaturAn(setup, s, r));
    return max;
  };
  const warm = () => quadratMitten(setup).filter(([s, r]) => hoehenwert(setup, s, r) > 33);
  switch (setup.bericht) {
    case undefined:
      return null;
    case "melde-temp": {
      const [s, r] = setup.meldestellen![0];
      return [temperaturAn(setup, s, r)];
    }
    case "reihe-temps":
      return Array.from({ length: setup.spalten }, (_, s) => temperaturAn(setup, s, 0));
    case "anzahl":
      return [setup.kitze.length];
    case "zwei":
      return [setup.kitze.length, setup.gegenstaende?.length ?? 0];
    case "je-reihe":
      return Array.from({ length: setup.reihen }, (_, r) => setup.kitze.filter((k) => k[1] === r).length);
    case "max":
      return [hoechste()];
    case "reihen":
      return [setup.pflichtReihen ?? 0];
    case "passt": {
      const bedarf = musterBedarf(setup.spalten, setup.reihen);
      return [setup.akku >= bedarf ? "ja" : "nein", bedarf];
    }
    case "alles":
      return [setup.kitze.length, hoechste()];
    case "bloecke":
      return warm().map(([s]) => s);
    case "liste":
      return [warm().map(([s]) => s)];
    case "messungen": {
      const n = quadratMitten(setup).length + 9 * warm().length;
      return [n, setup.spalten * setup.reihen - n];
    }
  }
}

// ------------------------------------------------------------------ Zufallsrunden

type Wurf = (min: number, max: number) => number;

/** n verschiedene Felder, nie eines aus `frei` (Standard: der Landeplatz). */
function orte(g: Wurf, spalten: number, reihen: number, n: number, frei: KitzFeld[] = [[0, 0]]): KitzFeld[] {
  const liste: KitzFeld[] = [];
  while (liste.length < n) {
    const p: KitzFeld = [g(0, spalten - 1), g(0, reihen - 1)];
    if (![...liste, ...frei].some((q) => q[0] === p[0] && q[1] === p[1])) liste.push(p);
  }
  return liste;
}
const kitzAuf = (g: Wurf, felder: KitzFeld[]): KitzQuelle[] => felder.map(([s, r]) => [s, r, g(35, 39)]);
const dingAuf = (g: Wurf, felder: KitzFeld[]): KitzQuelle[] => felder.map(([s, r]) => [s, r, g(20, 30)]);

function szene(g: Wurf, spalten: number, reihen: number, kitze: number, dinge: number) {
  const felder = orte(g, spalten, reihen, kitze + dinge);
  return { kitze: kitzAuf(g, felder.slice(0, kitze)), gegenstaende: dingAuf(g, felder.slice(kitze)), salz: g(1, 97) };
}

/** Kitze in verschiedenen 3 × 3 Quadraten. */
function quadratSzene(g: Wurf, spalten: number, reihen: number, kitze: number, dinge: number) {
  const felder = orte(g, spalten / 3, reihen / 3, kitze, []).map(([a, b]): KitzFeld => {
    let feld: KitzFeld;
    do feld = [3 * a + g(0, 2), 3 * b + g(0, 2)];
    while (feld[0] === 0 && feld[1] === 0);
    return feld;
  });
  const andere = orte(g, spalten, reihen, dinge, [[0, 0], ...felder]);
  return { kitze: kitzAuf(g, felder), gegenstaende: dingAuf(g, andere), salz: g(1, 97) };
}

const weglaenge = (felder: KitzFeld[]) => {
  let p: KitzFeld = [0, 0];
  let weg = 0;
  for (const q of felder) {
    weg += Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
    p = q;
  }
  return weg + p[0] + p[1];
};

const FUENF: KitzFeld[] = [[2, 1], [7, 2], [5, 5], [1, 7], [6, 8]];

const ZUFALL: Record<KitzZufall, (g: Wurf, u: KitzSetup) => Partial<KitzSetup>> = {
  waermebild: (g) => ({ gegenstaende: [[3, 1, g(20, 30)]], salz: g(1, 97) }),
  bahn: (g) => szene(g, 8, 1, g(0, 1), 2),
  fahne: (g) => szene(g, 8, 1, 1, 0),
  alarm: (g) => szene(g, 10, 1, 2, 2),
  wiese: (g) => szene(g, 6, 4, 1, 2),
  gross: (g) => {
    const spalten = g(4, 8);
    const reihen = g(3, 5);
    return { spalten, reihen, akku: 2 * spalten * reihen, ...szene(g, spalten, reihen, 2, 2) };
  },
  zahl: (g) => szene(g, 6, 4, g(0, 4), 2),
  zwei: (g) => szene(g, 6, 4, g(0, 3), g(0, 4)),
  jereihe: (g) => szene(g, 6, 4, g(2, 6), 2),
  zurueck: (g) => szene(g, 8, 2, 2, 2),
  hinher: (g) => szene(g, 8, 5, 3, 3),
  groesse: (g) => {
    const spalten = g(6, 9);
    const reihen = g(4, 7);
    const akku = spalten * reihen - 1 + spalten + reihen - 2;
    return { spalten, reihen, akku, ...szene(g, spalten, reihen, 2, 3) };
  },
  solange: (g) => {
    const akku = g(12, 30);
    const weit = Math.floor(akku / 2) + 1;
    return { akku, pflichtSpalten: weit, kitze: kitzAuf(g, orte(g, weit, 1, g(1, 2))), salz: g(1, 97) };
  },
  max: (g) => ({ ...szene(g, 8, 3, g(0, 1), 3), kameraversatz: g(-8, 4) }),
  stelle: (g) => ({ ...szene(g, 8, 3, 1, 3), kameraversatz: g(-10, 6) }),
  umkehr: (g) => {
    const spalten = g(5, 10);
    const paare = g(1, 3);
    const reihen = 2 * paare;
    const akku = 2 * spalten * paare + 2 * paare - 2 + g(1, 8);
    return { spalten, akku, pflichtReihen: reihen, ...szene(g, spalten, reihen, 2, 2) };
  },
  passt: (g) => {
    const spalten = g(5, 9);
    const reihen = g(3, 8);
    return { spalten, reihen, akku: musterBedarf(spalten, reihen) + g(-6, 6), salz: g(1, 97) };
  },
  alles: (g) => {
    const spalten = g(6, 9);
    const reihen = g(4, 7);
    const akku = spalten * reihen - 1 + spalten + reihen - 2;
    return { spalten, reihen, akku, ...szene(g, spalten, reihen, g(0, 3), 3) };
  },
  hoehe: (g) => quadratSzene(g, 12, 3, g(1, 2), 2),
  quadrat: (g) => {
    const mitten: KitzFeld[] = orte(g, 3, 3, 2, []).map(([a, b]) => [3 * a + 1, 3 * b + 1]);
    const imQuadrat = ([s, r]: KitzFeld): KitzFeld => {
      let feld: KitzFeld;
      do feld = [s + g(-1, 1), r + g(-1, 1)];
      while (feld[0] === 0 && feld[1] === 0);
      return feld;
    };
    return {
      kitze: kitzAuf(g, [imQuadrat(mitten[0])]),
      gegenstaende: dingAuf(g, [imQuadrat(mitten[1])]),
      inputs: [mitten[0][0], mitten[0][1]],
      salz: g(1, 97),
    };
  },
  funktion: (g) => {
    const mitKitz = orte(g, FUENF.length, 1, g(1, 4), []).map((p) => p[0]);
    return {
      kitze: kitzAuf(g, mitKitz.map((i) => FUENF[i])),
      gegenstaende: dingAuf(g, FUENF.filter((_, i) => !mitKitz.includes(i))),
      salz: g(1, 97),
    };
  },
  grobfein: (g) => quadratSzene(g, 21, 3, g(1, 2), 2),
  grosswiese: (g) => quadratSzene(g, 12, 9, g(1, 2), 4),
  merkliste: (g) => quadratSzene(g, 18, 3, g(1, 3), 2),
  liste: (g, u) => {
    const n = g(3, 6);
    const stellen = orte(g, u.spalten, u.reihen, n);
    const mitKitz = orte(g, n, 1, g(1, n - 1), []).map((p) => p[0]);
    return {
      meldestellen: stellen,
      kitze: kitzAuf(g, mitKitz.map((i) => stellen[i])),
      gegenstaende: dingAuf(g, stellen.filter((_, i) => !mitKitz.includes(i))),
      inputs: [stellen.map((p) => p[0]), stellen.map((p) => p[1])],
      akku: (u.tiefkosten ?? 1) * weglaenge(stellen) + 8,
      salz: g(1, 97),
    };
  },
  // Im Einsatz (ohne Bericht) bis zu drei Kitze: Feste Variablen statt Listen reichen dann nicht.
  einsatz: (g, u) => quadratSzene(g, 15, 9, g(1, u.bericht ? 2 : 3), 4),
  rand: (g) => {
    const [spalten, reihen] = [[16, 10], [16, 11], [17, 11]][g(0, 2)];
    return { spalten, reihen, ...szene(g, spalten, reihen, 1, 3) };
  },
};

// ------------------------------------------------------------------ Welt

const ganz = (wert: Value) => typeof wert === "number" && Number.isInteger(wert);
const zeigeListe = (werte: Value[]) =>
  werte.length ? werte.map((w) => (Array.isArray(w) ? `[${w.join(", ")}]` : String(w))).join(", ") : "nichts";

function pruefeLuft(state: KitzState) {
  if (state.gelandet)
    throw new UniverseError("Die Drohne ist schon gelandet. Nach lande() geht kein Befehl mehr.", "gelandet");
}

const merke = (liste: string[], key: string) => {
  if (!liste.includes(key)) liste.push(key);
};

export const kitz: Universe<KitzState, KitzSetup> = {
  id: "kitz",
  title: "Kitzrettung",
  tagline: "Finde mit der Wärmekamera die Rehkitze, bevor die Wiese gemäht wird.",
  colour: "#4a7a2c",
  commands: [
    {
      name: "flyTo",
      block: "fliege zu Spalte %1 Reihe %2",
      params: [
        { label: "Spalte", type: "number", default: 0 },
        { label: "Reihe", type: "number", default: 0 },
      ],
      tooltip: "Die Drohne fliegt zu diesem Feld, erst entlang der Spalten, dann entlang der Reihen. Jeder Schritt kostet Akku.",
    },
    { name: "placeFlag", block: "Fahne setzen", tooltip: "Steckt eine Fahne auf das Feld unter der Drohne. Geht nur unten." },
    { name: "landDrone", block: "landen", tooltip: "Landet auf dem Platz H in Spalte 0, Reihe 0." },
    { name: "climbUp", block: "steigen", tooltip: "Die Drohne steigt auf. Von oben sieht die Kamera 3 mal 3 Felder." },
    { name: "descend", block: "sinken", tooltip: "Die Drohne sinkt dicht über das Gras." },
  ],
  queries: [
    { name: "heat", block: "Wärme", returns: "number", tooltip: "Unten: Temperatur des Feldes. Oben: höchster Wert der 3 mal 3 Felder rundherum." },
    { name: "battery", block: "Akku", returns: "number", tooltip: "So viel Akku ist noch da." },
    { name: "droneColumn", block: "Spalte der Drohne", returns: "number", tooltip: "In welcher Spalte die Drohne ist." },
    { name: "droneRow", block: "Reihe der Drohne", returns: "number", tooltip: "In welcher Reihe die Drohne ist." },
    { name: "fieldColumns", block: "Spalten der Wiese", returns: "number", tooltip: "Wie viele Spalten die Wiese hat." },
    { name: "fieldRows", block: "Reihen der Wiese", returns: "number", tooltip: "Wie viele Reihen die Wiese hat." },
  ],
  create(setup) {
    return {
      spalte: 0,
      reihe: 0,
      hoch: false,
      akku: setup.akku,
      fahnen: [],
      abgesucht: [feldKey(0, 0)],
      oben: [],
      spur: [[0, 0, false]],
      gelandet: false,
    };
  },
  run(state, name, args, setup) {
    pruefeLuft(state);
    switch (name) {
      case "flyTo": {
        const [s, r] = args;
        if (!ganz(s) || !ganz(r))
          throw new UniverseError("fliege_zu() braucht zwei ganze Zahlen: zuerst die Spalte, dann die Reihe.", "zahl");
        const spalte = s as number;
        const reihe = r as number;
        if (spalte < 0 || reihe < 0 || spalte >= setup.spalten || reihe >= setup.reihen)
          throw new UniverseError(
            `Spalte ${spalte}, Reihe ${reihe} liegt nicht auf der Wiese. Es gibt die Spalten 0 bis ${setup.spalten - 1} und die Reihen 0 bis ${setup.reihen - 1}.`,
            "rand",
          );
        const kosten = (Math.abs(spalte - state.spalte) + Math.abs(reihe - state.reihe)) * (state.hoch ? 1 : (setup.tiefkosten ?? 1));
        if (kosten > state.akku) {
          // Heimflug unten im teuren Gras: den eigentlichen Fehler nennen (nach dem einzigen Abstieg geht es nicht anders).
          const tiefHeim =
            !state.hoch &&
            (setup.tiefkosten ?? 1) > 1 &&
            spalte === 0 &&
            reihe === 0 &&
            !(setup.einAbstieg && state.spur.some((p) => p[2]));
          throw new UniverseError(
            `Der Akku reicht nicht: Der Flug kostet ${kosten}, übrig sind ${state.akku}. Plane den Weg sparsamer oder kehre früher um.` +
              (tiefHeim ? " Oben kostet ein Schritt nur 1: Flieg oben heim und sinke erst am H." : ""),
            "akku",
          );
        }
        state.akku -= kosten;
        state.spalte = spalte;
        state.reihe = reihe;
        state.spur.push([spalte, reihe, state.hoch]);
        if (!state.hoch) merke(state.abgesucht, feldKey(spalte, reihe));
        return `Die Drohne ist in Spalte ${spalte}, Reihe ${reihe}. Akku: ${state.akku}.`;
      }
      case "climbUp": {
        if (state.hoch) return "Die Drohne ist schon oben.";
        if (setup.einAbstieg && state.spur.some((p) => p[2]))
          throw new UniverseError(
            "Heute darf die Drohne nur einmal sinken. Sammle zuerst alles von oben, dann suche unten.",
            "abstieg",
          );
        const kosten = setup.steigkosten ?? 0;
        if (kosten > state.akku)
          throw new UniverseError(`Der Akku reicht nicht: Steigen kostet ${kosten}, übrig sind ${state.akku}.`, "akku");
        state.akku -= kosten;
        state.hoch = true;
        state.spur.push([state.spalte, state.reihe, true]);
        return "Die Drohne ist jetzt oben.";
      }
      case "descend":
        state.hoch = false;
        merke(state.abgesucht, feldKey(state.spalte, state.reihe));
        return "Die Drohne ist jetzt unten.";
      case "placeFlag":
        if (state.hoch) throw new UniverseError("Von oben kannst du keine Fahne setzen. Rufe erst sinke() auf.", "hoch");
        merke(state.fahnen, feldKey(state.spalte, state.reihe));
        return `Fahne in Spalte ${state.spalte}, Reihe ${state.reihe}.`;
      case "landDrone":
        if (state.hoch) throw new UniverseError("Du bist noch oben. Rufe erst sinke() auf, dann lande().", "hoch");
        if (state.spalte !== 0 || state.reihe !== 0)
          throw new UniverseError("Landen kannst du nur am Landeplatz H in Spalte 0, Reihe 0.", "platz");
        state.gelandet = true;
        return "Die Drohne ist gelandet.";
    }
    throw new UniverseError(`Den Befehl „${name}“ gibt es in dieser Welt nicht.`);
  },
  ask(state, name, _args, setup): Value {
    switch (name) {
      case "heat":
        if (state.hoch) return hoehenwert(setup, state.spalte, state.reihe);
        return temperaturAn(setup, state.spalte, state.reihe);
      case "battery":
        return state.akku;
      case "droneColumn":
        return state.spalte;
      case "droneRow":
        return state.reihe;
      case "fieldColumns":
        return setup.spalten;
      case "fieldRows":
        return setup.reihen;
    }
    throw new UniverseError(`Den Sensor „${name}“ gibt es in dieser Welt nicht.`);
  },
  goal(state, setup, run) {
    const fehler: string[] = [];
    if (setup.ohneFahnen) {
      if (state.fahnen.length) fehler.push("Hier sollst du keine Fahne setzen.");
    } else {
      const fehlt = setup.kitze.filter((k) => !state.fahnen.includes(feldKey(k[0], k[1])));
      if (fehlt.length)
        fehler.push(
          `Du hast ${fehlt.length === 1 ? "1 Kitz" : `${fehlt.length} Kitze`} übersehen, zum Beispiel in Spalte ${fehlt[0][0]}, Reihe ${fehlt[0][1]}.`,
        );
      const kitze = new Set(setup.kitze.map((k) => feldKey(k[0], k[1])));
      const falsch = state.fahnen.find((f) => !kitze.has(f));
      if (falsch) {
        const [s, r] = falsch.split(",").map(Number);
        fehler.push(`In Spalte ${s}, Reihe ${r} liegt kein Kitz. Dort sind ${temperaturAn(setup, s, r)} °C.`);
      }
    }
    const pflicht: KitzFeld[] = [];
    for (let s = 0; s < (setup.pflichtSpalten ?? 0); s++) pflicht.push([s, 0]);
    for (let r = 0; r < (setup.pflichtReihen ?? 0); r++)
      for (let s = 0; s < setup.spalten; s++) pflicht.push([s, r]);
    const offen = pflicht.filter(([s, r]) => !state.abgesucht.includes(feldKey(s, r)));
    if (offen.length)
      fehler.push(
        `Du hast ${offen.length === 1 ? "1 Feld" : `${offen.length} Felder`} nicht abgesucht, zum Beispiel Spalte ${offen[0][0]}, Reihe ${offen[0][1]}.`,
      );
    const soll = erwarteteMeldung(setup);
    if (soll && JSON.stringify(run.output) !== JSON.stringify(soll))
      fehler.push(`Deine Meldung stimmt nicht: Du meldest ${zeigeListe(run.output)}, richtig ist ${zeigeListe(soll)}.`);
    if (!state.gelandet) fehler.push("Die Drohne ist noch in der Luft. Flieg zum H und rufe lande() auf.");
    return fehler;
  },
  vary(setup, random) {
    if (!setup.zufall) return setup;
    const g: Wurf = (min, max) => min + Math.floor(random() * (max - min + 1));
    return { ...setup, ...ZUFALL[setup.zufall](g, setup) };
  },
  stats(state, setup) {
    return [
      // Der Akku steht als Balken in der Ansicht selbst.
      ...(setup.steigkosten !== undefined ? [{ label: "Höhe", value: state.hoch ? "oben" : "unten" }] : []),
      { label: "Fahnen", value: String(state.fahnen.length) },
    ];
  },
};
