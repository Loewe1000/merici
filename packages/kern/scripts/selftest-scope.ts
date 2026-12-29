/// <reference types="node" />
// Schnell-Modus der Selbsttests (selftest.ts --changed) für alle drei Apps: Welche Übungen, Kurse und Eigenprüfungen hängen an
// den geänderten Dateien? Nur Node (kein Browser-Code). Die Apps liefern ihre Besonderheiten als Listen in src/content/selftest-config.ts
// (Prüflogik, Format-Dateien, Hubs, Eigenprüfungen); die Regeln stehen hier und gelten überall gleich.
//
// Bausteine: changedFiles (geänderte Dateien, ohne reine Kommentar-Änderungen), importGraph (Import-Graph mit Halt an Knoten),
// sourceFiles, repoRoot. changeScope (unten) ordnet damit Themen-Dateien (Mathe, Physik) Übungen zu. Informatik hat statt Themen-Dateien
// Übungs-ids im Code und baut ihre Zuordnung aus denselben Bausteinen (apps/merici-informatik/src/content/selftest-config.ts).
//
// Vergleichsbasis: origin/main (merge-base, also auch noch nicht gepushte Commits) plus Arbeitsstand und ungetrackte Dateien.
// Die Umgebungsvariable SELFTEST_BASIS (Commit oder Ref) ersetzt origin/main, z. B. in der automatischen Prüfung (.github/workflows/check.yml).
// Grundlage ist der Import-Graph über die App (src/) und packages/*/src (relative Importe, @schule/…, @app/…).
//
//   · Änderungen nur an Kommentaren oder Leerzeilen zählen nicht.
//   · Übung betroffen, wenn ihre Themen-Datei (Zuordnung über die Exporte) die geänderte Datei importiert, auch über Umwege.
//     Hubs (registry.ts, index.ts, …) sind Knoten, über die nicht weitergegangen wird; ändert sich ein Hub, ist alles betroffen.
//   · Ausnahme Übungsliste (listFiles, blocks/index.ts): Ändern sich dort nur Import- und Listenzeilen („...xyzBlocks,“), sind nur die
//     Übungen der genannten Themen-Dateien betroffen (listedFiles unten); jede andere Änderung darin betrifft alles.
//   · Dateien der Prüflogik betreffen alle Übungen, außer Format-Dateien (formatFiles): die betreffen nur Übungen, deren Aufgaben
//     diese Inhaltsart enthalten (z. B. eqchain.ts → Übungen mit Umformungskette).
//   · Eigenprüfungen (Namen → Dateien) laufen, wenn ihre Datei oder etwas, das sie importieren, geändert ist.
//   · Dateien aus fullRunFiles (z. B. selftest.ts selbst) lösen einen vollen Lauf aus.
//   · Dateien, an denen weder Übungen noch Prüfungen hängen (Oberfläche, Server), lösen nichts aus.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

export interface ChangeScope {
  /** geänderte Dateien (ohne reine Kommentar-Änderungen), relativ zur Repo-Wurzel */
  files: string[];
  /** "all" = jede Übung betroffen (mit Grund) */
  blocks: Set<string> | { all: string };
  /** Namen der Eigenprüfungen bzw. Beispiel-Gruppen, die laufen sollen */
  units: Set<string>;
  /** Warum? Themen-Datei (relativ zur App) bzw. Eigenprüfung → geänderte Dateien, die sie auslösen */
  why: { blockFiles: Record<string, string[]>; units: Record<string, string[]>; kinds: Record<string, string[]> };
}

export interface ScopeOptions {
  /** Ordner der App (absolut), z. B. …/apps/merici-mathe */
  appDir: string;
  /** Repo-Wurzel (absolut); Standard: git rev-parse (nicht nötig, wenn `files` vorgegeben ist und `root` fehlt, dann zwei Ebenen über packages/kern) */
  root?: string;
  /** Themen-Datei (relativ zu appDir, z. B. src/content/blocks/k1-daten.ts) → Übungs-IDs; leer, wenn die App keine Übungen hat */
  blockFiles?: Map<string, string[]>;
  /** alle Übungs-IDs (für Übungen ohne bekannte Themen-Datei) */
  allIds?: string[];
  /** Dateien der Prüflogik, relativ zu appDir; was sie importieren, gehört dazu */
  harness: string[];
  /** Format-Dateien der Prüflogik (relativ zur Repo-Wurzel) → Inhaltsarten (Content.t bzw. gap), an denen sie hängen */
  formatFiles?: Record<string, string[]>;
  /** Knoten, über die der Graph nicht weitergeht (relativ zur Repo-Wurzel; sie importieren alle Übungen) */
  hubs?: string[];
  /** Hubs, die vor allem Themen-Dateien aufzählen (relativ zur Repo-Wurzel): neue Zeilen betreffen nur die genannten Themen-Dateien */
  listFiles?: string[];
  /** geänderte Zeilen einer Datei (mit + oder − davor) vorgeben statt git zu fragen, für Tests; null = nicht zu ermitteln */
  diffLines?: (file: string) => string[] | null;
  /** Dateien (relativ zur Repo-Wurzel), nach deren Änderung alles läuft (Selbsttest und sein Scope) */
  fullRunFiles?: string[];
  /** Eigenprüfung/Beispiel-Gruppe → Dateien (relativ zu appDir), deren Änderung sie auslöst */
  units: Record<string, string[]>;
  /** zusätzliche Ordner (relativ zur Repo-Wurzel, mit Schrägstrich am Ende), deren .ts-Dateien zählen, z. B. server/tests/ (Standard: src/ der App und src/ der Pakete) */
  extraRoots?: string[];
  /** Übungs-IDs, deren Aufgaben eine der Inhaltsarten enthalten (nur bei Bedarf aufgerufen) */
  blocksWithKinds?: (kinds: string[]) => string[];
  /** geänderte Dateien vorgeben (relativ zur Repo-Wurzel) statt git zu fragen, für Tests und die Probe */
  files?: string[];
}

export function changeScope(opts: ScopeOptions): ChangeScope {
  const root = repoRoot(opts.appDir, opts.root, !!opts.files);
  const app = relative(root, opts.appDir);
  const hubs = opts.hubs ?? [];
  const formatFiles = opts.formatFiles ?? {};
  const blockFiles = opts.blockFiles ?? new Map<string, string[]>();
  const files = opts.files ?? changedFiles(root, app, opts.extraRoots);
  const why: ChangeScope["why"] = { blockFiles: {}, units: {}, kinds: {} };

  const graph = importGraph(root, app);
  const own = (path: string) => join(app, path);
  const harnessFiles = new Set(opts.harness.map(own));
  // Übungen hängen über Hilfsdateien fast immer auch an check.ts: Von einer Themen-Datei aus geht der Graph darum nicht in
  // die Prüflogik hinein (die hat ihre eigene Regel unten); Eigenprüfungen und Prüflogik selbst werden ganz verfolgt.
  const closures = new Map<string, Set<string>>();
  const closure = (start: string, stopAtHarness = false): Set<string> => {
    const key = (stopAtHarness ? "B:" : "A:") + start;
    let seen = closures.get(key);
    if (!seen) closures.set(key, (seen = graph.closure([start], (f) => hubs.includes(f) || (stopAtHarness && harnessFiles.has(f)))));
    return seen;
  };
  const hits = (starts: string[], stopAtHarness = false) => files.filter((f) => starts.some((s) => closure(own(s), stopAtHarness).has(f)));

  const units = new Set<string>();
  for (const [name, starts] of Object.entries(opts.units)) {
    const h = hits(starts);
    if (h.length) { units.add(name); why.units[name] = h; }
  }
  if (!files.length) return { files, blocks: new Set(), units, why };

  // Übungsliste: nur neue oder geänderte Einträge? Dann genügen die Übungen der genannten Themen-Dateien
  const blocks = new Set<string>();
  const listsOk = new Set<string>();
  for (const f of files.filter((x) => (opts.listFiles ?? []).includes(x) && !(opts.fullRunFiles ?? []).includes(x))) {
    const listed = listedFiles(graph.read(f), (opts.diffLines ?? ((x) => diffLines(root, x)))(f), (spec) => resolveImport(root, app, f, spec));
    const topics = listed?.map((x) => relative(app, x));
    if (!topics || !topics.every((t) => blockFiles.has(t))) continue;
    listsOk.add(f);
    for (const t of topics) { blockFiles.get(t)!.forEach((id) => blocks.add(id)); (why.blockFiles[t] ??= []).push(f); }
  }
  const full = files.find((f) => (hubs.includes(f) && !listsOk.has(f)) || (opts.fullRunFiles ?? []).includes(f));
  if (full) return { files, blocks: { all: `${full} geändert` }, units, why };

  const known = new Set<string>();
  for (const [file, ids] of blockFiles) {
    ids.forEach((id) => known.add(id));
    const h = hits([file], true);
    if (h.length) { ids.forEach((id) => blocks.add(id)); (why.blockFiles[file] ??= []).push(...h); }
  }
  // Prüflogik: Format-Dateien nur für Übungen mit dieser Inhaltsart, alles andere betrifft jede Übung
  const harness = new Set(opts.harness.flatMap((h) => [...closure(own(h))]));
  const kinds = new Set<string>();
  for (const f of files) {
    if (!harness.has(f) || listsOk.has(f)) continue;
    const mapped = formatFiles[f];
    if (!mapped) return { files, blocks: { all: `${f} gehört zur Prüflogik` }, units, why };
    mapped.forEach((k) => { kinds.add(k); (why.kinds[k] ??= []).push(f); });
  }
  if (kinds.size && opts.blocksWithKinds) opts.blocksWithKinds([...kinds]).forEach((id) => blocks.add(id));
  // Übungen ohne bekannte Themen-Datei (Werkstatt-Vorlagen): betroffen, wenn sich etwas in packages/ geändert hat, das Übungen erreichen
  const blockReach = new Set([...blockFiles.keys()].flatMap((f) => [...closure(own(f), true)]));
  if (files.some((f) => f.startsWith("packages/") && blockReach.has(f))) (opts.allIds ?? []).filter((id) => !known.has(id)).forEach((id) => blocks.add(id));
  return { files, blocks, units, why };
}

const IMPORT_LINE = /^import \{([^}]*)\} from "([^"]+)";?$/;
const LIST_LINE = /^\.\.\.(?:\w+\()?\(?(\w+)(?: \?\? \[\])?\)*,$/;
/**
 * Themen-Dateien, um die es in den geänderten Zeilen einer Übungsliste geht; null, wenn sich dort etwas anderes geändert hat als
 * Importe, Listenzeilen und Kommentare. Weggefallene Zeilen brauchen keine Prüfung: Die Übungen gibt es nicht mehr, und steht
 * derselbe Name in einer neuen Zeile, zählt diese.
 */
export function listedFiles(source: string, changed: string[] | null, resolveSpec: (spec: string) => string | null): string[] | null {
  if (!changed) return null;
  const nameOf = (part: string) => part.trim().split(/\s+as\s+/).pop()!;
  const fromName = new Map<string, string>();
  for (const line of source.split("\n")) { const m = line.trim().match(IMPORT_LINE); if (m) for (const part of m[1].split(",").filter((x) => x.trim())) fromName.set(nameOf(part), m[2]); }
  const out = new Set<string>();
  for (const line of changed) {
    const text = line.slice(1).trim();
    if (!text || text.startsWith("//")) continue;
    const imp = text.match(IMPORT_LINE), item = text.match(LIST_LINE);
    if (!imp && !item) return null;
    if (!line.startsWith("+")) continue;
    const spec = imp ? imp[2] : fromName.get(item![1]);
    const file = spec ? resolveSpec(spec) : null;
    if (!file) return null;
    out.add(file);
  }
  return [...out];
}

/** Ein Teil einer Liste, z. B. „2/4“ = der zweite von vier (reihum verteilt; alle Teile zusammen ergeben genau die ganze Liste). Ohne Angabe alles. */
export function partOf<T>(list: T[], part: string | undefined): T[] {
  if (!part) return list;
  const m = part.match(/^(\d+)\/(\d+)$/), k = Number(m?.[1]), n = Number(m?.[2]);
  if (!m || k < 1 || k > n) throw new Error(`Teil „${part}“ ungültig, erwartet z. B. 2/4`);
  return list.filter((_, i) => i % n === k - 1);
}

/** Kopfzeilen für die Ausgabe des Schnell-Modus (in allen Apps gleich): was wird geprüft und warum */
export function describeScope(scope: ChangeScope, opts: { item: string; items?: string[]; unitLabels?: Record<string, string> }): string[] {
  const base = (f: string) => f.split("/").pop()!;
  const names = (list: string[]) => [...new Set(list.map(base))].join(", ");
  const lines = [`Schnell-Modus (Vergleich mit ${process.env.SELFTEST_BASIS || "origin/main"} plus Arbeitsstand): ${scope.files.length} geänderte Datei(en)${scope.files.length ? ": " + names(scope.files) : ""}`];
  if (!scope.files.length) return lines;
  if ("all" in scope.blocks) { lines.push(`  ${scope.blocks.all}: voller Lauf.`); return lines; }
  const ids = opts.items ?? [...scope.blocks];
  lines.push(`  ${opts.item}: ${ids.length}${ids.length && ids.length <= 40 ? " (" + ids.join(", ") + ")" : ""}`);
  for (const [file, trigger] of Object.entries(scope.why.blockFiles)) lines.push(`    ${base(file)} ← ${names(trigger)}`);
  for (const [kind, trigger] of Object.entries(scope.why.kinds)) lines.push(`    Inhaltsart ${kind} ← ${names(trigger)}`);
  const units = [...scope.units];
  lines.push(`  Eigenprüfungen: ${units.length ? units.map((u) => `${opts.unitLabels?.[u] ?? u} ← ${names(scope.why.units[u] ?? [])}`).join("; ") : "keine"}`);
  return lines;
}

/** Repo-Wurzel: vorgegeben, bei vorgegebenen Dateien drei Ebenen über packages/kern/scripts, sonst laut git */
export function repoRoot(appDir: string, root?: string, offline = false): string {
  if (root) return root;
  if (offline) return resolve(dirname(new URL(import.meta.url).pathname), "../../..");
  return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: appDir, encoding: "utf8" }).trim();
}

/** Vergleichs-Commit: merge-base mit origin/main bzw. SELFTEST_BASIS, sonst HEAD */
function baseCommit(root: string): string {
  try { return execFileSync("git", ["merge-base", "HEAD", process.env.SELFTEST_BASIS || "origin/main"], { cwd: root, encoding: "utf8" }).trim() || "HEAD"; } catch { return "HEAD"; /* keine Basis: nur Arbeitsstand */ }
}

/** geänderte Zeilen einer Datei gegenüber dem Vergleichs-Commit, mit + oder − davor (null, wenn git nichts liefert, z. B. neue Datei) */
function diffLines(root: string, file: string, basis = baseCommit(root)): string[] | null {
  try {
    const out = execFileSync("git", ["diff", "-U0", basis, "--", file], { cwd: root, encoding: "utf8" });
    const lines = out.split("\n").filter((l) => /^[+-]/.test(l) && !l.startsWith("+++") && !l.startsWith("---"));
    return lines.length ? lines : null;
  } catch { return null; }
}

/**
 * Geänderte Dateien (relativ zur Repo-Wurzel) gegenüber origin/main (merge-base, also auch noch nicht gepushte Commits) plus
 * Arbeitsstand und ungetrackte Dateien; ohne origin/main nur gegenüber HEAD. SELFTEST_BASIS (Commit oder Ref) ersetzt origin/main. Es zählen .ts/.tsx/.json unter src/ der App
 * (app relativ zur Wurzel), unter packages/<paket>/src/ und unter extraRoots; reine Kommentar-Änderungen zählen nicht.
 */
export function changedFiles(root: string, app: string, extraRoots: string[] = []): string[] {
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
  const roots = [app + "/src/", ...extraRoots];
  const relevant = (f: string) => /\.(ts|tsx|json)$/.test(f) && (roots.some((r) => f.startsWith(r)) || /^packages\/[^/]+\/src\//.test(f));
  const untracked = new Set(git(["ls-files", "-o", "--exclude-standard"]));
  const basis = baseCommit(root);
  return [...new Set([...git(["diff", "--name-only", basis]), ...untracked])].filter(relevant).filter((f) => untracked.has(f) || !commentOnly(root, f, basis));
}

export interface ImportGraph {
  /** Quelltext einer Datei (relativ zur Repo-Wurzel; leer, wenn sie fehlt) */
  read(file: string): string;
  /** Dateien, die file direkt importiert (relative Importe, @schule/…, @app/…; Pakete von außen fehlen) */
  importsOf(file: string): string[];
  /** alle Dateien, die starts auch über Umwege importieren; an Dateien mit stop(f) geht es nicht weiter (sie zählen aber mit, Startdateien nie gestoppt) */
  closure(starts: string[], stop?: (file: string) => boolean): Set<string>;
}

/** Import-Graph über die App (app relativ zur Repo-Wurzel) und die Pakete, lazy aufgebaut */
export function importGraph(root: string, app: string): ImportGraph {
  const sources = new Map<string, string>();
  const deps = new Map<string, string[]>();
  const read = (file: string): string => {
    let src = sources.get(file);
    if (src === undefined) { try { src = readFileSync(join(root, file), "utf8"); } catch { src = ""; } sources.set(file, src); }
    return src;
  };
  const importsOf = (file: string): string[] => {
    let out = deps.get(file);
    if (out) return out;
    out = [];
    deps.set(file, out);
    for (const m of read(file).matchAll(/(?:from\s*|import\s*\(\s*|^\s*import\s+)["']([^"']+)["']/gm)) {
      const target = resolveImport(root, app, file, m[1]);
      if (target) out.push(target);
    }
    return out;
  };
  const closure = (starts: string[], stop: (file: string) => boolean = () => false): Set<string> => {
    const seen = new Set<string>();
    const stack = [...starts];
    while (stack.length) {
      const f = stack.pop()!;
      if (seen.has(f)) continue;
      seen.add(f);
      if (!starts.includes(f) && stop(f)) continue;
      stack.push(...importsOf(f));
    }
    return seen;
  };
  return { read, importsOf, closure };
}

/** alle .ts/.tsx-Dateien unter dir (beides relativ zur Repo-Wurzel), ohne Tests (*.test.ts) */
export function sourceFiles(root: string, dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(join(root, d))) {
      const path = join(d, name);
      if (statSync(join(root, path)).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name) && !/\.test\.ts$/.test(name)) out.push(path);
    }
  };
  walk(dir);
  return out;
}

/** Import-Pfad → Datei relativ zur Repo-Wurzel (null = Paket von außen) */
function resolveImport(root: string, app: string, from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith(".")) base = join(dirname(from), spec);
  else if (spec.startsWith("@schule/")) { const [, pkg, ...rest] = spec.split("/"); base = join("packages", pkg, ...rest); }
  else if (spec.startsWith("@app/")) base = join(app, spec.slice(5));
  else return null;
  base = base.replace(/\.js$/, "");
  for (const candidate of [base, base + ".ts", base + ".tsx", join(base, "index.ts"), join(base, "index.tsx")]) {
    if (/\.(ts|tsx|json)$/.test(candidate) && existsSync(join(root, candidate)) && statSync(join(root, candidate)).isFile()) return candidate;
  }
  return null;
}

/** Ändert der Diff nur Kommentare und Leerzeilen? */
function commentOnly(root: string, file: string, basis: string): boolean {
  if (!/\.(ts|tsx)$/.test(file)) return false;
  const lines = diffLines(root, file, basis);
  return !!lines && lines.every((l) => { const t = l.slice(1).trim(); return !t || t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("/**"); });
}

/** Themen-Dateien in <blocksDir> (Standard src/content/blocks) mit ihren exportierten Übungs-IDs (Listen von BlockDefs) */
export async function blockFileIds(appDir: string, blocksDir = "src/content/blocks", skip = ["index.ts", "registry.ts"]): Promise<Map<string, string[]>> {
  const dir = join(appDir, blocksDir);
  const out = new Map<string, string[]>();
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".ts") && !skip.includes(f))) {
    const mod = (await import(resolve(dir, name))) as Record<string, unknown>;
    const ids = new Set<string>();
    for (const value of Object.values(mod)) {
      if (!Array.isArray(value)) continue;
      for (const def of value) if (def && typeof def === "object" && typeof (def as { id?: unknown }).id === "string" && typeof (def as { generate?: unknown }).generate === "function") ids.add((def as { id: string }).id);
    }
    if (ids.size) out.set(`${blocksDir}/${name}`, [...ids]);
  }
  return out;
}
