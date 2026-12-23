// Fingerabdrücke aller Sprach-Übungen einer App für Vorher/Nachher-Vergleiche bei Umbauten (siehe CLAUDE.md, Fingerabdruck-Regel).
// Aus dem App-Ordner: npx tsx scripts/dump-tasks.ts [--keys <datei>] [seeds=12]
// Zeilen: blockId, Stufe, Seed, taskKey, Hash der ganzen Aufgabe (Tabulator getrennt). Vergleich:
//   cmp <(cut -f1-4 vorher) <(cut -f1-4 nachher)
import { writeFileSync } from "node:fs";
import { blockDefs, createRng, generateTask, hash } from "../src/content/index.ts";

const argv = process.argv.slice(2);
const i = argv.indexOf("--keys");
const datei = i >= 0 ? argv[i + 1] : undefined;
const zahl = argv.filter((a, j) => !a.startsWith("--") && (i < 0 || j !== i + 1)).map(Number).find((n) => Number.isFinite(n) && n > 0);
const seeds = zahl ?? 12;

const zeilen: string[] = [];
for (const def of blockDefs) {
  for (const level of def.levels) {
    for (let s = 1; s <= seeds; s++) {
      const seed = level * 1000 + s;
      const task = generateTask(def, level, createRng(seed));
      zeilen.push([def.id, level, seed, task.key, hash(JSON.stringify(task.data))].join("\t"));
    }
  }
}
const text = zeilen.join("\n") + "\n";
if (datei) {
  writeFileSync(datei, text);
  console.log(`${zeilen.length} Zeilen nach ${datei}`);
} else process.stdout.write(text);
