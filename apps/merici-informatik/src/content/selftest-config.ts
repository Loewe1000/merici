/// <reference types="node" />
// Schnell-Modus des Selbsttests (selftest.ts --changed) für Informatik: Welche Übungen hängen an den Dateien, die gegenüber origin/main
// geändert sind? Geänderte Dateien, Kommentar-Filter und Import-Graph kommen aus dem gemeinsamen Baustein
// packages/kern/scripts/selftest-scope.ts; hier stehen nur die Listen und die Zuordnung Datei → Übung, die bei Informatik anders
// ist als bei Mathe und Physik (keine Themen-Dateien mit Block-Listen, sondern Übungs-ids im Code).
//
//   · Änderungen nur an Kommentaren oder Leerzeilen zählen nicht.
//   · Die Übung steckt in der Datei, die ihre id als String-Literal enthält (Generator-Datei; auch Hilfsdateien mit der id im
//     Code, z. B. brailleHilfe.ts). Betroffen ist die Übung, wenn diese Datei oder etwas, das sie (auch über Umwege) importiert,
//     geändert ist. katalog.ts, defs.ts, index.ts, … gelten als Knoten, über die der Graph nicht weitergeht (sie importieren alle).
//   · Prüflogik und Sammeldateien (ALLE_DATEIEN) betreffen alle Übungen, ebenso jede Datei, die die Prüflogik (diagnose.ts, …)
//     importiert und selbst keine id nennt (z. B. zahlen.ts, codes.ts, hexPruefen.ts).
//   · Format P (Programmieren): programm.ts und alles unter packages/kurse/src betreffen nur die P-Übungen.
//   · Oberfläche (src/ui), Server und Doku lösen nichts aus.
import { join, relative } from "node:path";
import { changedFiles, importGraph, repoRoot, sourceFiles } from "@schule/kern/scripts/selftest-scope";

/** Dateien (relativ zu apps/merici-informatik), bei deren Änderung jede Übung geprüft wird: Prüflogik, Sammel- und Registry-Dateien, Selbsttest */
export const ALLE_DATEIEN = [
  "src/content/kodier/pruefen.ts",
  "src/content/kodier/diagnose.ts",
  "src/content/kodier/antworten.ts",
  "src/content/kodier/aufgaben.ts",
  "src/content/kodier/zusammenfassung.ts",
  "src/content/kodier/defs.ts",
  "src/content/kodier/luecken.ts",
  "src/content/check.ts",
  "src/content/gemeinsam.selftest.ts",
  "src/content/kodier/katalog.ts",
  "src/content/registry.ts",
  "src/content/blocks/index.ts",
  "src/content/catalog.ts",
  "src/content/index.ts",
  "src/content/types.ts",
  "src/content/selftest.ts",
  "src/content/selftest-config.ts",
  "../../packages/kern/scripts/selftest-scope.ts",
];

/** Knoten, über die der Graph nicht weitergeht (sie importieren alle Generatoren) */
const HUBS = ["src/content/kodier/katalog.ts", "src/content/kodier/defs.ts", "src/content/blocks/index.ts", "src/content/catalog.ts", "src/content/index.ts"];

/** Nur die Programmier-Übungen (Format P) betreffen diese Dateien (zusätzlich alles unter packages/kurse/src) */
const P_DATEIEN = ["src/content/kodier/programm.ts"];

export interface ScopeBlock {
  id: string;
  format: string;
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

const LITERAL = /["'`]([a-z][a-z0-9]*(?:-[a-z0-9]+)+)["'`]/g;

export function changeScope(opts: {
  /** Ordner apps/merici-informatik */
  appDir: string;
  /** alle Übungen (id und Format) */
  blocks: ScopeBlock[];
  /** geänderte Dateien vorgeben (relativ zur Repo-Wurzel) statt git zu fragen, für Tests */
  files?: string[];
}): ChangeScope {
  const root = repoRoot(opts.appDir);
  const app = relative(root, opts.appDir);
  const own = (path: string) => join(app, path);
  const files = opts.files ? [...new Set(opts.files)] : changedFiles(root, app, ["packages/kern/scripts/"]);

  const { read, closure: graphClosure } = importGraph(root, app);
  const hubs = new Set(HUBS.map(own));
  /** alle Dateien, die start (auch über Umwege) importiert; Knoten (HUBS) zählen mit, werden aber nicht weiterverfolgt */
  const closure = (starts: string[]) => graphClosure(starts, (f) => hubs.has(f));

  // id → Dateien, die die id als String-Literal enthalten (ohne Prüflogik und Sammeldateien)
  const alle = new Set(ALLE_DATEIEN.map(own));
  const pDateien = new Set(P_DATEIEN.map(own));
  const known = new Set(opts.blocks.map((b) => b.id));
  const startsOf = new Map<string, string[]>();
  const nennt = new Set<string>(); // Dateien mit mindestens einer id
  for (const file of sourceFiles(root, own("src/content"))) {
    if (alle.has(file) || pDateien.has(file)) continue;
    for (const m of read(file).matchAll(LITERAL)) {
      if (!known.has(m[1])) continue;
      nennt.add(file);
      const list = startsOf.get(m[1]) ?? [];
      if (!list.includes(file)) list.push(file);
      startsOf.set(m[1], list);
    }
  }

  const alleIds = opts.blocks.map((b) => b.id);
  const pIds = opts.blocks.filter((b) => b.format === "P").map((b) => b.id);
  const idClosures = new Map<string, Set<string>>();
  const idClosure = (id: string): Set<string> => {
    let c = idClosures.get(id);
    if (!c) {
      // P-Übungen laufen mit der Kurs-Engine: programm.ts und was es importiert gehört dazu
      const starts = [...(startsOf.get(id) ?? []), ...(pIds.includes(id) ? [...pDateien] : [])];
      c = closure(starts);
      idClosures.set(id, c);
    }
    return c;
  };
  // Prüflogik: alles, was sie importiert (ohne Knoten, ohne P-Teil)
  const harness = closure([...alle].filter((f) => !hubs.has(f) && !/selftest/.test(f)).concat(["src/content/registry.ts", "src/content/blocks/index.ts", "src/content/types.ts"].map(own)));
  const inKurse = (f: string) => f.startsWith("packages/kurse/src/");

  const ids = new Set<string>();
  const gruende: ScopeGrund[] = [];
  const ignoriert: string[] = [];
  let all = false;
  for (const f of files) {
    const kurz = f.startsWith(app + "/") ? f.slice(app.length + 1) : f;
    if (alle.has(f)) { all = true; gruende.push({ file: f, ids: "all", why: "Prüflogik oder Sammeldatei" }); continue; }
    if (pDateien.has(f) || inKurse(f)) {
      gruende.push({ file: f, ids: pIds, why: "Kurs-Engine, betrifft die Programmier-Übungen (Format P)" });
      pIds.forEach((id) => ids.add(id));
      continue;
    }
    const treffer = alleIds.filter((id) => idClosure(id).has(f));
    if (!nennt.has(f) && harness.has(f)) {
      // Teil der Prüflogik ohne eigene id (z. B. zahlen.ts, codes.ts, hexPruefen.ts): wirkt auf alle Übungen
      all = true;
      gruende.push({ file: f, ids: "all", why: "wird von der Prüflogik importiert und nennt keine Übung" });
      continue;
    }
    if (treffer.length) {
      treffer.forEach((id) => ids.add(id));
      const eigen = alleIds.filter((id) => startsOf.get(id)?.includes(f));
      gruende.push({ file: f, ids: treffer, why: eigen.length ? `nennt ${eigen.length} Übung(en)${treffer.length > eigen.length ? `, ${treffer.length - eigen.length} weitere importieren sie` : ""}` : "wird von Generator-Dateien importiert" });
      continue;
    }
    ignoriert.push(kurz);
  }
  if (all) alleIds.forEach((id) => ids.add(id));
  return { files, ids, all, gruende, ignoriert };
}
