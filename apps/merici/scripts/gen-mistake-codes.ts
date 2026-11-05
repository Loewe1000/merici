// Erzeugt server/mistake-codes.ts: alle Fehlerarten (mistakeCode) der Generatoren – gesammelt aus erzeugten Aufgaben
// (alle Übungen × Stufen × mehrere Seeds) und aus den Zeichenketten `code: "…"` in src/content/**/*.ts.
// Gebrauch: server/mcp/anon.ts (deviceCode) – eine Fehlerart gilt nur dann als Kennung (ohne Marke), wenn sie in dieser Liste steht.
// – npx tsx scripts/gen-mistake-codes.ts (neu erzeugen, wenn Generatoren neue Fehlerarten bekommen; die Datei wird eingecheckt)
// Zweite Ausgabe: server/legacy-mistake-codes.ts – Zuordnung Stichwort → Kennung je Übung für alte Runden, in denen bis
// Commit d417fca nur das Stichwort gespeichert war (Zusammenführen: server/legacy-codes.ts). Nur eindeutige Zuordnungen.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { blockDefs } from "../src/content/blocks/index.ts";
import { generateTask } from "../src/content/blocks/registry.ts";
import { createRng } from "../src/content/rng.ts";
import { mistakeCode } from "../src/content/progress.ts";
import { KINDS } from "../src/content/blocks/k2-kinds.ts";
import { SUB_AE_KINDS } from "../src/content/blocks/kinds-sub-ae.ts";
import { ADD_OBEN_KINDS } from "../src/content/blocks/kinds-add-oben.ts";
import { MUL_GITTER_KINDS } from "../src/content/blocks/kinds-mul-gitter.ts";
import { DIV_KURZ_KINDS } from "../src/content/blocks/kinds-div-kurz.ts";

const root = path.resolve(import.meta.dirname, "..");
const codes = new Set<string>();
const SEEDS = 12;

/** je Übung: normalisiertes Stichwort → Kennungen, mit denen es vorkommt ("" = Stichwort ohne Kennung) */
const tagsByBlock = new Map<string, Map<string, Set<string>>>();
/** je Übung: vorkommende Kennungen */
const codesByBlock = new Map<string, Set<string>>();
let current: { tags: Map<string, Set<string>>; codes: Set<string> } | null = null;
const note = (tag: string, code: string) => {
  const key = mistakeCode({ tag });
  if (key && current) (current.tags.get(key) ?? current.tags.set(key, new Set()).get(key)!).add(code);
};
const walk = (value: unknown) => {
  if (Array.isArray(value)) { value.forEach(walk); return; }
  if (!value || typeof value !== "object") return;
  const node = value as Record<string, unknown>;
  // eine Fehlermeldung: hat message plus code und/oder Stichwort
  if (typeof node.message === "string" && (typeof node.code === "string" || typeof node.tag === "string")) {
    const code = mistakeCode({ code: typeof node.code === "string" ? node.code : undefined, tag: typeof node.tag === "string" ? node.tag : undefined });
    if (code) codes.add(code);
    const own = typeof node.code === "string" && node.code.trim() ? node.code.trim().slice(0, 60) : "";
    if (own) current?.codes.add(own);
    if (typeof node.tag === "string") note(node.tag, own);
  }
  for (const child of Object.values(node)) walk(child);
};
for (const block of blockDefs) {
  current = { tags: new Map(), codes: new Set() };
  tagsByBlock.set(block.id, current.tags);
  codesByBlock.set(block.id, current.codes);
  for (const level of [1, 2, 3] as const) for (let seed = 0; seed < SEEDS; seed++) {
    try { walk(generateTask(block, level, createRng(seed * 7919 + 13))); } catch { /* seltene Zahlenlage */ }
  }
}
current = null;

// Zeichenketten im Quelltext: code: "stw.shift-left" (ohne Platzhalter)
const scan = (dir: string) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { scan(file); continue; }
    if (!/\.ts$/.test(entry.name) || /selftest|\.test\./.test(entry.name)) continue;
    for (const m of fs.readFileSync(file, "utf8").matchAll(/\bcode:\s*"([^"\\$]{1,60})"/g)) codes.add(m[1]);
  }
};
scan(path.join(root, "src/content"));
// alle Fehlerarten der schriftlichen Verfahren (k2-kinds.ts und die Verfahrens-Überschreibungen kinds-*.ts), auch wenn sie in
// den Stichproben-Aufgaben nicht vorkommen (seltene Gitter-/Entbündeln-Fehler)
for (const table of [KINDS, SUB_AE_KINDS, ADD_OBEN_KINDS, MUL_GITTER_KINDS, DIV_KURZ_KINDS]) for (const code of Object.keys(table)) codes.add(code);
// feste Kennung der Auswertung (server/fehler.ts: DETOUR_CODE)
codes.add("umweg");

const list = [...codes].sort();
const wrap = (items: string[]) => { const lines: string[] = []; let line = ""; for (const w of items) { if (line.length + w.length > 150) { lines.push(line); line = ""; } line += (line ? " " : "") + w; } return [...lines, line].join("\n"); };
fs.writeFileSync(path.join(root, "server/mistake-codes.ts"), `// Fehlerarten der Generatoren (mistakeCode: Kennung oder normalisiertes Stichwort) – nur diese Werte gelten im MCP als Kennung.
// Erzeugt von scripts/gen-mistake-codes.ts (Aufgaben aller Übungen × Stufen × ${SEEDS} Seeds und code: "…" im Quelltext). Nicht von Hand
// bearbeiten. ${list.length} Einträge. Gebrauch: server/mcp/anon.ts (deviceCode) – alles andere (z. B. ein Satz vom Gerät) bekommt die Marke.

export const MISTAKE_CODES: ReadonlySet<string> = new Set(
  \`
${wrap(list.map((c) => c.replace(/ /g, "~")))}
\`.trim().split(/\\s+/).map((code) => code.replace(/~/g, " ")),
);
`);
console.log(list.length, list.filter((c) => /\s/.test(c)).length, "mit Leerzeichen");

// ---------------------------------------------------------------------------
// Alte Runden: Stichwort → Kennung je Übung

// Stichwörter aller Verfahren einer Kennung (k2-kinds.ts und Überschreibungen): auch Fassungen, die in den Stichproben fehlen
const kindTags = new Map<string, Set<string>>();
for (const table of [KINDS, SUB_AE_KINDS, ADD_OBEN_KINDS, MUL_GITTER_KINDS, DIV_KURZ_KINDS] as Record<string, { tag: string }>[]) {
  for (const [code, info] of Object.entries(table)) (kindTags.get(code) ?? kindTags.set(code, new Set()).get(code)!).add(info.tag);
}
/** echte Kennungen (nie als altes Stichwort deuten) */
const realCodes = new Set<string>([...kindTags.keys(), "umweg"]);
for (const set of codesByBlock.values()) for (const code of set) realCodes.add(code);
for (const [blockId, set] of codesByBlock) {
  current = { tags: tagsByBlock.get(blockId)!, codes: set };
  for (const code of set) for (const tag of kindTags.get(code) ?? []) note(tag, code);
}
current = null;
const byBlock: Record<string, Record<string, string>> = {};
const globalCodes = new Map<string, Set<string>>();
let unique = 0, ambiguous = 0;
for (const blockId of [...tagsByBlock.keys()].sort()) {
  const entries: [string, string][] = [];
  for (const [tag, found] of tagsByBlock.get(blockId)!) {
    if (realCodes.has(tag)) continue;
    for (const code of found) (globalCodes.get(tag) ?? globalCodes.set(tag, new Set()).get(tag)!).add(code);
    const named = [...found].filter(Boolean);
    if (!named.length) continue;
    // eindeutig: genau eine Kennung und das Stichwort kommt in dieser Übung nie ohne Kennung vor
    if (named.length === 1 && !found.has("")) { entries.push([tag, named[0]]); unique++; } else ambiguous++;
  }
  if (entries.length) byBlock[blockId] = Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
}
const globalMap: Record<string, string> = {};
let globalAmbiguous = 0;
for (const [tag, found] of [...globalCodes].sort(([a], [b]) => a.localeCompare(b))) {
  const named = [...found].filter(Boolean);
  if (named.length === 1 && !found.has("")) globalMap[tag] = named[0]; else if (named.length) globalAmbiguous++;
}
const blockLines = Object.entries(byBlock).map(([id, map]) => `  ${JSON.stringify(id)}: ${JSON.stringify(map)},`).join("\n");
const globalLines = Object.entries(globalMap).map(([tag, code]) => `  ${JSON.stringify(tag)}: ${JSON.stringify(code)},`).join("\n");
const version = crypto.createHash("sha1").update(blockLines + "\n" + globalLines).digest("hex").slice(0, 12);
fs.writeFileSync(path.join(root, "server/legacy-mistake-codes.ts"), `// Alte Fehlereinträge zusammenführen: bis Commit d417fca speicherten Runden nur das Stichwort (als normalisierte Fehlerart,
// mistakeCode), nicht die Kennung. Diese Zuordnung normalisiertes Stichwort → Kennung stammt aus den Generatoren (Aufgaben aller
// Übungen × Stufen × ${SEEDS} Seeds, alle Fassungen der Rechenverfahren, dazu die Stichwörter aus k2-kinds.ts und kinds-*.ts je
// vorkommender Kennung). Nur eindeutige Zuordnungen: ein Stichwort, das in einer Übung zu mehreren Kennungen passt oder dort auch
// ohne Kennung vorkommt, fehlt (bleibt unverändert). Erzeugt von scripts/gen-mistake-codes.ts – nicht von Hand bearbeiten.
// ${unique} eindeutige, ${ambiguous} mehrdeutige Zuordnungen je Übung; übergreifend ${Object.keys(globalMap).length} eindeutig, ${globalAmbiguous} mehrdeutig.
// Gebrauch: server/legacy-codes.ts (Migration beim Start und Rückfall beim Lesen).

/** Stand der Zuordnung – ändert er sich, läuft die Migration erneut (idempotent) */
export const LEGACY_CODES_VERSION = ${JSON.stringify(version)};

/** je Übung: normalisiertes Stichwort → Kennung */
export const LEGACY_BY_BLOCK: Readonly<Record<string, Readonly<Record<string, string>>>> = {
${blockLines}
};

/** übungsübergreifend eindeutig (für Runden aus mehreren Übungen) */
export const LEGACY_GLOBAL: Readonly<Record<string, string>> = {
${globalLines}
};
`);
console.log("alte Stichwörter:", unique, "eindeutig,", ambiguous, "mehrdeutig je Übung;", Object.keys(globalMap).length, "/", globalAmbiguous, "übergreifend");
