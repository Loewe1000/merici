// Erzeugt server/common-words.ts: alle klein geschriebenen Wörter (ab 3 Buchstaben) aus src/content/**/*.ts und docs/**/*.md
// – npx tsx scripts/gen-common-words.ts (nur bei Bedarf neu; die Datei wird eingecheckt)
import fs from "node:fs";
import path from "node:path";
import { FICTIONAL_NAMES } from "@schule/kern/src/content/names.ts";

const root = path.resolve(import.meta.dirname, "..");
const words = new Set<string>();
const walk = (dir: string) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== "node_modules") walk(file); continue; }
    if (!/\.(ts|tsx|md)$/.test(entry.name)) continue;
    // ganze Buchstabenfolgen; nur rein klein geschriebene zählen (camelCase-Bezeichner und Namen fallen weg)
    for (const m of fs.readFileSync(file, "utf8").matchAll(/[A-Za-zÄÖÜäöüß]{3,}/g)) if (m[0] === m[0].toLowerCase()) words.add(m[0]);
  }
};
walk(path.join(root, "src/content"));
walk(path.join(root, "../../packages/luecken/src/content")); // seit Kern Schritt 3 im Paket
walk(path.join(root, "docs"));
const fictional = new Set([...FICTIONAL_NAMES.keys()].map((name) => name.toLowerCase()));
const wrap = (items: string[]) => { const lines: string[] = []; let line = ""; for (const w of items) { if (line.length + w.length > 150) { lines.push(line); line = ""; } line += (line ? " " : "") + w; } return [...lines, line].join("\n"); };
const list = [...words].filter((word) => !fictional.has(word)).sort((a, b) => a.localeCompare(b, "de"));
fs.writeFileSync(path.join(root, "../../packages/luecken/server/common-words.ts"), `// Gewöhnliche deutsche (und fachsprachliche) Wörter – KEIN Namensfilter-Treffer, wenn sie klein geschrieben sind.
// Erzeugt von scripts/gen-common-words.ts aus allen rein klein geschriebenen Wörtern (ab 3 Buchstaben) in src/content/**/*.ts und
// docs/**/*.md, ohne die fiktiven Namen aus src/content/names.ts. Nicht von Hand bearbeiten. ${list.length} Wörter.
// Gebrauch: server/workshop-namefilter.ts – ein klein geschriebenes Wort aus dieser Liste wird nie ersetzt, außer es ist genau
// (Buchstabe für Buchstabe) ein Name einer Person der Schule. Groß geschriebene Treffer (Satzanfang, Name) werden weiter geprüft.

export const COMMON_LOWERCASE_WORDS: ReadonlySet<string> = new Set(
  \`
${wrap(list)}
\`.trim().split(/\\s+/),
);
`);
console.log(list.length);
