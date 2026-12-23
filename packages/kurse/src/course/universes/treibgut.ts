import { UniverseError, type Universe } from "./types.ts";
import { frage, fuehreAus, neueWerft, sofort, STEG_SPALTE, WeltFehler, type Gut, type RoboterId, type Werft } from "../../treibgut/welt.ts";
import { BAUM, GUT_NAME } from "../../treibgut/baum.ts";

/**
 * Treibgut: Vokabular des freien Spiels (Blöcke, Python, JavaScript). Gespielt wird auf einer eigenen Seite
 * (src/ui/treibgut) mit eigener Laufzeit (src/treibgut/laufzeit.ts), weil Programme dort endlos laufen. Diese Fassung
 * für die Kurs-Engine gibt es für das Level „treibgut-fluss“, den Vergleichstest und die Werkzeuge der Kurse.
 */
export interface TreibgutSetup {
  /** Welcher Roboter das Programm bekommt (Standard: der Greifer am unteren Steg) */
  roboter?: RoboterId;
  /** Freigeschaltete Ausbauten (IDs aus dem Baum) */
  ausbau?: string[];
  /** Takt, bei dem es losgeht */
  uhr?: number;
  /** So viel soll am Ende im Lager liegen, z. B. { "holz": 3 } */
  ziel?: Partial<Record<Gut, number>>;
}
export interface TreibgutWelt { werft: Werft; roboter: RoboterId }

const DINGE: [string, string][] = [["Holz", "Holz"], ["Flasche", "Flasche"], ["Fass", "Fass"], ["Kiste", "Kiste"]];
const melde = <T>(f: () => T): T => {
  try { return f(); } catch (e) {
    if (e instanceof WeltFehler) throw new UniverseError(e.message, e.code);
    throw e;
  }
};

export const treibgut: Universe<TreibgutWelt, TreibgutSetup> = {
  id: "treibgut",
  title: "Treibgut",
  tagline: "Fang mit deinen Programmen, was der Fluss bringt, und baue daraus Schiffe.",
  colour: "#2f7f86",
  commands: [
    { name: "grasp", block: "mit der Zange greifen", tooltip: "Greift, was gerade vor dem Greifer treibt. Gut für Holz, Fässer und Kisten. Kostet 1 Takt." },
    { name: "scoop", block: "mit dem Kescher fischen", tooltip: "Fängt eine Flasche, ohne sie zu zerbrechen. Kostet 1 Takt." },
    { name: "moveUp", block: "eine Bahn nach oben", tooltip: "Fährt eine Bahn nach oben (Bahn 0 ist ganz oben). Kostet 1 Takt." },
    { name: "moveDown", block: "eine Bahn nach unten", tooltip: "Fährt eine Bahn nach unten (Bahn 4 ist ganz unten). Kostet 1 Takt." },
    { name: "holdStill", block: "einen Takt warten", tooltip: "Tut einen Takt lang nichts." },
    { name: "tryNumber", block: "Zahl %1 am Schloss probieren", params: [{ label: "Zahl", type: "number", default: 50 }], tooltip: "Probiert eine Zahl am Schloss der vordersten Kiste. Kostet 1 Takt." },
    { name: "answerNote", block: "lies %1 laut vor", params: [{ label: "Text", type: "string", default: "HHHNN" }], tooltip: "Liest dem Schiffbauer den ausgeschriebenen Zettel vor. Kostet 1 Takt." },
    { name: "craft", block: "baue Teil %1", params: [{ label: "Teil", type: "string", default: "Brett" }], tooltip: "Baut ein Teil aus seinen Zutaten. Alle Zutaten müssen im Lager sein. Kostet 1 Takt." },
    { name: "sailTo", block: "fahre zu Platz %1", params: [{ label: "Platz", type: "number", default: 1 }], tooltip: "Fährt durch einen Kanal zu einem Nachbarplatz. Kostet 1 Takt." },
    { name: "notePut", block: "schreibe auf Tafelplatz %1 den Wert %2", params: [{ label: "Platz (0 bis 9)", type: "number", default: 0 }, { label: "Wert", type: "number", default: 1 }], tooltip: "Schreibt eine Zahl auf die Tafel. Alle Roboter können sie lesen. Kostet keine Zeit." },
  ],
  queries: [
    { name: "riverClock", returns: "number", block: "Uhr", tooltip: "Der aktuelle Takt." },
    { name: "myLane", returns: "number", block: "meine Bahn", tooltip: "Die Bahn, auf der der Greifer steht: 0 (oben) bis 4 (unten)." },
    { name: "drifts", returns: "boolean", block: "kommt %1 auf Bahn %2 in %3 Takten?", params: [{ label: "Treibgut", type: "string", options: DINGE, default: "Flasche" }, { label: "Bahn (0 bis 4)", type: "number", default: 2 }, { label: "Takte (0 bis 4)", type: "number", default: 0 }], tooltip: "Fernrohr: Ist auf dieser Bahn nach so vielen Takten genau das vor dem Greifer?" },
    { name: "barrelColumn", returns: "number", block: "Spalte des nächsten Fasses", tooltip: "0 bis 11, oder −1, wenn kein Fass unterwegs ist. Der untere Greifer steht in Spalte 9, der obere in Spalte 5." },
    { name: "barrelLane", returns: "number", block: "Bahn des nächsten Fasses", tooltip: "Die Bahn, auf der das nächste Fass gerade treibt, oder −1." },
    { name: "barrelDirection", returns: "number", block: "Richtung des nächsten Fasses", tooltip: "1: Es treibt nach unten, −1: nach oben, 0: Es ist kein Fass da." },
    { name: "noteGet", returns: "number", block: "Wert auf Tafelplatz %1", params: [{ label: "Platz (0 bis 9)", type: "number", default: 0 }], tooltip: "Liest eine Zahl von der Tafel. Am Anfang steht überall 0." },
    { name: "chestCount", returns: "number", block: "wartende Kisten", tooltip: "So viele Kisten stehen an der Werkbank." },
    { name: "chestMax", returns: "number", block: "höchste Zahl am Schloss", tooltip: "Die größte Zahl, die an der vordersten Kiste möglich ist." },
    { name: "wasOpen", returns: "boolean", block: "letzter Versuch: offen?", tooltip: "Wahr, wenn die zuletzt probierte Zahl das Schloss geöffnet hat." },
    { name: "wasTooSmall", returns: "boolean", block: "letzter Versuch: zu klein?", tooltip: "Wahr, wenn die zuletzt probierte Zahl zu klein war." },
    { name: "noteCount", returns: "number", block: "wartende Zettel", tooltip: "So viele Zettel aus der Flaschenpost liegen bereit." },
    { name: "noteText", returns: "string", block: "Text auf dem Zettel", tooltip: "Die Kurzschrift auf dem vordersten Zettel, zum Beispiel 3H2N." },
    { name: "orderName", returns: "string", block: "bestelltes Teil", tooltip: "Der Name des Teils, das der Schiffbauer gerade braucht." },
    { name: "recipe", returns: "list", block: "Zutaten für %1", params: [{ label: "Teil", type: "string", default: "Brett" }], tooltip: "Die Liste der Zutaten. Für Holz und Messing ist sie leer." },
    { name: "stockOf", returns: "number", block: "Vorrat an %1", params: [{ label: "Teil", type: "string", default: "Holz" }], tooltip: "So oft liegt dieses Teil oder dieser Rohstoff im Lager." },
    { name: "raftPlace", returns: "number", block: "mein Platz", tooltip: "Die Nummer des Platzes, an dem das Floß liegt." },
    { name: "raftGoal", returns: "number", block: "Platz mit Bernstein", tooltip: "Die Nummer des Platzes, an dem der Bernstein leuchtet." },
    { name: "neighbours", returns: "list", block: "Nachbarn von Platz %1", params: [{ label: "Platz", type: "number", default: 0 }], tooltip: "Die Liste der Plätze, die durch einen Kanal direkt verbunden sind." },
  ],
  create(setup) {
    const ids = setup.ausbau ?? [];
    return { werft: neueWerft(Object.fromEntries(ids.filter((id) => BAUM.some((a) => a.id === id)).map((id) => [id, -999])), setup.uhr ?? 0), roboter: setup.roboter ?? "steg" };
  },
  run(state, name, args) {
    return melde(() => {
      const w = state.werft;
      if (sofort(w, name, args)) return "Auf der Tafel notiert.";
      const tat = fuehreAus(w, state.roboter, name, args);
      w.uhr += tat.dauer;
      return tat.text ?? (tat.plus ? "Gefangen!" : "Erledigt.");
    });
  },
  ask: (state, name, args) => melde(() => frage(state.werft, state.roboter, name, args)),
  goal(state, setup) {
    return (Object.keys(setup.ziel ?? {}) as Gut[])
      .filter((g) => state.werft.lager[g] < setup.ziel![g]!)
      .map((g) => `Im Lager liegen ${state.werft.lager[g]} ${GUT_NAME[g]}, gebraucht werden ${setup.ziel![g]}.`);
  },
  stats: (state) => [
    { label: "Takt", value: String(state.werft.uhr) },
    { label: "Holz", value: String(state.werft.lager.holz) },
  ],
};
export { STEG_SPALTE };
