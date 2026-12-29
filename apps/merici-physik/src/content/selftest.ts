/// <reference types="node" />
// Selbsttest aller Block-Generatoren: npm run test:content  (optional: Block-IDs als Argumente, oder --changed)
//
// Prüft je Block × Stufe × SEEDS Seeds: Musterlösung wird als richtig erkannt, keine kaputten Texte,
// gültige Auswahl/Sortierung/Zuordnung, Säulen/Punkte im Raster – und die Varianz (verschiedene Aufgaben).
//
// Laufzeit (Stand: Parallelisierung): die Blöcke werden dynamisch auf (Kerne − 1) Kindprozesse verteilt (teuerste zuerst; Kosten-Cache
// in node_modules/.cache/selftest-costs.json), Ergebnisse werden am Ende in Block-Reihenfolge ausgegeben. Ausgabe und Exit-Code wie früher.
// Weniger streng als früher (Standard): 60 statt 200 Seeds je Stufe; die Varianz-Messung bricht ab, sobald 60 verschiedene Aufgaben
// erreicht sind (Anzeige „≥60“, Warnschwelle 60) oder 50 Versuche hintereinander nichts Neues bringen. Fehlerschwelle (< 20) unverändert.
// Umgebungsvariablen:
//   SELFTEST_SEEDS=200        Seeds je Block × Stufe (Standard 60)
//   SELFTEST_VARIANCE_FULL=1  Varianz wie früher: immer 200 Aufgaben, keine vorzeitigen Abbrüche
//   SELFTEST_WORKERS=n        Anzahl Kindprozesse (Standard Kerne − 1; 0 = alles im eigenen Prozess)
//   SELFTEST_PROGRESS=1       Fortschrittszeile je Block auf stderr (stdout bleibt unverändert)
//   SELFTEST_TIMING=1         Top-30 der teuersten Blöcke und Anteil der Teile (Prüfung / Varianz / Übungsrunde / Namenssperre)
// Schnell-Modus: `npx tsx src/content/selftest.ts --changed` prüft nur, was an den laut git geänderten Dateien hängt (Übungen über
// den Import-Graph, Eigenprüfungen und Beispiele über ihre Importe, die separaten Selbsttests der Oberfläche bei Bedarf als Kindprozess;
// reine Kommentar-Änderungen zählen nicht). Regeln gemeinsam für alle Apps in packages/kern/scripts/selftest-scope.ts, Vergleich mit
// origin/main plus Arbeitsstand; Prüflogik (check.ts, …) oder selftest.ts geändert → voller Lauf.

import { fork } from "node:child_process";
import { cpus } from "node:os";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { blockDefs, books, formatNumber, locateBlock } from "./index";
import { TOOLS_TABLE } from "./tools-table";
import { toolFor, toolsByLevel } from "@schule/luecken/src/content/tools";
import { checkGap, checkStep, collectGaps, solutionInput, sortMatches, stepStatus, type AnyGap } from "./check";
import { evaluateCondition } from "@schule/luecken/src/content/term";
import { generateTask } from "./blocks/registry";
import { BlockSession } from "./session";
import { createRng } from "./rng";
import type { Content, Level, MistakeDetail, Task } from "./types";
import { NEW_SAMPLE_SPECS } from "@schule/luecken/src/ui/devSamples";
import { FORMAT11_SAMPLE_SPECS, FORMAT_SAMPLE_SPECS } from "@schule/luecken/src/ui/formatSamples";
import { SHARE_SAMPLE_SPECS } from "@schule/luecken/src/ui/shareSamples";
import { CONSTR_SAMPLE_SPECS } from "@schule/luecken/src/ui/constrSamples";
import { CHANCE_SAMPLE_SPECS } from "@schule/luecken/src/ui/chanceSamples";
import { SKETCH_SAMPLE_SPECS } from "@schule/luecken/src/ui/sketchSamples";
import { FLOW_SAMPLE_SPECS } from "../ui/flowSamples";
import { runFlowSelftest } from "./flow.selftest";
import { runPhysikSpracheSelftest } from "./physiksprache.selftest";
import { runEinheitentastaturSelftest } from "./einheitentastatur.selftest";
import { runEnergieUebungenSelftest } from "./energie-uebungen.selftest";
import { runNeueUebungenSelftest } from "./energie-6-neu.selftest";
import { runEnergieR7Selftest } from "./energie-r7.selftest";
import { runEnergieR8Selftest } from "./energie-r8.selftest";
import { runEnergieR9C12Selftest } from "./energie-r9c12.selftest";
import { runGeraetNennenSelftest } from "./energie-8-nennen.selftest";
import { runSaetzeSelftest } from "./energie-9-saetze.selftest";
import { runKettenbauSelftest } from "./kettenbau.selftest";
import { runKaestenPoolSelftest, runRueckmeldungTippSelftest } from "./kaesten-pool.selftest";
import { runFormatSelftest } from "./formats.selftest";
import { runImageKeySelftest } from "./imagekey.selftest";
import { runRoundtripSelftest } from "@schule/luecken/src/roundtrip.selftest";
import { runChanceSelftest } from "@schule/luecken/src/content/chance.selftest";
import { runSiSelftest } from "@schule/luecken/src/content/si.selftest";
import { runFitSelftest } from "@schule/luecken/src/content/fit.selftest";
import { runPhysikSelftest } from "./physik.selftest";
import { runPhysikFormateSelftest } from "./physik/formate.selftest";
import { runPhysikZeichnenSelftest } from "./physik/zeichnen.selftest";
import { runPhysikSchaltungSelftest } from "./physik/schaltung.selftest";
import { runSimSelftest } from "../sim/sim.selftest";
import { PHYSIK_SAMPLE_SPECS } from "../ui/physikSamples";
import { SOLID3_SAMPLE_SPECS } from "@schule/luecken/src/ui/solid3Samples";
import { runSolid3Selftest } from "@schule/luecken/src/content/solid3.selftest";
import { createTaskChecker } from "./taskcheck";
import { exportUnitStats, importUnitStats, lintSketches, lintSummary, lintTask, unitLintSummary } from "@schule/luecken/src/content/lint.selftest";
import { runNamesSelftest } from "@schule/luecken/src/content/names.selftest";
import { blockFileIds, changeScope, describeScope } from "@schule/kern/scripts/selftest-scope";
import { EXTERNAL, FULL_RUN_FILES, HARNESS, HUBS, LIST_FILES, UNIT_FILES } from "./selftest-config";

const argv = process.argv.slice(2);
const IS_WORKER = argv.includes("--worker");
const CHANGED = argv.includes("--changed");
const only = new Set(argv.filter((arg) => !arg.startsWith("--")));
const envInt = (name: string, fallback: number) => { const v = Number(process.env[name]); return Number.isFinite(v) && process.env[name] !== undefined && process.env[name] !== "" ? v : fallback; };
const SEEDS = envInt("SELFTEST_SEEDS", 60);
const VARIANCE_FULL = process.env.SELFTEST_VARIANCE_FULL === "1";
const PROGRESS = process.env.SELFTEST_PROGRESS === "1" || process.env.SELFTEST_TIMING === "1"; // Fortschritt auf stderr
const VARIANCE_TARGET = 60; // Warnschwelle: ab so vielen verschiedenen Aufgaben ist die Varianz ausreichend
const VARIANCE_STALL = 50; // so viele Versuche hintereinander ohne neue Aufgabe → Abbruch
const errors: string[] = [];
const warnings: string[] = [];
const fail = (where: string, message: string) => { if (errors.length < 200) errors.push(`${where}: ${message}`); };

const warned = new Set<string>();
const warnOnce = (text: string) => { const key = text.replace(/ seed \d+/, ""); if (!warned.has(key)) { warned.add(key); warnings.push(text); } };
const { checkTaskCore, texts } = createTaskChecker(fail, warnOnce);

// ---------------------------------------------------------------------------
// Lösungswege und Fehler-Erklärungen: strenge Regeln für Kapitel 1–7 des Klasse-5-Katalogs.

/** Buch-ID → Kapitelnummern, deren Blöcke ausführliche Lösungswege (worked) und Fehler-Erklärungen (mistakes + why) brauchen */
const EXPLAIN_SCOPE: Record<string, string[]> = {
  "klasse-5": ["1", "2", "3", "4", "5", "6", "7"],
  "klasse-6": ["1", "2", "3", "4", "5", "6", "7"],
  "klasse-7": ["1", "2", "3", "4", "5", "6", "7"],
};
const explainBlocks = new Set<string>();
for (const book of books) {
  const chapters = EXPLAIN_SCOPE[book.id] ?? [];
  for (const chapter of book.chapters) if (chapters.includes(chapter.number)) for (const section of chapter.sections) for (const block of section.blocks) explainBlocks.add(block.id);
}
/** je Block und Regel: Anzahl Verstöße und erstes Beispiel */
const explainIssues = new Map<string, Map<string, { count: number; example: string; examples: string[] }>>();
const explainChecked = new Set<string>();
const explainIssue = (blockId: string, rule: string, where: string) => {
  const rules = explainIssues.get(blockId) ?? new Map();
  const entry = rules.get(rule) ?? { count: 0, example: where, examples: [] };
  entry.count++;
  if (entry.examples.length < 5 && !entry.examples.includes(where)) entry.examples.push(where);
  rules.set(rule, entry);
  explainIssues.set(blockId, rules);
};

/** Wie viele falsche Antwortmuster kann der Test gezielt prüfen? */
function possibleWrong(gap: AnyGap): number {
  if ("gap" in gap) {
    if (gap.gap === "select") return gap.options.length - 1;
    if (gap.gap === "number" && (gap.blank || gap.free)) return 0;
    return mistakesOf(gap).length;
  }
  // Bei Auswahlaufgaben ist jede falsche Option ein eigenes, endliches Fehlermuster.
  // Bei offenen Eingaben zählen nur die ausdrücklich modellierten typischen Fehler:
  // Zahlen, Terme und Reihenfolgen haben unendlich viele mögliche falsche Antworten.
  if (gap.t === "choice") return gap.multiple ? gap.options.length : gap.options.length - gap.answer.length;
  if (gap.t === "match") return gap.left.length * Math.max(0, gap.right.length - 1);
  return mistakesOf(gap).length;
}

/** vorhergesehene Fehler einer Lücke als (Schlüssel, why, gültig?) */
function mistakesOf(gap: AnyGap): { key: string; why?: string; problem?: string }[] {
  const out: { key: string; why?: string; problem?: string }[] = [];
  const dup = (keys: string[]) => keys.length !== new Set(keys).size;
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": {
        const list = gap.mistakes ?? [];
        for (const m of list) {
          const hitsAnswer = gap.accept ? evaluateCondition(gap.accept, m.value) : Math.abs(m.value - gap.answer) <= (gap.tolerance ?? 0) + 1e-9;
          out.push({ key: "n" + m.value, why: m.why, problem: hitsAnswer ? `Fehlerwert ${m.value} = Lösung` : undefined });
        }
        if (dup(list.map((m) => String(m.value)))) out.push({ key: "dup", problem: "Fehlerwerte doppelt" });
        break;
      }
      case "select": for (const m of gap.mistakes ?? []) out.push({ key: "s" + m.option, why: m.why, problem: m.option === gap.answer ? "Fehler-Option = Lösung" : undefined }); break;
      case "term": for (const m of gap.mistakes ?? []) out.push({ key: "t" + m.term, why: m.why }); break;
      case "bar": for (const m of gap.mistakes ?? []) out.push({ key: "b" + m.value, why: m.why, problem: Math.abs(m.value - gap.answer) < 1e-9 ? "Fehlerwert = Lösung" : undefined }); break;
      case "point": for (const m of gap.mistakes ?? []) out.push({ key: "p" + m.value, why: m.why, problem: Math.abs(m.value - gap.answer) <= gap.tolerance + 1e-9 ? "Fehlerwert in der Toleranz der Lösung" : undefined }); break;
      case "gridpoint": for (const m of gap.mistakes ?? []) {
        const hit = [gap.answer, ...(gap.accept ?? [])].some((p) => Math.hypot(p[0] - m.at[0], p[1] - m.at[1]) <= (gap.tolerance ?? 0) + 1e-9);
        out.push({ key: "g" + m.at.join("|"), why: m.why, problem: hit ? "Fehlerpunkt = Lösung" : undefined });
      } break;
      case "shade": for (const m of gap.mistakes ?? []) out.push({ key: "c" + m.count, why: m.why, problem: m.count === gap.answer ? "Fehler-Anzahl = Lösung" : undefined }); break;
      default: break;
    }
    return out;
  }
  // bei Mehrfachauswahl darf ein mistake an einer richtigen Option stehen (= „vergessen“)
  if (gap.t === "choice") for (const m of gap.mistakes ?? []) out.push({ key: "o" + m.option, why: m.why, problem: !gap.multiple && gap.answer.includes(m.option) ? "Fehler-Option ist richtig" : undefined });
  if (gap.t === "sort") for (const m of gap.mistakes ?? []) {
    const valid = m.order.length === gap.items.length && [...m.order].sort((a, b) => a - b).every((v, i) => v === i);
    out.push({ key: "r" + m.order.join(","), why: m.why, problem: !valid ? "Fehler-Reihenfolge ist keine Permutation" : sortMatches(gap, m.order) ? "Fehler-Reihenfolge ist richtig" : undefined });
  }
  if (gap.t === "match") for (const m of gap.mistakes ?? []) out.push({ key: "m" + m.left + ">" + m.right, why: m.why, problem: gap.answer[m.left] === m.right ? "Fehler-Paar ist richtig" : undefined });
  return out;
}

/** Enthält der Text die Zahl als eigenes Wort (nicht Teil einer längeren Zahl)? */
function mentionsNumber(text: string, value: number): boolean {
  const spaces = /[\u202f\u00a0\u2009]/g;
  const variants = [...new Set([formatNumber(value).replace(spaces, " "), formatNumber(value).replace(spaces, "").replace(/ /g, ""), String(value).replace(".", ",")])];
  // Formel-Schreibweise wie Klartext: Dezimalkomma {,}; Indizes („$k_{3}$“, Kreis k₃) sind keine Zahlen
  const clean = text.replace(spaces, " ").replace(/\{,\}/g, ",").replace(/_\{\d+\}/g, "_");
  return variants.some((v) => new RegExp(`(^|[^\\d,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?")}(?![\\d]|,\\d)`).test(clean));
}

/** Ein Fehlerhinweis darf die konkrete richtige Option einer Mehrfachauswahl nicht bestätigen. */
function mentionsOption(text: string, option: string): boolean {
  const words = (value: string) => value.toLocaleLowerCase("de").replace(/[^a-z0-9äöüß]+/g, " ").trim();
  const label = words(option);
  return !!label && (` ${words(text)} `).includes(` ${label} `);
}

function checkExplain(where: string, task: Task) {
  const id = task.blockId;
  explainChecked.add(id);
  let possible = 0;
  const found = new Map<string, boolean>();
  task.steps.forEach((step, index) => {
    const at = `${where} Schritt ${index + 1}`;
    const gaps = collectGaps(step);
    if (!gaps.length) return;
    const lines = step.worked ?? [];
    if (lines.length < 2) explainIssue(id, "Lösungsweg (worked) fehlt oder hat weniger als 2 Zeilen", at);
    for (const line of lines) {
      if (!line.text.trim()) explainIssue(id, "leere Zeile im Lösungsweg", at);
      if (line.show && collectGaps({ content: line.show }).length) explainIssue(id, "Lösungsweg-Darstellung (show) enthält Lücken", at);
    }
    gaps.forEach((gap, g) => {
      possible += possibleWrong(gap);
      for (const m of mistakesOf(gap)) {
        if (m.problem) explainIssue(id, m.problem, at);
        if (m.key === "dup") continue;
        if (m.why?.trim()) found.set(`${index}.${g}.${m.key}`, true);
        else explainIssue(id, "Fehler ohne why", at);
        // why darf die Lösung nicht verraten
        if (m.why && "gap" in gap && gap.gap === "number" && !gap.blank && !gap.free && !gap.accept && mentionsNumber(m.why, gap.answer)) {
          if (Math.abs(gap.answer) >= 10 || !Number.isInteger(gap.answer)) explainIssue(id, "why enthält die Lösung", at);
          else warnOnce(`${id}: why enthält evtl. die (einstellige) Lösung ${gap.answer} – ${at}`);
        }
      }
      // Bei Mehrfachauswahl gibt es eigene Fehlermuster für ausgelassene richtige Optionen.
      // Deren Erstfeedback darf weder das Optionslabel wiederholen noch die Richtigkeit bestätigen.
      if (!("gap" in gap) && gap.t === "choice" && gap.multiple) {
        for (const m of gap.mistakes ?? []) {
          if (!gap.answer.includes(m.option)) continue;
          const option = gap.options[m.option] ?? "";
          const feedback = [m.message, m.why, m.rule, m.next, ...(m.nextShow ? texts(m.nextShow) : [])].filter(Boolean).join(" ");
          const confirms = /(?:\b(?:auch|ebenfalls)\b.{0,50}\b(?:stimmt|passt|gehört|ist|sind|entsteht|verdeckt|liegt|trifft)\b|\b(?:passende|richtige|korrekte)\s+(?:möglichkeit|option|antwort|zahl|auswahl)\b.{0,50}\b(?:fehlt|ausgelassen|dazu|gehört)\b)/i.test(feedback);
          if (mentionsOption(feedback, option) || confirms) explainIssue(id, "Mehrfachauswahl-Hinweis bestätigt oder nennt eine ausgelassene richtige Option", at);
        }
      }
    });
  });
  const need = Math.min(4, possible);
  if (found.size < need) explainIssue(id, `zu wenige erwartete Fehler mit why (${found.size} statt ${need})`, where);
}

// ---------------------------------------------------------------------------
// Strukturierte Lösungswege und Fehlerkarten (Tabelle „Was ich mache | Rechnung / Bild“, Fehlerkarte in drei Teilen):
// strenge Regeln für die gesamte Inhaltsabdeckung von Klasse 5, Kapitel 1–7.

/** Buch-ID → Kapitelnummern, deren Blöcke title an jeder worked-Zeile und short/row/next an jedem Fehler brauchen */
const STRUCT_SCOPE: Record<string, string[]> = {
  "klasse-5": ["1", "2", "3", "4", "5", "6", "7"],
  "klasse-6": ["1", "2", "3", "4", "5", "6", "7"],
  "klasse-7": ["1", "2", "3", "4", "5", "6", "7"],
};
const structBlocks = new Set<string>();
for (const book of books) {
  const chapters = STRUCT_SCOPE[book.id] ?? [];
  for (const chapter of book.chapters) if (chapters.includes(chapter.number)) for (const section of chapter.sections) for (const block of section.blocks) structBlocks.add(block.id);
}
const structIssues = new Map<string, Map<string, { count: number; example: string; examples: string[] }>>();
const structChecked = new Set<string>();
const structIssue = (blockId: string, rule: string, where: string) => {
  const rules = structIssues.get(blockId) ?? new Map();
  const entry = rules.get(rule) ?? { count: 0, example: where, examples: [] };
  entry.count++;
  if (entry.examples.length < 5 && !entry.examples.includes(where)) entry.examples.push(where);
  rules.set(rule, entry);
  structIssues.set(blockId, rules);
};

/** alle vorhergesehenen Fehler einer Lücke (jede Lückenart) mit ihrem MistakeDetail */
function detailsOf(gap: AnyGap): (MistakeDetail & { remark?: boolean })[] {
  const list = (gap as { mistakes?: (MistakeDetail & { remark?: boolean })[] }).mistakes;
  return Array.isArray(list) ? list : [];
}

function checkStruct(where: string, task: Task, id = task.blockId) {
  structChecked.add(id);
  task.steps.forEach((step, index) => {
    const at = `${where} Schritt ${index + 1}`;
    const gaps = collectGaps(step);
    if (!gaps.length) return;
    const lines = step.worked ?? [];
    if (lines.length < 2) structIssue(id, "Lösungsweg (worked) fehlt oder hat weniger als 2 Zeilen", at);
    for (const line of lines) {
      if (!line.title?.trim()) structIssue(id, "worked-Zeile ohne title", at);
      if (line.show && collectGaps({ content: line.show }).length) structIssue(id, "show enthält Lücken", at);
      if (line.calc && line.calc.some((item) => !item.trim())) structIssue(id, "leere calc-Zeile", at);
    }
    for (const gap of gaps) {
      for (const m of detailsOf(gap)) {
        if (m.nextShow && collectGaps({ content: m.nextShow }).length) structIssue(id, "nextShow enthält Lücken", at);
        if (m.why?.trim() && !m.remark) {
          if (!m.short?.trim()) structIssue(id, "Fehler mit why ohne short", at);
          else if (/^\s*dein/i.test(m.short)) structIssue(id, "short beginnt mit „Dein…“ (das Präfix setzt die App)", at);
          if (m.row === undefined) structIssue(id, "Fehler mit why ohne row", at);
          else if (!Number.isInteger(m.row) || m.row < 0 || m.row >= lines.length) structIssue(id, `row ${m.row} ist keine worked-Zeile (0…${lines.length - 1})`, at);
          if (!m.next?.trim()) structIssue(id, "Fehler mit why ohne next", at);
        }
        // why, rule, next, nextShow dürfen die Lösung nicht verraten (short und worked dürfen)
        if ("gap" in gap && gap.gap === "number" && !gap.blank && !gap.free && !gap.accept) {
          const fields: [string, string | undefined][] = [["why", m.why], ["rule", m.rule], ["next", m.next], ["nextShow", m.nextShow ? texts(m.nextShow).join(" ") : undefined]];
          for (const [name, text] of fields) {
            if (!text || !mentionsNumber(text, gap.answer)) continue;
            if (Math.abs(gap.answer) >= 10 || !Number.isInteger(gap.answer)) structIssue(id, `${name} enthält die Lösung`, at);
            else warnOnce(`${id}: ${name} enthält evtl. die (einstellige) Lösung ${gap.answer} – ${at}`);
          }
        }
      }
    }
  });
}

function checkTask(where: string, task: Task) {
  if (explainBlocks.has(task.blockId)) checkExplain(where, task);
  if (structBlocks.has(task.blockId)) checkStruct(where, task);
  checkTaskCore(where, task);
}

// ---------------------------------------------------------------------------
// Physik-Oberstufe: Wächter zu den Leitlinien 19 bis 31 (Welle 3). Jeder Befund ist ein Hinweis,
// mit Block-ID, Stufe und wörtlichem Zitat; je Block, Stufe und Regel steht eine Zeile.

const OBERSTUFE_ID = /^(kin|dyn|emech|elfeld|kond|ladtr|magf|hall|ind)-/;

interface PhysikBefund { count: number; quotes: string[] }
const physikBefunde = new Map<string, PhysikBefund>();
interface ChoiceZahl { total: number; longest: number; example: string; levels: Set<Level> }
const choiceZahlen = new Map<string, ChoiceZahl>();

function physikWarn(blockId: string, level: Level, regel: string, zitat: string) {
  const key = `${blockId}|L${level}|${regel}`;
  const eintrag = physikBefunde.get(key) ?? { count: 0, quotes: [] };
  eintrag.count++;
  const z = zitat.replace(/\s+/g, " ").trim();
  if (z && eintrag.quotes.length < 2 && !eintrag.quotes.includes(z)) eintrag.quotes.push(z);
  physikBefunde.set(key, eintrag);
}

function physikAusgabe() {
  for (const [key, eintrag] of physikBefunde) {
    const [blockId, level, ...rest] = key.split("|");
    const regel = rest.join("|");
    const zitate = eintrag.quotes.map((q) => `„${q}“`).join(", ");
    warnings.push(`${blockId} ${level}: ${regel}${eintrag.count > 1 ? ` (${eintrag.count}×)` : ""}${zitate ? ` · ${zitate}` : ""}`);
  }
  physikBefunde.clear();
  for (const [blockId, zahl] of choiceZahlen) {
    if (zahl.total < 8) continue;
    const pct = Math.round((100 * zahl.longest) / zahl.total);
    if (pct > 40) warnings.push(`${blockId} L${[...zahl.levels].join(",")}: richtige Option in ${pct} % der Auswahlfragen die längste (${zahl.longest}/${zahl.total}) · „${zahl.example}“`);
  }
  choiceZahlen.clear();
}

/** Klammerinhalt ab s[i] === "{" (verschachtelt) */
function physikGruppe(s: string, i: number): [string, number] | null {
  if (s[i] !== "{") return null;
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}") { depth--; if (depth === 0) return [s.slice(i + 1, j), j + 1]; }
  }
  return null;
}

/** LaTeX so weit vereinfachen, dass Zahlen und Einheiten als Text lesbar sind (nur für die Wächter) */
function physikPlain(s: string): string {
  let t = s;
  for (let guard = 0; guard < 50; guard++) {
    const m = /\\(?:mathsf|mathrm|text|mathbf|mathit)\s*\{/.exec(t);
    if (!m) break;
    const g = physikGruppe(t, t.indexOf("{", m.index + m[0].length - 1));
    if (!g) break;
    t = t.slice(0, m.index) + g[0] + t.slice(g[1]);
  }
  for (let guard = 0; guard < 50; guard++) {
    const idx = t.lastIndexOf("\\frac");
    if (idx < 0) break;
    const g1 = physikGruppe(t, t.indexOf("{", idx + 5));
    const g2 = g1 ? physikGruppe(t, t.indexOf("{", g1[1])) : null;
    if (!g1 || !g2) break;
    t = t.slice(0, idx) + g1[0] + "/" + g2[0] + t.slice(g2[1]);
  }
  t = t.replace(/\\[a-zA-Z]+/g, " ").replace(/\\[,;:!]/g, " ").replace(/\{,\}/g, ",");
  t = t.replace(/\$\$?/g, " ").replace(/[{}]/g, " ");
  t = t.replace(/\^\{2\}/g, "^2").replace(/\^\{3\}/g, "^3").replace(/²/g, "^2").replace(/³/g, "^3");
  return t.replace(/·/g, "*").replace(/−/g, "-").replace(/\s+/g, " ").trim();
}

/** sichtbare Texte eines Inhalts-Knotens (ohne Lösungen) */
function physikTexte(node: Content): { text: string; art: string }[] {
  const out: { text: string; art: string }[] = [];
  if (node.t === "text") {
    for (const part of node.parts) if (typeof part === "string") out.push({ text: part, art: "Text" });
  } else if (node.t === "table") {
    for (const row of node.head ?? []) for (const cell of row) if (typeof cell === "string") out.push({ text: cell, art: "Tabelle" });
    for (const row of node.rows) for (const cell of row) for (const part of cell) if (typeof part === "string") out.push({ text: part, art: "Tabelle" });
  } else if (node.t === "math") {
    out.push({ text: node.tex, art: "Formel" });
  } else if (node.t === "choice") {
    for (const option of node.options) out.push({ text: option, art: "Option" });
  } else if (node.t === "groesse" && node.draw.label) {
    out.push({ text: node.draw.label, art: "Feld" });
  }
  return out;
}

/** einzelne Bezeichner (Buchstaben, auch Griechisch) aus einem Text oder Term */
function physikBezeichner(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/[A-Za-zÄÖÜäöüα-ωΑ-Ω]+(?:_[A-Za-z0-9]+)?/g)) if (m[0].length === 1) out.add(m[0]);
  return out;
}

/** Steht der Wert mit seiner Einheit als eigene Angabe im Text? Liefert das gefundene Stück. */
function physikZahlImText(text: string, value: number, unit: string): string | null {
  const spaces = /[   ]/g;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const formatiert = formatNumber(value).replace(spaces, " ");
  const patterns = new Set<string>([
    esc(formatiert).replace(/ /g, "\\s*"),
    esc(formatiert.replace(/ /g, "")),
    esc(String(value).replace(".", ",")),
  ]);
  const u = esc(physikPlain(unit).replace(/\s+/g, ""));
  for (const n of patterns) {
    const m = new RegExp(`(^|[^\\d,−-])${n}\\s*${u}(?![A-Za-z0-9^/*])`).exec(text);
    if (m) return m[0].trim();
  }
  return null;
}

function physikOberstufe(task: Task) {
  const id = task.blockId;
  if (!OBERSTUFE_ID.test(id)) return;
  const level = task.level;

  const alleTexte: { text: string; art: string }[] = [];
  for (const node of task.intro ?? []) alleTexte.push(...physikTexte(node));
  for (const step of task.steps) {
    alleTexte.push({ text: step.instruction, art: "Anweisung" });
    if (step.hint) alleTexte.push({ text: step.hint, art: "Tipp" });
    if (step.explanation) alleTexte.push({ text: step.explanation, art: "Erklärung" });
    for (const node of step.content) alleTexte.push(...physikTexte(node));
  }

  // 1. Auswahlschritt ohne Grund (Leitlinie 23). Fachsprache-Auswahl (Fehlwörter im Satz) und Mehrfachwahl
  // zählen nicht: dort sind die übrigen Optionen keine falschen Einzelantworten.
  for (const step of task.steps) {
    if (/In diesem Satz stimmt|Tippe (das Wort|alle)(\s+\S+)*?\s+an\b/.test(step.instruction)) continue;
    for (const node of step.content) {
      if (node.t !== "choice" || node.free || node.multiple || node.answer.length > 1) continue;
      const mitGrund = new Set((node.mistakes ?? []).map((m) => m.option));
      const egal = new Set(node.egal ?? []);
      for (let i = 0; i < node.options.length; i++) {
        if (node.answer.includes(i) || egal.has(i) || mitGrund.has(i)) continue;
        physikWarn(id, level, "Auswahloption ohne Grund", node.options[i] ?? "");
      }
    }
  }

  // 2. Richtige Option die längste (Leitlinie 24): über alle Stufen und Seeds je Block zählen.
  for (const step of task.steps) for (const node of step.content) {
    if (node.t !== "choice" || node.free || node.answer.length !== 1) continue;
    const zahl = choiceZahlen.get(id) ?? { total: 0, longest: 0, example: "", levels: new Set<Level>() };
    zahl.total++;
    zahl.levels.add(level);
    const richtig = node.answer[0]!;
    const laengen = node.options.map((o) => o.length);
    if (laengen[richtig] === Math.max(...laengen)) { zahl.longest++; zahl.example = node.options[richtig] ?? ""; }
    choiceZahlen.set(id, zahl);
  }

  // 3. `{,}` außerhalb von $…$
  for (const { text, art } of alleTexte) {
    if (art === "Formel") continue;
    if (/\{,\}/.test(text.split(/\$[^$]*\$/).join(" "))) physikWarn(id, level, "„{,}“ außerhalb von $…$", text);
  }

  // 4. Symbol doppelt: „v = 36 km/h = v = 10 m/s“
  const doppelt = /(^|[^A-Za-z0-9_ÄÖÜäöüα-ωΑ-Ω])([A-Za-zÄÖÜäöüα-ωΑ-Ω][A-Za-z0-9_₀-₉]*)\s*=\s*[^=\n]{0,80}?=\s*\2\s*=/g;
  for (const { text } of alleTexte) for (const m of text.matchAll(doppelt)) physikWarn(id, level, "Symbol doppelt (X = … = X =)", m[0].trim());

  // 5. Fremdbuchstaben in Fehlertermen: Buchstabe kommt in der Aufgabe nicht vor.
  const bekannt = physikBezeichner(alleTexte.map((t) => t.text).join(" "));
  for (const step of task.steps) for (const gap of collectGaps(step)) {
    if (!("gap" in gap)) continue;
    if (gap.gap !== "term" && gap.gap !== "equation" && gap.gap !== "umstellen") continue;
    for (const l of physikBezeichner(String(gap.answer))) bekannt.add(l);
    if ("vars" in gap && Array.isArray(gap.vars)) for (const v of gap.vars) for (const l of physikBezeichner(v)) bekannt.add(l);
    if ("symbols" in gap && Array.isArray(gap.symbols)) for (const s of gap.symbols) for (const l of physikBezeichner(s)) bekannt.add(l);
    for (const m of (gap.mistakes ?? []) as { term?: string }[]) {
      if (!m.term) continue;
      for (const l of physikBezeichner(m.term)) if (!bekannt.has(l)) physikWarn(id, level, "Fremdbuchstabe im Fehlerterm", `${l} in ${m.term}`);
    }
  }

  // 6. Zahlenbereiche je Szene (Leitlinie 16), erkannt am Kontext und am Feldnamen.
  const ctx = task.context ?? "";
  const istKind = /\bKind(ern|es|ersitz)?\b/i.test(ctx);
  const istAuto = /\bAuto/.test(ctx);
  const istZug = /\b(Güterzug|Reisezug|Zug|ICE)\b/.test(ctx);
  const istRiesenrad = /Riesenrad/i.test(ctx);
  for (const step of task.steps) for (const gap of collectGaps(step)) {
    if (!("gap" in gap) || gap.gap !== "groesse") continue;
    const label = physikPlain(gap.label ?? "");
    const istMasse = /^\s*m\s*=|masse/i.test(label);
    const istA = /^\s*a\s*=/.test(label);
    const istT = /^\s*T\s*=/.test(label);
    const istR = /^\s*r\s*=/.test(label);
    const zitat = `${label} ${formatNumber(gap.answer)} ${gap.unit}`.trim();
    if (istKind && istMasse && gap.unit === "kg" && (gap.answer < 20 || gap.answer > 60)) physikWarn(id, level, "Kind: Masse außerhalb 20 bis 60 kg", zitat);
    if (istAuto && istMasse && gap.unit === "kg" && (gap.answer < 800 || gap.answer > 2000)) physikWarn(id, level, "Auto: Masse außerhalb 800 bis 2000 kg", zitat);
    if (istZug && istA && gap.unit === "m/s²" && gap.answer > 1.5) physikWarn(id, level, "Zug: Beschleunigung über 1,5 m/s²", zitat);
    if (istRiesenrad && istT && gap.unit === "s" && (gap.answer < 60 || gap.answer > 900)) physikWarn(id, level, "Riesenrad: Umlaufzeit außerhalb 60 bis 900 s", zitat);
    if (istRiesenrad && istR && gap.unit === "m" && (gap.answer < 5 || gap.answer > 40)) physikWarn(id, level, "Riesenrad: Radius außerhalb 5 bis 40 m", zitat);
  }

  // 7. Lückenwert steht wörtlich im Text (Leitlinie 2): Text über dem Schritt, ohne Erklärung und Tipp.
  const ueber: string[] = [];
  for (const node of task.intro ?? []) for (const t of physikTexte(node)) if (t.art !== "Option" && t.art !== "Feld") ueber.push(physikPlain(t.text));
  for (const step of task.steps) {
    for (const node of step.content) for (const t of physikTexte(node)) if (t.art !== "Option" && t.art !== "Feld") ueber.push(physikPlain(t.text));
    const sichtbar = ueber.join(" \n ");
    for (const gap of collectGaps(step)) {
      if (!("gap" in gap) || gap.gap !== "groesse") continue;
      const treffer = physikZahlImText(sichtbar, gap.answer, gap.unit);
      if (treffer) physikWarn(id, level, "Lückenwert steht schon im Text (Abtippen)", `${physikPlain(gap.label ?? "")} ${formatNumber(gap.answer)} ${gap.unit}; im Text: ${treffer}`);
    }
  }

  // 8. Schrittzahl: Rechenübung 2/3/4, Messreihe 5/6 (Leitlinie 1).
  const gaps = task.steps.flatMap((step) => collectGaps(step));
  const art = (g: AnyGap) => ("gap" in g ? (g as { gap?: string }).gap : undefined);
  const hatGroesse = gaps.some((g) => art(g) === "groesse");
  const hatFormel = gaps.some((g) => ["term", "equation", "umstellen"].includes(art(g) ?? ""));
  const max = /messreihe/i.test(id) ? (level === 3 ? 6 : 5) : hatGroesse && hatFormel ? (level === 1 ? 2 : level === 2 ? 3 : 4) : 0;
  if (max && task.steps.length > max) physikWarn(id, level, `Schrittzahl über ${max}`, `${task.steps.length} Schritte; erste Anweisung: ${task.steps[0]?.instruction ?? ""}`);

  // 9. Gedankenstrich
  for (const { text } of alleTexte) if (/[—–]/.test(text)) physikWarn(id, level, "Gedankenstrich", text);
}

// Stil-/Plausibilitätsregeln (lint.selftest.ts): je Block und Regel nur ein Hinweis
const linted = new Set<string>();
/** Figuren-Hinweise (figureLint): alle Vorkommen und betroffene Übungen – für „Figuren-Hinweise: n“ in der Zusammenfassung */
let figureHints = 0;
const figureBlocks = new Set<string>();
const lintWarn = (blockId: string, message: string) => { if (message.startsWith("Figur:")) { figureHints++; figureBlocks.add(blockId); } lintWarnOnce(blockId, message); };
const lintWarnOnce = (blockId: string, message: string) => { const key = blockId + "|" + message.split(" (")[0]; if (!linted.has(key)) { linted.add(key); warnings.push(`${blockId}: ${message}`); } };

// Hilfsmittel-Tabelle (tools-table.ts): jede Block-ID und jede Stufe muss es geben; Werte nur none/wtr/cas
{
  for (const [id, entry] of Object.entries(TOOLS_TABLE)) {
    const def = blockDefs.find((item) => item.id === id);
    if (!def) { fail("tools-table", `${id}: Block-ID gibt es nicht`); continue; }
    const levels = typeof entry === "string" ? [] : Object.keys(entry).map(Number);
    for (const level of levels) if (!def.levels.includes(level as Level)) fail("tools-table", `${id}: Stufe ${level} gibt es nicht`);
    if (typeof entry !== "string" && Object.values(entry).some((tool) => tool !== "wtr" && tool !== "cas")) fail("tools-table", `${id}: nur wtr/cas eintragen (ohne = weglassen)`);
    if (new Set(Object.values(toolsByLevel(id, def.levels))).size === 1 && toolFor(id, def.levels[0]) === "none") fail("tools-table", `${id}: Eintrag ohne Wirkung`);
  }
}

// ---------------------------------------------------------------------------
// Je Block: Prüfung (SEEDS Seeds je Stufe), Varianz, Übungsrunden, Namenssperre. Läuft im Kindprozess (oder inline).

interface BlockResult { id: string; row: string; errors: string[]; warnings: string[]; ms: { check: number; variance: number; session: number; names: number } }
const now = () => Number(process.hrtime.bigint() / 1000n) / 1000; // ms

function runBlock(def: (typeof blockDefs)[number]): BlockResult {
  errors.length = 0;
  warnings.length = 0;
  physikBefunde.clear();
  choiceZahlen.clear();
  const ms = { check: 0, variance: 0, session: 0, names: 0 };
  let t0 = now();
  const lap = (part: keyof typeof ms) => { const t = now(); ms[part] += t - t0; t0 = t; };
  const info = locateBlock(def.id);
  if (!info) fail(def.id, "Block-ID steht nicht im Katalog (src/content/catalog.ts)");
  if (!def.levels.length || def.levels.some((level, index) => index > 0 && level !== def.levels[index - 1] + 1)) fail(def.id, "levels nicht lückenlos aufsteigend");
  const variety: string[] = [];
  const contexts: number[] = [];
  for (const level of def.levels) {
    t0 = now();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const where = `${def.id} L${level} seed ${seed}`;
      try {
        const task = generateTask(def, level, createRng(seed * 7919 + level));
        if (task.level !== level) fail(where, "falsche Stufe");
        checkTask(where, task);
        physikOberstufe(task);
        lintTask(def.id, where, task, lintWarn, fail);
      } catch (error) {
        fail(where, "Exception: " + (error as Error).message);
      }
    }
    lap("check");
    // Varianz: bis zu 200 Aufgaben mit wachsendem avoid-Set; Abbruch bei 60 verschiedenen oder 50 Versuchen ohne Neues
    const rng = createRng(level * 31);
    const avoid = new Set<string>();
    const ctx = new Set<string>();
    let stall = 0;
    for (let i = 0; i < 200; i++) {
      try {
        const task = generateTask(def, level, rng, avoid);
        const before = avoid.size;
        avoid.add(task.key);
        if (task.context) ctx.add(task.context);
        stall = avoid.size > before ? 0 : stall + 1;
      } catch (error) {
        // ein Generatorfehler soll nicht den ganzen Selbsttest abbrechen
        fail(`${def.id} L${level} Varianz #${i}`, "Exception: " + (error as Error).message);
        break;
      }
      if (!VARIANCE_FULL && (avoid.size >= VARIANCE_TARGET || stall >= VARIANCE_STALL)) break;
    }
    lap("variance");
    variety.push(!VARIANCE_FULL && avoid.size >= VARIANCE_TARGET ? `≥${VARIANCE_TARGET}` : String(avoid.size));
    contexts.push(ctx.size);
    if (avoid.size < 20) fail(`${def.id} L${level}`, `nur ${avoid.size} verschiedene Aufgaben`);
    else if (avoid.size < 60) warnings.push(`${def.id} L${level}: nur ${avoid.size} verschiedene Aufgaben`);
  }
  physikAusgabe();
  // Vorschläge: Wer scheitert, bekommt „leichter?“ angeboten; wer zustimmt, landet unten. Wer alles löst, bekommt „schwerer?“.
  // Die Stufe ändert sich nur durch Zustimmung (setLevel), nie von selbst.
  t0 = now();
  try {
  const failing = new BlockSession({ block: def, startLevel: def.levels[def.levels.length - 1] as Level, count: 8 });
  while (!failing.finished) {
    const before = failing.currentState.level;
    failing.next();
    const suggestion = failing.record("failed");
    if (failing.currentState.level !== before) fail(def.id, "Stufe hat sich ohne Zustimmung geändert");
    if (suggestion) failing.setLevel(suggestion.level);
  }
  if (failing.currentState.level !== def.levels[0]) fail(def.id, "„leichter?“ wird nicht bis zur untersten Stufe angeboten");
  const strong = new BlockSession({ block: def, startLevel: def.levels[0], count: 8 });
  while (!strong.finished) {
    strong.next();
    const suggestion = strong.record("first");
    if (suggestion?.direction === "easier") fail(def.id, "„leichter?“ trotz Erfolg");
    if (suggestion) strong.setLevel(suggestion.level);
  }
  if (strong.currentState.level !== def.levels[def.levels.length - 1]) fail(def.id, "„schwerer?“ wird nicht bis zur obersten Stufe angeboten");
  } catch (error) {
    fail(def.id, "Exception in der Übungsrunde: " + (error as Error).message);
  }
  lap("session");
  // Namenssperre: Ersetzen fiktiver Namen lässt Prüfung und Fingerabdruck unverändert (names.selftest.ts)
  runNamesSelftest([def], fail, checkTask);
  lap("names");
  const row = `${def.id.padEnd(34)} ${def.levels.join(",").padEnd(6)} Varianten ${variety.map((v) => v.padStart(3)).join(" ")}   Kontexte ${contexts.map((v) => String(v).padStart(2)).join(" ")}`;
  return { id: def.id, row, errors: [...errors], warnings: [...warnings], ms };
}

/** Zustand, der sich über alle Blöcke eines Prozesses ansammelt (für den Abschlussbericht) */
type IssueMap = Map<string, Map<string, { count: number; example: string; examples: string[] }>>;
const dumpIssues = (map: IssueMap) => [...map.entries()].map(([id, rules]) => [id, [...rules.entries()]] as const);
const loadIssues = (target: IssueMap, data: ReturnType<typeof dumpIssues>) => { for (const [id, rules] of data) target.set(id, new Map(rules)); };
function finalState() {
  const lintWarnings: string[] = [];
  lintSummary((text) => lintWarnings.push(text));
  return {
    explainIssues: dumpIssues(explainIssues), structIssues: dumpIssues(structIssues),
    explainChecked: [...explainChecked], structChecked: [...structChecked],
    figureHints, figureBlocks: [...figureBlocks], lintWarnings, unitStats: exportUnitStats(),
  };
}
type FinalState = ReturnType<typeof finalState>;

// ---------------------------------------------------------------------------
// Kindprozess: nimmt Block-IDs entgegen, liefert je Block das Ergebnis, am Ende den gesammelten Zustand.

if (IS_WORKER) {
  const send = process.send!.bind(process);
  process.on("message", (msg: { id?: string; finish?: boolean }) => {
    if (msg.finish) { send({ final: finalState() }); process.exit(0); }
    const def = blockDefs.find((item) => item.id === msg.id);
    if (!def) { send({ result: { id: msg.id, row: "", errors: [`${msg.id}: Block-ID unbekannt`], warnings: [], ms: { check: 0, variance: 0, session: 0, names: 0 } } }); return; }
    send({ result: runBlock(def) });
  });
  send({ ready: true });
}


const costFile = join(resolve(dirname(process.argv[1] ?? "."), "../.."), "node_modules/.cache/selftest-costs.json");
const readCosts = (): Record<string, number> => { try { return JSON.parse(readFileSync(costFile, "utf8")); } catch { return {}; } };

async function main() {
  const unknown = [...only].filter((id) => !blockDefs.some((def) => def.id === id));
  let defs = only.size ? blockDefs.filter((def) => only.has(def.id)) : blockDefs;
  let units = new Set<string>();
  let runExternal: string[] = [];
  let partial = only.size > 0 || CHANGED;
  if (CHANGED && !only.size) {
    const appDir = resolve(dirname(process.argv[1] ?? "."), "../..");
    const scope = changeScope({
      appDir, blockFiles: await blockFileIds(appDir), allIds: blockDefs.map((d) => d.id), harness: HARNESS, units: UNIT_FILES,
      hubs: HUBS, listFiles: LIST_FILES, fullRunFiles: FULL_RUN_FILES, extraRoots: ["packages/kern/scripts/"],
    });
    const ids = scope.blocks;
    if (!("all" in ids)) defs = blockDefs.filter((def) => ids.has(def.id));
    console.log(describeScope(scope, { item: "Übungen", items: defs.map((d) => d.id) }).join("\n"));
    if ("all" in ids) { partial = false; runExternal = Object.keys(EXTERNAL); }
    else {
      units = scope.units;
      runExternal = Object.keys(EXTERNAL).filter((name) => units.has(name));
      if (!defs.length && !units.size) { console.log("\n✓ Nichts zu prüfen."); return; }
    }
  }
  if (unknown.length || (defs.length === 0 && only.size > 0)) {
    console.log(`✗ Keine bzw. unbekannte Block-IDs: ${unknown.join(", ") || "(keine Blöcke ausgewählt)"}`);
    process.exit(1);
  }
  const started = now();
  const toolErrors = [...errors]; // Hilfsmittel-Tabelle (beim Laden des Moduls geprüft)

  // Beispiele und Eigenprüfungen laufen im Hauptprozess, während die Kindprozesse die Blöcke prüfen
  const results = new Map<string, BlockResult>();
  const finals: FinalState[] = [];
  const costs = readCosts();
  const known = Object.values(costs);
  const mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1000;
  const order = [...defs].sort((a, b) => (costs[b.id] ?? mean * 1.5) - (costs[a.id] ?? mean * 1.5));
  const workerCount = Math.min(envInt("SELFTEST_WORKERS", Math.max(1, cpus().length - 1)), defs.length);

  const pool = workerCount > 0 && defs.length > 1 ? new Promise<void>((done) => {
    const queue = [...order];
    let alive = workerCount;
    for (let w = 0; w < workerCount; w++) {
      const child = fork(process.argv[1], ["--worker"], { execArgv: ["--import", "tsx"], stdio: ["ignore", "inherit", "inherit", "ipc"] });
      const next = () => { const def = queue.shift(); child.send(def ? { id: def.id } : { finish: true }); };
      child.on("message", (msg: { ready?: boolean; result?: BlockResult; final?: FinalState }) => {
        if (msg.result) {
          results.set(msg.result.id, msg.result);
          if (PROGRESS) { const r = msg.result; console.error(`[${results.size}/${defs.length}] ${((now() - started) / 1000).toFixed(0)} s  ${r.id}  ${((r.ms.check + r.ms.variance + r.ms.session + r.ms.names) / 1000).toFixed(1)} s`); }
        }
        if (msg.final) { finals.push(msg.final); return; }
        next();
      });
      child.on("exit", (code) => {
        if (code && code !== 0) { fail("Selbsttest", `Kindprozess beendet mit Code ${code}`); queue.length = 0; }
        if (--alive === 0) done();
      });
    }
  }) : (() => {
    for (const def of order) results.set(def.id, runBlock(def));
    finals.push(finalState());
    return Promise.resolve();
  })();

  // --- Hauptprozess-Anteil: Eigenprüfungen und Beispiele
  errors.length = 0; warnings.length = 0;
  const mainStart = now();
// Eigenprüfungen der Prüflogik (gemischte Zahlen mit Vorzeichen, Geldbeträge, Auswahl-Hinweise)
{
  const n = (text: string) => ({ kind: "number" as const, text });
  const mixedStep = { content: [{ t: "text" as const, parts: [{ frac: { whole: { gap: "number" as const, answer: -1, signed: true, optional: true }, num: { gap: "number" as const, answer: 1 }, den: { gap: "number" as const, answer: 4 } } }] }] };
  const expect = (label: string, inputs: ReturnType<typeof n>[], want: string) => {
    const got = stepStatus(checkStep(mixedStep, inputs));
    if (got !== want) fail("Eigenprüfung", `${label}: ${got} statt ${want}`);
  };
  expect("−1 1/4", [n("-1"), n("1"), n("4")], "ok");
  expect("−5/4 (Minus im Zähler, Ganzes leer)", [n(""), n("-5"), n("4")], "ok");
  expect("−1 3/4 ist falsch", [n("-1"), n("3"), n("4")], "error");
  expect("−3/4 ist falsch", [n(""), n("-3"), n("4")], "error");
  // ganzzahliges Ergebnis im Bruchfeld mit optionalem Ganzen: nur das Ganze ist richtig, 16/4 gibt eine Anmerkung
  const intStep = { content: [{ t: "text" as const, parts: [{ frac: { whole: { gap: "number" as const, answer: 4, optional: true }, num: { gap: "number" as const, answer: 0 }, den: { gap: "number" as const, answer: 4 }, reduce: "remark" as const } }] }] };
  const expectInt = (label: string, inputs: ReturnType<typeof n>[], want: string) => {
    const got = stepStatus(checkStep(intStep, inputs));
    if (got !== want) fail("Eigenprüfung", `${label}: ${got} statt ${want}`);
  };
  expectInt("Ganzes 4, Bruch leer", [n("4"), n(""), n("")], "ok");
  expectInt("16/4, Ganzes leer", [n(""), n("16"), n("4")], "remark");
  expectInt("Ganzes 3, Bruch leer", [n("3"), n(""), n("")], "error");
  expectInt("alles leer", [n(""), n(""), n("")], "incomplete");
  const intSolution = collectGaps(intStep).map(solutionInput).map((input) => (input.kind === "number" ? input.text : "?")).join("|");
  if (intSolution !== "4||") fail("Eigenprüfung", `Lösung ganze Zahl im Bruchfeld: ${intSolution} statt 4||`);
  if (stepStatus(checkStep(intStep, collectGaps(intStep).map(solutionInput))) !== "ok") fail("Eigenprüfung", "Lösung ganze Zahl im Bruchfeld nicht richtig");
  const money = { gap: "number" as const, answer: 1.5, money: true };
  if (solutionInput(money).kind !== "number" || (solutionInput(money) as { text: string }).text !== "1,50") fail("Eigenprüfung", "Geldbetrag: Lösung nicht als 1,50");
  if (checkGap(money, n("1,5")).status !== "ok" || checkGap(money, n("1,50")).status !== "ok") fail("Eigenprüfung", "Geldbetrag mit/ohne Endnull nicht richtig");
  const sortGap = { t: "sort" as const, items: ["a", "b", "c", "d"], answer: [3, 1, 2, 0], direction: "", groups: [[1, 2]] };
  if (!sortMatches(sortGap, [3, 2, 1, 0]) || !sortMatches(sortGap, [3, 1, 2, 0]) || sortMatches(sortGap, [1, 3, 2, 0])) fail("Eigenprüfung", "sort.groups falsch ausgewertet");
  const select = { gap: "select" as const, options: ["<", "=", ">"], answer: 0, mistakes: [{ option: 2, message: "Andersherum." }] };
  const verdict = checkGap(select, { kind: "select", index: 2 });
  if (verdict.status !== "error" || !("message" in verdict) || verdict.message !== "Andersherum.") fail("Eigenprüfung", "SelectGap-Fehlerhinweis fehlt");
  // Dreisatz mit freier Kette (table.chain): 12 € ↔ 15 Hefte, Ziel 16,80 € → 21 Hefte; Musterweg über 2,40 €
  {
    const sel = (op: ":" | "·") => ({ gap: "select" as const, options: [":", "·"], answer: op === ":" ? 0 : 1 });
    const ng = (answer: number) => ({ gap: "number" as const, answer, decimal: true });
    const table = {
      t: "table" as const, head: [[""], ["Preis (€)"], ["Hefte"]],
      rows: [[[""], ["12"], ["15"]], [["↓ ", sel(":"), " ", ng(5)], [ng(2.4)], [ng(3)]], [["↓ ", sel("·"), " ", ng(7)], ["16,80"], [ng(21)]]],
      chain: { x: [12, 2.4, 16.8], y: [15, 3, 21], ops: [{ op: ":" as const, n: 5 }, { op: "·" as const, n: 7 }], free: [1] },
    };
    const chainStep = { content: [table] };
    const gapsC = collectGaps(chainStep);
    const run = (vals: (string | null)[]) => checkStep(chainStep, gapsC.map((gap, i) => ("gap" in gap && gap.gap === "select" ? { kind: "select" as const, index: vals[i] === null ? null : gap.options.indexOf(vals[i]!) } : { kind: "number" as const, text: vals[i] ?? "" })));
    const want = (label: string, vals: (string | null)[], status: string, codes: (string | undefined)[] = []) => {
      const v = run(vals);
      const got = stepStatus(v);
      if (got !== status) fail("Eigenprüfung", `Dreisatz-Kette ${label}: ${got} statt ${status}`);
      codes.forEach((code, i) => { const c = (v[i] as { code?: string }).code; if (code !== undefined && c !== code) fail("Eigenprüfung", `Dreisatz-Kette ${label}: Feld ${i} Code ${c} statt ${code}`); });
    };
    if (stepStatus(checkStep(chainStep, gapsC.map(solutionInput))) !== "ok") fail("Eigenprüfung", "Dreisatz-Kette: Musterlösung nicht richtig");
    want("über 1", [":", "12", "1", "1,25", "·", "16,8", "21"], "ok");
    want("über 0,60", [":", "20", "0,6", "0,75", "·", "28", "21"], "ok");
    want("direkt", [null, null, null, null, "·", "1,4", "21"], "ok");
    want("Ziel verfehlt", [":", "5", "2,4", "3", "·", "6", "18"], "error", [undefined, undefined, undefined, undefined, "dreisatz.ziel", "dreisatz.ziel", "dreisatz.folge"]);
    want("Rechenfehler mit Folgefehler", [":", "5", "2,4", "4", "·", "7", "28"], "error", [undefined, undefined, undefined, undefined, undefined, undefined, "dreisatz.folge"]);
    want("Zwischenzeile halb", [":", "5", null, null, "·", "1,4", "21"], "error", ["dreisatz.zwischenzeile", "dreisatz.zwischenzeile"]);
    want("nicht glatt", [":", "7", "1,71", "2,14", "·", "9,8", "21"], "error", ["dreisatz.unglatt"]);
    want("rechts andersherum", [":", "12", "1", "180", "·", "16,8", "21"], "error", [undefined, undefined, undefined, "dreisatz.richtung"]);
    want("leer", [null, null, null, null, null, null, null], "incomplete");
  }
}

// Handgebaute Beispiele aller Inhaltstypen (#/dev): Musterlösung richtig, Formate gültig
const unit = (name: keyof typeof UNIT_FILES) => !partial || units.has(name);
if (unit("beispiele")) {
  for (const spec of NEW_SAMPLE_SPECS) {
    const sample: Task = { blockId: "vorschau", level: 1, key: "", steps: spec.steps, intro: spec.intro };
    checkTask(`Beispiel „${spec.name}“`, sample);
    // Beispiel mit vollständigen Strukturdaten: muss die strengen Regeln erfüllen
    if (spec.struct) checkStruct(`Beispiel „${spec.name}“`, sample, `Beispiel „${spec.name}“`);
  }
  // neue Formate Klasse 8–10: Beispiele und Eingabe-/Fehlercode-Prüfungen
  for (const spec of [...FORMAT_SAMPLE_SPECS, ...FORMAT11_SAMPLE_SPECS, ...SHARE_SAMPLE_SPECS, ...CONSTR_SAMPLE_SPECS, ...CHANCE_SAMPLE_SPECS, ...SKETCH_SAMPLE_SPECS, ...SOLID3_SAMPLE_SPECS, ...PHYSIK_SAMPLE_SPECS, ...FLOW_SAMPLE_SPECS]) checkTask(`Beispiel „${spec.name}“`, { blockId: "vorschau", level: 1, key: "", steps: spec.steps, intro: spec.intro });
  // Sachskizzen der Beispiele: kein Hinweis zugelassen (Beschriftungen überdecken sich nicht, alles im Bild, Daten gültig)
  for (const spec of SKETCH_SAMPLE_SPECS) lintSketches("vorschau", { blockId: "vorschau", level: 1, key: "", steps: spec.steps, intro: spec.intro }, (_, message) => fail(`Beispiel „${spec.name}“`, message));
}
if (unit("formate")) runFormatSelftest(fail);
if (unit("bildschluessel")) runImageKeySelftest(fail);
// Rundreise Altform ⇄ Kern-Aufgabe (packages/luecken, Schritt 2A); allein: npm run test:roundtrip; weniger Zufallsstarts: ROUNDTRIP_SEEDS=3
if (unit("rundreise")) runRoundtripSelftest(fail, { seeds: Number(process.env.ROUNDTRIP_SEEDS) || 12 });
if (unit("zufall")) runChanceSelftest(fail);
if (unit("einheiten")) runSiSelftest(fail);
if (unit("einheitentastatur")) runEinheitentastaturSelftest(fail);
if (unit("ausgleich")) runFitSelftest(fail);
if (unit("physik")) runPhysikSelftest(fail);
if (unit("physikformate")) runPhysikFormateSelftest(fail);
if (unit("physikzeichnen")) runPhysikZeichnenSelftest(fail);
if (unit("physikschaltung")) runPhysikSchaltungSelftest(fail);
if (unit("simulation")) runSimSelftest(fail);
if (unit("koerper")) runSolid3Selftest(fail);
if (unit("flow")) runFlowSelftest(fail);
if (unit("physiksprache")) runPhysikSpracheSelftest(fail);
if (unit("energie-uebungen")) runEnergieUebungenSelftest(fail);
if (unit("energie-6-neu")) runNeueUebungenSelftest(fail);
if (unit("energie-r7")) runEnergieR7Selftest(fail);
if (unit("energie-r8")) runEnergieR8Selftest(fail);
if (unit("energie-r9c12")) runEnergieR9C12Selftest(fail);
if (unit("energie-nennen")) runGeraetNennenSelftest(fail);
if (unit("energie-saetze")) runSaetzeSelftest(fail);
if (unit("kettenbau")) runKettenbauSelftest(fail);
if (unit("kaesten-pool")) runKaestenPoolSelftest(fail);
if (unit("kaesten-pool")) runRueckmeldungTippSelftest(fail);

// Eigene Selbsttest-Skripte (Oberfläche, KI-Freitext, Datenschutz, Tipp-Regel): im Schnell-Modus nur bei Bedarf, sonst läuft sie test:content
for (const name of runExternal) {
  const { file, cssStub } = EXTERNAL[name];
  console.log(`\n── ${file}`);
  try {
    execFileSync(process.execPath, ["--import", "tsx", ...(cssStub ? ["--import", "../../packages/luecken/src/logic/css-stub.mjs"] : []), file], { cwd: resolve(dirname(process.argv[1] ?? "."), "../.."), stdio: "inherit" });
  } catch { fail(`Selbsttest ${file}`, "fehlgeschlagen (Ausgabe oben)"); }
}

  const mainMs = now() - mainStart;
  const mainErrors = [...errors], mainWarnings = [...warnings];

  await pool;

  // --- Ergebnisse einsammeln (in Block-Reihenfolge)
  const rows: string[] = [];
  const allErrors: string[] = [...toolErrors];
  const allWarnings: string[] = [];
  const seenWarn = new Set<string>();
  const addWarn = (text: string) => { const key = text.replace(/ seed \d+/, ""); if (!seenWarn.has(key)) { seenWarn.add(key); allWarnings.push(text); } };
  const seenErr = new Set<string>();
  const addErr = (text: string) => { if (!seenErr.has(text)) { seenErr.add(text); allErrors.push(text); } };
  const timing: BlockResult[] = [];
  for (const def of defs) {
    const r = results.get(def.id);
    if (!r) { addErr(`${def.id}: kein Ergebnis (Kindprozess abgebrochen?)`); continue; }
    rows.push(r.row);
    r.errors.forEach(addErr); r.warnings.forEach(addWarn);
    timing.push(r);
  }
  mainErrors.forEach(addErr); mainWarnings.forEach(addWarn);
  for (const f of finals) {
    loadIssues(explainIssues, f.explainIssues); loadIssues(structIssues, f.structIssues);
    f.explainChecked.forEach((id) => explainChecked.add(id)); f.structChecked.forEach((id) => structChecked.add(id));
    figureHints += f.figureHints; f.figureBlocks.forEach((id) => figureBlocks.add(id));
    f.lintWarnings.forEach(addWarn); importUnitStats(f.unitStats);
  }
  const orderIndex = new Map(blockDefs.map((def, index) => [def.id, index]));
  const byBlock = <T,>(map: Map<string, T>) => new Map([...map.entries()].sort((a, b) => (orderIndex.get(a[0]) ?? 1e9) - (orderIndex.get(b[0]) ?? 1e9)));
  const explainSorted = byBlock(explainIssues); explainIssues.clear(); explainSorted.forEach((v, k) => explainIssues.set(k, v));
  const structSorted = byBlock(structIssues); structIssues.clear(); structSorted.forEach((v, k) => structIssues.set(k, v));
  errors.length = 0; warnings.length = 0;
  errors.push(...allErrors); warnings.push(...allWarnings);

  // Kosten-Cache (nur vollständige Messwerte; bei Teilläufen werden die gemessenen Blöcke aktualisiert)
  try {
    const merged = { ...costs };
    for (const r of timing) merged[r.id] = Math.round(r.ms.check + r.ms.variance + r.ms.session + r.ms.names);
    mkdirSync(dirname(costFile), { recursive: true });
    writeFileSync(costFile, JSON.stringify(merged));
  } catch { /* Cache ist nur eine Optimierung */ }

  if (process.env.SELFTEST_TIMING === "1") {
    const sum = (key: keyof BlockResult["ms"]) => timing.reduce((a, r) => a + r.ms[key], 0);
    const total = sum("check") + sum("variance") + sum("session") + sum("names");
    const pct = (v: number) => `${Math.round((100 * v) / (total || 1))} %`;
    console.log(`\nZeitmessung (CPU-Zeit aller Blöcke ${(total / 1000).toFixed(0)} s; Wanduhr ${((now() - started) / 1000).toFixed(0)} s mit ${workerCount} Kindprozessen; Hauptprozess-Beispiele ${(mainMs / 1000).toFixed(1)} s)`);
    console.log(`Anteile: Prüfung ${pct(sum("check"))} · Varianz ${pct(sum("variance"))} · Übungsrunde ${pct(sum("session"))} · Namenssperre ${pct(sum("names"))}`);
    const top = [...timing].sort((a, b) => (b.ms.check + b.ms.variance + b.ms.session + b.ms.names) - (a.ms.check + a.ms.variance + a.ms.session + a.ms.names)).slice(0, 30);
    for (const r of top) console.log(`  ${r.id.padEnd(34)} ${((r.ms.check + r.ms.variance + r.ms.session + r.ms.names) / 1000).toFixed(1).padStart(6)} s  (Prüfung ${(r.ms.check / 1000).toFixed(1)} · Varianz ${(r.ms.variance / 1000).toFixed(1)} · Übung ${(r.ms.session / 1000).toFixed(1)} · Namen ${(r.ms.names / 1000).toFixed(1)})`);
    console.log("");
  }

// Strukturierte Lösungswege/Fehlerkarten: kompakt eine Zeile je Block (bei Aufruf mit Block-IDs ausführlich)
if (structIssues.size) {
  const lines = [...structIssues.entries()].map(([id, rules]) => {
    const parts = [...rules.entries()].map(([rule, entry]) => only.size
      ? `\n      ${rule}: ${entry.count}× – z. B. ${entry.examples.join("; ")}`
      : `${rule} (${entry.count}×)`);
    return `${id}: ${only.size ? parts.join("") : parts.join(" · ")}`;
  });
  if (only.size) for (const line of lines) fail("Struktur", line);
  else fail(`Struktur (Kapitel ${JSON.stringify(STRUCT_SCOPE)})`, `unvollständig in ${structIssues.size} von ${structChecked.size} Blöcken:\n    ` + lines.join("\n    "));
}

// Lösungswege/Fehler-Erklärungen: kompakt je Block (bei Aufruf mit Block-IDs ausführlicher)
if (explainIssues.size) {
  const lines = [...explainIssues.entries()].map(([id, rules]) => {
    const parts = [...rules.entries()].map(([rule, entry]) => only.size
      ? `\n      ${rule}: ${entry.count}× – z. B. ${entry.examples.join("; ")}`
      : `${rule} (${entry.count}×, z. B. ${entry.example})`);
    return `${id}: ${only.size ? "" : parts.join(" · ")}${only.size ? parts.join("") : ""}`;
  });
  if (only.size) for (const line of lines) fail("Erklärungen", line);
  else fail(`Erklärungen (Kapitel ${JSON.stringify(EXPLAIN_SCOPE)})`, `unvollständig in ${explainIssues.size} von ${explainChecked.size} Blöcken:\n    ` + lines.join("\n    "));
}

console.log(`${defs.length} Blöcke geprüft (${SEEDS} Seeds je Stufe)${partial && !units.has("beispiele") ? "" : ` + ${NEW_SAMPLE_SPECS.length + FORMAT_SAMPLE_SPECS.length + FORMAT11_SAMPLE_SPECS.length + SHARE_SAMPLE_SPECS.length + CONSTR_SAMPLE_SPECS.length + CHANCE_SAMPLE_SPECS.length + SKETCH_SAMPLE_SPECS.length + SOLID3_SAMPLE_SPECS.length + PHYSIK_SAMPLE_SPECS.length + FLOW_SAMPLE_SPECS.length} Beispiele`}\n`);
console.log(rows.join("\n"));
if (warnings.length) console.log("\nHinweise:\n  " + warnings.join("\n  "));
console.log(`\nFiguren-Hinweise: ${figureHints}${figureHints ? ` (in ${figureBlocks.size} Übungen: ${[...figureBlocks].sort().join(", ")})` : ""}`);
console.log(`\nEinheiten-Hinweise (Rechenzeilen, nur Hinweis):\n  ${unitLintSummary(only.size > 0).join("\n  ")}`);
if (errors.length) {
  console.log(`\n✗ ${errors.length} Fehler:\n  ` + errors.slice(0, 60).join("\n  "));
  process.exit(1);
}
console.log("\n✓ Alle Prüfungen bestanden.");
}

if (!IS_WORKER) await main();
