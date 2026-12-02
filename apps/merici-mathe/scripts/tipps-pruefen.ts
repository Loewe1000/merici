// Tipps an echten Aufgaben prüfen: erzeugt je Übung und Stufe einige Aufgaben und sucht Tipps, die nicht zur Aufgabe passen.
//   npx tsx scripts/tipps-pruefen.ts [seeds = 4] [--json <datei>] [--nur <blockId|Präfix*>]
// Geprüft wird je Schritt hint und hintRetry:
//   fremd     Zahl im Tipp, die nirgends in der Aufgabe vorkommt (auch nicht in Lösung, Lösungsweg oder Fehlern):
//             der Tipp rechnet mit Zahlen, die es in dieser Aufgabe nicht gibt (festes Muster bei zufälligen Werten)
//   verrät    Zahl im Tipp ist gesuchte Zahl dieses Schritts und steht sonst nicht sichtbar in der Aufgabe
//   gleich    hintRetry wiederholt hint wörtlich
//   starr     Tipp ist über alle Seeds gleich, obwohl sich die Zahlen der Aufgabe ändern (Leerformel?), nur Hinweis
//   starr-zahl  wie starr, aber mit fester Zahl im Tipp: Die Zahl passt dann oft nur zu einer der Aufgaben
//   tex       TeX-Befehle außerhalb von $…$ (\frac, x^{2}, 0{,}5): erscheinen in der App roh
//   form      Gedankenstrich oder Funktion ohne Klammern (sin x, ln x)
// Kleine Standardzahlen (0, 1, 2, 10, 100, 1000) zählen nicht als fremd. Die Liste ist ein Kandidaten-Filter, keine Wertung:
// jeder Treffer muss angeschaut werden.
import { writeFileSync } from "node:fs";
import { blockDefs, createRng, generateTask, type Level, type Task } from "../src/content/index";

const argv = process.argv.slice(2);
const jsonAt = argv.indexOf("--json");
const jsonFile = jsonAt >= 0 ? argv.splice(jsonAt, 2)[1] : null;
const onlyAt = argv.indexOf("--nur");
const only = onlyAt >= 0 ? argv.splice(onlyAt, 2)[1] : null;
const seeds = Number(argv[0]) || 4;

const SMALL = new Set([0, 1, 2, 10, 100, 1000]);
const HINT_KEYS = new Set(["hint", "hintRetry", "hintShow"]);
const ANSWER_KEYS = new Set(["answer", "accept", "mistakes", "tolerance", "sample", "solution", "correct", "explanation", "worked"]);
const norm = (v: number) => Math.round(v * 1e6) / 1e6;

// Zahlen in einem Text: 3,60 · 3.6 · −2 · 1 000 · 12 500; LaTeX-Befehle ohne Ziffern stören nicht
function numbersIn(text: string): number[] {
  const out: number[] = [];
  const re = /\d{1,3}(?:[   .]\d{3})+(?:,\d+)?|\d+(?:[,.]\d+)?/g;
  for (const m of text.matchAll(re)) {
    let s = m[0];
    if (/[   ]/.test(s) || /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/[   .]/g, "");
    const v = Number(s.replace(",", "."));
    if (Number.isFinite(v)) out.push(norm(v));
  }
  return out;
}

// Alle Zahlen (als Zahlwert und in Texten) eines Werts, ohne die Tipps selbst; skip: zusätzlich auszulassende Schlüssel
function collect(value: unknown, into: Set<number>, skip: Set<string>) {
  if (value == null) return;
  if (typeof value === "number") { into.add(norm(value)); into.add(norm(Math.abs(value))); return; }
  if (typeof value === "string") { for (const v of numbersIn(value)) into.add(v); return; }
  if (Array.isArray(value)) { for (const v of value) collect(v, into, skip); return; }
  if (typeof value === "object") for (const [k, v] of Object.entries(value)) if (!HINT_KEYS.has(k) && !skip.has(k)) collect(v, into, skip);
}

// gesuchte Zahlen eines Schritts: answer-Felder von Lücken
function answersOf(value: unknown, into: Set<number>) {
  if (value == null || typeof value !== "object") return;
  if (Array.isArray(value)) { for (const v of value) answersOf(v, into); return; }
  const o = value as Record<string, unknown>;
  if ("answer" in o && "gap" in o || "answer" in o && typeof o.answer === "number") {
    const a = o.answer;
    if (typeof a === "number") into.add(norm(Math.abs(a)));
    else if (Array.isArray(a)) for (const x of a) if (typeof x === "number") into.add(norm(Math.abs(x)));
  }
  for (const [k, v] of Object.entries(o)) if (k !== "mistakes") answersOf(v, into);
}

const fmt = (v: number) => String(v).replace(".", ",");
// TeX außerhalb von $…$: die App zeigt ihn roh an (RichText setzt nur $…$ als Formel)
const rawTex = (t: string) => /\\[a-zA-Z]+|[_^]\{|\{,\}/.test(t.replace(/\$[^$\n]+\$/g, ""));
const formBad = (t: string) => /—| – /.test(t) || /\b(sin|cos|tan|ln|lg|log) (?![(])[a-zα-ω0-9](?![a-zäöüß])/.test(t);

type Finding = { block: string; level: number; seed: number; step: number; field: "hint" | "hintRetry"; kind: string; detail: string; text: string };
const findings: Finding[] = [];
let tasks = 0, failed = 0;

const defs = blockDefs.filter((d) => !only || (only.endsWith("*") ? d.id.startsWith(only.slice(0, -1)) : d.id === only));
for (const def of defs) {
  for (const level of def.levels) {
    const perStep = new Map<number, { hints: Set<string>; contents: Set<string>; sample?: Finding }>();
    for (let s = 1; s <= seeds; s++) {
      const seed = level * 1000 + s;
      let task: Task;
      try { task = generateTask(def, level as Level, createRng(seed)); } catch { failed++; continue; }
      tasks++;
      const all = new Set<number>();
      collect(task.intro, all, new Set());
      for (const st of task.steps) collect(st, all, new Set());
      const visible = new Set<number>();
      collect(task.intro, visible, ANSWER_KEYS);
      task.steps.forEach((st, i) => {
        const vis = new Set(visible);
        for (const prev of task.steps.slice(0, i)) collect(prev, vis, new Set());
        collect({ instruction: st.instruction, content: st.content }, vis, ANSWER_KEYS);
        const answers = new Set<number>();
        answersOf(st.content, answers);
        const stepInfo = perStep.get(i) ?? { hints: new Set(), contents: new Set() };
        stepInfo.hints.add(st.hint ?? "");
        const own = new Set<number>(); collect({ instruction: st.instruction, content: st.content }, own, new Set());
        stepInfo.contents.add([...own].sort().join(","));
        perStep.set(i, stepInfo);
        for (const field of ["hint", "hintRetry"] as const) {
          const text = st[field];
          if (!text?.trim()) continue;
          const base = { block: def.id, level, seed, step: i + 1, field, text };
          const nums = [...new Set(numbersIn(text))];
          const foreign = nums.filter((v) => !SMALL.has(v) && !all.has(v));
          if (foreign.length) findings.push({ ...base, kind: "fremd", detail: foreign.map(fmt).join(" ") });
          const leak = nums.filter((v) => !SMALL.has(v) && answers.has(v) && !vis.has(v));
          if (leak.length) findings.push({ ...base, kind: "verrät", detail: leak.map(fmt).join(" ") });
          if (formBad(text)) findings.push({ ...base, kind: "form", detail: "" });
          if (rawTex(text)) findings.push({ ...base, kind: "tex", detail: "" });
          if ((text.match(/\$/g)?.length ?? 0) % 2) findings.push({ ...base, kind: "tex", detail: "unpaariges $" });
        }
        if (st.hintRetry?.trim() && st.hintRetry.trim() === st.hint?.trim()) findings.push({ block: def.id, level, seed, step: i + 1, field: "hintRetry", kind: "gleich", detail: "", text: st.hintRetry });
      });
    }
    for (const [i, info] of perStep) {
      if (seeds > 1 && info.hints.size === 1 && info.contents.size > 1) {
        const text = [...info.hints][0];
        // feste Zahl in einem Tipp, dessen Aufgabe sich ändert: starker Hinweis auf ein festes Muster
        const fixed = [...new Set(numbersIn(text))].filter((v) => !SMALL.has(v));
        if (text.trim()) findings.push({ block: def.id, level, seed: 0, step: i + 1, field: "hint", kind: fixed.length ? "starr-zahl" : "starr", detail: fixed.map(fmt).join(" "), text });
      }
    }
  }
}

// zusammenfassen: je Übung · Stufe · Schritt · Feld · Art nur ein Eintrag (mit Anzahl der Seeds)
const grouped = new Map<string, Finding & { count: number }>();
for (const f of findings) {
  const key = [f.block, f.level, f.step, f.field, f.kind].join("|");
  const g = grouped.get(key);
  if (g) g.count++; else grouped.set(key, { ...f, count: 1 });
}
const rows = [...grouped.values()];
const byKind = new Map<string, number>();
for (const r of rows) byKind.set(r.kind, (byKind.get(r.kind) ?? 0) + 1);
for (const r of rows) console.log([r.kind, r.block, `St.${r.level}`, `Schritt ${r.step}`, r.field, r.kind.startsWith("starr") ? `${seeds}/${seeds}` : `${r.count}/${seeds}`, r.detail, r.text.replace(/\s+/g, " ").slice(0, 200)].join("\t"));
console.error(`${defs.length} Übungen, ${tasks} Aufgaben${failed ? `, ${failed} nicht erzeugbar` : ""}. Treffer je Art: ${[...byKind].map(([k, n]) => `${k} ${n}`).join(", ") || "keine"}`);
if (jsonFile) writeFileSync(jsonFile, JSON.stringify(rows, null, 1));
