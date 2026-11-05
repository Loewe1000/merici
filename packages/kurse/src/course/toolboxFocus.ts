import type { Task } from "./engine.ts";
import { ANWENDEN_WELTEN, bereichVon, gartenKapitelNummer } from "./areas.ts";
import { UNIVERSES } from "./universes/index.ts";
import { MENU_ONLY_ENTRIES, SENSOR_ENTRY_TOKENS, STATION_ENTRY } from "./sensorMenus.ts";

/** Feature tokens of a program, as they appear in `available`. */
export function blocksUsed(program: unknown): Set<string> {
  const found = new Set<string>();
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) return value.forEach(walk);
    const node = value as Record<string, unknown>;
    if (typeof node.type === "string") found.add(node.type);
    if (node.kind === "binary")
      found.add(
        ["+", "-", "*", "/", "%"].includes(node.op as string)
          ? "math"
          : "logic",
      );
    if (node.kind === "not") found.add("logic");
    // Die Sensor-Menüs „vorne ist …?“ und „hier ist …?“ (Sensoren als Wert oder als Bedingung).
    for (const name of [node.sensor, node.condition]) {
      if (typeof name !== "string") continue;
      if (["path", "carrot", "water", STATION_ENTRY, ...MENU_ONLY_ENTRIES.ahead].includes(name))
        found.add("senseAhead");
      if (["goal", ...MENU_ONLY_ENTRIES.here].includes(name))
        found.add("senseHere");
      // Der einzelne Menüeintrag gehört ebenfalls in den Vorrat, damit das Menü mit dem Kurs wächst.
      if (SENSOR_ENTRY_TOKENS.includes(name)) found.add(name);
    }
    if (node.kind === "builtin") found.add(node.name as string);
    if (node.kind === "call") found.add("return");
    // Parameters and loop counters are read with the variable blocks.
    if (
      (node.type === "define" &&
        Array.isArray(node.params) &&
        node.params.length) ||
      node.type === "for"
    )
      found.add("set");
    Object.values(node).forEach(walk);
  };
  walk(program);
  // List literals ([] or [1, 2]) belong to the list blocks.
  if (["item", "append", "setItem"].some((block) => found.has(block)))
    found.add("lists");
  // „ändere x um 1“ and „setze x auf x + 1“ are the same step; both stay possible.
  if (found.has("change")) found.add("math");
  return found;
}

// Der angezeigte Vorrat zeigt nur, was die Musterlösung braucht, plus ausdrücklich
// gekennzeichnete Ablenker (docs/INHALTS_AUDIT.md, K3). Erlaubt bleibt `available`,
// damit andere richtige Lösungswege weiter zählen.
function commandsUsed(program: unknown, found = new Set<string>()) {
  if (Array.isArray(program)) program.forEach((part) => commandsUsed(part, found));
  else if (program && typeof program === "object") {
    const node = program as Record<string, unknown>;
    // Weltbefehle („do“) und Weltsensoren („query“) stehen mit Namen im Vorrat.
    if ((node.type === "do" || node.kind === "query") && typeof node.name === "string")
      found.add(node.name);
    Object.values(node).forEach((part) => commandsUsed(part, found));
  }
  return found;
}
const STATEMENT_LISTS = new Set(["body", "then", "otherwise", "params"]);
function nodeKinds(program: unknown, found = new Set<string>()) {
  if (Array.isArray(program)) program.forEach((part) => nodeKinds(part, found));
  else if (program && typeof program === "object") {
    const node = program as Record<string, unknown>;
    if (typeof node.kind === "string") found.add(node.kind);
    if (node.kind === "binary" && ["+", "-", "*", "/", "%"].includes(node.op as string))
      found.add("arithmetic");
    // Listenliterale ([] oder [1, 2]) stehen als Array an der Stelle eines Werts.
    for (const [key, part] of Object.entries(node)) {
      const values = key === "args" && Array.isArray(part) ? part : [part];
      if (!STATEMENT_LISTS.has(key) && values.some(Array.isArray)) found.add("list");
    }
    Object.values(node).forEach((part) => nodeKinds(part, found));
  }
  return found;
}
export function focusedToolbox(task: Task): string[] {
  const keep = new Set([
    ...blocksUsed(task.solution),
    ...blocksUsed(task.starter),
    ...commandsUsed(task.solution),
    ...commandsUsed(task.starter),
    ...(task.distractors ?? []),
  ]);
  // „ändere“ braucht eine Variable, die mit „setze“ entsteht; gelesene
  // Variablen kommen ebenfalls aus dem Variablenbereich.
  const kinds = nodeKinds([task.solution, task.starter]);
  if (keep.has("change") || kinds.has("var")) keep.add("set");
  // blocksUsed zählt „ändere“ als Rechnen und Listenzugriffe als Listen;
  // im Vorrat bleiben diese Blöcke nur, wenn die Lösung sie wirklich nutzt.
  const declared = new Set(task.distractors ?? []);
  if (!kinds.has("arithmetic") && !declared.has("math")) keep.delete("math");
  if (!kinds.has("list") && !declared.has("lists")) keep.delete("lists");
  // Menüeinträge wie „Station“ stehen nicht in `available`, wohl aber im Vorrat, den die Lösung braucht.
  return [
    ...task.available.filter((block) => keep.has(block)),
    ...SENSOR_ENTRY_TOKENS.filter(
      (entry) => keep.has(entry) && !task.available.includes(entry),
    ),
  ];
}

/** Befehle und Blöcke, die nur im Garten existieren und in Anwenden-Welten nie auftauchen. */
export const GARTEN_BLOECKE = new Set([
  "move",
  "left",
  "right",
  "collect",
  "build",
  "interact",
  "putDown",
  "collected",
  "senseAhead",
  "senseHere",
  "babyNumber",
  "backCount",
  ...SENSOR_ENTRY_TOKENS,
]);

/**
 * Wo eine Pflichtaufgabe des Gartens einen Block (noch) nicht einführt, gilt das Kapitel
 * der Regel aus der Kursarchitektur. Das betrifft heute Blöcke, die nur die Kür einführt.
 */
const EINFUEHRUNG_FALLBACK: Record<string, number> = {
  repeat: 4,
  if: 6,
  while: 7,
  set: 8,
  change: 8,
  math: 8,
  logic: 8,
  write: 8,
  for: 9,
  define: 10,
  call: 10,
  return: 10,
  read: 11,
  number: 11,
  textPart: 11,
  length: 11,
  lists: 12,
  item: 12,
  append: 12,
  setItem: 12,
};

/** Block → Gartenkapitel, in dem er in einer Pflichtaufgabe zuerst im Vorrat liegt. */
export function gartenEinfuehrung(tasks: readonly Task[]): Map<string, number> {
  const intro = new Map<string, number>();
  for (const task of tasks) {
    const chapter = gartenKapitelNummer(task.chapterId);
    if (task.universe || !chapter || (task.role && task.role !== "core")) continue;
    for (const block of focusedToolbox(task))
      if (!GARTEN_BLOECKE.has(block))
        intro.set(block, Math.min(intro.get(block) ?? Infinity, chapter));
  }
  for (const [block, chapter] of Object.entries(EINFUEHRUNG_FALLBACK))
    if (!intro.has(block)) intro.set(block, chapter);
  return intro;
}

/** Gemeinsame Blöcke (Sprache), die bis einschließlich Gartenkapitel n eingeführt sind. */
export function gartenBloeckeBis(intro: Map<string, number>, n: number): string[] {
  return [...intro].filter(([, chapter]) => chapter <= n).map(([block]) => block);
}


/**
 * Welche Blockfamilie ein Level nutzt. Meist ist das die Welt (Garten, Turtle, Farm …);
 * zwei Welten haben Unterwelten mit eigenen Befehlen, die sich nicht mischen sollen:
 * Funkraum der Rakete (Text statt Flug) und Sortierturm des Lagers (Baum statt Greifarm-Regal).
 */
export function worldKind(task: Task): string {
  const setup = (task.universeSetup ?? {}) as Record<string, unknown>;
  const universe = task.universe ?? "garten";
  if (universe === "rakete" && setup.funk) return "rakete:funk";
  if (universe === "lager" && setup.tower) return "lager:turm";
  // Im Dunkeln (Garten-Level im Bereich Vertiefen) hat einen eigenen Vorrat und übernimmt nichts aus den Gartenkapiteln.
  if (!task.universe && bereichVon(task) === "vertiefen") return "garten:vertiefen";
  // Vertiefen-Kapitel von Rakete/Schildkröte (Fraktale) haben einen eigenen Vorrat und
  // übernehmen nichts aus den Anwenden-Kapiteln derselben Welt.
  if (
    (ANWENDEN_WELTEN as readonly string[]).includes(universe) &&
    bereichVon(task) === "vertiefen"
  )
    return `${universe}:vertiefen`;
  return universe;
}

/**
 * Blöcke wachsen nur: Ein Level führt einen Block ein (Musterlösung, Startprogramm oder
 * Ablenker), danach bleibt er in allen späteren Leveln derselben Welt erlaubt und sichtbar.
 * So bleiben bei späteren Leveln auch andere Lösungswege möglich. Jede Welt hat ihren
 * eigenen Vorrat (Gartenbefehle ≠ Greifarm ≠ Förderband), es wird nie über Welten gemischt.
 *
 * Reihenfolge je Welt: Kapitel in der Reihenfolge ihres ersten Auftretens (entspricht
 * `chapters` in course.ts), darin die Reihenfolge der Aufgaben. Kür und Transfer
 * (`role !== "core"`) bekommen den Stand ihrer Position plus ihre eigenen Blöcke, geben
 * aber nichts weiter: Der Pflichtweg bekommt nur Blöcke, die er selbst einführt.
 *
 * Gesetzt werden `toolbox` (sichtbar), `toolboxCarried` (aus früheren Leveln übernommen)
 * und `available` (erlaubt; wird um die übernommenen Blöcke ergänzt, damit nichts
 * Sichtbares gesperrt ist). Aufgaben ohne Blockeditor (SQL, Automat) bleiben unberührt.
 */
export function accumulateToolboxes(tasks: Task[]): void {
  const intro = gartenEinfuehrung(tasks);
  const worlds = new Map<string, Task[]>();
  const anwenden = new Map<string, Task[]>();
  for (const task of tasks) {
    if (task.languages && !task.languages.includes("blocks")) continue;
    const key = worldKind(task);
    const target =
      task.anwendenNach !== undefined &&
      bereichVon(task) === "anwenden"
        ? anwenden
        : worlds;
    target.set(key, [...(target.get(key) ?? []), task]);
  }
  for (const list of worlds.values()) {
    const chapters = [...new Set(list.map((task) => task.chapterId))];
    const carried = new Set<string>();
    for (const chapter of chapters)
      for (const task of list.filter((entry) => entry.chapterId === chapter)) {
        const own = focusedToolbox(task);
        const known = [...carried];
        const shown = new Set([...known, ...own]);
        task.available = [
          ...task.available,
          ...new Set([...known, ...own].filter((block) => !task.available.includes(block))),
        ];
        task.toolbox = task.available.filter((block) => shown.has(block));
        task.toolboxCarried = known;
        if (task.role === "core") own.forEach((block) => carried.add(block));
      }
  }
  // Anwenden-Welten: der Vorrat wächst entlang der Gartenkapitel, nicht der Weltkapitel.
  // Gezeigt werden die gemeinsamen Blöcke des Gartens bis `anwendenNach` plus die Befehle und
  // Sensoren der Welt, die frühere Pflichtaufgaben (nach `anwendenNach`, dann Reihenfolge) eingeführt haben.
  for (const [kind, list] of anwenden) {
    const vocabulary = new Set(
      UNIVERSES.filter((universe) => universe.id === kind.split(":")[0]).flatMap(
        (universe) => [...universe.commands, ...universe.queries].map((s) => s.name),
      ),
    );
    const ordered = list
      .map((task, index) => ({ task, index }))
      .sort((a, b) => a.task.anwendenNach! - b.task.anwendenNach! || a.index - b.index)
      .map((entry) => entry.task);
    const carriedWorld = new Set<string>();
    for (const task of ordered) {
      const own = focusedToolbox(task);
      const known = [...gartenBloeckeBis(intro, task.anwendenNach!), ...carriedWorld];
      const shown = new Set([...known, ...own]);
      task.available = [
        ...task.available,
        ...new Set([...known, ...own].filter((block) => !task.available.includes(block))),
      ];
      task.toolbox = task.available.filter((block) => shown.has(block));
      task.toolboxCarried = known;
      if (task.role === "core")
        own.filter((block) => vocabulary.has(block)).forEach((block) => carriedWorld.add(block));
    }
  }
}
