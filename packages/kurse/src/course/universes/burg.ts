import { gruppe, type Universe } from "./types.ts";

/**
 * Crypto-Castle ist ein eigenes 3D-Spiel (packages/crypto-castle), keine Programmierwelt. Für Freigabe, Entwurf, Hausaufgabe und
 * Lernstand stehen seine vier Bereiche trotzdem als Level im Kurs. Diese kleine Welt (ein Zahlenschloss) gibt es nur, damit sie
 * dieselben Prüfungen durchlaufen wie jedes andere Level; die Levelseite öffnet stattdessen das Spiel.
 */
export interface BurgSetup {
  /** Zahlen, auf die das Rad nacheinander gestellt werden muss, z. B. [5, 2] */
  code: number[];
}

export const burg: Universe<{ gestellt: number[] }, BurgSetup> = {
  id: "burg",
  title: "Crypto-Castle",
  tagline: "Ein Escape-Spiel in 3D: Entschlüssle dich durch eine alte Burg bis zum Schatz.",
  colour: "#6b5b95",
  commands: [{ name: "setDial", block: "Rad auf %1 stellen", params: [{ label: "Zahl", type: "number", default: 0 }], tooltip: "Stellt das Rad des Schlosses auf eine Zahl." }],
  queries: [],
  gruppen: [gruppe("Einstellen", "extra", "setDial")],
  create: () => ({ gestellt: [] }),
  run(state, _name, args) {
    state.gestellt.push(Number(args[0]));
    return `Das Rad steht auf ${args[0]}.`;
  },
  ask: () => 0,
  goal: (state, setup) => (state.gestellt.join(" ") === setup.code.join(" ") ? [] : ["Das Schloss ist noch zu."]),
};
