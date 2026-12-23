/// <reference types="node" />
// Schnell-Modus des Selbsttests (selftest.ts --changed) für die Sprach-Apps: Welche Übungen hängen an den Dateien, die gegenüber
// origin/main geändert sind? Geänderte Dateien, Kommentar-Filter und Import-Graph kommen aus dem gemeinsamen Baustein
// packages/kern/scripts/selftest-scope.ts; hier steht nur die Zuordnung Datei → Übung.
//
// Die Übungen stehen in der App (apps/merici-<fach>/src/kapitel), die Prüflogik im gemeinsamen Teil (packages/sprachen/src/content).
//   · Änderungen nur an Kommentaren oder Leerzeilen zählen nicht.
//   · Kapiteldatei geändert (oder etwas, das sie auch über Umwege importiert): nur die Übungen, die an ihr hängen. An einer Datei
//     hängen die Übungen, deren Katalogeinträge sie exportiert (Sammeldateien, die Einträge nur weiterreichen, zählen dabei nicht).
//   · Prüflogik geändert (alles unter packages/sprachen/src/content und alles, was der Selbsttest von dort importiert): alle Übungen.
//   · kapitel/index.ts (Gliederung, Stichwörter, Entwürfe) oder eine Datei in kapitel/, die sich keiner Übung zuordnen lässt: alle.
//   · Oberfläche, Server, andere Apps und Doku lösen nichts aus.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { changedFiles, importGraph, repoRoot, sourceFiles } from "@schule/kern/scripts/selftest-scope";

/** gemeinsamer Teil der Sprach-Apps (@app), relativ zur Repo-Wurzel */
const PAKET = "packages/sprachen";
const PRUEFLOGIK = `${PAKET}/src/content/`;
const SCOPE_DATEI = "packages/kern/scripts/selftest-scope.ts";

/**
 * Ordner der App, deren Übungen geprüft werden: das Ziel von @fach/* in der tsconfig des Arbeitsordners. In einer App ist das sie
 * selbst, in packages/sprachen die dort eingetragene App.
 */
export function fachOrdner(cwd = process.cwd()): string {
  const config = JSON.parse(readFileSync(join(cwd, "tsconfig.json"), "utf8")) as { compilerOptions?: { paths?: Record<string, string[]> } };
  const ziel = config.compilerOptions?.paths?.["@fach/*"]?.[0];
  if (!ziel) throw new Error(`Kein Pfad @fach/* in ${join(cwd, "tsconfig.json")}: den Selbsttest aus einem App-Ordner starten.`);
  return resolve(cwd, ziel.replace(/\*$/, ""));
}

/** Warum eine geänderte Datei Übungen auslöst (für die Ausgabe) */
export interface ScopeGrund {
  file: string;
  /** "all" = jede Übung */
  ids: string[] | "all";
  why: string;
}

export interface ChangeScope {
  /** geänderte Dateien (ohne reine Kommentar-Änderungen), relativ zur Repo-Wurzel */
  files: string[];
  /** Übungen, die geprüft werden sollen */
  ids: Set<string>;
  /** true = alle Übungen */
  all: boolean;
  /** je geänderter Datei, die etwas auslöst: warum */
  gruende: ScopeGrund[];
  /** geänderte Dateien, die nichts auslösen */
  ignoriert: string[];
}

/** ids der Katalogeinträge, die eine Datei exportiert (Listen oder einzelne Einträge) */
async function exportierteIds(file: string): Promise<string[]> {
  const modul = (await import(pathToFileURL(file).href)) as Record<string, unknown>;
  const ids: string[] = [];
  for (const wert of Object.values(modul)) {
    for (const e of Array.isArray(wert) ? wert : [wert]) {
      const eintrag = e as { id?: unknown; generator?: unknown } | null;
      if (eintrag && typeof eintrag === "object" && typeof eintrag.id === "string" && typeof eintrag.generator === "function") ids.push(eintrag.id);
    }
  }
  return ids;
}

export async function changeScope(opts: {
  /** Ordner der App, z. B. …/apps/merici-englisch */
  appDir: string;
  /** alle Übungen der App */
  blocks: readonly { id: string }[];
  /** geänderte Dateien vorgeben (relativ zur Repo-Wurzel) statt git zu fragen, für Tests */
  files?: string[];
}): Promise<ChangeScope> {
  const root = repoRoot(opts.appDir);
  const app = relative(root, opts.appDir);
  const kapitel = join(app, "src/kapitel");
  const index = join(kapitel, "index.ts");
  const files = opts.files ? [...new Set(opts.files)] : changedFiles(root, app, ["packages/kern/scripts/"]);

  // Der Graph läuft mit dem Paket als Basis: So stimmt @app/*. @fach/* löst er nicht auf, das ergänzt `importe`.
  const graph = importGraph(root, PAKET);
  const importe = (file: string): string[] => {
    const fach = [...graph.read(file).matchAll(/["']@fach\/([^"']+)["']/g)].flatMap((m) => {
      const basis = join(app, m[1]);
      return [basis, `${basis}.ts`, join(basis, "index.ts")].filter((f) => f.endsWith(".ts") && existsSync(join(root, f))).slice(0, 1);
    });
    return [...graph.importsOf(file), ...fach];
  };
  const huelle = (starts: string[]): Set<string> => {
    const gesehen = new Set<string>();
    const offen = [...starts];
    while (offen.length) {
      const f = offen.pop()!;
      if (gesehen.has(f)) continue;
      gesehen.add(f);
      // Die Sammeldatei der Kapitel importiert alles: nicht weiterverfolgen
      if (f !== index) offen.push(...importe(f));
    }
    return gesehen;
  };

  const alleIds = opts.blocks.map((b) => b.id);
  const bekannt = new Set(alleIds);
  const exporte = new Map<string, string[]>(); // Übung → Dateien, die ihren Eintrag exportieren
  const huellen = new Map<string, Set<string>>();
  for (const file of sourceFiles(root, kapitel)) {
    if (file === index) continue;
    const eigene = (await exportierteIds(join(root, file))).filter((id) => bekannt.has(id));
    if (!eigene.length) continue;
    huellen.set(file, huelle([file]));
    for (const id of new Set(eigene)) exporte.set(id, [...(exporte.get(id) ?? []), file]);
  }
  // Eine Sammeldatei (z. B. kapitel/de6-1.ts) reicht Einträge ihrer Teildateien nur weiter: Die Übung hängt an ihrer Teildatei
  // und allem, was diese importiert, dazu an der Sammeldatei selbst, aber nicht an den anderen Teildateien.
  const hinter = new Map<string, Set<string>>(); // Übung → Dateien, an denen sie hängt
  for (const [id, dateien] of exporte) {
    const teile = dateien.filter((f) => !dateien.some((g) => g !== f && huellen.get(f)!.has(g)));
    hinter.set(id, new Set([...dateien, ...(teile.length ? teile : dateien).flatMap((f) => [...huellen.get(f)!])]));
  }
  const pruefung = graph.closure([`${PRUEFLOGIK}selftest.ts`]);

  const ids = new Set<string>();
  const gruende: ScopeGrund[] = [];
  const ignoriert: string[] = [];
  let all = false;
  const alles = (file: string, why: string) => { all = true; gruende.push({ file, ids: "all", why }); };
  for (const f of files) {
    if (f === SCOPE_DATEI || f.startsWith(PRUEFLOGIK) || pruefung.has(f)) { alles(f, "Prüflogik"); continue; }
    if (f === index) { alles(f, "Gliederung der App"); continue; }
    const treffer = alleIds.filter((id) => hinter.get(id)?.has(f));
    if (treffer.length) {
      treffer.forEach((id) => ids.add(id));
      gruende.push({ file: f, ids: treffer, why: "Übungen hängen daran" });
      continue;
    }
    if (f.startsWith(`${kapitel}/`)) { alles(f, "Kapiteldatei ohne zuordenbare Übung"); continue; }
    ignoriert.push(f.startsWith(`${app}/`) ? f.slice(app.length + 1) : f);
  }
  // Übungen ohne bekannte Kapiteldatei (direkt in der Sammeldatei): prüfen, sobald sich überhaupt Kapitel ändern
  if (files.some((f) => f.startsWith(`${dirname(index)}/`))) alleIds.filter((id) => !hinter.has(id)).forEach((id) => ids.add(id));
  if (all) alleIds.forEach((id) => ids.add(id));
  return { files, ids, all, gruende, ignoriert };
}
