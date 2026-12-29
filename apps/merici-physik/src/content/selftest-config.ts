// Einstellungen des Schnell-Modus (selftest.ts --changed) für Physik; Regeln in packages/kern/scripts/selftest-scope.ts, Tests dort.
// Eigene Datei ohne Inhalts-Importe, damit auch die Tests des Bausteins diese Einstellungen laden können.

/** Eigenprüfungen und Beispiel-Gruppen → Dateien (relativ zu apps/merici-physik), deren Änderung sie im Schnell-Modus auslöst */
export const UNIT_FILES: Record<string, string[]> = {
  beispiele: [...["devSamples", "formatSamples", "shareSamples", "constrSamples", "chanceSamples", "sketchSamples", "solid3Samples"].map((n) => `../../packages/luecken/src/ui/${n}.ts`), "src/ui/flowSamples.ts", "src/ui/physikSamples.ts", "src/ui/physikSamplesSim.ts", "src/content/physik/simMessen.ts", "src/content/physik/simMessenWelle.ts", "src/content/physik/simMessenSchaltung.ts", "src/content/physik/simMessenQuanten.ts"],
  formate: ["src/content/formats.selftest.ts"],
  bildschluessel: ["src/content/imagekey.selftest.ts"],
  rundreise: ["../../packages/luecken/src/roundtrip.selftest.ts"],
  zufall: ["../../packages/luecken/src/content/chance.selftest.ts"],
  einheiten: ["../../packages/luecken/src/content/si.selftest.ts", "../../packages/luecken/src/content/si.ts"],
  einheitentastatur: ["src/content/einheitentastatur.selftest.ts", "../../packages/luecken/src/ui/content/einheitenBelegung.ts", "../../packages/luecken/src/ui/content/einheitenFeld.ts", "../../packages/luecken/src/content/si.ts"],
  ausgleich: ["../../packages/luecken/src/content/fit.selftest.ts", "../../packages/luecken/src/content/fit.ts"],
  physik: ["src/content/physik.selftest.ts"],
  physikformate: ["src/content/physik/formate.selftest.ts"],
  physikzeichnen: ["src/content/physik/zeichnen.selftest.ts"],
  physikschaltung: ["src/content/physik/schaltung.selftest.ts"],
  simulation: ["src/sim/sim.selftest.ts", "src/sim/welle.selftest.ts", "src/sim/schaltung.selftest.ts", "src/sim/quanten.selftest.ts"],
  koerper: ["../../packages/luecken/src/content/solid3.selftest.ts"],
  flow: ["src/content/flow.selftest.ts"],
  physiksprache: ["src/content/physiksprache.selftest.ts"],
  "energie-uebungen": ["src/content/energie-uebungen.selftest.ts"],
  "energie-6-neu": ["src/content/energie-6-neu.selftest.ts"],
  "energie-r7": ["src/content/energie-r7.selftest.ts"],
  "energie-r8": ["src/content/energie-r8.selftest.ts"],
  "energie-r9c12": ["src/content/energie-r9c12.selftest.ts"],
  "energie-nennen": ["src/content/energie-8-nennen.selftest.ts"],
  "energie-saetze": ["src/content/energie-9-saetze.selftest.ts"],
  kettenbau: ["src/content/kettenbau.selftest.ts"],
  "kaesten-pool": ["src/content/kaesten-pool.selftest.ts"],
  // eigene Skripte (test:content ruft sie nacheinander auf; im Schnell-Modus startet selftest.ts sie bei Bedarf, siehe EXTERNAL)
  freitextResolve: ["src/ui/freitextResolve.selftest.ts"],
  kisatzResolve: ["src/ui/kisatzResolve.selftest.ts"],
  "freitext-datenschutz": ["src/content/freitext-datenschutz.selftest.ts", "src/ui/freitextDatenschutz.selftest.ts"],
  tippRegel: ["src/ui/content/tippRegel.selftest.ts"],
};
/** Eigene Selbsttest-Skripte (wie in test:content), im Schnell-Modus bei Bedarf als Kindprozess gestartet */
export const EXTERNAL: Record<string, { file: string; cssStub?: boolean }> = {
  freitextResolve: { file: "src/ui/freitextResolve.selftest.ts" },
  kisatzResolve: { file: "src/ui/kisatzResolve.selftest.ts" },
  "freitext-datenschutz": { file: "src/content/freitext-datenschutz.selftest.ts", cssStub: true },
  tippRegel: { file: "src/ui/content/tippRegel.selftest.ts" },
};
/** Prüflogik, an der jede Übung hängt */
export const HARNESS = ["../../packages/luecken/src/content/check.ts", "../../packages/luecken/src/content/fach.ts", "src/content/check.ts", "src/content/taskcheck.ts", "src/content/session.ts", "../../packages/luecken/src/content/lint.selftest.ts", "../../packages/luecken/src/content/names.selftest.ts"];
/** Knoten, über die der Graph nicht weitergeht (sie importieren alle Übungen) */
export const HUBS = ["apps/merici-physik/src/content/blocks/registry.ts", "apps/merici-physik/src/content/blocks/index.ts", "apps/merici-physik/src/content/index.ts"];
/** Übungsliste unter den Knoten: neue Import- und Listenzeilen betreffen nur die genannten Themen-Dateien, alles andere darin alle Übungen */
export const LIST_FILES = ["apps/merici-physik/src/content/blocks/index.ts"];
/** Änderung = voller Lauf */
export const FULL_RUN_FILES = ["apps/merici-physik/src/content/selftest.ts", "apps/merici-physik/src/content/selftest-config.ts", "packages/kern/scripts/selftest-scope.ts"];

