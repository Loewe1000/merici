// Prüft umgestellte eingebaute Übungen (JSON-Vorlagen in src/content/workshop/builtin) gegen ihren TypeScript-Generator:
// gleiche Stufen und Hilfsmittel, gleiche Form der Aufgaben (Darstellungen und Eingabefelder je Schritt), ähnliche
// Zahlenbereiche der Antworten, genug Vielfalt, Prüfbericht der Werkstatt ohne Fehler, Lösungsprüfung wie im Selbsttest.
//   npx tsx scripts/check-builtin-templates.ts                 – alle umgestellten
//   npx tsx scripts/check-builtin-templates.ts id1 id2 …       – nur diese
//   npx tsx scripts/check-builtin-templates.ts id=pfad.json    – Entwurf (noch nicht im Ordner builtin) gegen den Generator
//   --seeds 80 (Proben je Stufe), --quiet (nur Zusammenfassung)
import fs from "node:fs";
import { getBlockDef, getBuiltinBlockDef, getGeneratorDef, getBuiltinTemplate } from "../src/content/index";
import { templateBlockDef, type WorkshopTemplate } from "@schule/luecken/src/content/workshop/template";
import { builtinTemplates } from "@schule/luecken/src/content/workshop/builtin";
import { generateTask } from "../src/content/blocks/registry";
import { createRng } from "../src/content/rng";
import { collectGaps } from "../src/content/check";
import { createTaskChecker } from "../src/content/taskcheck";
import { testTemplate } from "../src/content/workshop/validate";
import { toolsByLevel } from "@schule/luecken/src/content/tools";
import { TOOLS_TABLE } from "../src/content/tools-table";
import type { BlockDef, Content, Level, Task } from "../src/content/types";

const argv = process.argv.slice(2);
const seedsArg = argv.indexOf("--seeds");
const SEEDS = seedsArg >= 0 ? Number(argv[seedsArg + 1]) : 80;
const quiet = argv.includes("--quiet");
const ids = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--seeds");
const targets = ids.length ? ids : Object.keys(builtinTemplates).sort();

interface Finding { level: "error" | "warning"; text: string }

const nodeKind = (node: Content): string => (node as { t?: string }).t ?? "?";
const gapKind = (gap: unknown): string => {
  const g = gap as { gap?: string; t?: string };
  return g.gap ?? g.t ?? "?";
};
/** Form einer Aufgabe: Darstellungen und Eingabefelder je Schritt (ohne Zahlen und Texte) */
function shape(task: Task): string {
  const intro = (task.intro ?? []).map(nodeKind).join(",");
  const steps = task.steps.map((step) => `${step.content.map(nodeKind).join(",")}|${collectGaps(step).map(gapKind).join(",")}`);
  return `[${intro}] ${steps.join(" / ")}`;
}
/** Zahlenantworten in Reihenfolge der Felder (je Schritt) */
function numbers(task: Task): number[][] {
  return task.steps.map((step) => collectGaps(step).map((gap) => {
    const g = gap as { gap?: string; answer?: unknown };
    return g.gap === "number" && typeof g.answer === "number" ? g.answer : NaN;
  }));
}

function sample(def: BlockDef, level: Level, seeds: number): { tasks: Task[]; failed: number } {
  const tasks: Task[] = [];
  let failed = 0;
  for (let s = 0; s < seeds; s++) {
    try { tasks.push(generateTask(def, level, createRng(s * 7919 + level * 101 + 13))); } catch { failed++; }
  }
  return { tasks, failed };
}

function checkOne(target: string): Finding[] {
  const out: Finding[] = [];
  const err = (text: string) => out.push({ level: "error", text });
  const warn = (text: string) => out.push({ level: "warning", text });
  const [id, file] = target.split("=");
  let template: WorkshopTemplate | undefined, generator: BlockDef | undefined, converted: BlockDef | undefined;
  if (file) {
    // Entwurf: Vorlage aus der Datei, Generator ist (noch) die eingebaute Übung
    try { template = JSON.parse(fs.readFileSync(file, "utf8")) as WorkshopTemplate; } catch (error) { err(`Datei nicht lesbar: ${(error as Error).message}`); return out; }
    generator = getGeneratorDef(id) ?? getBuiltinBlockDef(id);
    try { converted = templateBlockDef(id, template); } catch (error) { err(`Vorlage nicht nutzbar: ${(error as Error).message}`); return out; }
  } else {
    template = getBuiltinTemplate(id);
    generator = getGeneratorDef(id);
    converted = getBlockDef(id);
  }
  if (!template || !generator || !converted) { err("keine Vorlage oder kein Generator zu dieser ID"); return out; }

  // Stufen und Hilfsmittel
  if (generator.levels.join() !== converted.levels.join()) err(`Stufen: Generator ${generator.levels.join(",")}, Vorlage ${converted.levels.join(",")}`);
  const table = TOOLS_TABLE[id];
  const before = Object.fromEntries(generator.levels.map((l) => [l, table === undefined ? "none" : typeof table === "string" ? table : table[l] ?? "none"]));
  // Hilfsmittel der Vorlage: eigene Angabe (tools) – sonst gilt die Tabelle wie beim Generator
  const own = template.tools as Record<string, string> | undefined;
  const after = own ? Object.fromEntries(converted.levels.map((l) => [l, own[String(l)] ?? "none"])) : toolsByLevel(id, converted.levels);
  for (const l of generator.levels) if ((before[l] ?? "none") !== (after[l] ?? "none")) err(`Stufe ${l}: Hilfsmittel Generator ${before[l]}, Vorlage ${after[l] ?? "none"}`);

  // Prüfbericht der Werkstatt
  const report = testTemplate(template, { id, seeds: 40 });
  for (const issue of report.issues.filter((i) => i.level === "error").slice(0, 8)) err(`Prüfbericht: ${issue.where ? issue.where + ": " : ""}${issue.message}`);
  const warnings = report.issues.filter((i) => i.level === "warning");
  if (warnings.length) warn(`Prüfbericht: ${warnings.length} Hinweis(e), z. B. ${warnings.slice(0, 3).map((i) => (i.where ? i.where + ": " : "") + i.message).join(" | ")}`);

  // Lösungsprüfung wie im Selbsttest
  const checker = createTaskChecker((where, message) => err(`Lösungsprüfung ${where}: ${message}`), () => undefined);

  for (const level of converted.levels) {
    const gen = sample(generator, level, SEEDS);
    const tpl = sample(converted, level, SEEDS);
    if (tpl.failed) err(`Stufe ${level}: ${tpl.failed} von ${SEEDS} Proben ließen sich nicht erzeugen`);
    for (const [i, task] of tpl.tasks.slice(0, 20).entries()) checker.checkTaskCore(`${id} Stufe ${level} Probe ${i + 1}`, task);

    // Form
    const genShapes = new Map<string, number>(), tplShapes = new Map<string, number>();
    for (const t of gen.tasks) genShapes.set(shape(t), (genShapes.get(shape(t)) ?? 0) + 1);
    for (const t of tpl.tasks) tplShapes.set(shape(t), (tplShapes.get(shape(t)) ?? 0) + 1);
    for (const [s, n] of tplShapes) if (!genShapes.has(s)) err(`Stufe ${level}: Form, die der Generator nie erzeugt (${n}×): ${s.slice(0, 220)}`);
    for (const [s, n] of genShapes) if (!tplShapes.has(s) && n / gen.tasks.length >= 0.05) warn(`Stufe ${level}: Form des Generators fehlt in der Vorlage (${Math.round((100 * n) / gen.tasks.length)} %): ${s.slice(0, 220)}`);

    // Zahlenbereiche je Feld (nur bei gleicher Form vergleichbar: häufigste gemeinsame Form)
    const common = [...tplShapes.keys()].filter((s) => genShapes.has(s)).sort((a, b) => (genShapes.get(b) ?? 0) - (genShapes.get(a) ?? 0))[0];
    if (common) {
      const pick = (tasks: Task[]) => tasks.filter((t) => shape(t) === common).map(numbers);
      const a = pick(gen.tasks), b = pick(tpl.tasks);
      if (a.length >= 5 && b.length >= 5) {
        a[0].forEach((gaps, step) => gaps.forEach((_, gi) => {
          const va = a.map((x) => x[step]?.[gi]).filter(Number.isFinite), vb = b.map((x) => x[step]?.[gi]).filter(Number.isFinite);
          if (va.length < 5 || vb.length < 5) return;
          const [amin, amax, bmin, bmax] = [Math.min(...va), Math.max(...va), Math.min(...vb), Math.max(...vb)];
          const span = Math.max(amax - amin, Math.abs(amax), 1e-9);
          if (bmin < amin - 0.25 * span || bmax > amax + 0.25 * span) warn(`Stufe ${level}, Schritt ${step + 1}, Feld ${gi + 1}: Antworten ${bmin}…${bmax}, Generator ${amin}…${amax}`);
          const intA = va.every(Number.isInteger), intB = vb.every(Number.isInteger);
          if (intA !== intB) warn(`Stufe ${level}, Schritt ${step + 1}, Feld ${gi + 1}: ${intA ? "Generator nur ganze Zahlen, Vorlage auch Kommazahlen" : "Generator auch Kommazahlen, Vorlage nur ganze Zahlen"}`);
        }));
      }
    }

    // Vielfalt
    const distinct = (tasks: Task[]) => new Set(tasks.map((t) => t.key)).size;
    const dg = distinct(gen.tasks), dt = distinct(tpl.tasks);
    if (dt < Math.min(dg, 20) * 0.5) warn(`Stufe ${level}: wenig Vielfalt – Vorlage ${dt}, Generator ${dg} verschiedene Aufgaben in ${SEEDS} Proben`);
  }
  return out;
}

let bad = 0;
for (const id of targets) {
  const findings = checkOne(id);
  const errors = findings.filter((f) => f.level === "error");
  if (errors.length) bad++;
  console.log(`${errors.length ? "✗" : "✓"} ${id}: ${errors.length} Fehler, ${findings.length - errors.length} Hinweise`);
  if (!quiet) for (const f of findings) console.log(`   ${f.level === "error" ? "Fehler " : "Hinweis"} ${f.text}`);
}
console.log(`\n${targets.length - bad} von ${targets.length} ohne Fehler`);
process.exit(bad ? 1 : 0);
