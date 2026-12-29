// Tests des Schnell-Modus-Bausteins (selftest-scope.ts) mit vorgegebenen Dateien (Option files), ohne git: npx tsx --test scripts/selftest-scope.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { changeScope, describeScope, importGraph, listedFiles, partOf, repoRoot, sourceFiles } from "./selftest-scope.ts";
import * as phys from "../../../apps/merici-physik/src/content/selftest-config.ts";
import * as mathe from "../../../apps/merici-mathe/src/content/selftest-config.ts";

const repo = resolve(import.meta.dirname, "../../..");
const dir = (app: string) => resolve(repo, "apps", app);
const sorted = (set: Set<string>) => [...set].sort();

// ---- Physik (echte Einstellungen aus selftest-config.ts, Themen-Dateien als Beispiel-Zuordnung)
const physScope = (files: string[]) => changeScope({
  appDir: dir("merici-physik"), root: repo, files, harness: phys.HARNESS, units: phys.UNIT_FILES, hubs: phys.HUBS, fullRunFiles: phys.FULL_RUN_FILES,
  blockFiles: new Map([["src/content/blocks/energie-1-arten.ts", ["arten-a", "arten-b"]], ["src/content/blocks/energie-9-saetze.ts", ["saetze-a"]]]),
  allIds: ["arten-a", "arten-b", "saetze-a", "werkstatt-x"],
});

test("Physik: nichts geändert, nichts zu prüfen", () => {
  const s = physScope([]);
  assert.equal((s.blocks as Set<string>).size, 0);
  assert.equal(s.units.size, 0);
});
test("Physik: Oberfläche löst nichts aus", () => {
  const s = physScope(["apps/merici-physik/src/ui/App.tsx"]);
  assert.equal((s.blocks as Set<string>).size, 0);
  assert.equal(s.units.size, 0);
});
test("Physik: Themen-Datei betrifft nur ihre Übungen", () => {
  const s = physScope(["apps/merici-physik/src/content/blocks/energie-1-arten.ts"]);
  assert.deepEqual(sorted(s.blocks as Set<string>), ["arten-a", "arten-b"]);
});
test("Physik: Prüflogik und Hubs betreffen alles", () => {
  assert.ok("all" in physScope(["apps/merici-physik/src/content/check.ts"]).blocks);
  assert.ok("all" in physScope(["apps/merici-physik/src/content/blocks/registry.ts"]).blocks);
  assert.ok("all" in physScope(["apps/merici-physik/src/content/selftest.ts"]).blocks);
  assert.ok("all" in physScope(["packages/kern/scripts/selftest-scope.ts"]).blocks);
});
test("Physik: Eigenprüfung läuft bei Änderung ihrer Datei", () => {
  const s = physScope(["apps/merici-physik/src/content/kaesten-pool.selftest.ts"]);
  assert.deepEqual(sorted(s.units), ["kaesten-pool"]);
  assert.equal((s.blocks as Set<string>).size, 0);
});
test("Physik: separate Skripte (Freitext, Tipp-Regel) werden einzeln ausgelöst", () => {
  const resolve1 = physScope(["apps/merici-physik/src/ui/freitextResolve.ts"]).units;
  assert.ok(resolve1.has("freitextResolve") && !resolve1.has("kisatzResolve") && !resolve1.has("tippRegel"));
  assert.ok(physScope(["apps/merici-physik/src/ui/content/tippRegel.ts"]).units.has("tippRegel"));
});
test("Physik: Beispiele aus packages/luecken lösen die Beispiel-Gruppe aus", () => {
  assert.ok(physScope(["packages/luecken/src/ui/devSamples.ts"]).units.has("beispiele"));
});

// ---- Mathe (echte Einstellungen aus selftest-config.ts)
const matheScope = (files: string[], asked: string[][] = []) => changeScope({
  appDir: dir("merici-mathe"), root: repo, files, harness: mathe.HARNESS, formatFiles: mathe.FORMAT_FILES, hubs: mathe.HUBS,
  fullRunFiles: mathe.FULL_RUN_FILES, units: mathe.UNIT_FILES,
  blockFiles: new Map([["src/content/blocks/k1-zahlen.ts", ["z1"]], ["src/content/blocks/k1-daten.ts", ["d1"]]]),
  allIds: ["z1", "d1", "w1"],
  blocksWithKinds: (kinds) => { asked.push(kinds); return ["d1"]; },
});
test("Mathe: Format-Datei betrifft nur Übungen mit dieser Inhaltsart", () => {
  const asked: string[][] = [];
  const s = matheScope(["packages/luecken/src/content/eqchain.ts"], asked);
  assert.deepEqual(asked, [["eqchain"]]);
  assert.deepEqual(sorted(s.blocks as Set<string>), ["d1"]);
});
test("Mathe: check.ts betrifft alles, Themen-Datei nur ihre Übungen, Eigenprüfung einzeln", () => {
  assert.ok("all" in matheScope(["apps/merici-mathe/src/content/check.ts"]).blocks);
  assert.deepEqual(sorted(matheScope(["apps/merici-mathe/src/content/blocks/k1-zahlen.ts"]).blocks as Set<string>), ["z1"]);
  assert.deepEqual(sorted(matheScope(["apps/merici-mathe/src/content/formats.selftest.ts"]).units), ["formate"]);
  assert.ok("all" in matheScope(["apps/merici-mathe/src/content/selftest-config.ts"]).blocks);
});

// ---- Übungsliste (blocks/index.ts): nur Einträge geändert → nur deren Übungen
const LISTE = "apps/merici-mathe/src/content/blocks/index.ts";
const listScope = (diff: string[] | null, files = [LISTE]) => changeScope({
  appDir: dir("merici-mathe"), root: repo, files, harness: mathe.HARNESS, formatFiles: mathe.FORMAT_FILES, hubs: mathe.HUBS, listFiles: mathe.LIST_FILES,
  fullRunFiles: mathe.FULL_RUN_FILES, units: mathe.UNIT_FILES, diffLines: () => diff,
  blockFiles: new Map([["src/content/blocks/k1-zahlen.ts", ["z1"]], ["src/content/blocks/k1-daten.ts", ["d1"]]]), allIds: ["z1", "d1"],
});
test("Übungsliste: neue Einträge betreffen nur ihre Übungen", () => {
  assert.deepEqual(sorted(listScope(['+import { zahlenBlocks } from "./k1-zahlen";', "+  ...zahlenBlocks,", "+  // Kommentar"]).blocks as Set<string>), ["z1"]);
  assert.deepEqual(sorted(listScope(["+  ...completeF7Blocks(zahlenBlocks ?? []),", "-  ...zahlenBlocks,"]).blocks as Set<string>), ["z1"], "Hülle geändert");
  assert.deepEqual(sorted(listScope(["+  ...datenBlocks,"], [LISTE, "apps/merici-mathe/src/content/blocks/k1-zahlen.ts"]).blocks as Set<string>), ["d1", "z1"]);
  assert.equal((listScope(['-import { altBlocks } from "./k1-alt";', "-  ...altBlocks,"]).blocks as Set<string>).size, 0, "nur weggefallen");
});
test("Übungsliste: alles andere darin betrifft jede Übung", () => {
  for (const diff of [null, ["+  byId.set(def.id, def);"], ["-  if (def.raetsel) meldeRaetsel(def.id);"], ["+  ...unbekanntBlocks,"], ['+import { x } from "./gibtsnicht";'], ['+import { templateBlockDef } from "@schule/luecken/src/content/workshop/template";']])
    assert.ok("all" in listScope(diff).blocks, String(diff));
  assert.ok("all" in listScope(["+  ...zahlenBlocks,"], [LISTE, "apps/merici-mathe/src/content/check.ts"]).blocks, "Prüflogik zählt weiter");
  assert.ok("all" in listScope(["+  ...zahlenBlocks,"], [LISTE, "apps/merici-mathe/src/content/blocks/registry.ts"]).blocks, "anderer Knoten zählt weiter");
});
test("listedFiles: jede Listenzeile der echten Übungslisten wird erkannt", () => {
  for (const app of ["merici-mathe", "merici-physik"]) {
    const source = importGraph(repo, `apps/${app}`).read(`apps/${app}/src/content/blocks/index.ts`);
    const start = source.indexOf("export const blockDefs"), lines = source.slice(source.indexOf("\n", start) + 1, source.indexOf("\n];", start)).split("\n");
    for (const line of lines.filter((l) => l.trim() && !l.trim().startsWith("//"))) assert.equal(listedFiles(source, ["+" + line], (s) => s)?.length, 1, `${app}: ${line}`);
  }
});
test("partOf: alle Teile zusammen ergeben genau die Liste", () => {
  const list = Array.from({ length: 23 }, (_, i) => i);
  assert.deepEqual([1, 2, 3, 4].flatMap((k) => partOf(list, `${k}/4`)).sort((a, b) => a - b), list);
  assert.deepEqual(partOf(list, undefined), list);
  for (const bad of ["0/4", "5/4", "x", "1"]) assert.throws(() => partOf(list, bad));
});

// ---- Bausteine
test("repoRoot: ohne git bei vorgegebenen Dateien die Wurzel über packages/kern", () => {
  assert.equal(repoRoot(dir("merici-mathe"), undefined, true), repo);
  assert.equal(repoRoot(dir("merici-mathe"), "/x"), "/x");
});
test("importGraph: @schule/… und relative Importe, Halt an Knoten", () => {
  const g = importGraph(repo, "apps/merici-mathe");
  assert.ok(g.importsOf("apps/merici-mathe/src/content/selftest.ts").includes("packages/kern/scripts/selftest-scope.ts"));
  const hub = "apps/merici-mathe/src/content/index.ts";
  const full = g.closure(["apps/merici-mathe/src/content/selftest.ts"]);
  const stopped = g.closure(["apps/merici-mathe/src/content/selftest.ts"], (f) => f === hub);
  assert.ok(full.has(hub) && stopped.has(hub));
  assert.ok(stopped.size < full.size);
  assert.ok(g.closure([hub], (f) => f === hub).size > 1, "Startdatei wird nie gestoppt");
});
test("sourceFiles: .ts/.tsx ohne Tests", () => {
  const list = sourceFiles(repo, "packages/kern/scripts");
  assert.ok(list.includes("packages/kern/scripts/selftest-scope.ts"));
  assert.ok(!list.some((f) => f.endsWith(".test.ts")));
});

test("describeScope: Kopfzeilen nennen Dateien, Grund und Ergebnis", () => {
  const s = physScope(["apps/merici-physik/src/content/blocks/energie-1-arten.ts"]);
  const text = describeScope(s, { item: "Übungen" }).join("\n");
  assert.match(text, /1 geänderte Datei/);
  assert.match(text, /Übungen: 2 \(arten-a, arten-b\)/);
  assert.match(describeScope(physScope([]), { item: "Übungen" }).join(""), /0 geänderte/);
  assert.match(describeScope(physScope(["apps/merici-physik/src/content/check.ts"]), { item: "Übungen" }).join("\n"), /voller Lauf/);
});
