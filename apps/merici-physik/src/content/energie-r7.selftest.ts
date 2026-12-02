// Selbsttest zu den Regeln aus Kritikrunde 7 (Inhalt), von selftest.ts aufgerufen. Allgemeine Regeln, über viele Zufallsstarts geprüft:
//  1. (Ausschluss-Rückmeldung von wer-bin-ich: seit Runde 8 Denkanstöße je Karte, geprüft in energie-6-neu.selftest.ts)
//  2. Fehlersuche (kette-fehlersuche): Rückmeldungen und Tipps nennen nie den Namen eines Kästchens, das ein Fehler sein kann (nur das angetippte,
//     richtige Kästchen steht in „Das Kästchen … stimmt schon“); ein fehlender gestrichelter Pfeil (envMinus) ist eindeutig: das Kästchen zeigt keinen.
//  3. Lösungsweg-Kette widerspricht nie der Wertung (wandler-oder-speicher Stufe 3): Beispiele für „Speicher“ und „Wandler“ zeigen keinen Speicher, der
//     „geladen“ und „abgibt“ (das Muster von „beides“); Spieluhr zählt als Speicher.
//  4. Lösungsweg-Diagramm = Aufgabendiagramm, gefüllt (energiearten-erkennen und weitere Übungen mit Lücken im Diagramm).
//  5. Wer hat recht: Die richtige Begründung ist nie die längste der drei.
//  6. Wissenskasten „Energie an die Umgebung“: Das Bild im Schritt zeigt keine gestrichelten Pfeile (die Lücken fragen genau diese Wörter).
//  7. Konten lesen Stufe 3: keine Zahlen an den Säulen im ersten Schritt (Schritt 2 fragt die Zahl).
//  8. (Vorhersage: seit Runde 8 wird die Beobachtung gewertet, kein Korrekturschritt mehr; geprüft in energie-6-neu.selftest.ts)
import { collectGaps, type AnyGap } from "./check";
import { blockDefs } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { FAELLE_1, FAELLE_2, FAELLE_3, FAELLE_BEIDE } from "./blocks/energie-6-recht-daten";
import { isFlowBox } from "./flow";
import { energyOfName, isEnergyForm } from "./physik/energie";
import type { Content, FlowBox, FlowContent, SelectGap, Step, Task } from "./types";

type Fail = (where: string, message: string) => void;

const seedOf = (level: number, n: number) => level * 1000 + n;
const SEEDS = 150;

function task(id: string, level: number, n: number, fail: Fail): Task | null {
  const def = blockDefs.find((d) => d.id === id);
  if (!def) return null;
  try { return generateTask(def, level as 1, createRng(seedOf(level, n))); } catch (error) { fail(`${id} L${level} seed ${seedOf(level, n)}`, "Exception: " + (error as Error).message); return null; }
}


/** Flussdiagramme auf oberster Ebene (keyAs-Fassungen für den Fingerabdruck zählen nicht) */
const topFlows = (content: readonly Content[] | undefined): FlowContent[] => (content ?? []).filter((c): c is FlowContent => c.t === "flow");
/** Flussdiagramme im Lösungsweg eines Schritts */
function workedFlows(step: Step): FlowContent[] {
  return (step.worked ?? []).flatMap((w) => topFlows(w.show));
}

// ---------------------------------------------------------------------------
// 2. kette-fehlersuche

const nameRe = (name: string) => new RegExp(`(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u");

function checkFehlersuche(fail: Fail) {
  for (const level of [1, 2, 3]) {
    for (let n = 1; n <= SEEDS * 2; n++) {
      const t = task("kette-fehlersuche", level, n, fail);
      if (!t) continue;
      const where = `kette-fehlersuche L${level} seed ${seedOf(level, n)}`;
      const flow = t.steps[0].content.find((c) => c.t === "flow") as FlowContent | undefined;
      if (!flow?.wrong) { fail(where, "Schritt 1 ohne Fehlersuche-Diagramm"); continue; }
      const texts: string[] = [...(flow.wrong.mistakes ?? []).map((m) => m.message), t.steps[0].hint];
      // Namen von Kästchen, die ein Fehler sein können: die gezeigten und die richtigen Namen der Kästchen, die nicht zu einem Speicher gehören
      const fixFlow = t.steps[1].content.find((c) => c.t === "flow") as FlowContent | undefined;
      const verboten = new Set<string>();
      flow.chain.forEach((link, idx) => {
        if (!isFlowBox(link) || link.storage) return;
        if (typeof link.name === "string") verboten.add(link.name);
        const f = fixFlow?.chain[idx];
        if (f && isFlowBox(f) && typeof f.name !== "string") verboten.add(f.name.options[f.name.answer]);
      });
      for (const raw of texts) {
        // „Das Kästchen „Dynamo“ stimmt schon“: das angetippte, richtige Kästchen darf dort stehen
        const own = /^Das Kästchen „[^“]+“ stimmt schon/.test(raw);
        const text = own ? raw.replace(/^Das Kästchen „[^“]+“/, "Das Kästchen") : raw;
        for (const name of verboten) if (nameRe(name).test(text)) fail(where, `Rückmeldung nennt den Namen „${name}“ eines Kästchens: „${raw.slice(0, 90)}“`);
      }
      // ein fehlender gestrichelter Pfeil: das Kästchen zeigt gar keinen (kein halb gezeigtes Paar); die Lösung gehört in dasselbe Kästchen
      const chain = flow.chain;
      const fix = t.steps[1].content.find((c) => c.t === "flow") as FlowContent | undefined;
      if (!fix) continue;
      (flow.wrong.answer ?? []).filter((id) => /^\d+$/.test(id) && Number(id) % 2 === 1).forEach((id) => {
        const shown = chain[Number(id)] as FlowBox, solution = fix.chain[Number(id)] as FlowBox;
        const envSolution = solution && !Array.isArray(solution.env) && solution.env ? solution.env : null;
        if (envSolution && Array.isArray(shown.env) && shown.env.length > 0) fail(where, `Fehlender Umgebungspfeil an Kästchen ${id}: Das Kästchen zeigt trotzdem Pfeile (${shown.env.join(", ")})`);
      });
    }
  }
}

// ---------------------------------------------------------------------------
// 3. wandler-oder-speicher

function checkSpeicherLoesungsweg(fail: Fail) {
  for (let n = 1; n <= SEEDS * 3; n++) {
    const t = task("wandler-oder-speicher", 3, n, fail);
    if (!t) continue;
    const where = `wandler-oder-speicher L3 seed ${seedOf(3, n)}`;
    // Schritt 1 und 2 (Tabellen): Beispiele für „Speicher“ und „Wandler“ zeigen nie die Kette „wird geladen → gibt ab“ (Muster von „beides“)
    t.steps.slice(0, -1).forEach((step, i) => {
      for (const flow of workedFlows(step)) {
        for (const link of flow.chain) {
          if (isFlowBox(link) && link.storage && typeof link.sub === "string" && link.sub.startsWith("(wird"))
            fail(where, `Schritt ${i + 1}: Lösungsweg zeigt „${link.name as string} ${link.sub}“, das Muster von „beides“ (widerspricht der Wertung)`);
        }
      }
      // Spieluhr ist ein Speicher: nie als „beides“ gewertet
      for (const gap of collectGaps(step) as AnyGap[]) {
        const g = gap as SelectGap;
        if (g.gap !== "select") continue;
      }
      const table = step.content.find((c) => c.t === "table") as Extract<Content, { t: "table" }> | undefined;
      table?.rows.forEach((row) => {
        const name = String(row[0]?.[0] ?? "");
        const gap = row[1]?.[0] as SelectGap | undefined;
        if (/Spieluhr/.test(name) && gap && gap.gap === "select" && gap.options[gap.answer] !== "Speicher") fail(where, `Spieluhr wird als „${gap.options[gap.answer]}“ gewertet, sie ist ein Speicher`);
      });
    });
  }
}

// ---------------------------------------------------------------------------
// 4. Lösungsweg-Diagramm = Aufgabendiagramm

type Link = FlowContent["chain"][number];

function arrowForm(a: unknown): string {
  if (typeof a === "string") return isEnergyForm(a) ? a : (energyOfName(a) ?? a);
  const gap = a as SelectGap;
  const name = gap.options[gap.answer];
  return energyOfName(name) ?? name;
}
function envForms(env: FlowBox["env"]): string {
  if (!env) return "";
  if (Array.isArray(env)) return [...env].sort().join(",");
  return env.answer.map((i) => env.options[i]).filter((name) => name !== "keine").map((name) => energyOfName(name) ?? name).sort().join(",");
}
function describe(link: Link): string {
  if (isFlowBox(link)) {
    const name = typeof link.name === "string" ? link.name : link.name.options[link.name.answer];
    return `[${name}|${link.sub ?? ""}|${link.storage ? "S" : ""}|${envForms(link.env)}]`;
  }
  return Array.isArray(link) ? link.map(arrowForm).sort().join("+") : arrowForm(link);
}
const hasGap = (flow: FlowContent) => flow.chain.some((l) => (isFlowBox(l) ? (typeof l.name !== "string" || (l.env && !Array.isArray(l.env))) : Array.isArray(l) ? l.some((a) => typeof a !== "string") : typeof l !== "string"));

const GEFUELLT = ["energiearten-erkennen", "pfeile-beschriften", "welcher-wandler", "speicher-energieart", "abknickende-pfeile"];

function checkGefuellt(fail: Fail) {
  for (const id of GEFUELLT) {
    for (const level of [1, 2, 3]) {
      for (let n = 1; n <= 60; n++) {
        const t = task(id, level, n, fail);
        if (!t) continue;
        t.steps.forEach((step, i) => {
          const flows = topFlows(step.content).filter((f) => hasGap(f) && !f.wrong);
          if (flows.length !== 1) return;
          const solved = workedFlows(step)[0];
          if (!solved || solved.chain.length !== flows[0].chain.length) return;
          const a = flows[0].chain.map(describe), b = solved.chain.map(describe);
          if (a.join(" ") !== b.join(" ")) fail(`${id} L${level} seed ${seedOf(level, n)} Schritt ${i + 1}`, `Lösungsweg-Diagramm weicht vom ausgefüllten Aufgabendiagramm ab:\n    Aufgabe: ${a.join(" ")}\n    Lösungsweg: ${b.join(" ")}`);
        });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 5. wer-hat-recht

function checkLaengste(fail: Fail) {
  const alle = { FAELLE_1, FAELLE_2, FAELLE_3, FAELLE_BEIDE } as Record<string, { thema: string; grund: [string, string, string] }[]>;
  for (const [name, list] of Object.entries(alle)) {
    for (const f of list) {
      const l = f.grund.map((x) => x.length);
      if (l[0] >= Math.max(l[1], l[2])) fail(`wer-hat-recht ${name} ${f.thema}`, `Die richtige Begründung ist die längste (${l.join("/")} Zeichen)`);
    }
  }
  for (const level of [1, 2, 3]) {
    for (let n = 1; n <= 60; n++) {
      const t = task("wer-hat-recht", level, n, fail);
      if (!t) continue;
      const choice = t.steps[1].content.find((c) => c.t === "choice") as Extract<Content, { t: "choice" }> | undefined;
      if (!choice) continue;
      const lens = choice.options.map((o) => o.length);
      const right = lens[choice.answer[0]];
      if (right >= Math.max(...lens.filter((_, i) => i !== choice.answer[0]))) fail(`wer-hat-recht L${level} seed ${seedOf(level, n)}`, "Die richtige Begründung ist die längste");
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Wissenskasten · 7. Konten lesen · 8. Vorhersage

function checkRest(fail: Fail) {
  for (const level of [1, 2, 3]) {
    for (let n = 1; n <= 80; n++) {
      const t = task("wissenskasten", level, n, fail);
      if (t && t.steps.length && /^wissenskasten: umgebung/.test(t.context ?? "")) {
        t.steps.forEach((step, i) => {
          for (const flow of topFlows(step.content))
            for (const link of flow.chain) if (isFlowBox(link) && link.env && (!Array.isArray(link.env) || link.env.length)) fail(`wissenskasten L${level} seed ${seedOf(level, n)} Schritt ${i + 1}`, "Das Bild zeigt gestrichelte Pfeile, nach denen die Lücken fragen");
        });
      }
    }
  }
  for (let n = 1; n <= 60; n++) {
    const t = task("konten-lesen", 3, n, fail);
    if (!t || t.steps.length < 2) continue;
    const first = t.steps[0].content.find((c) => c.t === "konten") as { numbers?: boolean } | undefined;
    if (first && first.numbers !== false) fail(`konten-lesen L3 seed ${seedOf(3, n)}`, "Schritt 1 zeigt Zahlen an den Säulen, Schritt 2 fragt die Zahl der Säule T");
  }
}

export function runEnergieR7Selftest(fail: Fail) {
  checkFehlersuche(fail);
  checkSpeicherLoesungsweg(fail);
  checkGefuellt(fail);
  checkLaengste(fail);
  checkRest(fail);
}

if (process.argv[1]?.endsWith("energie-r7.selftest.ts")) {
  const errors: string[] = [];
  runEnergieR7Selftest((where, message) => errors.push(`${where}: ${message}`));
  console.log(errors.length ? errors.slice(0, 2000).join("\n") + `\n${errors.length} Fehler` : "Energie R7: alles in Ordnung");
  process.exit(errors.length ? 1 : 0);
}
