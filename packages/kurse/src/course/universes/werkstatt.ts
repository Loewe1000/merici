import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Eine kleine Ausgabewelt für Programm-Aufgaben zu Codierungen. Das Programm liest die Aufgabe über Sensoren
 * (Zielzahl, Code, Codebuch) und schreibt das Ergebnis mit `ausgabe`. Die Welt zeigt nur die Ausgabe; die
 * eigentliche Codierung steckt im Programm.
 */
export interface WerkstattSetup {
  art: "hex" | "codebuch" | "verdoppeln" | "alphabetnummer";
  zielText: string;
  zielZahl?: number;
  code?: string;
  klar?: string;
  /** Das Code-Alphabet: an Stelle k steht der Code für den Buchstaben an Stelle k von `klar` */
  codeAlphabet?: string;
}

export interface WerkstattState {
  ausgabe: string;
}

export const werkstatt: Universe<WerkstattState, WerkstattSetup> = {
  id: "werkstatt",
  title: "Codierwerkstatt",
  tagline: "Schreibe ein Programm, das einen Code decodiert und das Ergebnis ausgibt.",
  colour: "#2f7f8f",
  gruppen: [
    gruppe("Ausgeben", "action", "showText"),
  ],
  commands: [
    {
      name: "showText",
      block: "gib %1 aus",
      params: [{ label: "Text", type: "string", default: "" }],
      tooltip: "Setzt die Ausgabe auf diesen Text. Am Ende muss die Ausgabe die Lösung zeigen.",
    },
  ],
  queries: [
    {
      name: "targetValue",
      block: "Zielzahl",
      returns: "number",
      tooltip: "Die Zahl, die in Hex umgerechnet werden soll.",
    },
    {
      name: "klarBuchstaben",
      block: "Klar-Alphabet",
      returns: "string",
      tooltip: "Das Alphabet im Klartext.",
    },
    {
      name: "codeBuchstaben",
      block: "Code-Alphabet",
      returns: "string",
      tooltip: "Das Alphabet im Code, Zeichen für Zeichen: Das Zeichen an Stelle k ist der Code für den Buchstaben an Stelle k im Klar-Alphabet.",
    },
    {
      name: "code",
      block: "Code",
      returns: "string",
      tooltip: "Der Code, der decodiert werden soll.",
    },
  ],
  create: () => ({ ausgabe: "" }),
  run(state, name, args) {
    if (name === "showText") {
      const text = args[0];
      if (typeof text !== "string") throw new UniverseError("„gib aus“ braucht einen Text.", "text");
      state.ausgabe = text.slice(0, 500);
      return `Ausgabe: ${state.ausgabe}`;
    }
    throw new UniverseError("Diesen Befehl der Werkstatt gibt es nicht.");
  },
  ask(_state, name, _args, setup): Value {
    if (name === "targetValue") return setup.zielZahl ?? 0;
    if (name === "klarBuchstaben") return setup.klar ?? "";
    if (name === "codeBuchstaben") return setup.codeAlphabet ?? "";
    if (name === "code") return setup.code ?? "";
    throw new UniverseError("Diesen Sensor der Werkstatt gibt es nicht.");
  },
  goal(state, setup) {
    const soll = setup.zielText.trim().toUpperCase();
    const ist = state.ausgabe.trim().toUpperCase();
    return ist === soll ? [] : [`Die Ausgabe ist noch nicht richtig. Sie zeigt „${state.ausgabe || "nichts"}“.`];
  },
  stats(state) {
    return [{ label: "Ausgabe", value: state.ausgabe || "leer" }];
  },
};
