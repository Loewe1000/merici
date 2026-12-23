import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Codierwerkstatt (Vertiefen, docs/KODIERWELT.md): eine Schalterreihe mit Glühlampen. Jeder Schalter ist ein Bit,
 * Stelle 0 ist der rechte Schalter mit dem Stellenwert 1. Die Anzeige zählt die Stellenwerte der eingeschalteten
 * Schalter zusammen. Die Welt macht die Divisionsmethode zum Programm: Rest für Rest wird ein Schalter geschaltet.
 * Die Rechen- und Zuordnungsformate der Codierwerkstatt brauchen diese Welt nicht (`src/lib/kodier/`).
 */
export interface KodierSetup {
  /** Anzahl der Schalter, 1 bis 8 */
  stellen: number;
  /** Die Zahl, die die Anzeige am Ende zeigen soll */
  ziel: number;
  /** Zahl, die schon eingestellt ist (Standard 0) */
  start?: number;
  /** Zufallsrunde: neue Zielzahl in diesem Bereich */
  random?: { kind: "ziel"; von: number; bis: number };
}

export interface KodierState {
  /** Index = Stelle, 0 ist der rechte Schalter; Werte 0 oder 1 */
  bits: number[];
  stellen: number;
  /** Die zuletzt geschaltete Stelle (für die Animation) */
  letzte?: number;
}

export const MAX_STELLEN = 8;

export const wertVon = (bits: readonly number[]): number => bits.reduce((summe, bit, stelle) => summe + (bit ? 2 ** stelle : 0), 0);

const pruefeStelle = (state: KodierState, wert: Value, befehl: string): number => {
  if (typeof wert !== "number" || !Number.isInteger(wert))
    throw new UniverseError(`„${befehl}“ braucht eine ganze Zahl als Stelle, zum Beispiel 0 für den rechten Schalter.`, "stelle");
  if (wert < 0 || wert >= state.stellen)
    throw new UniverseError(
      `Die Stelle ${wert} gibt es nicht. Die Schalterreihe hat die Stellen 0 (rechts) bis ${state.stellen - 1} (links).`,
      "stelle",
    );
  return wert;
};

export const kodier: Universe<KodierState, KodierSetup> = {
  id: "kodier",
  title: "Codierwerkstatt",
  tagline: "Schalter, Lampen und Zahlen: Stelle Binärzahlen ein und lass ein Programm sie berechnen.",
  colour: "#2f7f8f",
  gruppen: [
    gruppe("Schalten", "action", "toggleSwitch", "setBit", "allOff"),
  ],
  commands: [
    {
      name: "toggleSwitch",
      block: "Stelle %1 umschalten",
      params: [{ label: "Stelle (0 = rechter Schalter)", type: "number", default: 0 }],
      tooltip: "Schaltet einen Schalter um: aus wird an, an wird aus. Stelle 0 ist der rechte Schalter mit dem Stellenwert 1, Stelle 1 hat den Stellenwert 2, Stelle 2 den Stellenwert 4 und so weiter.",
    },
    {
      name: "setBit",
      block: "Stelle %1 auf %2 setzen",
      params: [
        { label: "Stelle (0 = rechter Schalter)", type: "number", default: 0 },
        { label: "Bit: 1 = an, 0 = aus", type: "number", default: 1 },
      ],
      tooltip: "Stellt einen Schalter fest ein: 1 heißt an, 0 heißt aus. Ist er schon so eingestellt, passiert nichts.",
    },
    {
      name: "allOff",
      block: "alle Schalter ausschalten",
      tooltip: "Schaltet alle Schalter aus. Die Anzeige zeigt danach 0.",
    },
  ],
  queries: [
    {
      name: "targetNumber",
      block: "Zielzahl",
      returns: "number",
      tooltip: "Die Zahl, die die Anzeige am Ende zeigen soll.",
    },
    {
      name: "bitIsOn",
      block: "Stelle %1 ist an",
      params: [{ label: "Stelle (0 = rechter Schalter)", type: "number", default: 0 }],
      returns: "boolean",
      tooltip: "Wahr, wenn der Schalter an dieser Stelle gerade an ist.",
    },
    {
      name: "switchCount",
      block: "Zahl der Stellen",
      returns: "number",
      tooltip: "Wie viele Schalter die Reihe hat.",
    },
    {
      name: "displayedNumber",
      block: "Anzeige",
      returns: "number",
      tooltip: "Die Zahl, die die Anzeige gerade zeigt: die Summe der Stellenwerte aller eingeschalteten Schalter.",
    },
  ],
  create(setup) {
    const stellen = Math.max(1, Math.min(MAX_STELLEN, setup.stellen));
    const start = setup.start ?? 0;
    return { stellen, bits: Array.from({ length: stellen }, (_, stelle) => Math.floor(start / 2 ** stelle) % 2) };
  },
  run(state, name, args) {
    if (name === "toggleSwitch") {
      const stelle = pruefeStelle(state, args[0], "Stelle umschalten");
      state.bits[stelle] = state.bits[stelle] ? 0 : 1;
      state.letzte = stelle;
      return `Stelle ${stelle} (Stellenwert ${2 ** stelle}) ist jetzt ${state.bits[stelle] ? "an" : "aus"}. Die Anzeige zeigt ${wertVon(state.bits)}.`;
    }
    if (name === "setBit") {
      const stelle = pruefeStelle(state, args[0], "Stelle setzen");
      const bit = args[1];
      if (bit !== 0 && bit !== 1)
        throw new UniverseError("Ein Bit ist 1 (an) oder 0 (aus). Eine andere Zahl kann der Schalter nicht zeigen.", "bit");
      state.bits[stelle] = bit;
      state.letzte = stelle;
      return `Stelle ${stelle} ist ${bit ? "an" : "aus"}. Die Anzeige zeigt ${wertVon(state.bits)}.`;
    }
    if (name === "allOff") {
      state.bits = state.bits.map(() => 0);
      state.letzte = undefined;
      return "Alle Schalter sind aus. Die Anzeige zeigt 0.";
    }
    throw new UniverseError("Diesen Befehl der Schalterreihe gibt es nicht.");
  },
  ask(state, name, args, setup): Value {
    if (name === "targetNumber") return setup.ziel;
    if (name === "bitIsOn") return !!state.bits[pruefeStelle(state, args[0], "Stelle ist an")];
    if (name === "switchCount") return state.stellen;
    if (name === "displayedNumber") return wertVon(state.bits);
    throw new UniverseError("Diesen Sensor der Schalterreihe gibt es nicht.");
  },
  goal(state, setup) {
    const wert = wertVon(state.bits);
    if (wert === setup.ziel) return [];
    // Von der größten Stelle her die erste, die vom Ziel abweicht: Das ist der Ansatzpunkt für die Suche.
    let abweichung = "";
    for (let stelle = state.stellen - 1; stelle >= 0; stelle--) {
      const soll = Math.floor(setup.ziel / 2 ** stelle) % 2;
      if (soll !== state.bits[stelle]) {
        abweichung = soll
          ? ` Stelle ${stelle} (Stellenwert ${2 ** stelle}) müsste an sein.`
          : ` Stelle ${stelle} (Stellenwert ${2 ** stelle}) müsste aus sein.`;
        break;
      }
    }
    return [`Die Anzeige zeigt ${wert}, gesucht ist ${setup.ziel}.${abweichung}`];
  },
  vary(setup, random) {
    const r = setup.random;
    if (!r) return setup;
    const ziel = r.von + Math.floor(random() * (r.bis - r.von + 1));
    return { ...setup, ziel };
  },
  stats(state, setup) {
    return [
      { label: "Anzeige", value: String(wertVon(state.bits)) },
      { label: "Ziel", value: String(setup.ziel) },
    ];
  },
  progress: (state) => state.bits.filter(Boolean).length,
};
