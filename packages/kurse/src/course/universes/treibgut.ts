import { UniverseError, type Universe } from "./types.ts";
import { frage, fuehreAus, neueBucht, neueWerft, sofort, STEG_SPALTE, WeltFehler, type Gut, type RoboterId, type Strecke, type Werft } from "../../treibgut/welt.ts";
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
  /** Fester Abschnitt statt des freien Flusses, z. B. { "fluss": { "2": "HHH" } } */
  strecke?: Strecke;
}
export interface TreibgutWelt { werft: Werft; roboter: RoboterId }

const DINGE: [string, string][] = [["Holz", "Holz"], ["Flasche", "Flasche"], ["Ente", "Ente"], ["Fass", "Fass"], ["Kiste", "Kiste"]];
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
  gruppen: {
    fangen: { name: "Fangen", colour: "#0f7b6c" },
    fahren: { name: "Fahren", colour: "#1f6fd1" },
    zeit: { name: "Warten", colour: "#5b6478" },
    schauen: { name: "Schauen", colour: "#0a7a9b" },
    werken: { name: "Werken", colour: "#0f7b6c" },
    tafel: { name: "Tafel", colour: "#5b6478" },
  },
  commands: [
    { name: "grasp", gruppe: "fangen", block: "greife mit der Zange", tooltip: "Greift, was gerade vor dem Greifer treibt. Gut für Holz, Fässer und Kisten. Dauert 1 Takt, bei einem Fehlgriff 3 Takte." },
    { name: "scoop", gruppe: "fangen", block: "fische mit dem Kescher", tooltip: "Fängt eine Flasche, ohne sie zu zerbrechen. Dauert 1 Takt, bei einem Fehlgriff 3 Takte." },
    { name: "moveUp", gruppe: "fahren", block: "fahre hoch", tooltip: "Fährt eine Bahn nach oben (Bahn 0 ist ganz oben). Dauert 1 Takt." },
    { name: "moveDown", gruppe: "fahren", block: "fahre runter", tooltip: "Fährt eine Bahn nach unten (Bahn 4 ist ganz unten). Dauert 1 Takt." },
    { name: "holdStill", gruppe: "zeit", block: "warte %1 Takte", params: [{ label: "Takte", type: "number", default: 1 }], tooltip: "Tut so viele Takte lang nichts. Der Fluss fließt weiter." },
    { name: "tryNumber", gruppe: "werken", block: "probiere die Zahl %1", params: [{ label: "Zahl", type: "number", default: 5 }], tooltip: "Probiert eine Zahl am Schloss der vordersten Kiste. Dauert 1 Takt." },
    { name: "answerNote", gruppe: "werken", block: "lies %1 vor", params: [{ label: "Text", type: "string", default: "HHHNN" }], tooltip: "Liest dem Schiffbauer den ausgeschriebenen Zettel vor. Dauert 1 Takt." },
    { name: "craft", gruppe: "werken", block: "baue %1", params: [{ label: "Teil", type: "string", default: "Brett" }], tooltip: "Baut ein Teil aus seinen Zutaten. Alle Zutaten müssen im Lager sein. Dauert 1 Takt." },
    { name: "sailTo", gruppe: "fahren", block: "fahre zu Platz %1", params: [{ label: "Platz", type: "number", default: 1 }], tooltip: "Fährt durch einen Kanal zu einem Nachbarplatz. Dauert 1 Takt." },
    { name: "notePut", gruppe: "tafel", block: "schreibe auf Tafelplatz %1 den Wert %2", params: [{ label: "Platz (0 bis 9)", type: "number", default: 0 }, { label: "Wert", type: "number", default: 1 }], tooltip: "Schreibt eine Zahl auf die Tafel. Alle Roboter können sie lesen. Kostet keine Zeit." },
  ],
  queries: [
    { name: "atCrane", gruppe: "schauen", returns: "boolean", block: "ist %1 am Greifer?", params: [{ label: "Treibgut", type: "string", options: DINGE, default: "Holz" }], tooltip: "Wahr, wenn genau das gerade vor dem Greifer treibt. Schauen kostet keine Zeit." },
    { name: "drifts", gruppe: "schauen", returns: "boolean", block: "kommt %1 auf Bahn %2 in %3 Takten?", params: [{ label: "Treibgut", type: "string", options: DINGE, default: "Holz" }, { label: "Bahn (0 bis 4)", type: "number", default: 1 }, { label: "Takte (0 bis 4)", type: "number", default: 1 }], tooltip: "Fernrohr: Ist auf dieser Bahn nach so vielen Takten genau das auf Höhe des Greifers? Bei Fässern geht das nicht, sie wechseln die Bahn." },
    { name: "myLane", gruppe: "schauen", returns: "number", block: "meine Bahn", tooltip: "Die Bahn, auf der der Greifer steht: 0 (oben) bis 4 (unten)." },
    { name: "riverClock", gruppe: "zeit", returns: "number", block: "Uhr", tooltip: "Der aktuelle Takt." },
    { name: "barrelTicks", gruppe: "schauen", returns: "number", block: "Takte bis zum Fass", tooltip: "In so vielen Takten ist das nächste Fass beim Greifer. −1, wenn kein Fass in Sicht ist." },
    { name: "barrelLane", gruppe: "schauen", returns: "number", block: "Bahn des Fasses", tooltip: "Die Bahn, auf der das nächste Fass gerade treibt, oder −1." },
    { name: "barrelDirection", gruppe: "schauen", returns: "number", block: "Richtung des Fasses", tooltip: "1: Es treibt nach unten, −1: nach oben, 0: geradeaus oder kein Fass da." },
    { name: "noteGet", gruppe: "tafel", returns: "number", block: "Wert auf Tafelplatz %1", params: [{ label: "Platz (0 bis 9)", type: "number", default: 0 }], tooltip: "Liest eine Zahl von der Tafel. Am Anfang steht überall 0." },
    { name: "chestCount", gruppe: "schauen", returns: "number", block: "wartende Kisten", tooltip: "So viele Kisten stehen an der Werkbank." },
    { name: "chestMax", gruppe: "schauen", returns: "number", block: "höchste Zahl am Schloss", tooltip: "Die größte Zahl, die an der vordersten Kiste möglich ist." },
    { name: "wasOpen", gruppe: "schauen", returns: "boolean", block: "ging das Schloss auf?", tooltip: "Wahr, wenn die zuletzt probierte Zahl das Schloss geöffnet hat." },
    { name: "wasTooSmall", gruppe: "schauen", returns: "boolean", block: "war die Zahl zu klein?", tooltip: "Wahr, wenn die zuletzt probierte Zahl zu klein war." },
    { name: "noteCount", gruppe: "schauen", returns: "number", block: "wartende Zettel", tooltip: "So viele Zettel aus der Flaschenpost liegen bereit." },
    { name: "noteText", gruppe: "schauen", returns: "string", block: "Text auf dem Zettel", tooltip: "Die Kurzschrift auf dem vordersten Zettel, zum Beispiel 3H2N." },
    { name: "orderName", gruppe: "schauen", returns: "string", block: "bestelltes Teil", tooltip: "Der Name des Teils, das der Schiffbauer gerade braucht." },
    { name: "recipe", gruppe: "schauen", returns: "list", block: "Zutaten für %1", params: [{ label: "Teil", type: "string", default: "Brett" }], tooltip: "Die Liste der Zutaten. Für Holz und Messing ist sie leer." },
    { name: "stockOf", gruppe: "schauen", returns: "number", block: "Vorrat an %1", params: [{ label: "Teil", type: "string", default: "Holz" }], tooltip: "So oft liegt dieses Teil oder dieser Rohstoff im Lager." },
    { name: "raftPlace", gruppe: "schauen", returns: "number", block: "mein Platz", tooltip: "Die Nummer des Platzes, an dem das Floß liegt." },
    { name: "raftGoal", gruppe: "schauen", returns: "number", block: "Platz mit Bernstein", tooltip: "Die Nummer des Platzes, an dem der Bernstein leuchtet." },
    { name: "neighbours", gruppe: "schauen", returns: "list", block: "Nachbarn von Platz %1", params: [{ label: "Platz", type: "number", default: 0 }], tooltip: "Die Liste der Plätze, die durch einen Kanal direkt verbunden sind." },
  ],
  create(setup) {
    const ids = setup.ausbau ?? [];
    const ab = Object.fromEntries(ids.filter((id) => BAUM.some((a) => a.id === id)).map((id) => [id, -999]));
    return { werft: setup.strecke ? neueBucht(setup.strecke, ab) : neueWerft(ab, setup.uhr ?? 0), roboter: setup.roboter ?? "steg" };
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
