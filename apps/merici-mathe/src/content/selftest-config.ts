// Einstellungen des Schnell-Modus (selftest.ts --changed) für Mathe; Regeln in packages/kern/scripts/selftest-scope.ts, Tests dort.
// Eigene Datei ohne Inhalts-Importe, damit auch die Tests des Bausteins diese Einstellungen laden können.

/** Eigenprüfungen und Beispiel-Gruppen → Dateien (relativ zu apps/merici-mathe), deren Änderung sie im Schnell-Modus auslöst */
export const UNIT_FILES: Record<string, string[]> = {
  beispiele: ["devSamples", "formatSamples", "shareSamples", "constrSamples", "chanceSamples", "sketchSamples", "solid3Samples"].map((n) => `../../packages/luecken/src/ui/${n}.ts`),
  formate: ["src/content/formats.selftest.ts"],
  termwertkette: ["src/content/evalchain.selftest.ts"],
  bildschluessel: ["src/content/imagekey.selftest.ts"],
  rundreise: ["../../packages/luecken/src/roundtrip.selftest.ts"],
  zufall: ["../../packages/luecken/src/content/chance.selftest.ts"],
  verfahren: ["src/content/methods.selftest.ts"],
  schriftlich: ["src/content/written.selftest.ts"],
  koerper: ["../../packages/luecken/src/content/solid3.selftest.ts"],
};
/** Prüflogik, an der jede Übung hängt (Ausnahme: FORMAT_FILES) */
export const HARNESS = ["../../packages/luecken/src/content/check.ts", "../../packages/luecken/src/content/fach.ts", "src/content/check.ts", "src/content/taskcheck.ts", "src/content/session.ts", "../../packages/luecken/src/content/lint.selftest.ts", "../../packages/luecken/src/content/names.selftest.ts"];
/** Format-Dateien der Prüflogik (relativ zur Repo-Wurzel) → Inhaltsarten (Content.t bzw. gap): betreffen nur Übungen mit dieser Inhaltsart */
export const FORMAT_FILES: Record<string, string[]> = {
  "packages/luecken/src/content/eqchain.ts": ["eqchain"],
  "packages/luecken/src/content/evalchain.ts": ["eqchain"],
  "packages/luecken/src/content/opchain.ts": ["opchain"],
  "packages/luecken/src/content/knobel/anordnung.ts": ["knobel"],
  "packages/luecken/src/content/knobel/aufgabe.ts": ["knobel"],
  "packages/luecken/src/content/knobel/brett.ts": ["knobel"],
  "packages/luecken/src/content/knobel/fach.ts": ["knobel"],
  "packages/luecken/src/content/knobel/figuren.ts": ["knobel"],
  "packages/luecken/src/content/knobel/index.ts": ["knobel"],
  "packages/luecken/src/content/knobel/maengel.ts": ["knobel"],
  "packages/luecken/src/content/knobel/rechnen.ts": ["knobel"],
  "packages/luecken/src/content/knobel/regeln.ts": ["knobel"],
  "packages/luecken/src/content/knobel/text.ts": ["knobel"],
  "packages/luecken/src/content/knobel/typen.ts": ["knobel"],
  "packages/luecken/src/content/knobel/zellen.ts": ["knobel"],
};
/** Knoten, über die der Graph nicht weitergeht (sie importieren alle Übungen) */
export const HUBS = ["apps/merici-mathe/src/content/blocks/registry.ts", "apps/merici-mathe/src/content/blocks/index.ts", "apps/merici-mathe/src/content/index.ts"];
/** Übungsliste unter den Knoten: neue Import- und Listenzeilen betreffen nur die genannten Themen-Dateien, alles andere darin alle Übungen */
export const LIST_FILES = ["apps/merici-mathe/src/content/blocks/index.ts"];
/** Änderung = voller Lauf */
export const FULL_RUN_FILES = ["apps/merici-mathe/src/content/selftest.ts", "apps/merici-mathe/src/content/selftest-config.ts", "packages/kern/scripts/selftest-scope.ts"];
