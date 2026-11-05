/**
 * Umwandlung zwischen eingebauten Aufgaben (`Task`) und Level-Dokumenten.
 *
 *  - `taskZuLevel(task)`: Export. Alle eingebauten Level lassen sich als Beispiele ausgeben.
 *  - `levelZuTask(doc)`: Import. Das Dokument wird eine spielbare `Task`; für die Welten außerhalb des
 *    Gartens läuft das über dieselbe Fabrik wie bei den eingebauten Leveln (`worldTasks`).
 *
 * Das Dokument muss vorher geprüft sein (`pruefeLevel`); bei ungeprüften Dokumenten wirft der Import.
 */
import { fromCode, toCode, type TextLanguage } from "../code.ts";
import { runProgram, type ConceptCheck, type Program, type Task, type WorldCase } from "../engine.ts";
import { gardenGenerators } from "../gardenGenerators.ts";
import type { Generator } from "../gardenRounds.ts";
import { worldTasks, type WorldTaskSpec } from "../universes/worldTasks.ts";
import { focusedToolbox } from "../toolboxFocus.ts";
import { kanonisch } from "./json.ts";
import { fallZuRunde, rundeZuFall } from "./karte.ts";
import {
  getGenerator,
  parameterPruefen,
  zufallAnwenden,
  zufallErkennen,
  type KartenGenerator,
  type SetupGenerator,
} from "./generators.ts";
import {
  FORMAT_VERSION,
  type GartenLevel,
  type LevelDoc,
  type Pruefung,
  type Welt,
  type WeltLevel,
  type WeltRunde,
} from "./schema.ts";

/** Pseudo-Generator: Bei jedem Start wird eine der Runden zufällig gewählt. */
export const RUNDEN_AUSWAHL = "runden.auswahl";

/** Kapitel-Id der eigenen Level (kein Teil des Kurses). */
export const EIGENE_LEVEL_KAPITEL = "eigene-level";

const ROLLE_ZU_DOC = { core: "kern", transfer: "transfer", challenge: "herausforderung" } as const;
const ROLLE_ZU_TASK = { kern: "core", transfer: "transfer", herausforderung: "challenge" } as const;

/** Wie `conceptCheck` der Welt-Fabrik: Die richtige Antwort steht je nach Id an einer anderen Stelle. */
export function pruefungZuCheck(id: string, spec: Pruefung): ConceptCheck {
  let hash = 0x811c9dc5;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  const correctIndex = (hash >>> 0) % (spec.distractors.length + 1);
  const labels = [...spec.distractors];
  labels.splice(correctIndex, 0, spec.answer);
  return {
    id: `${id}-check`,
    prompt: spec.prompt,
    options: labels.map((label, i) => ({ id: String(i), label })),
    correct: String(correctIndex),
    explanation: spec.explanation,
    misconception: spec.misconception,
  };
}
function checkZuPruefung(check: ConceptCheck): Pruefung {
  const richtig = check.options.find((o) => o.id === check.correct)!;
  return {
    prompt: check.prompt,
    answer: richtig.label,
    distractors: check.options.filter((o) => o !== richtig).map((o) => o.label),
    explanation: check.explanation,
    misconception: check.misconception,
  };
}

const sprachenCode = (sprache: LevelDoc["sprache"]): TextLanguage =>
  sprache === "sql" ? "sql" : sprache === "automat" ? "automaton" : "python";

function sprachenName(task: Task): LevelDoc["sprache"] | undefined {
  if (task.languages?.includes("sql") && task.languages.length === 1) return "sql";
  if (task.languages?.includes("automaton") && task.languages.length === 1) return "automat";
  return undefined;
}

/**
 * Der Vorrat eines Levels für sich allein: Bausteine der Musterlösung und des Starters plus Ablenker.
 * Was frühere Level der Welt eingeführt haben (`toolboxCarried`) gehört nicht dazu: ein eigenes Level
 * hat keine Kursreihenfolge.
 */
function exportBloecke(task: Task): string[] {
  if (task.languages && !task.languages.includes("blocks")) return [...task.available];
  const fokus = focusedToolbox(task);
  return fokus.length ? fokus : [...task.available];
}

const leer = (programm: Program | undefined) => !programm || programm.length === 0;

/** Weglassen, was dem Standard entspricht, damit die Beispiele kurz bleiben. */
const ohneUndefined = <T extends Record<string, unknown>>(objekt: T): T =>
  Object.fromEntries(Object.entries(objekt).filter(([, v]) => v !== undefined)) as T;

/* ------------------------------ Export ------------------------------ */

export function taskZuLevel(task: Task): LevelDoc {
  const welt = (task.universe ?? "garten") as Welt;
  const sprache = sprachenName(task);
  const code = sprachenCode(sprache);
  const gemeinsam = {
    format: FORMAT_VERSION as 1,
    id: task.id,
    title: task.title,
    ...(task.subtitle && task.subtitle !== task.concept ? { subtitle: task.subtitle } : {}),
    description: task.description,
    concept: task.concept,
    difficulty: task.difficulty,
    ...(task.role && task.role !== "core" ? { rolle: ROLLE_ZU_DOC[task.role] } : {}),
    ...(task.version && task.version !== 1 ? { version: task.version } : {}),
    ...(sprache ? { sprache } : {}),
    blocks: exportBloecke(task),
    ...(task.distractors?.length ? { ablenker: [...task.distractors] } : {}),
    ...(task.maxBlocks !== undefined ? { maxBloecke: task.maxBlocks } : {}),
    ...(task.stepLimit !== undefined ? { schrittgrenze: task.stepLimit } : {}),
    ...(leer(task.starter) ? {} : { starter: toCode(task.starter, code, "de") }),
    solution: toCode(task.solution, code, "de"),
    ...(task.hint ? { hint: task.hint } : {}),
    tips: [...(task.tips ?? [])],
    ...(task.check ? { check: checkZuPruefung(task.check) } : {}),
    ...(task.requirements && Object.keys(task.requirements).length
      ? { requirements: structuredClone(task.requirements) }
      : {}),
    ...(task.rubric?.length ? { kriterien: [...task.rubric] } : {}),
    optimaleSchritte: task.optimalSteps,
  };
  if (welt === "garten") {
    const faelle: Pick<WorldCase, "name" | "world" | "start" | "goal" | "carrots" | "bridges" | "switches" | "stations" | "inputs" | "initialVariables" | "expected" | "solution" | "babies" | "nest" | "burrows" | "turnips" | "heights">[] =
      task.cases?.length
        ? task.cases
        : [{ ...task, name: "Welt 1" } as unknown as WorldCase];
    const doc: GartenLevel = {
      ...gemeinsam,
      welt: "garten",
      runden: faelle.map((fall, i) => {
        const runde = fallZuRunde(fall, fall.name ?? `Welt ${i + 1}`);
        // Die Standard-Siegbedingung (auf der Fahne stehen, alle Karotten) nicht ausgeben.
        if (runde.erwartet && kanonisch(runde.erwartet) === kanonisch({ position: fall.goal, collected: "all" })) delete runde.erwartet;
        if (fall.solution) runde.musterloesung = toCode(fall.solution, "python", "de");
        return runde;
      }),
    };
    if (task.eyeOnly) doc.nurSicht = true;
    if (task.variableWorld)
      doc.zufall = gardenGenerators[task.id]
        ? { generator: "garten.vorbild", parameter: { level: task.id } }
        : { generator: RUNDEN_AUSWAHL };
    return doc;
  }
  const faelle = task.cases?.length ? task.cases : [];
  let runden: WeltRunde[] = faelle.map((fall, i) => ({
    ...(fall.name ? { name: fall.name } : { name: `Runde ${i + 1}` }),
    setup: structuredClone(fall.universeSetup ?? {}) as Record<string, unknown>,
  }));
  const doc: WeltLevel = {
    ...gemeinsam,
    welt: welt as WeltLevel["welt"],
    runden,
  };
  // Standardwerte aus der Fabrik (worldTasks) nicht ausgeben.
  const neutral = { position: false, collected: 0 };
  const erwartet = Object.fromEntries(
    Object.entries(task.expected ?? {}).filter(([k, v]) => JSON.stringify(neutral[k as keyof typeof neutral]) !== JSON.stringify(v)),
  );
  if (Object.keys(erwartet).length) doc.erwartet = erwartet as WeltLevel["erwartet"];
  if (task.inputs?.length) doc.eingaben = structuredClone(task.inputs) as WeltLevel["eingaben"];
  if (task.variableWorld) {
    // Zufallsregeln, die ein Generator verlustfrei beschreibt, wandern aus dem Setup in `zufall`.
    const erkannt = runden.map((runde) => zufallErkennen(welt, runde.setup));
    const alle = erkannt.every((e) => e && e.generator === erkannt[0]!.generator && JSON.stringify(e.parameter) === JSON.stringify(erkannt[0]!.parameter));
    const ohneRegel = (runde: WeltRunde, e: NonNullable<ReturnType<typeof zufallErkennen>>): WeltRunde => {
      const { random: _random, ...rest } = runde.setup;
      const setup = e.generator === "rakete.funkspruch"
        ? { ...rest, funk: { ...((rest.funk ?? {}) as Record<string, unknown>), random: undefined } }
        : rest;
      return { ...runde, setup: JSON.parse(JSON.stringify(setup)) };
    };
    if (alle && erkannt[0]) {
      doc.runden = runden.map((r, i) => ohneRegel(r, erkannt[i]!));
      doc.zufall = { generator: erkannt[0].generator, parameter: erkannt[0].parameter as Record<string, unknown> };
    } else if (erkannt.some(Boolean)) {
      doc.runden = runden.map((r, i) =>
        erkannt[i]
          ? { ...ohneRegel(r, erkannt[i]!), zufall: { generator: erkannt[i]!.generator, parameter: erkannt[i]!.parameter as Record<string, unknown> } }
          : r,
      );
    } else doc.zufall = { generator: RUNDEN_AUSWAHL };
  }
  return doc;
}

/* ------------------------------ Import ------------------------------ */

/** Hat das Level Zufall (irgendein `zufall`, auch die reine Rundenauswahl)? */
export const hatZufall = (doc: LevelDoc): boolean =>
  !!doc.zufall || (doc.welt !== "garten" && doc.runden.some((r) => !!r.zufall));

/** Das Setup einer Weltrunde mit angewandtem Zufall. */
export function weltSetup(doc: WeltLevel, runde: WeltRunde): Record<string, unknown> {
  const zufall = runde.zufall === undefined ? doc.zufall : runde.zufall;
  if (!zufall) return structuredClone(runde.setup);
  const def = getGenerator(zufall.generator);
  if (!def || def.typ !== "setup") return structuredClone(runde.setup);
  const { werte } = parameterPruefen(def, zufall.parameter);
  return zufallAnwenden(def as SetupGenerator, runde.setup, werte);
}

const fehlend = (feld: string) => new Error(`Das Level hat kein Feld „${feld}“. Prüfe es zuerst mit pruefeLevel().`);

export function levelZuTask(doc: LevelDoc): Task {
  if (doc.welt !== "garten") return weltLevelZuTask(doc);
  const code = sprachenCode(doc.sprache);
  const faelle = doc.runden.map((runde, i): WorldCase => {
    const { fall } = rundeZuFall(runde);
    return {
      ...fall,
      id: `${doc.id}-welt-${i + 1}`,
      ...(runde.musterloesung ? { solution: fromCode(runde.musterloesung, "python") } : {}),
    };
  });
  const erste = faelle[0];
  if (!erste) throw fehlend("runden");
  const task: Task = {
    id: doc.id,
    title: doc.title,
    subtitle: doc.subtitle ?? doc.concept,
    description: doc.description,
    concept: doc.concept,
    difficulty: doc.difficulty,
    world: erste.world,
    start: erste.start,
    goal: erste.goal,
    carrots: erste.carrots,
    ...(erste.bridges ? { bridges: erste.bridges } : {}),
    ...(erste.switches ? { switches: erste.switches } : {}),
    ...(erste.stations ? { stations: erste.stations } : {}),
    ...(erste.babies ? { babies: erste.babies } : {}),
    ...(erste.nest ? { nest: erste.nest } : {}),
    ...(erste.burrows ? { burrows: erste.burrows } : {}),
    ...(erste.turnips ? { turnips: erste.turnips } : {}),
    ...(erste.heights ? { heights: erste.heights } : {}),
    ...(erste.inputs ? { inputs: erste.inputs } : {}),
    ...(erste.initialVariables ? { initialVariables: erste.initialVariables } : {}),
    ...(erste.expected ? { expected: erste.expected } : {}),
    available: [...doc.blocks],
    ...(doc.ablenker?.length ? { distractors: [...doc.ablenker] } : {}),
    hint: doc.hint ?? "",
    tips: [...doc.tips],
    starter: [],
    solution: [],
    optimalSteps: doc.optimaleSchritte ?? 0,
    chapterId: EIGENE_LEVEL_KAPITEL,
    role: ROLLE_ZU_TASK[doc.rolle ?? "kern"],
    version: doc.version ?? 1,
    cases: faelle,
    ...(doc.check ? { check: pruefungZuCheck(doc.id, doc.check) } : {}),
    ...(doc.requirements ? { requirements: structuredClone(doc.requirements) } : {}),
    ...(doc.maxBloecke !== undefined ? { maxBlocks: doc.maxBloecke } : {}),
    ...(doc.schrittgrenze !== undefined ? { stepLimit: doc.schrittgrenze } : {}),
    ...(doc.kriterien?.length ? { rubric: [...doc.kriterien] } : {}),
    ...(doc.zufall ? { variableWorld: true } : {}),
    ...(doc.nurSicht ? { eyeOnly: true } : {}),
  };
  // Auflagen gelten für das Programm des Kindes; die Musterlösung wird erst bei der Bewertung daran gemessen.
  const lesen = { ...task, maxBlocks: undefined, requirements: undefined };
  task.starter = doc.starter ? fromCode(doc.starter, code, lesen) : [];
  task.solution = fromCode(doc.solution, code, lesen);
  if (doc.optimaleSchritte === undefined) task.optimalSteps = runProgram(task, task.solution).steps;
  return task;
}

function weltLevelZuTask(doc: WeltLevel): Task {
  const sprache = doc.sprache === "sql" ? "sql" : doc.sprache === "automat" ? "automaton" : "python";
  const spec: WorldTaskSpec = {
    id: doc.id,
    title: doc.title,
    subtitle: doc.subtitle ?? doc.concept,
    description: doc.description,
    concept: doc.concept,
    difficulty: doc.difficulty,
    setups: doc.runden.map((runde) => weltSetup(doc, runde)),
    caseNames: doc.runden.map((runde, i) => runde.name ?? (i ? `Runde ${i + 1}` : "Startrunde")),
    available: [...doc.blocks],
    ...(sprache !== "python" ? { language: sprache as "sql" | "automaton" } : {}),
    ...(doc.starter ? { starter: doc.starter } : {}),
    solution: doc.solution,
    hint: doc.hint ?? "",
    tips: doc.tips as [string, string, string],
    // Die Verständnisfrage fehlt oft; die Fabrik braucht eine, sie wird danach wieder entfernt.
    check: doc.check
      ? { ...doc.check, distractors: doc.check.distractors.slice(0, 2) as [string, string] }
      : { prompt: "-", answer: "-", distractors: ["-", "-"], explanation: "-", misconception: "-" },
    role: ROLLE_ZU_TASK[doc.rolle ?? "kern"],
    ...(doc.version ? { version: doc.version } : {}),
    ...(doc.requirements ? { requirements: structuredClone(doc.requirements) } : {}),
    ...(doc.maxBloecke !== undefined ? { maxBlocks: doc.maxBloecke } : {}),
    ...(doc.schrittgrenze !== undefined ? { stepLimit: doc.schrittgrenze } : {}),
    ...(doc.erwartet ? { expected: structuredClone(doc.erwartet) as WorldTaskSpec["expected"] } : {}),
    ...(doc.eingaben ? { inputs: structuredClone(doc.eingaben) as WorldTaskSpec["inputs"] } : {}),
  };
  const task = worldTasks(doc.welt as Exclude<Welt, "garten">, EIGENE_LEVEL_KAPITEL, [spec])[0];
  if (doc.check) task.check = pruefungZuCheck(doc.id, doc.check);
  else delete task.check;
  if (doc.ablenker?.length) task.distractors = [...doc.ablenker];
  if (doc.kriterien?.length) task.rubric = [...doc.kriterien];
  if (doc.optimaleSchritte !== undefined) task.optimalSteps = doc.optimaleSchritte;
  if (hatZufall(doc)) task.variableWorld = true;
  return task;
}

/**
 * Das Dokument als Task und, im Garten mit Generator, die Weltfunktion dazu. Die Musterlösung des Levels
 * löst die erzeugten Welten, es sei denn der Generator bringt eigene mit.
 */
export function levelGenerator(doc: LevelDoc): Generator | undefined {
  if (doc.welt !== "garten" || !doc.zufall || doc.zufall.generator === RUNDEN_AUSWAHL) return undefined;
  const def = getGenerator(doc.zufall.generator);
  if (!def || def.typ !== "karte") return undefined;
  const { werte } = parameterPruefen(def, doc.zufall.parameter);
  const loesung = levelZuTask(doc).solution;
  return kartenGenerator(def, werte, loesung);
}

export function kartenGenerator(def: KartenGenerator, werte: Record<string, unknown>, loesung: Program): Generator {
  return (ctx) => {
    const runde = def.runde(werte as never, ctx);
    return { ...runde, solution: def.eigeneLoesung ? (runde.solution ?? loesung) : loesung };
  };
}

/**
 * Macht das Level im Spiel spielbar: gibt die Task zurück und trägt im Garten den Zufallsgenerator
 * unter der Level-Id ein (`gardenGenerators`). Eingebaute Level-Ids dürfen nicht überschrieben werden.
 */
export function levelRegistrieren(doc: LevelDoc): Task {
  const task = levelZuTask(doc);
  const generator = levelGenerator(doc);
  if (generator) {
    if (gardenGenerators[doc.id] && !eigeneGeneratoren.has(doc.id))
      throw new Error(`„${doc.id}“ ist die Id eines eingebauten Levels.`);
    gardenGenerators[doc.id] = generator;
    eigeneGeneratoren.add(doc.id);
  } else if (eigeneGeneratoren.has(doc.id)) {
    delete gardenGenerators[doc.id];
    eigeneGeneratoren.delete(doc.id);
  }
  return task;
}
const eigeneGeneratoren = new Set<string>();
export function levelAbmelden(id: string): void {
  if (eigeneGeneratoren.delete(id)) delete gardenGenerators[id];
}

/** Kopie eines Levels zum Anpassen: neue Id, `basedOn` zeigt auf das Original. */
export function levelKopieren(doc: LevelDoc, neueId: string, neuerTitel?: string): LevelDoc {
  const kopie = structuredClone(doc);
  kopie.id = neueId;
  kopie.title = neuerTitel ?? `${doc.title} (Kopie)`;
  kopie.basedOn = ohneUndefined({ id: doc.id, version: doc.version ?? 1 });
  kopie.version = 1;
  return kopie;
}

