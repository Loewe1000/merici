/// <reference types="node" />
// Selbsttest aller Musik-Übungen: npm run test:content  (optional: Übungs-IDs als Argumente, oder --changed)
//
// Prüft je Übung, Stufe und Seed (SEEDS, Standard 60):
//   1. Generator: läuft, gleiche Seed gibt dieselbe Aufgabe (gleicher Fingerabdruck), JSON-Roundtrip unverändert, keine Felder mit
//      Wert undefined, keine Texte mit „undefined“, „NaN“, „[object“, Aufgabe passt zu Katalogeintrag (id, Format, Station, Kompetenz).
//   2. Prüfung: Musterantwort wird als richtig erkannt; eine falsche Antwort als falsch, ihr Fehlercode hat ein Stichwort (3 bis 40
//      Zeichen, nicht nur „Antwort falsch“).
//   3. Texte (Titel, Auftrag, Regel, Info, Tipps, Erklärung, Hinweise, Optionen, Rückmeldung): keine Gedankenstriche („—“, „ – “),
//      genau drei verschiedene Tipps, Auftrag höchstens 160 Zeichen, Regel mit mindestens einem Schritt, Optionstexte verschieden.
//   4. Vielfalt je Stufe: Zahl verschiedener Inhalte über die Seeds (ohne Seed und Mischreihenfolge); Warnung unter zwei Serienlängen,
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
import { KATALOG, type Katalogeintrag } from "./musik/katalog";
import type { Aufgabe } from "./musik/aufgaben";
import { falscheAntwort, richtigeAntwort } from "./musik/antworten";
import { pruefeAufgabe } from "./musik/pruefen";
import { fehlerArt } from "./musik/zusammenfassung";
import type { Level } from "./types";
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
  "mu5-notenwert-benennen": { max: 6, grund: "Stufe 1: drei Notenwerte, je in beiden Richtungen (Name gesucht, Zeichen gesucht)" },
  "mu5-pause-benennen": { max: 6, grund: "Stufe 1: drei Pausen, je in beiden Richtungen" },
  "mu5-notenwerte-vergleichen": { max: 3, grund: "Stufe 1: nur drei Paare aus ganzer, halber und Viertelnote" },
  "mu6-bass-note-setzen": { max: 9, grund: "Stufe 1: neun Lagen im Bassschlüssel-System (G bis a)" },
  "mu6-bass-taste": { max: 9, grund: "Stufe 1: neun Töne im Bassschlüssel-System, je eine Taste" },
  "mu6-vorzeichen-taste": { max: 9, grund: "Stufe 1 und 2: fünf schwarze Tasten je Vorzeichenart, ein bis zwei Oktaven" },
  "mu6-vorzeichen-setzen": { max: 9, grund: "Stufe 1 und 2: fünf Namen je Vorzeichenart, zwei Lagen im System" },
  "mu6-dur-schritt": { max: 7, grund: "Stufe 1: nur C-Dur mit sieben Schritten" },
  "mu6-tonart-vorzeichen": { max: 6, grund: "Stufe 1: nur C-, G- und F-Dur, in beiden Fragerichtungen" },
  "mu6-vorzeichen-reihenfolge": { max: 10, grund: "Stufe 1: nur die ersten beiden Kreuze und b" },
  "mu5-taktart-gerade-ungerade": { max: 5, grund: "Stufe 1: fünf Taktarten mit Viertel (2/4 bis 6/4), eine davon ist gesucht" },
  "mu5-halbton-ganzton": { max: 7, grund: "Stufe 1: sieben Paare benachbarter weißer Tasten" },
  "mu5-tastenname": { max: 7, grund: "Stufe 1: sieben weiße Tasten" },
  "mu5-note-setzen": { max: 8, grund: "Stufe 1: acht Töne von c′ bis c″" },
  "mu5-taste-zur-note": { max: 8, grund: "Stufe 1: acht Töne von c′ bis c″" },
  "mu5-takt-vervollstaendigen": { max: 9, grund: "Stufe 1: nur Viertel und halbe Noten, Lücke am Ende" },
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
  a.info?.absaetze.forEach((t, i) => out.push([`info.absaetze[${i}]`, t]));
  if (a.info) out.push(["info.titel", a.info.titel]);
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

function textRegeln(befunde: Befunde, ort: string, pfad: string, text: string) {
  if (/undefined|\bNaN\b|\[object/.test(text)) befunde.add("Text mit undefined/NaN/[object", `${ort} ${pfad}: ${kurz(text)}`);
  if (/—| – /.test(text)) befunde.add("Gedankenstrich im Text", `${ort} ${pfad}: ${kurz(text)}`);
  if (/"/.test(text)) befunde.add("gerade Anführungszeichen im Text", `${ort} ${pfad}: ${kurz(text)}`);
  if (/\bFalsch\b/.test(text)) befunde.add("„Falsch“ im Text", `${ort} ${pfad}: ${kurz(text)}`);
}

function pruefeUebung(eintrag: Katalogeintrag): { befunde: Befunde; verschieden: number; ms: number } {
  const t0 = performance.now();
  const befunde = new Befunde();
  const def = blockDefs.find((d) => d.id === eintrag.id);
  const keys = new Set<string>();
  if (!def) { befunde.add("Katalogeintrag ohne Übung", eintrag.id); return { befunde, verschieden: 0, ms: 0 }; }
  const keysJeStufe = new Map<Level, Set<string>>();
  for (const stufe of def.levels) for (let i = 0; i < SEEDS; i++) {
    const seed = seedOf(i);
    const ort = `Stufe ${stufe}, Seed ${seed}`;
    let task: Task<Aufgabe>;
    try {
      task = taskFromSeed(def, stufe, seed) as Task<Aufgabe>;
    } catch (error) {
      befunde.add("Generator wirft einen Fehler", `${ort}: ${(error as Error).message}`);
      continue;
    }
    const a = task.data;
    // 1. Generator
    try {
      const noch = taskFromSeed(def, stufe, seed) as Task<Aufgabe>;
      if (noch.key !== task.key) befunde.add("gleicher Seed, anderer Fingerabdruck", ort);
      else if (JSON.stringify(noch.data) !== JSON.stringify(a)) befunde.add("gleicher Seed, andere Aufgabe (gleicher Fingerabdruck)", ort);
    } catch (error) { befunde.add("Generator wirft beim zweiten Aufruf", `${ort}: ${(error as Error).message}`); }
    const kaputt = kaputteWerte(a);
    if (kaputt.length) befunde.add("Feld undefined/NaN/unendlich", `${ort}: ${kaputt.slice(0, 3).join(", ")}`);
    const back = JSON.parse(JSON.stringify(task)) as Task<Aufgabe>;
    if (taskKey(back, def) !== task.key) befunde.add("Fingerabdruck ändert sich im JSON-Roundtrip", ort);
    if (JSON.stringify(back.data) !== JSON.stringify(a)) befunde.add("Aufgabe ändert sich im JSON-Roundtrip", ort);
    if (a.id !== eintrag.id) befunde.add("Aufgabe-id passt nicht zum Katalogeintrag", `${ort}: ${a.id}`);
    if (a.format !== eintrag.format) befunde.add("Format passt nicht zum Katalogeintrag", `${ort}: ${a.format} statt ${eintrag.format}`);
    if (a.kompetenz !== eintrag.kompetenz || a.station !== eintrag.station) befunde.add("Station/Kompetenz passt nicht zum Katalogeintrag", `${ort}: ${a.station}/${a.kompetenz}`);
    const k = contentKey(task, def);
    keys.add(k);
    if (!keysJeStufe.has(stufe)) keysJeStufe.set(stufe, new Set());
    keysJeStufe.get(stufe)!.add(k);

    // 3. Texte
    for (const [pfad, text] of texte(a)) textRegeln(befunde, ort, pfad, text);
    if (a.auftrag.length > AUFTRAG_MAX) befunde.add(`Auftrag länger als ${AUFTRAG_MAX} Zeichen`, `${ort}: ${a.auftrag.length} Zeichen`);
    if (!a.auftrag.trim()) befunde.add("Auftrag leer", ort);
    if (!a.erklaerung.trim()) befunde.add("Erklärung leer", ort);
    if (!Array.isArray(a.tipps) || a.tipps.length !== 3 || a.tipps.some((t) => !t || !t.trim())) befunde.add("keine drei Tipps", ort);
    else if (new Set(a.tipps).size !== 3) befunde.add("Tipps nicht verschieden", ort);
    if (a.regel && (!a.regel.schritte?.length || a.regel.schritte.some((s) => !s || !s.trim()) || !a.regel.titel?.trim())) befunde.add("Regel ohne Schritt oder Titel", ort);
    if (a.format === "S") {
      const ids = a.optionen.map((o) => o.id);
      if (new Set(ids).size !== ids.length) befunde.add("doppelte ids bei Optionen", ort);
      const texteO = a.optionen.map((o) => o.text);
      if (new Set(texteO).size !== texteO.length) befunde.add("zwei Optionen mit gleichem Text", `${ort}: ${texteO.join(" | ")}`);
      if (a.optionen.length < 2) befunde.add("weniger als zwei Optionen", ort);
      if (!ids.includes(a.richtig)) befunde.add("richtige Option fehlt", ort);
      if (a.optionen.some((o) => o.id !== a.richtig && !o.hinweis)) befunde.add("falsche Option ohne Hinweis", ort, false);
    }

    // 2. Prüfung
    try {
      const richtig = pruefeAufgabe(a, richtigeAntwort(a));
      if (!richtig.richtig) befunde.add("Musterantwort wird nicht als richtig erkannt", `${ort}: ${richtig.fehlercode ?? ""} ${kurz(richtig.hinweis ?? "")}`);
    } catch (error) { befunde.add("Prüfung der Musterantwort wirft einen Fehler", `${ort}: ${(error as Error).message}`); }
    try {
      const falsch = pruefeAufgabe(a, falscheAntwort(a, i % 6));
      if (falsch.richtig) befunde.add("falsche Antwort wird als richtig erkannt", ort);
      else {
        const art = fehlerArt(a, falsch);
        if (art && art.tag === "Antwort falsch" && falsch.fehlercode !== "antwort-falsch") befunde.add("Fehlercode ohne Stichwort", `${ort}: ${falsch.fehlercode}`);
        if (art && (art.tag.length < 3 || art.tag.length > 40)) befunde.add("Stichwort nicht 3 bis 40 Zeichen", `${ort}: „${art.tag}“`);
        if (falsch.hinweis) textRegeln(befunde, ort, "Rückmeldung", falsch.hinweis);
      }
    } catch (error) { befunde.add("Prüfung der falschen Antwort wirft einen Fehler", `${ort}: ${(error as Error).message}`); }
  }

  // 4. Vielfalt je Stufe
  const vorrat = VORRAT[eintrag.id];
  for (const [stufe, ks] of keysJeStufe) {
    const schwelle = vorrat ? Math.min(VIELFALT_MIN, vorrat.max) : VIELFALT_MIN;
    if (ks.size < schwelle) befunde.add(`Stufe ${stufe}: wenige verschiedene Aufgaben (${ks.size} von ${SEEDS} Seeds, Schwelle ${schwelle})`, "", false);
    if (ks.size <= 1 && SEEDS > 1) befunde.add(`Stufe ${stufe}: immer dieselbe Aufgabe`, "");
    else if (!vorrat && ks.size < DEFAULT_RUN_LENGTH && SEEDS >= 3 * DEFAULT_RUN_LENGTH) befunde.add(`Stufe ${stufe}: weniger verschiedene Aufgaben (${ks.size}) als eine Serie lang ist (${DEFAULT_RUN_LENGTH})`, "");
  }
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
  const errors = [...kopfFehler];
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
