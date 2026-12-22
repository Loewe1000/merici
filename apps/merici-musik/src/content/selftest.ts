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
//   5. Formate Z (Zuordnen), K mit Folge (`ziele`), gezielte Rückmeldung (`falsch`) und N mit festen Noten (`gegeben`): Regeln je Aufgabe
//      (formate.selftest.ts: formatBefunde) und einmal je Lauf Beispielaufgaben mit Musterantwort, falschen und gezielten Antworten.
//   7. Hinweise zu falschen Antworten (Hinweise der Optionen, `falsch`, `hinweise`/`hinweiseRechts` bei Z, allgemeiner Hinweis und die
//      Rückmeldung der Prüfung zur falschen Antwort) haben höchstens zwei Sätze (texte.selftest.ts: saetze). Die Ortsangabe der
//      Rückmeldung („Die 2. Taste stimmt nicht.“, „2 von 5 Paaren passen nicht.“) zählt nicht mit; bei Z zählt der Hinweis je Paar.
//   8. Kein Kindertext enthält interne Wörter aus dem Code („Reiz“, „Wandelwort“, „Wandelangabe“, „Ablenker“, „Seed“).
//   6. Musterprüfung (muster.selftest.ts): Ratestrategien, die nur die Form der Optionen ansehen, dürfen nicht deutlich besser
//      treffen als reines Raten (zurzeit mu5-tonalphabet).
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
import type { Aufgabe, AufgabeAlle } from "./musik/aufgaben";
import { schrittAlsAufgabe } from "./musik/kette";
import { falscheAntwort, richtigeAntwort } from "./musik/antworten";
import { pruefeAufgabe } from "./musik/pruefen";
import { fehlerArt, SCHRITT_VORSATZ } from "./musik/zusammenfassung";
import type { Level } from "./types";
import { changeScope } from "./selftest-config";
import { formatBefunde, pruefeFormate } from "./formate.selftest";
import { pruefeGemeinsamesFormat } from "./gemeinsam.selftest";
import { musikAufgabeVon } from "./musik/defs";
import { musterBefunde } from "./muster.selftest";
import { HINWEIS_SAETZE_MAX, interneWoerter, saetze } from "./texte.selftest";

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
  "mu5-note-auf-position": { max: 9, grund: "Stufe 1: neun Lagen im System (fünf Linien, vier Zwischenräume)" },
  "mu5-taste-zur-note": { max: 8, grund: "Stufe 1: acht Töne von c′ bis c″" },
  "mu7-dk-schritte": { max: 6, grund: "Stufe 1: sechs weiße Dreiklänge" },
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
  if (a.format === "Z") {
    a.links.forEach((k, i) => out.push([`links[${i}].text`, k.text]));
    a.rechts.forEach((k, i) => out.push([`rechts[${i}].text`, k.text]));
    Object.entries(a.hinweise ?? {}).forEach(([id, t]) => out.push([`hinweise.${id}`, t]));
    Object.entries(a.hinweiseRechts ?? {}).forEach(([id, t]) => out.push([`hinweiseRechts.${id}`, t]));
  }
  a.info?.absaetze.forEach((t, i) => out.push([`info.absaetze[${i}]`, t]));
  if (a.info) out.push(["info.titel", a.info.titel]);
  a.tipps.forEach((t, i) => out.push([`tipps[${i}]`, t]));
  if (a.format === "C") a.schritte.forEach((s, j) => s.tipps.forEach((t, i) => out.push([`schritte[${j}].tipps[${i}]`, t])));
  return out;
}

/** Die Schritte einer Kette als vollständige Aufgaben (sonst leer) */
const schritteVon = (a: Aufgabe): AufgabeAlle[] => (a.format === "C" ? a.schritte.map((_, i) => schrittAlsAufgabe(a, i)) : []);

/** Hinweise zu falschen Antworten, die in der Aufgabe stehen: [Pfad, Text] (Tipps nicht) */
function hinweisTexte(a: AufgabeAlle): [string, string][] {
  const out: [string, string][] = [];
  if (a.format === "C") {
    schritteVon(a).forEach((s, j) => hinweisTexte(s).forEach(([pfad, t]) => out.push([`schritte[${j}].${pfad}`, t])));
    return out;
  }
  if (a.hinweis) out.push(["hinweis", a.hinweis]);
  if (a.format === "S") a.optionen.forEach((o, i) => { if (o.id !== a.richtig && o.hinweis) out.push([`optionen[${i}].hinweis`, o.hinweis]); });
  if (a.format === "N" || a.format === "K" || a.format === "Z") a.falsch?.forEach((f, i) => out.push([`falsch[${i}].hinweis`, f.hinweis]));
  if (a.format === "Z") {
    Object.entries(a.hinweise ?? {}).forEach(([id, t]) => out.push([`hinweise.${id}`, t]));
    Object.entries(a.hinweiseRechts ?? {}).forEach(([id, t]) => out.push([`hinweiseRechts.${id}`, t]));
  }
  return out;
}

/** Ortsangabe vor der eigentlichen Rückmeldung (Folge: Stelle, Zuordnen: Zahl der falschen Paare): zählt nicht als Satz */
const ORTSANGABE = /^(?:Die \d+\. Taste stimmt nicht\.\s+|\d+ von \d+ Paaren passen nicht\.\s+)/u;

function hinweisRegeln(befunde: Befunde, ort: string, pfad: string, text: string) {
  const n = saetze(text);
  if (n > HINWEIS_SAETZE_MAX) befunde.add(`Hinweis mit mehr als ${HINWEIS_SAETZE_MAX} Sätzen`, `${ort} ${pfad} (${n} Sätze): ${kurz(text)}`);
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
  const intern = interneWoerter(text);
  if (intern.length) befunde.add("internes Wort im Kindertext", `${ort} ${pfad} („${intern[0]}“): ${kurz(text)}`);
}

function pruefeUebung(eintrag: Katalogeintrag): { befunde: Befunde; verschieden: number; ms: number } {
  const t0 = performance.now();
  const befunde = new Befunde();
  const def = blockDefs.find((d) => d.id === eintrag.id);
  const keys = new Set<string>();
  if (!def) { befunde.add("Katalogeintrag ohne Übung", eintrag.id); return { befunde, verschieden: 0, ms: 0 }; }
  const keysJeStufe = new Map<Level, Set<string>>();
  const aufgabenJeStufe = new Map<Level, Aufgabe[]>();
  for (const stufe of def.levels) for (let i = 0; i < SEEDS; i++) {
    const seed = seedOf(i);
    const ort = `Stufe ${stufe}, Seed ${seed}`;
    let task: Task;
    let a: Aufgabe;
    try {
      task = taskFromSeed(def, stufe, seed);
      a = eintrag.generator(seed, stufe);
    } catch (error) {
      befunde.add("Generator wirft einen Fehler", `${ort}: ${(error as Error).message}`);
      continue;
    }
    // 1. Generator (direkt aufgerufen, defs.ts merkt sich die letzten Aufgaben)
    try {
      if (JSON.stringify(musikAufgabeVon(task)) !== JSON.stringify(a)) befunde.add("Musik-Aufgabe nicht aus der Aufgabe wiederzufinden", ort);
      if (JSON.stringify(eintrag.generator(seed, stufe)) !== JSON.stringify(a)) befunde.add("gleicher Seed, andere Aufgabe", ort);
    } catch (error) { befunde.add("Generator wirft beim zweiten Aufruf", `${ort}: ${(error as Error).message}`); }
    const kaputt = kaputteWerte(a);
    if (kaputt.length) befunde.add("Feld undefined/NaN/unendlich", `${ort}: ${kaputt.slice(0, 3).join(", ")}`);
    const back = JSON.parse(JSON.stringify(task)) as Task;
    if (taskKey(back, def) !== task.key) befunde.add("Fingerabdruck ändert sich im JSON-Roundtrip", ort);
    if (JSON.stringify(back.data) !== JSON.stringify(task.data)) befunde.add("Aufgabe ändert sich im JSON-Roundtrip", ort);
    if (a.id !== eintrag.id) befunde.add("Aufgabe-id passt nicht zum Katalogeintrag", `${ort}: ${a.id}`);
    if (a.format !== eintrag.format) befunde.add("Format passt nicht zum Katalogeintrag", `${ort}: ${a.format} statt ${eintrag.format}`);
    if (a.kompetenz !== eintrag.kompetenz || a.station !== eintrag.station) befunde.add("Station/Kompetenz passt nicht zum Katalogeintrag", `${ort}: ${a.station}/${a.kompetenz}`);
    const k = contentKey(task, def);
    keys.add(k);
    if (!keysJeStufe.has(stufe)) keysJeStufe.set(stufe, new Set());
    keysJeStufe.get(stufe)!.add(k);
    if (!aufgabenJeStufe.has(stufe)) aufgabenJeStufe.set(stufe, []);
    aufgabenJeStufe.get(stufe)!.push(a);

    // 3. Texte
    for (const [pfad, text] of texte(a)) textRegeln(befunde, ort, pfad, text);
    for (const [pfad, text] of hinweisTexte(a)) hinweisRegeln(befunde, ort, pfad, text);
    if (a.auftrag.length > AUFTRAG_MAX) befunde.add(`Auftrag länger als ${AUFTRAG_MAX} Zeichen`, `${ort}: ${a.auftrag.length} Zeichen`);
    if (!a.auftrag.trim()) befunde.add("Auftrag leer", ort);
    if (!a.erklaerung.trim()) befunde.add("Erklärung leer", ort);
    if (!Array.isArray(a.tipps) || a.tipps.length !== 3 || a.tipps.some((t) => !t || !t.trim())) befunde.add("keine drei Tipps", ort);
    else if (new Set(a.tipps).size !== 3) befunde.add("Tipps nicht verschieden", ort);
    if (a.regel && (!a.regel.schritte?.length || a.regel.schritte.some((s) => !s || !s.trim()) || !a.regel.titel?.trim())) befunde.add("Regel ohne Schritt oder Titel", ort);
    // Kette: jeder Schritt hat eigene Texte, Tipps und Antwortart; es gelten dieselben Regeln wie für eine Einzelaufgabe
    if (a.format === "C") {
      if (a.schritte.length < 2) befunde.add("Kette mit weniger als zwei Schritten", ort);
      a.schritte.forEach((st, j) => {
        const o = `${ort}, Schritt ${j + 1}`;
        if (!st.titel?.trim() || !st.auftrag?.trim() || !st.erklaerung?.trim()) befunde.add("Schritt ohne Titel, Auftrag oder Erklärung", o);
        if (st.auftrag.length > AUFTRAG_MAX) befunde.add(`Auftrag länger als ${AUFTRAG_MAX} Zeichen`, `${o}: ${st.auftrag.length} Zeichen`);
        if (!Array.isArray(st.tipps) || st.tipps.length !== 3 || st.tipps.some((t) => !t || !t.trim())) befunde.add("keine drei Tipps", o);
        else if (new Set(st.tipps).size !== 3) befunde.add("Tipps nicht verschieden", o);
      });
    }
    for (const sa of a.format === "C" ? schritteVon(a) : [a]) {
      if (sa.format !== "S") continue;
      const ids = sa.optionen.map((o) => o.id);
      if (new Set(ids).size !== ids.length) befunde.add("doppelte ids bei Optionen", ort);
      const texteO = sa.optionen.map((o) => o.text);
      if (new Set(texteO).size !== texteO.length) befunde.add("zwei Optionen mit gleichem Text", `${ort}: ${texteO.join(" | ")}`);
      if (sa.optionen.length < 2) befunde.add("weniger als zwei Optionen", ort);
      if (!ids.includes(sa.richtig)) befunde.add("richtige Option fehlt", ort);
      if (sa.optionen.some((o) => o.id !== sa.richtig && !o.hinweis)) befunde.add("falsche Option ohne Hinweis", ort, false);
    }

    // Formate Z, K mit Folge, gezielte Rückmeldung (falsch), N mit festen Noten
    for (const b of formatBefunde(a)) befunde.add(b.regel, `${ort}${b.beispiel ? `: ${b.beispiel}` : ""}`, !b.warnung);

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
        // Kette: das Stichwort trägt den Vorsatz „Schritt N: “, der nicht mitzählt
        const stichwort = art && falsch.schritt !== undefined ? art.tag.replace(SCHRITT_VORSATZ(falsch.schritt), "") : art?.tag;
        if (art && stichwort === "Antwort falsch" && falsch.fehlercode !== "antwort-falsch") befunde.add("Fehlercode ohne Stichwort", `${ort}: ${falsch.fehlercode}`);
        if (art && stichwort && (stichwort.length < 3 || stichwort.length > 40)) befunde.add("Stichwort nicht 3 bis 40 Zeichen", `${ort}: „${art.tag}“`);
        if (falsch.hinweis) textRegeln(befunde, ort, "Rückmeldung", falsch.hinweis);
        if (falsch.paare) {
          for (const p of falsch.paare) if (!p.richtig && p.hinweis) hinweisRegeln(befunde, ort, `Rückmeldung zu ${p.links}`, p.hinweis);
        } else if (falsch.hinweis) hinweisRegeln(befunde, ort, "Rückmeldung", falsch.hinweis.replace(ORTSANGABE, ""));
      }
    } catch (error) { befunde.add("Prüfung der falschen Antwort wirft einen Fehler", `${ort}: ${(error as Error).message}`); }
  }

  // 6. Musterprüfung: Lösung an der Form der Optionen erratbar? (muster.selftest.ts)
  for (const [stufe, liste] of aufgabenJeStufe) for (const b of musterBefunde(eintrag.id, stufe, liste)) befunde.add(b.regel, b.beispiel);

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
  // Übersetzer ins gemeinsame Aufgabenformat (gemeinsam.selftest.ts): immer alle Übungen
  const errors = [...kopfFehler, ...pruefeFormate(), ...pruefeGemeinsamesFormat().fehler];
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
