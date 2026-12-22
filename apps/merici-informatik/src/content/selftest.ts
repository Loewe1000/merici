/// <reference types="node" />
// Selbsttest aller Übungen (Codierwerkstatt): npm run test:content  (optional: Übungs-IDs als Argumente, oder --changed)
//
// Prüft je Übung × SEEDS Seeds (Standard 60):
//   1. Generator: läuft, gleiche Seed gibt dieselbe Aufgabe (gleicher Fingerabdruck), JSON-Roundtrip unverändert, keine Felder mit
//      Wert undefined, keine Texte mit „undefined“, „NaN“, „[object“, Aufgabe passt zu Katalogeintrag (id, Format, Station, Kompetenz).
//   2. Prüfung: Musterantwort wird als richtig erkannt; eine falsche Antwort als falsch, ihr Fehlercode hat ein Stichwort (3 bis 40
//      Zeichen, nicht nur „Antwort falsch“). Format P läuft mit der Kurs-Engine: Musterlösung besteht, das Gerüst allein nicht.
//   3. Texte (Titel, Auftrag, Regel, Tipps, Erklärung, Hinweise, Optionen, Rückmeldung): keine Gedankenstriche („—“, „ – “), nicht
//      „geheim“/„verschlüssel…“, genau drei verschiedene Tipps, Auftrag höchstens 160 Zeichen, Regel mit mindestens einem Schritt.
//   4. Vielfalt: Zahl verschiedener Inhalte über die Seeds (ohne Seed und Mischreihenfolge); Warnung unter zwei Serienlängen,
//      Fehler unter einer Serienlänge (Ausnahmen: VORRAT).
// Ausgabe: eine Zeile je Übung, am Ende Fehler und Warnungen; Exit-Code 1 bei Fehlern.
//
// Umgebungsvariablen:
//   SELFTEST_SEEDS=200   Seeds je Übung (Standard 60)
//   SELFTEST_TIMING=1    die 15 langsamsten Übungen
// Schnell-Modus: `npx tsx src/content/selftest.ts --changed` prüft nur Übungen, die an den gegenüber origin/main geänderten Dateien
// hängen (Import-Graph aus packages/kern/scripts/selftest-scope.ts, Zuordnung in selftest-config.ts). Prüflogik oder selftest*.ts geändert → alle Übungen; nur Oberfläche/Server/Doku → nichts.

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { blockDefs, contentKey, taskFromSeed, taskKey, type Task } from "./index";
import { DEFAULT_RUN_LENGTH } from "./progress";
import { KATALOG, type Katalogeintrag } from "./kodier/katalog";
import type { Aufgabe } from "./kodier/aufgaben";
import { falscheAntwort, richtigeAntwort } from "./kodier/antworten";
import { pruefeAufgabe } from "./kodier/diagnose";
import { fehlerArt } from "./kodier/zusammenfassung";
import { kodierAufgabeVon } from "./kodier/defs";
import { pruefeGemeinsamesFormat } from "./gemeinsam.selftest";
import { changeScope } from "./selftest-config";

const argv = process.argv.slice(2);
const CHANGED = argv.includes("--changed");
const only = new Set(argv.filter((arg) => !arg.startsWith("--")));
const envInt = (name: string, fallback: number) => { const v = Number(process.env[name]); return process.env[name] !== undefined && process.env[name] !== "" && Number.isFinite(v) && v > 0 ? Math.floor(v) : fallback; };
const SEEDS = envInt("SELFTEST_SEEDS", 60);
const TIMING = process.env.SELFTEST_TIMING === "1";
const seedOf = (i: number) => i * 7 + 1;

/**
 * Warnschwelle der Vielfalt (verschiedene Inhalte, contentKey: ohne Seed und Mischreihenfolge): doppelt so viele wie eine
 * Serie Aufgaben hat, höchstens ein Drittel der Seeds. Weniger als eine Serie lang ist ein Fehler, dann wiederholt sich eine Aufgabe in der Serie.
 */
const VIELFALT_MIN = Math.max(2, Math.min(Math.ceil(SEEDS / 3), 2 * DEFAULT_RUN_LENGTH));
/** Übungen mit bewusst kleinem Vorrat: so viele verschiedene Aufgaben gibt es höchstens (Begründung am Eintrag) */
const VORRAT: Record<string, { max: number; grund: string }> = {
  "bi4-muster-zaehlen": { max: 8, grund: "eine Aufgabe je Schalterzahl" },
  "bi4-zahlenbereich": { max: 8, grund: "eine Aufgabe je Schalterzahl 3 bis 8" },
  "kodier-luecken-braille-muster": { max: 7, grund: "eine Aufgabe je Punktzahl (6, 8 und Nutrottos Punktschrift mit 3, 4, 5, 7, 10)" },
  "rg1-lampen-labor": { max: 10, grund: "nur sieben Farben aus drei Lampen, dazu die Startlampe" },
  "rg1-wie-viele-farben": { max: 8, grund: "eine Aufgabe je Bitzahl 1 bis 8" },
  "zc2-morse-ziffer-muster": { max: 10, grund: "eine Aufgabe je Ziffer 0 bis 9" },
};

const AUFTRAG_MAX = 160;
const TEXT_KEYS = new Set(["titel", "auftrag", "erklaerung", "hinweis"]);

// ---------------------------------------------------------------------------

interface Befund { regel: string; anzahl: number; beispiel: string; fehler: boolean }
/** Befunde je Übung, nach Regel zusammengefasst (erstes Beispiel, Anzahl) */
class Befunde {
  private liste = new Map<string, Befund>();
  add(regel: string, beispiel: string, fehler = true) {
    const b = this.liste.get(regel);
    if (b) b.anzahl++;
    else this.liste.set(regel, { regel, anzahl: 1, beispiel, fehler });
  }
  get fehler() { return [...this.liste.values()].filter((b) => b.fehler); }
  get warnungen() { return [...this.liste.values()].filter((b) => !b.fehler); }
}

/** alle Texte der Aufgabe, die das Kind liest: [Pfad, Text] */
function texte(a: Aufgabe): [string, string][] {
  const out: [string, string][] = [];
  const walk = (wert: unknown, pfad: string, schluessel: string, inOption: boolean) => {
    if (typeof wert === "string") {
      if (TEXT_KEYS.has(schluessel) || (inOption && schluessel === "text")) out.push([pfad, wert]);
      return;
    }
    if (Array.isArray(wert)) { wert.forEach((w, i) => walk(w, `${pfad}[${i}]`, schluessel, inOption)); return; }
    if (wert && typeof wert === "object") {
      for (const [k, v] of Object.entries(wert as Record<string, unknown>)) walk(v, pfad ? `${pfad}.${k}` : k, k, inOption || k === "optionen");
    }
  };
  walk(a, "", "", false);
  const r = a.regel;
  if (r) { out.push(["regel.titel", r.titel]); r.schritte.forEach((s, i) => out.push([`regel.schritte[${i}]`, s])); }
  a.tipps.forEach((t, i) => out.push([`tipps[${i}]`, t]));
  return out;
}

/** Felder mit undefined, NaN, Infinity: Pfade */
function kaputteWerte(wert: unknown, pfad = ""): string[] {
  if (wert === undefined) return [pfad || "(Wurzel)"];
  if (typeof wert === "number") return Number.isFinite(wert) ? [] : [pfad];
  if (Array.isArray(wert)) return wert.flatMap((w, i) => kaputteWerte(w, `${pfad}[${i}]`));
  if (wert && typeof wert === "object") return Object.entries(wert as Record<string, unknown>).flatMap(([k, v]) => kaputteWerte(v, pfad ? `${pfad}.${k}` : k));
  return [];
}

const kurz = (s: string) => (s.length > 70 ? s.slice(0, 67) + "…" : s).replace(/\n/g, "↵");

/** Kapitel Kodierungen (Einträge ohne `ort` oder mit Unterkapitel codier-1-…): dort ist Kodierung keine Verschlüsselung. Datenschutz und Kryptologie dürfen verschlüsseln. */
const imKapitelKodierungen = (eintrag: Katalogeintrag): boolean => !eintrag.ort || eintrag.ort.startsWith("codier-1-");

function textRegeln(befunde: Befunde, ort: string, pfad: string, text: string, kodierung = true) {
  if (/undefined|\bNaN\b|\[object/.test(text)) befunde.add("Text mit undefined/NaN/[object", `${ort} ${pfad}: ${kurz(text)}`);
  if (/—| – /.test(text)) befunde.add("Gedankenstrich im Text", `${ort} ${pfad}: ${kurz(text)}`);
  if (kodierung && /geheim|verschlüssel/i.test(text)) befunde.add("„geheim“/„verschlüssel…“ im Text (Kodierung ist keine Verschlüsselung)", `${ort} ${pfad}: ${kurz(text)}`);
  if (/\bFalsch\b/.test(text)) befunde.add("„Falsch“ im Text", `${ort} ${pfad}: ${kurz(text)}`);
}

function pruefeUebung(eintrag: Katalogeintrag): { befunde: Befunde; verschieden: number; ms: number } {
  const t0 = performance.now();
  const befunde = new Befunde();
  const def = blockDefs.find((d) => d.id === eintrag.id);
  const keys = new Set<string>();
  if (!def) { befunde.add("Katalogeintrag ohne Übung", eintrag.id); return { befunde, verschieden: 0, ms: 0 }; }
  for (let i = 0; i < SEEDS; i++) {
    const seed = seedOf(i);
    const ort = `Seed ${seed}`;
    let task: Task;
    let a: Aufgabe;
    try {
      task = taskFromSeed(def, 1, seed);
      a = eintrag.generator(seed);
    } catch (error) {
      befunde.add("Generator wirft einen Fehler", `${ort}: ${(error as Error).message}`);
      continue;
    }
    // 1. Generator (direkt aufgerufen, defs.ts merkt sich die letzten Aufgaben)
    try {
      if (JSON.stringify(kodierAufgabeVon(task)) !== JSON.stringify(a)) befunde.add("Kodier-Aufgabe nicht aus der Aufgabe wiederzufinden", ort);
      if (JSON.stringify(eintrag.generator(seed)) !== JSON.stringify(a)) befunde.add("gleicher Seed, andere Aufgabe", ort);
    } catch (error) { befunde.add("Generator wirft beim zweiten Aufruf", `${ort}: ${(error as Error).message}`); }
    const kaputt = kaputteWerte(a);
    if (kaputt.length) befunde.add("Feld undefined/NaN/unendlich", `${ort}: ${kaputt.slice(0, 3).join(", ")}`);
    const back = JSON.parse(JSON.stringify(task)) as Task;
    if (taskKey(back, def) !== task.key) befunde.add("Fingerabdruck ändert sich im JSON-Roundtrip", ort);
    if (JSON.stringify(back.data) !== JSON.stringify(task.data)) befunde.add("Aufgabe ändert sich im JSON-Roundtrip", ort);
    if (a.id !== eintrag.id) befunde.add("Aufgabe-id passt nicht zum Katalogeintrag", `${ort}: ${a.id}`);
    if (a.format !== eintrag.format) befunde.add("Format passt nicht zum Katalogeintrag", `${ort}: ${a.format} statt ${eintrag.format}`);
    if (a.kompetenz !== eintrag.kompetenz || a.station !== eintrag.station) befunde.add("Station/Kompetenz passt nicht zum Katalogeintrag", `${ort}: ${a.station}/${a.kompetenz}`);
    keys.add(contentKey(task, def));

    // 3. Texte
    for (const [pfad, text] of texte(a)) textRegeln(befunde, ort, pfad, text, imKapitelKodierungen(eintrag));
    if (a.auftrag.length > AUFTRAG_MAX) befunde.add(`Auftrag länger als ${AUFTRAG_MAX} Zeichen`, `${ort}: ${a.auftrag.length} Zeichen`);
    if (!a.auftrag.trim()) befunde.add("Auftrag leer", ort);
    if (!a.erklaerung.trim()) befunde.add("Erklärung leer", ort);
    if (!Array.isArray(a.tipps) || a.tipps.length !== 3 || a.tipps.some((t) => !t || !t.trim())) befunde.add("keine drei Tipps", ort);
    else if (new Set(a.tipps).size !== 3) befunde.add("Tipps nicht verschieden", ort);
    if (a.regel && (!a.regel.schritte?.length || a.regel.schritte.some((s) => !s || !s.trim()) || !a.regel.titel?.trim())) befunde.add("Regel ohne Schritt oder Titel", ort);
    if (a.format === "S" || a.format === "Z") {
      // Optionen / Karten: eindeutige ids
      const liste = a.format === "S" ? a.optionen.map((o) => o.id) : [...a.links, ...a.rechts].map((k) => k.id);
      if (new Set(liste).size !== liste.length) befunde.add("doppelte ids bei Optionen/Karten", ort);
    }

    // 2. Prüfung
    try {
      const richtig = pruefeAufgabe(a, richtigeAntwort(a));
      if (!richtig.richtig) befunde.add("Musterantwort wird nicht als richtig erkannt", `${ort}: ${richtig.fehlercode ?? ""} ${kurz(richtig.hinweis ?? "")}`);
    } catch (error) { befunde.add("Prüfung der Musterantwort wirft einen Fehler", `${ort}: ${(error as Error).message}`); }
    try {
      if (a.format === "P") {
        if (!a.starter.length || a.loesung.length <= a.starter.length) befunde.add("Programm: Starter fehlt oder Lösung nicht länger", ort);
      }
      const falsch = pruefeAufgabe(a, falscheAntwort(a, i % 6));
      if (falsch.richtig) befunde.add("falsche Antwort wird als richtig erkannt", ort);
      else {
        const art = fehlerArt(a, falsch);
        if (art && art.tag === "Antwort falsch" && falsch.fehlercode !== "antwort-falsch") befunde.add("Fehlercode ohne Stichwort", `${ort}: ${falsch.fehlercode}`);
        if (art && (art.tag.length < 3 || art.tag.length > 40)) befunde.add("Stichwort nicht 3 bis 40 Zeichen", `${ort}: „${art.tag}“`);
        if (falsch.hinweis) textRegeln(befunde, ort, "Rückmeldung", falsch.hinweis, imKapitelKodierungen(eintrag));
      }
    } catch (error) { befunde.add("Prüfung der falschen Antwort wirft einen Fehler", `${ort}: ${(error as Error).message}`); }
  }

  // 4. Vielfalt
  const vorrat = VORRAT[eintrag.id];
  const schwelle = vorrat ? Math.min(VIELFALT_MIN, vorrat.max) : VIELFALT_MIN;
  if (keys.size < schwelle) befunde.add(`wenige verschiedene Aufgaben (${keys.size} von ${SEEDS} Seeds, Schwelle ${schwelle})`, "", false);
  if (keys.size <= 1 && SEEDS > 1) befunde.add("immer dieselbe Aufgabe", "");
  else if (keys.size < DEFAULT_RUN_LENGTH && SEEDS >= 3 * DEFAULT_RUN_LENGTH) befunde.add(`weniger verschiedene Aufgaben (${keys.size}) als eine Serie lang ist (${DEFAULT_RUN_LENGTH})`, "");
  return { befunde, verschieden: keys.size, ms: performance.now() - t0 };
}

// ---------------------------------------------------------------------------

function main() {
  const unknown = [...only].filter((id) => !KATALOG.some((e) => e.id === id));
  let eintraege: readonly Katalogeintrag[] = only.size ? KATALOG.filter((e) => only.has(e.id)) : KATALOG;
  let partial = only.size > 0;
  const kopfFehler: string[] = [];

  // Katalog ↔ Übungen
  const defIds = blockDefs.map((d) => d.id);
  if (new Set(defIds).size !== defIds.length) kopfFehler.push("Übungs-IDs doppelt");
  for (const e of KATALOG) if (!defIds.includes(e.id)) kopfFehler.push(`${e.id}: Katalogeintrag ohne Übung`);
  for (const id of defIds) if (!KATALOG.some((e) => e.id === id)) kopfFehler.push(`${id}: Übung ohne Katalogeintrag`);

  if (CHANGED && !only.size) {
    const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
    const scope = changeScope({ appDir, blocks: KATALOG.map((e) => ({ id: e.id, format: e.format })) });
    const name = (f: string) => f.split("/").pop()!;
    console.log(`Schnell-Modus: ${scope.files.length} geänderte Datei(en)${scope.files.length ? ": " + scope.files.map(name).join(", ") : ""}`);
    for (const g of scope.gruende) {
      const was = g.ids === "all" ? "alle Übungen" : g.ids.length <= 6 ? g.ids.join(", ") : `${g.ids.length} Übungen`;
      console.log(`  ${name(g.file)}: ${g.why} → ${was}`);
    }
    if (scope.ignoriert.length) console.log(`  ohne Wirkung auf Übungen: ${scope.ignoriert.map(name).join(", ")}`);
    if (!scope.ids.size) { console.log("\n✓ Nichts zu prüfen."); return; }
    eintraege = KATALOG.filter((e) => scope.ids.has(e.id));
    partial = !scope.all;
    console.log(`  → ${eintraege.length} Übung(en) werden geprüft${scope.all ? " (voller Lauf)" : ""}\n`);
  }
  if (unknown.length || eintraege.length === 0) {
    console.log(`✗ Keine bzw. unbekannte Übungs-IDs: ${unknown.join(", ") || "(keine Übungen ausgewählt)"}`);
    process.exit(1);
  }

  const started = performance.now();
  const rows: string[] = [];
  // Übersetzer ins gemeinsame Aufgabenformat (gemeinsam.selftest.ts): immer alle Übungen
  const errors = [...kopfFehler, ...pruefeGemeinsamesFormat(6).fehler];
  const warnings: string[] = [];
  const zeiten: { id: string; ms: number }[] = [];
  for (const eintrag of eintraege) {
    const { befunde, verschieden, ms } = pruefeUebung(eintrag);
    zeiten.push({ id: eintrag.id, ms });
    const f = befunde.fehler;
    const w = befunde.warnungen;
    const marke = f.length ? "✗" : w.length ? "!" : "✓";
    rows.push(`${marke} ${eintrag.id.padEnd(38)} ${eintrag.format}  ${String(verschieden).padStart(3)}/${SEEDS} verschieden${f.length ? `  ${f.length} Fehlerart(en)` : ""}`);
    for (const b of f) errors.push(`${eintrag.id}: ${b.regel} (${b.anzahl}×)${b.beispiel ? ` z. B. ${b.beispiel}` : ""}`);
    for (const b of w) warnings.push(`${eintrag.id}: ${b.regel}`);
  }
  console.log(`${eintraege.length} Übungen geprüft (${SEEDS} Seeds je Übung)${partial ? ", Teilmenge" : ""}\n`);
  console.log(rows.join("\n"));
  if (TIMING) {
    console.log("\nLangsamste Übungen:");
    for (const z of zeiten.sort((x, y) => y.ms - x.ms).slice(0, 15)) console.log(`  ${z.id.padEnd(38)} ${(z.ms / 1000).toFixed(2)} s`);
  }
  if (warnings.length) console.log("\nHinweise:\n  " + warnings.join("\n  "));
  console.log(`\nLaufzeit ${((performance.now() - started) / 1000).toFixed(1)} s`);
  if (errors.length) {
    console.log(`\n✗ ${errors.length} Fehler:\n  ` + errors.slice(0, 120).join("\n  ") + (errors.length > 120 ? `\n  … und ${errors.length - 120} weitere` : ""));
    process.exit(1);
  }
  console.log("\n✓ Alle Prüfungen bestanden.");
}

main();
