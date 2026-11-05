/**
 * Inhalts-Audit: prüft alle Level des Kurses gegen die Kriterien K1–K8 und die
 * Vollständigkeit. Definitionen, Ausnahmen und Heuristiken: docs/INHALTS_AUDIT.md.
 *
 *   K1  Jede Musterlösung löst jede Welt (Seeds 1..50, bewertet wie im Spiel).
 *   K3  Angezeigter Blockvorrat = Blöcke der Musterlösung + höchstens zwei Ablenker (distractors).
 *   K4  Jedes Pflichtlevel führt höchstens ein neues Sprachkonzept ein.
 *   (K2 und K5 – Vielfalt der Welten – sind entfallen: Level haben eine feste Welt,
 *    außer wo das Reagieren auf eine unbekannte Welt das Lernziel ist, siehe Task.variableWorld.)
 *   K6  Keine zwei Pflichtlevel haben dieselbe (normalisierte) Musterlösung.
 *   K7  Beschreibung 60–400 Zeichen.
 *   K8  Kein Tipp nennt die vollständige Lösung.
 *   V   Vollständigkeit (Titel, Beschreibung, Tipps, keine Platzhalter, Rückmeldung).
 */
import os from "node:os";
import { Worker } from "node:worker_threads";
import "../../src/ui/course/blockDefinitions.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";
import { workspaceForProgram } from "../../src/course/blockProgram.ts";
import { toCode } from "../../src/course/code.ts";
import { chapters } from "../../src/course/course.ts";
import type {
  Expression,
  Instruction,
  Program,
  Task,
} from "../../src/course/engine.ts";
import { figurText } from "../../src/course/figur.ts";
import { tasks as allTasks } from "../../src/course/tasks.ts";
import { UNIVERSES, pythonName } from "../../src/course/universes/index.ts";
import {
  measureRuntime,
  type RuntimeMeasure,
  type RuntimeRequest,
} from "./contentAuditRuntime.ts";

export type CriterionId = "K1" | "K3" | "K4" | "K6" | "K7" | "K8" | "V";
export const CRITERIA: { id: CriterionId; title: string }[] = [
  { id: "K1", title: "Jede Musterlösung löst jede Welt" },
  { id: "K3", title: "Blockvorrat: nur Lösungsblöcke und höchstens zwei deklarierte Ablenker" },
  { id: "K4", title: "Pflichtlevel: höchstens ein neues Sprachkonzept" },
  { id: "K6", title: "Keine zwei Pflichtlevel mit gleicher Musterlösung" },
  { id: "K7", title: "Beschreibung zwischen 60 und 400 Zeichen" },
  { id: "K8", title: "Kein Tipp nennt die vollständige Lösung" },
  { id: "V", title: "Vollständigkeit (Titel, Beschreibung, Tipps, keine Platzhalter)" },
];

export const MIN_DISTINCT_WORLDS = 10;
export const MAX_DISTRACTORS = 2;
export const MIN_STRAIGHT_FAIL_RATIO = 0.8;
export const DESCRIPTION_RANGE = [60, 400] as const;

export interface Violation {
  id: string;
  world: string;
  chapter: string;
  role: string;
  reason: string;
}
export interface CriterionReport {
  id: CriterionId;
  title: string;
  /** Anzahl der Level, auf die das Kriterium anwendbar war. */
  checked: number;
  violations: Violation[];
  /** Nicht zählende Hinweise (Ausnahmen, nicht messbare Level, Bündelblöcke …). */
  notes: string[];
}
export interface LevelInfo {
  id: string;
  world: string;
  chapter: string;
  role: string;
  concepts: string[];
  newConcepts: string[];
  /** K3: dem Kind angezeigte Blocktypen, ohne Start-/Wertblöcke. */
  shownBlocks: string[];
  neededBlocks: string[];
  surplusBlocks: string[];
  bundleBlocks: string[];
  distractors: string[];
  k2Distinct?: number;
  k5FailSeeds?: number;
}
export interface AuditReport {
  seeds: number[];
  levels: number;
  worlds: string[];
  durationMs: number;
  workers: number;
  criteria: Record<CriterionId, CriterionReport>;
  /** Verstöße je Welt und Kriterium. */
  byWorld: Record<string, Record<CriterionId, number>>;
  levelInfo: Record<string, LevelInfo>;
}
export interface AuditOptions {
  /** Anzahl der Seeds (1..n) oder explizite Liste. Vorgabe: 50. */
  seeds?: number | number[];
  /** Nur diese Kriterien berechnen (Vorgabe: alle). */
  criteria?: CriterionId[];
  /** Nur diese Level-IDs (Vorvergleich, Tests). */
  only?: string[];
  /** Nur Level dieser Welten (Schnell-Modus des Selbsttests); der Gartenstand für K4 wird trotzdem aus dem ganzen Garten gebildet. */
  worlds?: string[];
  /** Worker-Threads für K1 und V; 0 oder 1 = im Hauptthread. */
  workers?: number;
}

const worldOf = (task: Task) => task.universe ?? "garten";
const info = (task: Task) => ({
  id: task.id,
  world: worldOf(task),
  chapter: task.chapterId ?? "",
  role: task.role ?? "",
});

/* ------------------------------------------------------------------ */
/* Programmanalyse: Feature-Tokens, Sprachkonzepte, Befehlsfolge       */
/* ------------------------------------------------------------------ */

export interface Analysis {
  /** Kanonische Feature-Namen wie in task.available (Befehle, Sensoren, Sprachblöcke). */
  tokens: Set<string>;
  /** Sprachkonzepte (K4), ohne Weltbefehle und Sensoren. */
  concepts: Set<string>;
  /** Befehle/Strukturen in Reihenfolge des Programms (für K8). */
  sequence: string[];
  sql: string[];
  automata: unknown[];
}

/**
 * Die Konzeptliste (K4). Weltbefehle, Weltsensoren und Garten-Sensoren zählen nicht.
 * Implikationen: „wenn-sonst“ schließt „wenn“ ein; „parameter“, „rueckgabe“ und
 * „rekursion“ schließen „funktion“ ein (bereits bekannt, wenn das speziellere bekannt ist).
 */
export const LANGUAGE_CONCEPTS = [
  "wiederhole", // wiederhole … mal
  "zaehlschleife", // für … von … bis vor …
  "solange", // solange …
  "wenn", // wenn … dann
  "wenn-sonst", // wenn … dann … sonst
  "vergleich", // =, ≠, <, ≤, >, ≥
  "logisch", // und, oder, nicht
  "variable", // setze/ändere, Lesen von Variablen
  "rechnen", // + − × ÷ Rest
  "funktion", // definieren UND aufrufen (ein Konzept)
  "parameter", // Funktion mit Parametern
  "rueckgabe", // gib zurück / Funktionsaufruf als Wert
  "rekursion", // Funktion ruft sich selbst auf
  "liste", // Listen, Index, Länge, anhängen
  "text", // Text verarbeiten: Teiltext, Zahl aus Text, Textwerte vergleichen
  "ein-ausgabe", // nächste Eingabe, gib … aus
] as const;
const IMPLIES: Record<string, string[]> = {
  "wenn-sonst": ["wenn"],
  parameter: ["funktion"],
  rueckgabe: ["funktion"],
  rekursion: ["funktion"],
};
const ARITHMETIC = new Set(["+", "-", "*", "/", "%"]);
const COMPARISON = new Set(["==", "!=", "<", "<=", ">", ">="]);

const SQL_RULES: [string, RegExp][] = [
  ["sql:where", /\bwhere\b/],
  ["sql:order-by", /\border\s+by\b/],
  ["sql:limit", /\blimit\b/],
  ["sql:distinct", /\bdistinct\b/],
  ["sql:like", /\blike\b/],
  ["sql:in", /\bin\s*\(/],
  ["sql:between", /\bbetween\b/],
  ["sql:is-null", /\bis\s+(not\s+)?null\b/],
  ["sql:and-or-not", /\b(and|or)\b|\bnot\s+(?!null\b)/],
  ["sql:aggregat", /\b(count|sum|avg|min|max)\s*\(/],
  ["sql:group-by", /\bgroup\s+by\b/],
  ["sql:having", /\bhaving\b/],
  ["sql:join", /\bjoin\b/],
  ["sql:left-join", /\bleft\s+(outer\s+)?join\b/],
  ["sql:unterabfrage", /\(\s*select\b/],
  ["sql:case", /\bcase\b/],
  ["sql:kreuzprodukt", /\bfrom\s+\w+(\s+\w+)?\s*,\s*\w+/],
  ["sql:union", /\bunion\b/],
  ["sql:insert", /\binsert\s+into\b/],
  ["sql:update", /\bupdate\s+\w+\s+set\b/],
  ["sql:delete", /\bdelete\s+from\b/],
  ["sql:create", /\bcreate\s+table\b/],
];
export function sqlConcepts(sql: string): string[] {
  const clean = sql
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/'(?:[^']|'')*'/g, "''")
    .toLowerCase();
  return SQL_RULES.filter(([, re]) => re.test(clean)).map(([name]) => name);
}
function automatonConcepts(raw: unknown): string[] {
  const out: string[] = [];
  let def: any;
  try {
    def = JSON.parse(String(raw));
  } catch {
    return ["automat:?"];
  }
  if (def?.kind) out.push(`automat:${def.kind}`);
  const transitions: any[] = Array.isArray(def?.transitions) ? def.transitions : [];
  // Die Ausgabe gehört zum Mealy-Automaten selbst (ein Mealy-Automat ohne Ausgabe gibt es nicht):
  // sie zählt nur bei anderen Automatenarten als eigenes Konzept.
  if (
    def?.kind !== "mealy" &&
    transitions.some((t) => t.write !== undefined || t.output !== undefined)
  )
    out.push("automat:ausgabe");
  if (transitions.some((t) => t.push !== undefined || t.pop !== undefined))
    out.push("automat:keller");
  return out;
}

export function analyzeProgram(program: Program): Analysis {
  const tokens = new Set<string>();
  const concepts = new Set<string>();
  const sequence: string[] = [];
  const sql: string[] = [];
  const automata: unknown[] = [];
  const functions: string[] = [];
  let textPart = false;
  let length = false;
  let listy = false;

  const expr = (e: Expression | undefined, scope: Set<string>, plain: boolean): void => {
    if (e === undefined || e === null) return;
    if (Array.isArray(e)) {
      listy = true;
      tokens.add("lists");
      e.forEach((x) => expr(x, scope, true));
      return;
    }
    if (typeof e === "string") {
      if (plain) concepts.add("text");
      return;
    }
    if (typeof e !== "object") return;
    switch (e.kind) {
      case "var":
        tokens.add("set");
        if (!scope.has(e.name)) concepts.add("variable");
        return;
      case "binary":
        if (ARITHMETIC.has(e.op)) {
          concepts.add("rechnen");
          tokens.add("math");
        } else if (COMPARISON.has(e.op)) {
          concepts.add("vergleich");
          tokens.add("logic");
        } else {
          concepts.add("logisch");
          tokens.add("logic");
        }
        expr(e.left, scope, true);
        expr(e.right, scope, true);
        return;
      case "not":
        concepts.add("logisch");
        tokens.add("logic");
        expr(e.value, scope, true);
        return;
      case "builtin":
        tokens.add(e.name);
        if (e.name === "read") concepts.add("ein-ausgabe");
        if (e.name === "length") length = true;
        if (e.name === "item") listy = true;
        if (e.name === "number") concepts.add("text");
        if (e.name === "textPart") textPart = true;
        e.args.forEach((x) => expr(x, scope, true));
        return;
      case "query":
        tokens.add(e.name);
        sequence.push(e.name);
        e.args.forEach((x) => expr(x, scope, false));
        return;
      case "call":
        tokens.add("return");
        concepts.add("funktion");
        concepts.add("rueckgabe");
        if (functions.includes(e.name)) concepts.add("rekursion");
        e.args.forEach((x) => expr(x, scope, true));
        return;
      default:
        return; // sensor
    }
  };
  const block = (body: Program | undefined, scope: Set<string>) =>
    (body ?? []).forEach((node) => step(node, scope));
  const step = (node: Instruction, scope: Set<string>): void => {
    switch (node.type) {
      case "move":
      case "left":
      case "right":
      case "collect":
      case "build":
      case "interact":
      case "putDown":
        tokens.add(node.type);
        sequence.push(node.type);
        return;
      case "repeat":
        tokens.add("repeat");
        concepts.add("wiederhole");
        sequence.push("repeat");
        expr(node.count, scope, true);
        block(node.body, scope);
        return;
      case "if":
        tokens.add("if");
        concepts.add(node.otherwise?.length ? "wenn-sonst" : "wenn");
        sequence.push("if");
        if (typeof node.condition !== "string") expr(node.condition, scope, false);
        block(node.then, scope);
        block(node.otherwise, scope);
        return;
      case "while":
        tokens.add("while");
        concepts.add("solange");
        sequence.push("while");
        if (typeof node.condition !== "string") expr(node.condition, scope, false);
        block(node.body, scope);
        return;
      case "set":
      case "change":
        tokens.add(node.type);
        concepts.add("variable");
        sequence.push(node.type);
        expr(node.value, scope, true);
        return;
      case "for": {
        tokens.add("for");
        tokens.add("set");
        concepts.add("zaehlschleife");
        sequence.push("for");
        expr(node.start, scope, true);
        expr(node.end, scope, true);
        expr(node.step, scope, true);
        block(node.body, new Set([...scope, node.name]));
        return;
      }
      case "define":
        tokens.add("define");
        concepts.add("funktion");
        if (node.params?.length) {
          concepts.add("parameter");
          tokens.add("set");
        }
        sequence.push("define");
        functions.push(node.name);
        block(node.body, new Set([...scope, ...(node.params ?? [])]));
        functions.pop();
        return;
      case "call":
        tokens.add("call");
        concepts.add("funktion");
        sequence.push("call");
        if (functions.includes(node.name)) concepts.add("rekursion");
        node.args.forEach((x) => expr(x, scope, true));
        return;
      case "do":
        tokens.add(node.name);
        sequence.push(node.name);
        if (node.name === "runQuery") sql.push(String(node.args?.[0] ?? ""));
        else if (node.name === "runAutomaton") automata.push(node.args?.[0]);
        else node.args.forEach((x) => expr(x, scope, false));
        return;
      case "return":
        tokens.add("return");
        concepts.add("rueckgabe");
        concepts.add("funktion");
        sequence.push("return");
        expr(node.value, scope, true);
        return;
      case "write":
        tokens.add("write");
        concepts.add("ein-ausgabe");
        sequence.push("write");
        expr(node.value, scope, false);
        return;
      case "append":
        tokens.add("append");
        tokens.add("lists");
        listy = true;
        sequence.push("append");
        expr(node.value, scope, true);
        return;
      case "setItem":
        tokens.add("setItem");
        tokens.add("lists");
        listy = true;
        sequence.push("setItem");
        expr(node.index, scope, true);
        expr(node.value, scope, true);
        return;
    }
  };
  block(program, new Set());
  if (listy) concepts.add("liste");
  if (textPart) concepts.add("text");
  if (length) concepts.add(textPart ? "text" : "liste");
  if (tokens.has("item") || tokens.has("append") || tokens.has("setItem")) concepts.add("liste");
  for (const s of sql) sqlConcepts(s).forEach((c) => concepts.add(c));
  for (const a of automata) automatonConcepts(a).forEach((c) => concepts.add(c));
  return { tokens, concepts, sequence, sql, automata };
}

/* ------------------------------------------------------------------ */
/* K3: der tatsächlich angezeigte Blockvorrat                          */
/* ------------------------------------------------------------------ */

/** Strukturelle Blöcke, die nicht als Ablenker zählen (Start, Wertfelder). */
export const STRUCTURAL_BLOCKS = new Set(["nut_start", "nut_number", "nut_text"]);

function collectTypes(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((x) => collectTypes(x, out));
  else if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (typeof o.type === "string" && /^(nut_|u_)/.test(o.type)) out.add(o.type);
    Object.values(o).forEach((x) => collectTypes(x, out));
  }
  return out;
}
const blockLabel = (type: string) => type.replace(/^(nut_|u_)/, "");

export interface VorratAnalysis {
  applicable: boolean;
  shown: string[];
  needed: string[];
  surplus: string[];
  bundle: string[];
  missing: string[];
  neededTokens: string[];
  /** Kleinste Menge von Features, die alle überzähligen Blöcke erklärt. */
  coverTokens: string[];
  problems: string[];
}
export function analyzeVorrat(task: Task, analysis = analyzeProgram(task.solution)): VorratAnalysis {
  const empty: VorratAnalysis = {
    applicable: false, shown: [], needed: [], surplus: [], bundle: [], missing: [],
    neededTokens: [], coverTokens: [], problems: [],
  };
  if (task.languages && !task.languages.includes("blocks")) return empty;
  const available = [...new Set(task.toolbox ?? task.available)];
  const cache = new Map<string, Set<string>>();
  const typesWith = (list: string[]) => {
    const key = [...list].sort().join("|");
    let hit = cache.get(key);
    if (!hit) {
      hit = new Set<string>();
      for (const category of taskToolbox({ ...task, available: list, toolbox: list }).contents)
        for (const item of category.contents) if (item.type) hit.add(item.type);
      cache.set(key, hit);
    }
    return hit;
  };
  const full = typesWith(available);
  const needed = collectTypes(workspaceForProgram(task.solution));
  needed.add("nut_start");
  // Benötigte Features: von der Lösung benutzt, oder alleiniger Lieferant eines benötigten Blocks.
  // Blöcke früherer Level derselben Welt bleiben sichtbar (accumulateToolboxes) und gelten als bekannt.
  const carried = new Set(task.toolboxCarried ?? []);
  const neededTokens = new Set(available.filter((t) => analysis.tokens.has(t) || carried.has(t)));
  for (const token of available) {
    if (neededTokens.has(token)) continue;
    const without = typesWith(available.filter((t) => t !== token));
    for (const type of needed)
      if (full.has(type) && !without.has(type)) {
        neededTokens.add(token);
        break;
      }
  }
  const shownNeeded = typesWith([...neededTokens]);
  const surplus = [...full].filter(
    (t) => !shownNeeded.has(t) && !needed.has(t) && !STRUCTURAL_BLOCKS.has(t),
  );
  const bundle = [...full].filter(
    (t) => shownNeeded.has(t) && !needed.has(t) && !STRUCTURAL_BLOCKS.has(t),
  );
  const missing = [...needed].filter((t) => !full.has(t) && !STRUCTURAL_BLOCKS.has(t));
  const unneeded = available.filter((t) => !neededTokens.has(t));
  const explainers = (type: string) =>
    unneeded.filter((t) => typesWith([...neededTokens, t]).has(type));
  // Greedy-Überdeckung der überzähligen Blöcke durch möglichst wenige Features.
  const rest = new Set(surplus);
  const cover: string[] = [];
  while (rest.size) {
    let best = "";
    let bestCount = 0;
    for (const token of unneeded) {
      const hits = [...rest].filter((t) => typesWith([...neededTokens, token]).has(t)).length;
      if (hits > bestCount) {
        best = token;
        bestCount = hits;
      }
    }
    if (!best) break;
    cover.push(best);
    for (const t of [...rest]) if (typesWith([...neededTokens, best]).has(t)) rest.delete(t);
  }
  const declared = task.distractors ?? [];
  const problems: string[] = [];
  if (missing.length)
    problems.push(`Musterlösung braucht Blöcke, die der Vorrat nicht zeigt: ${missing.map(blockLabel).join(", ")}`);
  if (declared.length > MAX_DISTRACTORS)
    problems.push(`mehr als ${MAX_DISTRACTORS} Ablenker deklariert (${declared.join(", ")})`);
  for (const token of declared) {
    if (!available.includes(token)) problems.push(`Ablenker „${token}“ steht nicht im Vorrat (available)`);
    // Ein Ablenker, den die Lösung dieser Welt braucht, ist hier schlicht ein nötiger Block.
    else if (neededTokens.has(token)) continue;
    else if (!surplus.some((t) => explainers(t).includes(token)))
      problems.push(`Ablenker „${token}“ erzeugt keinen überzähligen Block`);
  }
  if (cover.length > MAX_DISTRACTORS)
    problems.push(
      `${cover.length} Ablenker nötig (${cover.join(", ")}): überzählige Blöcke ${surplus.map(blockLabel).join(", ")}`,
    );
  const uncovered = surplus.filter((t) => !explainers(t).some((e) => declared.includes(e)));
  if (uncovered.length)
    problems.push(
      `nicht deklarierte überzählige Blöcke im Vorrat: ${uncovered.map(blockLabel).join(", ")} (Feature${cover.length === 1 ? "" : "s"}: ${cover.join(", ") || "?"})`,
    );
  return {
    applicable: true,
    shown: [...full].filter((t) => !STRUCTURAL_BLOCKS.has(t)).map(blockLabel),
    needed: [...needed].filter((t) => !STRUCTURAL_BLOCKS.has(t)).map(blockLabel),
    surplus: surplus.map(blockLabel),
    bundle: bundle.map(blockLabel),
    missing: missing.map(blockLabel),
    neededTokens: [...neededTokens],
    coverTokens: cover,
    problems,
  };
}

/* ------------------------------------------------------------------ */
/* K6: normalisierte Musterlösung                                      */
/* ------------------------------------------------------------------ */

export function normalizeSql(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s*;\s*$/, "")
    .trim()
    .toLowerCase();
}
/** Programm ohne IDs; SQL und Automaten-JSON werden normalisiert (Leerraum, Kommentare). */
export function normalizeSolution(program: Program): string {
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(o).sort()) {
        if (key === "id") continue;
        out[key] = walk(o[key]);
      }
      if (out.type === "do" && out.name === "runQuery" && Array.isArray(out.args))
        out.args = out.args.map((a) => normalizeSql(String(a)));
      if (out.type === "do" && out.name === "runAutomaton" && Array.isArray(out.args))
        out.args = out.args.map((a) => {
          try {
            return JSON.parse(String(a));
          } catch {
            return String(a).replace(/\s+/g, "");
          }
        });
      return out;
    }
    return v;
  };
  return JSON.stringify(walk(program));
}

/* ------------------------------------------------------------------ */
/* K8: verrät ein Tipp die vollständige Lösung?                        */
/* ------------------------------------------------------------------ */

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LANGUAGE_ALIASES: [string, RegExp][] = [
  ["move", /vorw(?:ä|ae)rts|\bmove\b/],
  ["left", /links dreh|nach links|\blinks\b|\bleft\b|turn_?left/],
  ["right", /rechts dreh|nach rechts|\brechts\b|\bright\b|turn_?right/],
  ["collect", /sammel|\bernten?\b|\bcollect\b/],
  ["build", /brücke bauen|\bbauen\b|\bbuild\b/],
  ["interact", /station benutz|\bbenutzen?\b|\bgie(?:ß|ss)en?\b|\binteract\b/],
  ["repeat", /wiederhol|\brepeat\b|\bschleife\b/],
  ["while", /\bsolange\b|\bwhile\b/],
  ["if", /\bwenn\b|\bfalls\b|\bif\b/],
  ["for", /\bfor\b|zählschleife|\bfür\b/],
  ["set", /\bsetze\b|\bset\b/],
  ["change", /\bändere\b|\berhöhe\b|\bchange\b/],
  ["define", /definiere|\bdef\b|\bfunction\b/],
  ["call", /\brufe\b|aufruf|\bcall\b/],
  ["return", /gib zurück|\breturn\b|rückgabe/],
  ["write", /gib [^.]{0,30}aus\b|ausgabe|\bwrite\b|\bprint\b|ausgeben/],
  ["append", /\bhänge\b|\bappend\b|anhängen/],
  ["setItem", /setze in/],
];
let aliasCache: [string, RegExp][] | undefined;
function aliases(): [string, RegExp][] {
  if (aliasCache) return aliasCache;
  const list: [string, RegExp][] = LANGUAGE_ALIASES.map(([t, re]) => [t, new RegExp(re.source, "gi")]);
  for (const universe of UNIVERSES)
    for (const spec of [...universe.commands, ...universe.queries]) {
      const names = new Set([spec.name, pythonName(spec.name)]);
      const parts = [...names].map((n) => `\\b${escapeRe(n)}\\b`);
      const label = spec.block.split("%")[0].replace(/\s+/g, " ").trim().toLowerCase();
      if (label.length >= 6) parts.push(escapeRe(label));
      list.push([spec.name, new RegExp(parts.join("|"), "gi")]);
    }
  aliasCache = list;
  return list;
}
export function tipTokens(text: string): string[] {
  const hits: { at: number; token: string }[] = [];
  for (const [token, re] of aliases()) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) hits.push({ at: m.index ?? 0, token });
  }
  hits.sort((a, b) => a.at - b.at);
  return hits.map((h) => h.token);
}
function isSubsequence(needle: string[], hay: string[]): boolean {
  let i = 0;
  for (const x of hay) if (x === needle[i]) i++;
  return i === needle.length;
}
function lcsLength(a: string[], b: string[]): number {
  const row = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const saved = row[j];
      row[j] = a[i - 1] === b[j - 1] ? diagonal + 1 : Math.max(row[j], row[j - 1]);
      diagonal = saved;
    }
  }
  return row[b.length];
}
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]/g, "");
const words = (s: string) => s.toLowerCase().match(/[a-z0-9_äöüß]+/g) ?? [];

/**
 * Heuristik (siehe docs/INHALTS_AUDIT.md): Ein Tipp verrät die Lösung, wenn
 *  (a) er alle Befehle der Musterlösung in ihrer Reihenfolge nennt (Teilfolge, mindestens 2),
 *  (b) er den Python-/JavaScript-Text der Lösung enthält (normalisiert, mindestens 14 Zeichen),
 *  (c) er eine SQL-Abfrage oder Automatendefinition der Lösung enthält (normalisiert) oder
 *      ihre Wortfolge zu ≥ 85 % (LCS, mindestens 5 Wörter) wiedergibt.
 * Gibt den Grund zurück oder null.
 */
export function tipLeak(task: Pick<Task, "solution">, text: string, analysis = analyzeProgram(task.solution)): string | null {
  if (!text.trim()) return null;
  const seq = analysis.sequence;
  if (seq.length >= 2 && isSubsequence(seq, tipTokens(text)))
    return `nennt alle ${seq.length} Befehle der Musterlösung in Reihenfolge (${seq.slice(0, 8).join(" ")}${seq.length > 8 ? " …" : ""})`;
  const flat = squash(text);
  // Die Lösung kann in beiden Befehlssprachen (deutsch und englisch) im Tipp stehen.
  for (const language of ["python", "javascript"] as const) {
    for (const names of ["de", "en"] as const) {
      try {
        const code = squash(toCode(task.solution, language, names));
        if (code.length >= 14 && flat.includes(code)) return `enthält den ${language === "python" ? "Python" : "JavaScript"}-Text der Musterlösung`;
      } catch {
        /* Programm nicht als Text darstellbar */
      }
    }
  }
  for (const sql of analysis.sql) {
    const normal = squash(normalizeSql(sql));
    if (normal.length >= 8 && flat.includes(normal)) return "enthält die vollständige SQL-Abfrage der Musterlösung";
    const solutionWords = words(normalizeSql(sql));
    if (solutionWords.length >= 5 && lcsLength(solutionWords, words(text)) / solutionWords.length >= 0.85)
      return "gibt die SQL-Abfrage der Musterlösung fast vollständig wieder";
  }
  for (const raw of analysis.automata) {
    const normal = squash(String(raw));
    if (normal.length >= 20 && flat.includes(normal)) return "enthält die vollständige Automatendefinition der Musterlösung";
  }
  return null;
}
export function tipTexts(task: Task): { source: string; text: string }[] {
  const out: { source: string; text: string }[] = [];
  (task.tips ?? []).forEach((text, i) => out.push({ source: `Tipp ${i + 1}`, text: text ?? "" }));
  if (task.hint) out.push({ source: "hint", text: task.hint });
  if (task.check?.explanation) out.push({ source: "Erklärung", text: task.check.explanation });
  if (task.check?.misconception) out.push({ source: "Fehlvorstellung", text: task.check.misconception });
  return out;
}

/* ------------------------------------------------------------------ */
/* Vollständigkeit                                                     */
/* ------------------------------------------------------------------ */

const PLACEHOLDER =
  /\bTODO\b|\bFIXME\b|\bXXX\b|\?\?\?|\bundefined\b|\bNaN\b|\$\{|\{\{|\}\}|\{[A-Za-zÄÖÜäöü]+\}|\[object|lorem ipsum|\bTBD\b/i;
export function completenessProblems(task: Task, emptyFeedback: string): string[] {
  const problems: string[] = [];
  if (!task.title?.trim() || task.title.trim().length < 3) problems.push("Titel fehlt");
  if (!task.description?.trim()) problems.push("Beschreibung fehlt");
  const tips = (task.tips ?? []).filter((t) => t?.trim());
  if (!tips.length && !task.hint?.trim()) problems.push("keine Tipps");
  if ((task.tips ?? []).some((t) => !t?.trim())) problems.push("leerer Tipp");
  if (!task.concept?.trim() && !task.subtitle?.trim()) problems.push("Konzept/Untertitel fehlt");
  const texts: [string, string][] = [
    ["Titel", task.title ?? ""], ["Untertitel", task.subtitle ?? ""],
    ["Beschreibung", task.description ?? ""], ["hint", task.hint ?? ""],
    ...(task.tips ?? []).map((t, i): [string, string] => [`Tipp ${i + 1}`, t ?? ""]),
    ["Prüffrage", task.check?.prompt ?? ""], ["Erklärung", task.check?.explanation ?? ""],
    ["Fehlvorstellung", task.check?.misconception ?? ""],
    ...(task.check?.options ?? []).map((o, i): [string, string] => [`Antwort ${i + 1}`, o.label ?? ""]),
    ...(task.cases ?? []).map((c, i): [string, string] => [`Fall ${i + 1}`, c.name ?? ""]),
  ];
  for (const [where, raw] of texts) {
    // Pronomen-Platzhalter der Figur ({er} …) sind erlaubt; ein unbekannter Rest in geschweiften Klammern nicht.
    const text = figurText(raw, "nutrotto");
    const hit = text.match(PLACEHOLDER);
    if (hit)
      problems.push(`Platzhalterrest in ${where}: „${hit[0]}“`);
  }
  if (task.check) {
    const { prompt, options, correct, explanation } = task.check;
    if (!prompt?.trim()) problems.push("Prüffrage ohne Text");
    if (!options || options.length < 2) problems.push("Prüffrage mit weniger als 2 Antworten");
    else if (!options.some((o) => o.id === correct)) problems.push("Prüffrage: richtige Antwort fehlt in den Optionen");
    if (!explanation?.trim()) problems.push("Prüffrage ohne Erklärung");
  }
  if (!emptyFeedback.trim()) problems.push("keine Rückmeldung bei leerem Programm");
  else if (PLACEHOLDER.test(emptyFeedback))
    problems.push(`Platzhalter in der Rückmeldung: ${emptyFeedback.slice(0, 80)}`);
  return problems;
}

/* ------------------------------------------------------------------ */
/* Orchestrierung                                                      */
/* ------------------------------------------------------------------ */

async function measureAll(request: RuntimeRequest, workers: number): Promise<RuntimeMeasure[]> {
  if (workers <= 1 || request.ids.length < workers * 2) return measureRuntime(request);
  const parts: RuntimeRequest[] = Array.from({ length: workers }, () => ({
    ids: [], seeds: request.seeds, straightIds: request.straightIds,
  }));
  // Reihum verteilen: die Welten haben sehr unterschiedliche Kosten.
  request.ids.forEach((id, i) => parts[i % workers].ids.push(id));
  try {
    const results = await Promise.all(
      parts.map(
        (part) =>
          new Promise<RuntimeMeasure[]>((resolve, reject) => {
            const worker = new Worker(new URL("./contentAuditWorker.ts", import.meta.url), {
              workerData: part,
            });
            worker.once("message", resolve);
            worker.once("error", reject);
            worker.once("exit", (code) => code && reject(new Error(`Audit-Worker endete mit Code ${code}`)));
          }),
      ),
    );
    return results.flat();
  } catch (error) {
    if (process.env.CONTENT_AUDIT_DEBUG) console.error("Worker fehlgeschlagen, rechne im Hauptthread:", error);
    return measureRuntime(request);
  }
}

export async function runContentAudit(options: AuditOptions = {}): Promise<AuditReport> {
  const started = Date.now();
  const seeds = Array.isArray(options.seeds)
    ? options.seeds
    : Array.from({ length: options.seeds ?? 50 }, (_, i) => i + 1);
  const wanted = new Set<CriterionId>(options.criteria ?? CRITERIA.map((c) => c.id));
  const only = options.only ? new Set(options.only) : undefined;
  const inWorlds = options.worlds ? new Set(options.worlds) : undefined;
  const levels = (allTasks as Task[]).filter((t) => (!only || only.has(t.id)) && (!inWorlds || inWorlds.has(worldOf(t))));
  const chapterOrder = new Map(chapters.map((c, i) => [c.id, i]));
  const report: AuditReport = {
    seeds, levels: levels.length, worlds: [...new Set(levels.map(worldOf))],
    durationMs: 0, workers: 1,
    criteria: Object.fromEntries(
      CRITERIA.map((c) => [c.id, { ...c, checked: 0, violations: [], notes: [] }]),
    ) as unknown as Record<CriterionId, CriterionReport>,
    byWorld: {}, levelInfo: {},
  };
  const add = (id: CriterionId, task: Task, reason: string) =>
    report.criteria[id].violations.push({ ...info(task), reason });
  // Gartenstand (K4) kommt aus allen Pflichtlevel des Gartens, auch wenn nur andere Welten geprüft werden
  const gardenCore = (allTasks as Task[]).filter((t) => worldOf(t) === "garten" && t.role === "core");
  const analyses = new Map([...levels, ...gardenCore].map((t) => [t.id, analyzeProgram(t.solution)]));
  const levelInfo = (task: Task): LevelInfo =>
    (report.levelInfo[task.id] ??= {
      ...info(task), concepts: [], newConcepts: [], shownBlocks: [], neededBlocks: [],
      surplusBlocks: [], bundleBlocks: [], distractors: task.distractors ?? [],
    });
  for (const task of levels) levelInfo(task).concepts = [...analyses.get(task.id)!.concepts];

  // K4: Konzepte der Pflichtlevel je Welt in Kursreihenfolge. Die Welten bauen auf dem Garten auf;
  // dort eingeführte Sprachkonzepte gelten in späteren Welten als bekannt.
  const newByLevel = new Map<string, string[]>();
  const closeInto = (known: Set<string>, list: Iterable<string>) => {
    for (const c of list) {
      known.add(c);
      for (const implied of IMPLIES[c] ?? []) known.add(implied);
    }
  };
  const gardenKnown = new Set<string>();
  for (const task of gardenCore
    .sort((a, b) => (chapterOrder.get(a.chapterId ?? "") ?? 0) - (chapterOrder.get(b.chapterId ?? "") ?? 0)))
    closeInto(gardenKnown, analyses.get(task.id)!.concepts);
  for (const world of report.worlds) {
    const core = levels
      .filter((t) => worldOf(t) === world && t.role === "core")
      .sort((a, b) => (chapterOrder.get(a.chapterId ?? "") ?? 0) - (chapterOrder.get(b.chapterId ?? "") ?? 0));
    const known = new Set<string>(world === "garten" ? [] : gardenKnown);
    const close = (list: Iterable<string>) => closeInto(known, list);
    for (const task of core) {
      const used = analyses.get(task.id)!.concepts;
      // Ein neues „wenn-sonst“ ersetzt das „wenn“: nur das speziellere zählt.
      const fresh = [...used].filter((c) => {
        if (known.has(c)) return false;
        if (c === "wenn" && used.has("wenn-sonst")) return false;
        return true;
      });
      newByLevel.set(task.id, fresh);
      levelInfo(task).newConcepts = fresh;
      if (wanted.has("K4")) {
        report.criteria.K4.checked++;
        if (fresh.length > 1)
          add("K4", task, `${fresh.length} neue Konzepte: ${fresh.join(", ")} (bekannt: ${known.size})`);
      }
      close(used);
    }
  }

  // K1 und V: Laufzeitmessung (parallel).
  const needRuntime = ["K1", "V"].some((c) => wanted.has(c as CriterionId));
  if (needRuntime) {
    const straightIds: string[] = [];
    const workers = Math.max(1, options.workers ?? Math.min(8, os.availableParallelism() - 1));
    report.workers = workers;
    const measures = new Map(
      (await measureAll({ ids: levels.map((t) => t.id), seeds, straightIds }, workers)).map((m) => [m.id, m]),
    );
    for (const task of levels) {
      const m = measures.get(task.id)!;
      const li = levelInfo(task);
      li.k2Distinct = m.k2.distinct;
      if (wanted.has("K1")) {
        report.criteria.K1.checked++;
        if (m.k1.ok < m.k1.total) {
          const first = m.k1.fails[0];
          add("K1", task, `${m.k1.total - m.k1.ok} von ${m.k1.total} Welten nicht gelöst (z. B. Seed ${m.k1.fails.map((f) => f.seed).join(", ")}): ${first?.message ?? ""}`);
        }
      }
      if (wanted.has("V")) {
        report.criteria.V.checked++;
        for (const problem of completenessProblems(task, m.emptyFeedback)) add("V", task, problem);
      }
    }
  }

  // K3
  if (wanted.has("K3")) {
    for (const task of levels) {
      const v = analyzeVorrat(task, analyses.get(task.id)!);
      const li = levelInfo(task);
      li.shownBlocks = v.shown;
      li.neededBlocks = v.needed;
      li.surplusBlocks = v.surplus;
      li.bundleBlocks = v.bundle;
      if (!v.applicable) continue;
      report.criteria.K3.checked++;
      if (v.problems.length) add("K3", task, v.problems.join("; "));
    }
    const bundled = levels.filter((t) => levelInfo(t).bundleBlocks.length).length;
    report.criteria.K3.notes.push(
      "Nicht anwendbar: Aufgaben, deren Editor SQL oder Automat ist (kein Blockvorrat).",
      "Nicht zählend: Start-Block, Zahl- und Textblock (Wertfelder).",
      `Bündelblöcke (nicht zählend, Info): ${bundled} Level zeigen Geschwisterblöcke gebrauchter Features (z. B. „nicht/und/wahr“ mit dem Vergleich); sie stehen in levelInfo[].bundleBlocks.`,
    );
  }

  // K6
  if (wanted.has("K6")) {
    const groups = new Map<string, Task[]>();
    for (const task of levels.filter((t) => t.role === "core")) {
      report.criteria.K6.checked++;
      const key = normalizeSolution(task.solution);
      (groups.get(key) ?? groups.set(key, []).get(key)!).push(task);
    }
    for (const group of groups.values())
      if (group.length > 1)
        for (const task of group)
          add("K6", task, `gleiche Musterlösung wie ${group.filter((g) => g !== task).map((g) => g.id).join(", ")}`);
  }

  // K7
  if (wanted.has("K7")) {
    for (const task of levels) {
      report.criteria.K7.checked++;
      const length = figurText(task.description ?? "", "nutrotto").trim().length;
      if (length < DESCRIPTION_RANGE[0] || length > DESCRIPTION_RANGE[1])
        add("K7", task, `Beschreibung hat ${length} Zeichen (erlaubt: ${DESCRIPTION_RANGE[0]}–${DESCRIPTION_RANGE[1]})`);
    }
  }

  // K8
  if (wanted.has("K8")) {
    for (const task of levels) {
      report.criteria.K8.checked++;
      for (const { source, text } of tipTexts(task)) {
        const reason = tipLeak(task, text, analyses.get(task.id)!);
        if (reason) add("K8", task, `${source} ${reason}`);
      }
    }
  }

  for (const world of report.worlds) {
    report.byWorld[world] = Object.fromEntries(
      CRITERIA.map((c) => [c.id, report.criteria[c.id].violations.filter((v) => v.world === world).length]),
    ) as Record<CriterionId, number>;
  }
  // Level in stabiler Reihenfolge (Kurs): Verstöße nach Level-Reihenfolge sortieren.
  const position = new Map(levels.map((t, i) => [t.id, i]));
  for (const c of CRITERIA)
    report.criteria[c.id].violations.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
  report.durationMs = Date.now() - started;
  return report;
}

/* ------------------------------------------------------------------ */
/* Ausgabe                                                             */
/* ------------------------------------------------------------------ */

export function formatReport(report: AuditReport, options: { verbose?: boolean } = {}): string {
  const lines: string[] = [];
  const seedText = report.seeds.length ? `${report.seeds[0]}..${report.seeds[report.seeds.length - 1]}` : "-";
  lines.push(`Inhalts-Audit: ${report.levels} Level, Seeds ${seedText} (${report.seeds.length}), ${(report.durationMs / 1000).toFixed(1)} s, ${report.workers} Worker`);
  const active = CRITERIA.filter((c) => report.criteria[c.id].checked > 0 || report.criteria[c.id].violations.length);
  lines.push("");
  const header = ["Welt", ...active.map((c) => c.id)];
  const rows = [header, ...report.worlds.map((w) => [w, ...active.map((c) => String(report.byWorld[w]?.[c.id] ?? 0))]),
    ["GESAMT", ...active.map((c) => String(report.criteria[c.id].violations.length))]];
  const widths = header.map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  for (const row of rows) lines.push(row.map((cell, i) => (i === 0 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join("  "));
  for (const c of active) {
    const crit = report.criteria[c.id];
    lines.push("", `== ${c.id} ${c.title}: ${crit.violations.length} Verstöße (${crit.checked} Level geprüft)`);
    for (const note of crit.notes) lines.push(`   Hinweis: ${note}`);
    for (const world of report.worlds) {
      const list = crit.violations.filter((v) => v.world === world);
      if (!list.length) continue;
      lines.push(`   ${world} (${list.length}): ${[...new Set(list.map((v) => v.id))].join(", ")}`);
      if (options.verbose) for (const v of list) lines.push(`      ${v.id}: ${v.reason}`);
    }
  }
  return lines.join("\n");
}
