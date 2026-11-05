/**
 * Die Menüs der zwei Garten-Sensorblöcke „vorne ist [▾]?“ und „hier ist [▾]?“ wachsen mit dem Kurs.
 *
 * Ein Eintrag steht im Menü, sobald seine Voraussetzung im Vorrat der Aufgabe liegt:
 *  - Weg frei, Karotte (vorne) und Ziel (hier): immer, sobald es Bedingungen gibt;
 *  - Wasser mit dem Block „bauen“, Schalter mit „benutzen“; die Station, sobald eine Aufgabe sie braucht (Eintrag
 *    `station` im vorgeführten Vorrat; ein Kurs führt ihn mit der ersten Musterlösung ein, die den Sensor nutzt);
 *  - Kante und Wand zusätzlich nur, wenn der Vorrat sie einzeln nennt oder die Aufgabe Höhen hat (`heights`);
 *  - Eis, Fels, Tor zu mit dem Menü „vorne ist …?“ (`senseAhead`), Karotte, Rübe, Jungtier, Nest, Bau mit „hier ist …?“
 *    (`senseHere`). Nennt der Vorrat einzelne Einträge (Namen wie `ice`, `nestHere`), gelten nur diese; sonst alle.
 * Der Vorrat wächst nur (siehe `accumulateToolboxes`), also verschwindet kein Eintrag in späteren Aufgaben wieder.
 */
export type SensorMenu = "ahead" | "here";
/** Höhen-Sensoren (docs/HOEHEN_KONZEPT.md): im Menü erst, wenn der Vorrat sie nennt oder die Aufgabe Höhen hat. */
export const HEIGHT_ENTRIES = ["edge", "wall"];
/** Eintrag „Station“: kein eigener Block, aber ein eigener Vorratsname, damit er mit dem Kurs wächst. */
export const STATION_ENTRY = "station";
export const MENU_ONLY_ENTRIES: Record<SensorMenu, string[]> = {
  ahead: ["ice", "rock", "gateShut", "edge", "wall"],
  here: ["carrotHere", "turnipHere", "babyHere", "nestHere", "burrowHere"],
};
const MENU_BLOCK: Record<SensorMenu, string> = {
  ahead: "senseAhead",
  here: "senseHere",
};
/** Alle Namen, die ein Vorrat zusätzlich zu den Blöcken tragen darf: einzelne Menüeinträge. */
export const SENSOR_ENTRY_TOKENS = [
  ...MENU_ONLY_ENTRIES.ahead,
  ...MENU_ONLY_ENTRIES.here,
  STATION_ENTRY,
];

export interface SensorMenuTask {
  stations?: readonly unknown[];
  /** Höhenstufen je Feld; erst mit Höhen bietet das Menü „Kante“ und „Wand“ an. */
  heights?: readonly (readonly number[])[];
  /** Kursaufgaben haben einen angesammelten Vorrat (`toolboxCarried`); er allein entscheidet über die Station. */
  toolboxCarried?: readonly string[];
}
export function sensorMenus(
  shown: readonly string[],
  task: SensorMenuTask = {},
): Record<SensorMenu, Set<string>> {
  const has = (name: string) => shown.includes(name);
  const course = task.toolboxCarried !== undefined;
  const grown = (menu: SensorMenu, sensor: string) => {
    if (!has(MENU_BLOCK[menu])) return false;
    // Kursaufgaben zeigen nur die Einträge, die der Kurs bis hierher eingeführt hat;
    // eigene Level ohne Kursfolge zeigen das ganze Menü, sofern nichts eingeschränkt ist.
    if (course) return has(sensor);
    const named = MENU_ONLY_ENTRIES[menu].some(has);
    return named ? has(sensor) : true;
  };
  const ahead = new Set<string>(["path", "carrot"]);
  if (has("build")) ahead.add("water");
  if (has("interact")) ahead.add("switch");
  // Ungesammelte Aufgaben (eigene Level, Tests) zeigen die Station, wenn die Aufgabe welche hat.
  if (
    has(STATION_ENTRY) ||
    (has("interact") && !task.toolboxCarried && task.stations?.length)
  )
    ahead.add("station");
  const tall = !!task.heights?.some((row) => row.some((h) => h > 0));
  for (const sensor of MENU_ONLY_ENTRIES.ahead)
    if (grown("ahead", sensor) && (!HEIGHT_ENTRIES.includes(sensor) || tall || has(sensor)))
      ahead.add(sensor);
  const here = new Set<string>(["goal"]);
  for (const sensor of MENU_ONLY_ENTRIES.here)
    if (grown("here", sensor)) here.add(sensor);
  return { ahead, here };
}
