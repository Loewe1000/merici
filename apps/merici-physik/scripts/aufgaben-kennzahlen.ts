// Kennzahlen der Physik-Oberstufen-Übungen für die Überarbeitung (11 bis 13).
//   npx tsx scripts/aufgaben-kennzahlen.ts <blockId> [<blockId> …]
//   npx tsx scripts/aufgaben-kennzahlen.ts --alle-oberstufe
// Je Übung: Schritte je Stufe, Anteil der Auswahlfragen, in denen die richtige Option die längste ist,
// Anteil der falschen Optionen mit Grund, Lückenwert wörtlich im Text (Abtippen), `{,}` außerhalb von $…$.
import { blockDefs, createRng, generateTask, getBlockDef, type Content, type Task } from "../src/content/index";

const OBERSTUFE = /^(kin|dyn|emech|elfeld|kond|ladtr|magf|hall|ind)-/;

const SEEDS = 12;

function texts(task: Task): string {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (typeof node === "string") { out.push(node); return; }
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (key === "hint" || key === "explanation" || key === "instruction" || key === "label" || key === "parts") walk(value);
      }
    }
  };
  walk(task.intro ?? []);
  walk(task.steps.map((step) => ({ instruction: step.instruction, hint: step.hint, explanation: step.explanation })));
  return out.join(" \n ");
}

interface Zahlen { schritte: (number | string)[]; auswahl: number; laengste: number; falsch: number; mitGrund: number; abtippen: number; klammer: number }

function messen(id: string): Zahlen | null {
  const def = getBlockDef(id);
  if (!def) return null;
  const z: Zahlen = { schritte: [], auswahl: 0, laengste: 0, falsch: 0, mitGrund: 0, abtippen: 0, klammer: 0 };
  for (const level of def.levels) {
    let erste = true;
    for (let s = 1; s <= SEEDS; s++) {
      let task: Task;
      try { task = generateTask(def, level, createRng(level * 1000 + s)); } catch { continue; }
      if (erste) { z.schritte.push(task.steps.length); erste = false; }
      const text = texts(task);
      // `{,}` außerhalb von $…$
      const ohneMath = text.split(/\$[^$]*\$/).join(" ");
      if (/\{,\}/.test(ohneMath)) z.klammer++;
      for (const step of task.steps) {
        for (const node of step.content as Content[]) {
          if (node.t === "choice" && node.answer.length === 1) {
            z.auswahl++;
            const laengen = node.options.map((o, i) => [o.length, i] as const);
            const max = Math.max(...laengen.map((x) => x[0]));
            if (laengen[node.answer[0]!]![0] === max) z.laengste++;
            z.falsch += node.options.length - 1;
            z.mitGrund += node.mistakes?.length ?? 0;
          }
          // Lückenwert wörtlich im Text (Abtippen): Zahl des Feldes als Zahlwort im Aufgabentext
          if (node.t === "groesse") {
            const zahl = String(node.draw.answer).replace(".", ",");
            if (zahl.length >= 2 && new RegExp(`(?<![\\d,])${zahl.replace(",", "[,.]")}(?![\\d,])`).test(text)) z.abtippen++;
          }
        }
      }
    }
  }
  return z;
}

const argv = process.argv.slice(2);
const ids = argv[0] === "--alle-oberstufe"
  ? blockDefs.map((d) => d.id).filter((id) => OBERSTUFE.test(id))
  : argv;
if (!ids.length) { console.error("Aufruf: npx tsx scripts/aufgaben-kennzahlen.ts <blockId> … | --alle-oberstufe"); process.exit(1); }

console.log(["Übung".padEnd(30), "Schritte", "Auswahl", "richtige=längste", "Gründe", "Abtippen", "{,}"].join("\t"));
for (const id of ids) {
  const z = messen(id);
  if (!z) { console.log(`${id.padEnd(30)}\tFEHLT`); continue; }
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} %` : "-");
  console.log([
    id.padEnd(30),
    z.schritte.join("/"),
    String(z.auswahl),
    `${z.laengste}/${z.auswahl} (${pct(z.laengste, z.auswahl)})`,
    `${z.mitGrund}/${z.falsch} (${pct(z.mitGrund, z.falsch)})`,
    String(z.abtippen),
    String(z.klammer),
  ].join("\t"));
}
