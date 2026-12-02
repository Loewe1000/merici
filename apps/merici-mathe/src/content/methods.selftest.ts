/// <reference types="node" />
// Selbsttest der Verfahrenswahl (methods.ts, registry.ts generateWithMethods), von selftest.ts aufgerufen:
// - Kern an eigenen Beispiel-Übungen: gleicher Zufallsverbrauch wie ohne Verfahren, Schlüssel aus der Schlüssel-Fassung,
//   Auflösung nach der Wahl, auseinanderlaufende Fassungen → neuer Versuch, wachsende Menge der Rechenarten, Obergrenze,
//   Zeitbudget.
// - je eingebauter Übung: Schlüssel = Schnappschuss (methods.keys.json, aufgenommen VOR dem Umbau der schriftlichen
//   Verfahren), höchstens MAX_COMBOS Fassungen, alle Fassungen mit gleichen Ergebnissen (gleiche Schritte, gleiche
//   Antworten außerhalb der Rechenschemata) und jede Fassung besteht die normale Aufgabenprüfung.
// Schnappschuss neu schreiben (nur nach BEWUSSTER Änderung einer Schlüssel-Fassung): npx tsx scripts/dump-tasks.ts --keys-digest

import { createHash } from "node:crypto";
import { generateTask, taskFromSeed } from "./blocks/registry";
import { collectGaps } from "./check";
import { createRng } from "./rng";
import {
  byMethod, comboKey, combosOver, DEFAULT_METHODS, KEY_METHODS, MAX_COMBOS, MethodDivergence, methodStats, parseComboKey, resolveMethods,
  setMethodPrefs, useMethod, withMethods,
} from "@schule/luecken/src/content/methods";
import type { BlockDef, Content, Level, Rng, Step, Task } from "./types";
import { schriftlichBlocks } from "./blocks/k2b-schriftlich";
import { f6AddierenBlocks } from "./blocks/f6-k2-addieren";
import { f6DezimalMultBlocks } from "./blocks/f6-k4b-dezimal-mult";
import { f6MischungBlocks } from "./blocks/f6-k1-mischung";
import { groessenBlocks } from "./blocks/k1-groessen";
import { f7RationalRechnenBlocks } from "./blocks/f7-k3b-rational-rechnen";
import snapshot from "./methods.keys.json";

type Fail = (where: string, message: string) => void;

/** Übungen, deren Schlüssel der Schnappschuss festhält: alle, die schriftliche Verfahren (util-k2b, util-f6-k2/-k4b, erkl-k1b) nutzen */
export const SNAPSHOT_BLOCKS: readonly BlockDef[] = [...schriftlichBlocks, ...f6AddierenBlocks, ...f6DezimalMultBlocks, ...f6MischungBlocks, ...groessenBlocks, ...f7RationalRechnenBlocks];
/** Seeds je Niveau (wie scripts/dump-tasks.ts --keys: Seed = Niveau · 1000 + 1 … 12) */
export const SNAPSHOT_SEEDS = 12;

const seedOf = (level: Level, s: number) => level * 1000 + s;

/** Fingerabdruck der Schlüssel eines Niveaus (12 Seeds) – Grundlage von methods.keys.json */
export function keyDigest(def: BlockDef, level: Level): string {
  const keys: string[] = [];
  for (let s = 1; s <= SNAPSHOT_SEEDS; s++) keys.push(generateTask(def, level, createRng(seedOf(level, s))).key);
  return createHash("sha1").update(keys.join(",")).digest("hex").slice(0, 12);
}

/** Inhalt von methods.keys.json: { blockId: { "1": digest, … } } */
export function snapshotDigests(): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const def of SNAPSHOT_BLOCKS) out[def.id] = Object.fromEntries(def.levels.map((level) => [String(level), keyDigest(def, level)]));
  return out;
}

const SNAPSHOT = snapshot as Record<string, Record<string, string>>;
const SNAPSHOT_IDS = new Set(SNAPSHOT_BLOCKS.map((def) => def.id));

/** Antworten aller Lücken außerhalb der Rechenschemata (column, lattice) – müssen in jeder Fassung gleich sein */
function resultsOf(steps: readonly Step[]): string {
  return JSON.stringify(steps.map((step) => collectGaps({ content: step.content.filter((node: Content) => node.t !== "column" && node.t !== "lattice") })
    .map((gap) => ("answer" in gap ? gap.answer : null))));
}

/**
 * Übungen, deren Fassungen verschieden viele Schritte haben dürfen (PLAN-SCHRIFTLICH-DYNAMISCH Abschnitt 4): Mehrere Subtrahenden –
 * Entbündeln = zwei echte Schritte (erst die Subtrahenden addieren, dann die Summe abziehen), Ergänzen = ein Raster. Statt der
 * Antworten außerhalb der Gitter gilt: dasselbe Endergebnis (Ergebniszeile des letzten Subtraktions-Gitters).
 */
const STEP_COUNT_MAY_DIFFER: ReadonlySet<string> = new Set(["schriftl-sub-mehrere"]);

/** Ziffern der Ergebniszeile des letzten Subtraktions-Gitters (follow "sub"): das Endergebnis einer Fassung */
function finalDifference(steps: readonly Step[]): string {
  let last: string | null = null;
  for (const step of steps) for (const node of step.content) {
    if (node.t !== "column" || node.follow !== "sub") continue;
    const row = node.rows[node.rows.length - 1];
    last = row.cells.map((cell) => (cell && typeof cell === "object" && !cell.blank ? String(cell.answer) : "")).join("");
  }
  return last ?? "";
}

/** Rechengitter beim Entbündeln: die kleine „10“ ist immer vorgegeben (nie Lücke), durchgestrichen werden nur gezeigte Ziffern */
function columnNotationIssues(value: unknown, out: string[], depth = 0): void {
  if (depth > 30 || !value || typeof value !== "object") return;
  if (Array.isArray(value)) { value.forEach((v) => columnNotationIssues(v, out, depth + 1)); return; }
  const node = value as Record<string, unknown>;
  if (node.t === "column" && Array.isArray(node.rows)) {
    for (const [r, row] of (node.rows as { cells: unknown[]; carry?: boolean; strike?: number[] }[]).entries()) {
      const isGap = (cell: unknown) => !!cell && typeof cell === "object";
      if (row.carry && row.cells.some((cell) => isGap(cell) && (cell as { answer?: unknown }).answer === 10)) out.push(`Zeile ${r}: „10“ als Lücke`);
      for (const k of row.strike ?? []) if (isGap(row.cells[k]) || row.cells[k] === null || row.cells[k] === undefined) out.push(`Zeile ${r}: durchgestrichene Zelle ${k} ist leer oder eine Lücke`);
    }
  }
  for (const item of Object.values(node)) columnNotationIssues(item, out, depth + 1);
}

/** Prüfung je eingebauter Übung und Niveau (aus runBlock in selftest.ts) */
export function runMethodsBlock(def: BlockDef, level: Level, fail: Fail, checkTask: (where: string, task: Task) => void): void {
  const before = { ...methodStats };
  setMethodPrefs(null);
  const keys: string[] = [];
  let altMs = 0, altTasks = 0;
  for (let s = 1; s <= SNAPSHOT_SEEDS; s++) {
    const where = `${def.id} L${level} seed ${seedOf(level, s)} (Verfahrenswahl)`;
    let task: Task;
    const t0 = performance.now();
    try { task = generateTask(def, level, createRng(seedOf(level, s))); } catch (error) { fail(where, "Exception: " + (error as Error).message); return; }
    keys.push(task.key);
    if (!task.alt) continue;
    altMs += performance.now() - t0;
    altTasks++;
    const combos = Object.keys(task.alt);
    if (combos.length > MAX_COMBOS) fail(where, `${combos.length} Fassungen (höchstens ${MAX_COMBOS})`);
    if (!task.verfahren || !task.alt[task.verfahren]) fail(where, `angezeigte Fassung „${task.verfahren}“ fehlt in alt`);
    const keyCombo = combos.find((combo) => { const c = parseComboKey(combo); return Object.entries(c).every(([op, m]) => KEY_METHODS[op as keyof typeof KEY_METHODS] === m); });
    if (!keyCombo) fail(where, "Schlüssel-Fassung fehlt in alt");
    const reference = task.alt[keyCombo ?? combos[0]];
    for (const combo of combos) {
      const variant = task.alt[combo];
      if (STEP_COUNT_MAY_DIFFER.has(def.id)) {
        if (!finalDifference(reference.steps) || finalDifference(variant.steps) !== finalDifference(reference.steps)) fail(where, `Fassung ${combo}: anderes Endergebnis als die Schlüssel-Fassung`);
        if (variant.steps.length > reference.steps.length && !variant.intro?.length) fail(where, `Fassung ${combo}: mehr Schritte, aber ohne Ausgangsaufgabe (intro)`);
      } else if (variant.steps.length !== reference.steps.length) fail(where, `Fassung ${combo}: ${variant.steps.length} statt ${reference.steps.length} Schritte`);
      else if (resultsOf(variant.steps) !== resultsOf(reference.steps)) fail(where, `Fassung ${combo}: andere Ergebnisse als die Schlüssel-Fassung`);
      checkTask(`${where} Fassung ${combo}`, { ...task, intro: variant.intro, steps: variant.steps, alt: undefined, verfahren: combo });
      const issues: string[] = [];
      columnNotationIssues([variant.intro, variant.steps], issues);
      for (const issue of new Set(issues)) fail(`${where} Fassung ${combo}`, `Rechengitter: ${issue}`);
    }
    // Auflösung: idempotent, jede gewählte Kombination findet ihre Fassung
    if (resolveMethods(task, {}) !== task) fail(where, "resolveMethods ist nicht idempotent");
    for (const combo of combos) if (resolveMethods(task, parseComboKey(combo)).verfahren !== combo) fail(where, `Wahl ${combo} findet ihre Fassung nicht`);
  }
  if (methodStats.divergence !== before.divergence) fail(`${def.id} L${level}`, `${methodStats.divergence - before.divergence}× auseinanderlaufende Fassungen (anderer Zufallsverbrauch je Verfahren)`);
  if (methodStats.overflow !== before.overflow) fail(`${def.id} L${level}`, `${methodStats.overflow - before.overflow}× mehr als ${MAX_COMBOS} Fassungen`);
  // Zeitbudget: im Mittel höchstens 60 ms je Aufgabe mit Fassungen (alle Fassungen zusammen)
  if (altTasks && altMs / altTasks > 60) fail(`${def.id} L${level}`, `Verfahrens-Fassungen zu langsam: ${(altMs / altTasks).toFixed(1)} ms je Aufgabe`);
  if (SNAPSHOT_IDS.has(def.id)) {
    const expected = SNAPSHOT[def.id]?.[String(level)];
    const actual = createHash("sha1").update(keys.join(",")).digest("hex").slice(0, 12);
    if (expected === undefined) fail(`${def.id} L${level}`, "fehlt im Schlüssel-Schnappschuss methods.keys.json (scripts/dump-tasks.ts --keys-digest)");
    else if (expected !== actual) fail(`${def.id} L${level}`, "taskKey weicht vom Schlüssel-Schnappschuss ab (Schlüssel-Fassung verändert? methods.keys.json nur nach bewusster Änderung neu schreiben)");
  }
}

// ---------------------------------------------------------------------------
// Kern an eigenen Beispiel-Übungen

/** Beispiel: zwei Zufallszahlen, Text und Schema hängen vom Subtraktionsverfahren ab (Schlüssel-Fassung = „plain“) */
function exampleTask(rng: Rng, method: "ee" | "ae", extraOps: readonly ("add" | "mul" | "div")[] = []) {
  const a = 50 + Math.floor(rng() * 40), b = 10 + Math.floor(rng() * 30);
  for (const op of extraOps) useMethod(op);
  const hint = method === "ee" ? "Ergänze von unten nach oben." : "Ziehe ab; reicht es nicht, entbündle.";
  const column: Content = { t: "column", rows: [{ cells: String(a).split("") }, { op: "−", cells: String(b).split("") }, { cells: String(a - b).padStart(2, " ").split("").map((d) => (d === " " ? null : { gap: "number", answer: Number(d), width: 1 })) }], rules: [1] };
  if (method === "ae") (column as Extract<Content, { t: "column" }>).rows[0].strike = [0];
  return { steps: [{ instruction: `Rechne ${a} − ${b}.`, content: [column, { t: "text", parts: ["Ergebnis: ", { gap: "number", answer: a - b }] }], hint, explanation: `${a} − ${b} = ${a - b}` }] } as Omit<Task, "blockId" | "level" | "key">;
}

const plainBlock: BlockDef = { id: "verfahren-test-plain", levels: [1], generate: (_level, rng) => exampleTask(rng, "ee") };
const subBlock: BlockDef = { id: "verfahren-test-sub", levels: [1], generate: (_level, rng) => exampleTask(rng, useMethod("sub")) };

function unitChecks(fail: Fail) {
  const where = "Verfahrenswahl";
  // Grundfunktionen
  if (useMethod("sub") !== KEY_METHODS.sub) fail(where, "useMethod außerhalb der Erzeugung ist nicht die Schlüssel-Fassung");
  if (byMethod("sub", { ee: 1, ae: 2 }) !== 1 || byMethod("div", { lang: "L" }) !== "L") fail(where, "byMethod außerhalb der Erzeugung");
  const nested = withMethods({ ...KEY_METHODS, sub: "ae" }, () => [useMethod("sub"), withMethods(KEY_METHODS, () => useMethod("sub")).value, useMethod("sub"), byMethod("mul", { standard: "s" })]);
  if (JSON.stringify(nested.value) !== JSON.stringify(["ae", "ee", "ae", "s"]) || [...nested.asked].sort().join() !== "mul,sub") fail(where, "withMethods verschachtelt: " + JSON.stringify(nested.value));
  if (useMethod("sub") !== KEY_METHODS.sub) fail(where, "withMethods stellt den Kontext nicht wieder her");
  if (comboKey({ sub: "ae", add: "oben" }) !== "add=oben,sub=ae" || comboKey({}) !== "" || JSON.stringify(parseComboKey("add=oben,sub=ae,xx=1,mul=quatsch")) !== JSON.stringify({ add: "oben", sub: "ae" })) fail(where, "comboKey/parseComboKey");
  if (combosOver([]).length !== 1 || combosOver(["sub"]).length !== 2 || combosOver(["sub", "mul", "div"]).length !== 8 || comboKey(combosOver(["sub", "mul"])[0], ["sub", "mul"]) !== "sub=ee,mul=standard") fail(where, "combosOver");
  if (DEFAULT_METHODS.sub !== "ae" || DEFAULT_METHODS.add !== "unten" || DEFAULT_METHODS.mul !== "standard" || DEFAULT_METHODS.div !== "lang") fail(where, "Standard-Verfahren (Entscheidung: ae, unten, standard, lang)");

  // ohne Verfahrens-Abfrage: keine Fassungen; mit: Schlüssel und Zufallsverbrauch wie ohne Verfahren
  setMethodPrefs(null);
  for (let seed = 1; seed <= 20; seed++) {
    const r1 = createRng(seed), r2 = createRng(seed);
    const plain = generateTask(plainBlock, 1, r1);
    const sub = generateTask(subBlock, 1, r2);
    if (plain.alt || plain.verfahren) fail(where, "Aufgabe ohne Verfahrens-Abfrage hat Fassungen");
    if (sub.key !== plain.key) fail(where, "Schlüssel stammt nicht aus der Schlüssel-Fassung");
    if (r1() !== r2()) fail(where, "Zufallsverbrauch weicht ab (Fassungen dürfen die Zufallsquelle nicht weiter ziehen)");
    if (!sub.alt || Object.keys(sub.alt).join() !== "sub=ee,sub=ae") { fail(where, "Fassungen fehlen: " + Object.keys(sub.alt ?? {}).join()); continue; }
    if (sub.verfahren !== "sub=ae" || sub.steps[0].hint !== "Ziehe ab; reicht es nicht, entbündle.") fail(where, "ohne Wahl wird nicht der Standard (Entbündeln) angezeigt");
    if (JSON.stringify(sub.alt["sub=ee"].steps) !== JSON.stringify(plain.steps)) fail(where, "Schlüssel-Fassung in alt weicht von der Aufgabe ohne Verfahren ab");
    const ee = resolveMethods(sub, { sub: "ee" });
    if (ee.verfahren !== "sub=ee" || ee.steps[0].hint !== plain.steps[0].hint || ee.key !== sub.key || !ee.alt) fail(where, "resolveMethods wählt die Fassung nicht");
    if (resolveMethods(ee, { sub: "ee" }) !== ee) fail(where, "resolveMethods nicht idempotent");
    if (resolveMethods(plain, { sub: "ee" }) !== plain) fail(where, "resolveMethods ändert eine Aufgabe ohne alt");
  }
  setMethodPrefs({ sub: "ee", mul: "quatsch" as never });
  const chosen = generateTask(subBlock, 1, createRng(3));
  if (chosen.verfahren !== "sub=ee") fail(where, "aktive Wahl (setMethodPrefs) wird nicht angewendet");
  setMethodPrefs(null);
  // Werkstatt-Weg (taskFromSeed) erzeugt dieselben Fassungen
  if (JSON.stringify(Object.keys(taskFromSeed(subBlock, 1, 7).alt ?? {})) !== JSON.stringify(["sub=ee", "sub=ae"])) fail(where, "taskFromSeed ohne Fassungen");

  // wachsende Menge: Multiplikation wird nur in der Entbündeln-Fassung abgefragt → 4 Fassungen
  const growing: BlockDef = { id: "verfahren-test-wachsend", levels: [1], generate: (_level, rng) => { const m = useMethod("sub"); return exampleTask(rng, m, m === "ae" ? ["mul"] : []); } };
  const grown = generateTask(growing, 1, createRng(11));
  if (Object.keys(grown.alt ?? {}).sort().join(" ") !== "sub=ae,mul=gitter sub=ae,mul=standard sub=ee,mul=gitter sub=ee,mul=standard") fail(where, "Menge der Rechenarten wächst nicht mit: " + Object.keys(grown.alt ?? {}).join(" "));

  // Obergrenze: alle vier Rechenarten = 16 Fassungen → nur Schlüssel-Fassung, gezählt
  const overflowBefore = methodStats.overflow;
  const all: BlockDef = { id: "verfahren-test-alle", levels: [1], generate: (_level, rng) => exampleTask(rng, useMethod("sub"), ["add", "mul", "div"]) };
  const many = generateTask(all, 1, createRng(5));
  if (many.alt || methodStats.overflow !== overflowBefore + 1 || many.key !== generateTask(plainBlock, 1, createRng(5)).key) fail(where, "mehr als 8 Fassungen: kein Rückfall auf die Schlüssel-Fassung");
  methodStats.overflow = overflowBefore;

  // auseinanderlaufende Fassungen: zieht die Entbündeln-Fassung eine Zahl mehr (nur bei kleinem ersten Wert) → neuer Versuch
  const divBefore = methodStats.divergence;
  const diverging: BlockDef = { id: "verfahren-test-abweichend", levels: [1], generate: (_level, rng) => { const first = rng(); if (useMethod("sub") === "ae" && first < 0.5) rng(); return exampleTask(rng, useMethod("sub")); } };
  let retried = false;
  for (let seed = 1; seed <= 10; seed++) {
    const before = methodStats.divergence;
    const task = generateTask(diverging, 1, createRng(seed));
    if (methodStats.divergence > before) retried = true;
    if (!task.alt) fail(where, "nach neuem Versuch fehlen die Fassungen");
  }
  if (!retried) fail(where, "auseinanderlaufende Fassungen werden nicht erkannt");
  let thrown = false;
  const always: BlockDef = { id: "verfahren-test-immer-abweichend", levels: [1], generate: (_level, rng) => { if (useMethod("sub") === "ae") rng(); return exampleTask(rng, useMethod("sub")); } };
  try { taskFromSeed(always, 1, 1); } catch (error) { thrown = error instanceof MethodDivergence; }
  if (!thrown) fail(where, "taskFromSeed meldet auseinanderlaufende Fassungen nicht");
  const fewer: BlockDef = { id: "verfahren-test-weniger", levels: [1], generate: (_level, rng) => { if (useMethod("sub") === "ee") rng(); return exampleTask(rng, useMethod("sub")); } };
  thrown = false;
  try { taskFromSeed(fewer, 1, 1); } catch (error) { thrown = error instanceof MethodDivergence; }
  if (!thrown) fail(where, "weniger Zufallszahlen in einer Fassung wird nicht erkannt");
  methodStats.divergence = divBefore;

  // Zeitbudget: ohne Abfrage kaum Mehraufwand; mit 2 Fassungen höchstens etwa das Vierfache
  const time = (block: BlockDef, n: number) => { const rng = createRng(1); const t0 = performance.now(); for (let i = 0; i < n; i++) generateTask(block, 1, rng); return (performance.now() - t0) / n; };
  time(plainBlock, 200); time(subBlock, 200);
  const plainMs = time(plainBlock, 2000), subMs = time(subBlock, 2000);
  if (subMs > Math.max(4 * plainMs, 0.05)) fail(where, `Zeitbudget: ${subMs.toFixed(3)} ms mit 2 Fassungen gegenüber ${plainMs.toFixed(3)} ms ohne`);
}

/** Kern-Prüfungen (einmal je Lauf, aus main in selftest.ts) */
export function runMethodsSelftest(fail: Fail): void {
  unitChecks(fail);
  setMethodPrefs(null);
}
