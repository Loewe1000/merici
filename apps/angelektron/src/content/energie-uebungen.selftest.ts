// Selbsttest der 16 Übungen zum Kapitel „Energie“ (Physik Klasse 7), von selftest.ts aufgerufen:
// alle Übungen × 3 Stufen × viele Zufallsstarts. Prüft über die allgemeinen Prüfungen von selftest.ts hinaus, was für dieses Kapitel gilt:
//  1. Die Musterlösung jedes Schritts wird von der Prüfung als richtig angenommen.
//  2. Jeder angekündigte Fehler (mistakes) wird als genau dieser Fehler erkannt (Rückmeldung kommt zurück) und ist nicht die Lösung.
//  3. Keine doppelten Optionen in Auswahl und Lücken; jede Auswahl hat mindestens eine richtige Option; Antwort-Index im Bereich.
//  4. Vielfalt: Für die Startwerte 1…8 einer Stufe gibt es nie dieselbe Aufgabe (taskKey) zweimal und nie dieselbe Szene
//     (Aufgaben-Kontext) mehr als dreimal und mindestens drei verschiedene Szenen; in kette-ordnen kommen mindestens drei verschiedene Ketten vor, die lange Kette höchstens in
//     etwa jedem dritten Beispiel.
//  5. Geräte-Modell: In jedem Energieflussdiagramm stimmen Aufnahme, Abgabe und Pfeile an die Umgebung jedes Wandlers mit der Tabelle
//     energie-geraete.ts überein (gleiches Gerät, gleiches Modell – überall); Gong, Glocke und Türklingel haben nie einen Pfeil an die
//     Umgebung (auch nicht als Option eines Auswahlkastens oder in einem Satz); der Ventilator ist elektrisch → Bewegung.
//  6. Energiekonten: gezeichnet und gelesen werden nur ganze oder halbe Kästchen; die Summe aller Säulen einer Stelle ist die Skala (8, Murmelbahn 15).
//  7. Sprache: keine unerlaubten Wörter (Fachsprache-Ausnahme bleibt), Artikel passen zum Geschlecht der Geräte, keine „Bild I/II“, keine doppelten Wörter.
import { checkGap, checkStep, collectGaps, solutionInput, stepStatus, type AnyGap } from "./check";
import { blockDefs, books } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { energieSprachProblems } from "./energie.selftest";
import { GERAETE_TABELLE, SPEICHER } from "./blocks/energie-geraete";
import { NO_ENERGY, energyName, energyOfName, isEnergyForm } from "./physik/energie";
import { ART } from "./blocks/util-energie";
import { SCHALL_OFFEN } from "./blocks/energie-45-util";
import { isFlowBox } from "./flow";
import { kontenOrder } from "./physik/kontenorder";
import type { BewegungContent, Content, EnergyForm, FlowBox, FlowContent, GapInput, KontenContent, Step, Task } from "./types";

type Fail = (where: string, message: string) => void;

/** Die 16 Übungen des Kapitels in Reihenfolge der Abschnitte */
export const ENERGIE_UEBUNGEN = [
  "energiearten-erkennen", "je-desto", "wandler-oder-speicher", "welcher-wandler", "speicher-energieart",
  "pfeile-beschriften", "kette-ordnen", "kette-fehlersuche", "abknickende-pfeile", "erwuenscht-oder-umgebung", "wo-ist-die-energie",
  "konten-zeichnen", "konten-lesen", "energieerhaltung", "wissenskasten",
] as const;

const seedOf = (level: number, n: number) => level * 1000 + n;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const isHalf = (value: number) => near(value * 2, Math.round(value * 2));

// ---------------------------------------------------------------------------
// Hilfen

/** alle Texte eines Knotens */
function strings(node: unknown, out: string[] = []): string[] {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => strings(item, out));
  else if (node && typeof node === "object") Object.values(node).forEach((item) => strings(item, out));
  return out;
}

/** alle Knoten mit t === name (auch verschachtelt, auch im Lösungsweg) */
function nodesOf<T extends Content>(root: unknown, name: T["t"], out: T[] = []): T[] {
  if (Array.isArray(root)) root.forEach((item) => nodesOf(item, name, out));
  else if (root && typeof root === "object") {
    if ((root as { t?: unknown }).t === name) out.push(root as T);
    Object.values(root).forEach((item) => nodesOf(item, name, out));
  }
  return out;
}

/** Eingabe, die eine falsche Antwort darstellt, und die Meldung, die dazu kommen muss; null = kein Standardfall */
function wrongInputs(gap: AnyGap): { input: GapInput; message: string; what: string }[] {
  const out: { input: GapInput; message: string; what: string }[] = [];
  if ("gap" in gap) {
    switch (gap.gap) {
      case "select": for (const m of gap.mistakes ?? []) out.push({ input: { kind: "select", index: m.option }, message: m.message, what: `Option ${m.option}` }); break;
      case "number": for (const m of gap.mistakes ?? []) if (!m.above && !m.below) out.push({ input: { kind: "number", text: String(m.value).replace(".", ",") }, message: m.message, what: `Wert ${m.value}` }); break;
      case "konten": for (const m of gap.mistakes ?? []) out.push({ input: { kind: "konten", values: [...m.values] }, message: m.message, what: `Säulen ${m.values.join("/")}` }); break;
      default: break;
    }
    return out;
  }
  if (gap.t === "choice") {
    for (const m of gap.mistakes ?? []) {
      const missing = gap.answer.includes(m.option);
      const indices = missing ? gap.answer.filter((i) => i !== m.option) : gap.multiple ? [...gap.answer, m.option] : [m.option];
      if (!indices.length) continue; // „vergessen“ bei nur einer richtigen Option: keine Eingabe möglich
      out.push({ input: { kind: "choice", indices }, message: m.message, what: `Option ${m.option}${missing ? " (vergessen)" : ""}` });
    }
  } else if (gap.t === "sort") {
    for (const m of gap.mistakes ?? []) out.push({ input: { kind: "sort", order: [...m.order] }, message: m.message, what: `Reihenfolge ${m.order.join(",")}` });
  } else if (gap.t === "match") {
    for (const m of gap.mistakes ?? []) {
      const pairs = [...gap.answer];
      pairs[m.left] = m.right;
      out.push({ input: { kind: "match", pairs }, message: m.message, what: `Paar ${m.left}→${m.right}` });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1.–3. Lösung, Fehler, Optionen

function checkSolutionAndMistakes(task: Task, where: string, fail: Fail) {
  task.steps.forEach((step: Step, index) => {
    const at = `${where} Schritt ${index + 1}`;
    const gaps = collectGaps(step);
    // 1. Musterlösung wird angenommen
    const verdicts = checkStep(step, gaps.map(solutionInput));
    if (stepStatus(verdicts) !== "ok") fail(at, `Musterlösung wird nicht als richtig erkannt (${stepStatus(verdicts)})`);
    gaps.forEach((gap, g) => {
      // 3. Optionen
      if ("gap" in gap && gap.gap === "select") {
        if (new Set(gap.options).size !== gap.options.length) fail(at, `Auswahl-Lücke ${g + 1}: doppelte Optionen (${gap.options.join(" | ")})`);
        if (!Number.isInteger(gap.answer) || gap.answer < 0 || gap.answer >= gap.options.length) fail(at, `Auswahl-Lücke ${g + 1}: Antwort-Index ${gap.answer} außerhalb von 0…${gap.options.length - 1}`);
        if (gap.options.length < 2) fail(at, `Auswahl-Lücke ${g + 1}: weniger als zwei Optionen`);
        for (const m of gap.mistakes ?? []) {
          if (m.option === gap.answer) fail(at, `Auswahl-Lücke ${g + 1}: Fehlerhinweis an der richtigen Option`);
          if (m.option < 0 || m.option >= gap.options.length) fail(at, `Auswahl-Lücke ${g + 1}: Fehlerhinweis an Option ${m.option} (gibt es nicht)`);
        }
      } else if (!("gap" in gap) && gap.t === "choice") {
        if (new Set(gap.options).size !== gap.options.length) fail(at, `Auswahl ${g + 1}: doppelte Optionen (${gap.options.join(" | ")})`);
        if (gap.answer.length < 1) fail(at, `Auswahl ${g + 1}: keine richtige Option`);
        if (new Set(gap.answer).size !== gap.answer.length) fail(at, `Auswahl ${g + 1}: doppelte Antwort-Indizes`);
        if (gap.answer.some((i) => !Number.isInteger(i) || i < 0 || i >= gap.options.length)) fail(at, `Auswahl ${g + 1}: Antwort-Index außerhalb der Optionen`);
        if (!gap.multiple && gap.answer.length !== 1) fail(at, `Auswahl ${g + 1}: Einfachauswahl mit ${gap.answer.length} richtigen Optionen`);
        if (gap.options.length < 2) fail(at, `Auswahl ${g + 1}: weniger als zwei Optionen`);
      }
      // 2. Jeder angekündigte Fehler wird erkannt
      for (const wrong of wrongInputs(gap)) {
        const verdict = checkGap(gap, wrong.input);
        if (verdict.status === "ok") fail(at, `Lücke ${g + 1}: angekündigter Fehler (${wrong.what}) wird als richtig angenommen`);
        else if (verdict.status !== "error" && verdict.status !== "remark") fail(at, `Lücke ${g + 1}: angekündigter Fehler (${wrong.what}) ergibt „${verdict.status}“`);
        else if (verdict.message === undefined || !verdict.message.includes(wrong.message)) fail(at, `Lücke ${g + 1}: angekündigter Fehler (${wrong.what}) liefert nicht seine Rückmeldung („${(verdict.message ?? "").slice(0, 70)}“ statt „${wrong.message.slice(0, 70)}“)`);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// 5. Geräte-Modell

/** Wandler aus der Tabelle nach Namen */
const TABELLE = new Map(Object.values(GERAETE_TABELLE).map((g) => [g.name, g as { from: EnergyForm; to: EnergyForm; env: EnergyForm[]; also?: EnergyForm[] }]));
const SPEICHERNAMEN = new Set(Object.values(SPEICHER).map((s) => s.name));
/** Geräte, die nur ein Schallziel haben: nie Pfeile an die Umgebung */
const NUR_SCHALL = ["Gong", "Glocke", "Türklingel"];

const formOf = (value: unknown): EnergyForm | null => (typeof value === "string" ? (isEnergyForm(value) ? value : energyOfName(value)) : null);

/** Energiearten eines Pfeils (fest, Lücke mit Antwort oder Liste); null = unbekannt */
function arrowForms(arrow: FlowContent["chain"][number] | undefined): EnergyForm[] | null {
  if (arrow === undefined || isFlowBox(arrow)) return null;
  if (Array.isArray(arrow)) { const parts = arrow.map((a) => arrowForms(a)); return parts.some((p) => p === null) ? null : parts.flatMap((p) => p as EnergyForm[]); }
  if (typeof arrow === "string") { const f = formOf(arrow); return f ? [f] : null; }
  const picked = formOf(arrow.options[arrow.answer]);
  return picked ? [picked] : null;
}

/** Umgebungspfeile eines Kästchens: feste Liste oder die Antwort der Mehrfachauswahl; undefined = nichts gezeichnet */
function envForms(box: FlowBox): EnergyForm[] | undefined {
  const env = box.env;
  if (env === undefined) return undefined;
  if (Array.isArray(env)) return env;
  return env.answer.flatMap((i) => { const o = env.options[i]; return o === NO_ENERGY ? [] : [formOf(o)].filter((f): f is EnergyForm => !!f); });
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

function checkFlowModel(node: FlowContent, where: string, fail: Fail) {
  if (node.wrong) return; // Fehlersuche: absichtlich falsches Diagramm (das richtige steht im Lösungsweg und im nächsten Schritt)
  node.chain.forEach((link, i) => {
    if (!isFlowBox(link)) return;
    const names: string[] = typeof link.name === "string" ? [link.name] : [];
    const env = envForms(link);
    // Auswahlkasten: jede Option muss zum gezeichneten Kasten passen (Umgebungspfeile ja/nein), sonst bekäme die falsche Wahl einen Pfeil, den das Gerät nicht hat
    if (typeof link.name !== "string" && env !== undefined) {
      const answer = TABELLE.get(link.name.options[link.name.answer]);
      for (const option of link.name.options) {
        const dev = TABELLE.get(option);
        if (!dev) continue;
        if (NUR_SCHALL.includes(option) && env.length) fail(where, `Auswahlkasten: ${option} steht zur Wahl, obwohl das Kästchen Umgebungspfeile hat (${env.join(", ")})`);
        else if ((dev.env.length > 0) !== (env.length > 0) && !(answer?.also && env.length > 0)) fail(where, `Auswahlkasten: ${option} (Umgebung ${dev.env.join("/") || "keine"}) passt nicht zum Kästchen (Umgebung ${env.join("/") || "keine"})`);
      }
    }
    for (const name of names) {
      if (SPEICHERNAMEN.has(name) || link.storage) continue;
      if (NUR_SCHALL.includes(name) && env?.length) fail(where, `${name} hat Pfeile an die Umgebung (${env.join(", ")})`);
      const dev = TABELLE.get(name);
      if (!dev) continue;
      const ins = arrowForms(node.chain[i - 1]), outs = arrowForms(node.chain[i + 1]);
      if (ins && !ins.includes(dev.from)) fail(where, `${name}: nimmt ${dev.from} auf, im Diagramm kommt ${ins.join("+")} an`);
      if (outs && !outs.includes(dev.to)) fail(where, `${name}: gibt ${dev.to} ab, im Diagramm geht ${outs.join("+")} ab`);
      if (outs && outs.some((o) => o !== dev.to && !(dev.also ?? []).includes(o))) fail(where, `${name}: gibt im Diagramm auch ${outs.join("+")} ab (Tabelle: ${dev.to})`);
      if (env !== undefined && !sameSet(env, dev.env) && !sameSet(env, [...dev.env, ...(dev.also ?? [])]) && !sameSet(env, dev.env.filter((f) => env.includes(f)))) fail(where, `${name}: Umgebung ${env.join(", ") || "keine"} statt ${dev.env.join(", ") || "keine"} (Tabelle)`);
    }
  });
}

/**
 * Schall-Regel (Runde 9): Bei Generator, Dynamo, Pumpe und Wasserrad ist Schall an der Umgebung nicht eindeutig. Dort wird nie ein Schallpfeil
 * gezeichnet oder verlangt, und in einer Auswahl der Umgebungsenergien darf Schallenergie gewählt oder nicht gewählt werden (egal).
 */
const SCHALL_REGEL_UEBUNGEN: readonly string[] = ["pfeile-beschriften", "kette-ordnen", "kette-fehlersuche", "abknickende-pfeile", "erwuenscht-oder-umgebung", "wo-ist-die-energie"];
function checkSchallRegel(task: Task, where: string, fail: Fail) {
  for (const flow of nodesOf<FlowContent>([task.intro, task.steps], "flow")) {
    if (flow.wrong) continue;
    for (const link of flow.chain) {
      if (!isFlowBox(link) || link.storage) continue;
      const name = typeof link.name === "string" ? link.name : link.name.options[link.name.answer];
      if (!SCHALL_OFFEN.includes(name) || link.env === undefined) continue;
      if (envForms(link)?.includes("schall")) fail(where, `${name}: Schallpfeil an der Umgebung (offen, wird nie gezeichnet oder verlangt)`);
      if (!Array.isArray(link.env)) {
        const at = link.env.options.indexOf(energyName("schall"));
        if (at >= 0 && !link.env.egal?.includes(at)) fail(where, `${name}: Schallenergie in der Auswahl der Umgebung ist nicht egal (gewählt oder nicht, beides richtig)`);
      }
    }
  }
}

/** Gong, Glocke und Türklingel schicken nie etwas „an die Umgebung“: weder als Aussage noch als Option noch im Rückmeldetext */
const SCHALL_UMGEBUNG = /(?:Gong|Glocke|Türklingel)[^.!?]*an die Umgebung|an die Umgebung[^.!?]*(?:Gong|Glocke|Türklingel)/;
const VERNEINT = /\b(?:nicht|nichts|kein|keine|keinen|ohne)\b/i;

function checkSchallText(task: Task, where: string, fail: Fail) {
  for (const text of strings([task.intro, task.steps])) {
    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
      if (SCHALL_UMGEBUNG.test(sentence) && !VERNEINT.test(sentence)) fail(where, `Gong/Glocke/Türklingel „an die Umgebung“: „${sentence.slice(0, 120)}“`);
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Konten

function checkKonten(task: Task, where: string, fail: Fail) {
  // Varianten mit eigener Starthöhe oder ohne Batterie: dort ist die Summe die Starthöhe (kleiner als die Skala), sonst immer die Skala
  const scenes = nodesOf<BewegungContent>([task.intro, task.steps], "bewegung");
  const variant = scenes.some((scene) => scene.startHeight !== undefined || scene.battery === false);
  // Knoten in keyAs sind frühere Darstellungen (nur für den Fingerabdruck), nicht zu sehen
  const alt = new Set<unknown>();
  const collectAlt = (root: unknown) => {
    if (Array.isArray(root)) root.forEach(collectAlt);
    else if (root && typeof root === "object") {
      const keyAs = (root as { keyAs?: unknown }).keyAs;
      if (Array.isArray(keyAs)) nodesOf<KontenContent>(keyAs, "konten").forEach((n) => alt.add(n));
      Object.values(root).forEach(collectAlt);
    }
  };
  collectAlt([task.intro, task.steps]);
  for (const node of nodesOf<KontenContent>([task.intro, task.steps], "konten")) {
    const sums: number[] = [];
    const keySets = new Set<string>();
    node.stellen.forEach((stelle, s) => {
      const draw = stelle.draw;
      if (draw) {
        draw.answer.forEach((value, i) => { if (!isHalf(value)) fail(where, `Säule ${draw.accounts[i]} (Stelle ${stelle.label ?? s + 1}): gezeichnet wird ${value}, nur ganze und halbe Kästchen erlaubt`); });
        if (draw.snap !== undefined && draw.snap < 0.5) fail(where, `Zeichnen mit Rastung ${draw.snap}: nur ganze und halbe Kästchen erlaubt`);
        for (const m of draw.mistakes ?? []) m.values.forEach((value) => { if (value < 0 || value > node.scale + 1e-9) fail(where, `Fehlerwert ${value} liegt außerhalb der Skala ${node.scale}`); });
      }
      const all = { ...(stelle.values ?? {}) } as Record<string, number>;
      if (draw) draw.accounts.forEach((id, i) => { all[id] = draw.answer[i]; });
      const ids = node.accounts ?? Object.keys(all);
      // Summe nur prüfen, wenn alle Konten der Stelle bekannt sind (reine Teil-Anzeigen ausgenommen)
      const complete = Object.keys(all).length > 0 && ids.every((id) => all[id] !== undefined || ids.length <= 1);
      if (complete) {
        const total = Math.round(Object.values(all).reduce((a, b) => a + b, 0) * 100) / 100;
        sums.push(total);
        keySets.add(Object.keys(all).sort().join(""));
        if (total > node.scale + 1e-9) fail(where, `Stelle ${stelle.label ?? s + 1}: Summe der Säulen ${total} ist größer als die Skala ${node.scale}`);
        else if (!near(total, node.scale) && !variant) fail(where, `Stelle ${stelle.label ?? s + 1}: Summe der Säulen ${total} statt ${node.scale}`);
      }
    });
    // Σ-Säule: zeigt an jeder Stelle die ganze Energie (Musterlösung eingerechnet), auch wenn eine Säule (die gesuchte) nicht gezeigt wird.
    // Alle gezeigten Säulen zusammen dürfen nie mehr als die Σ-Säule ergeben; ohne sumWert müssen sie genau sie ergeben (kein Konto
    // zählt in der Summe mit, das nicht als Säule gezeigt wird). Alle Stellen eines Bildes haben dieselbe Σ, und sie ist die Gesamtenergie.
    if (node.sum && !alt.has(node)) {
      const order = kontenOrder(node);
      const shownSums: number[] = [];
      node.stellen.forEach((stelle, s) => {
        const all = { ...(stelle.values ?? {}) } as Record<string, number>;
        if (stelle.draw) stelle.draw.accounts.forEach((id, i) => { all[id] = stelle.draw!.answer[i]; });
        const inAll = Object.values(all).reduce((a, b) => a + b, 0);
        const stack = order.reduce((a, id) => a + (all[id] ?? 0), 0);
        const shown = stelle.sumWert ?? inAll;
        shownSums.push(shown);
        const name = `Stelle ${stelle.label || s + 1}`;
        if (stack > shown + 1e-9) fail(where, `${name}: die gezeigten Säulen (${stack}) ergeben mehr als die Σ-Säule (${shown})`);
        if (stelle.sumWert === undefined && !near(stack, inAll)) fail(where, `${name}: Σ zählt ${inAll}, die gezeigten Säulen aber nur ${stack} (ein Konto zählt mit, ohne gezeigt zu werden)`);
        if (!variant && !near(shown, node.scale)) fail(where, `${name}: die Σ-Säule zeigt ${shown} statt der Gesamtenergie ${node.scale}`);
      });
      if (shownSums.some((x) => !near(x, shownSums[0]))) fail(where, `Σ-Säule ändert sich zwischen den Stellen (${shownSums.join(" / ")})`);
    }
    // Energieerhaltung: an allen Stellen eines Bildes dieselbe Summe (nur wo überall dieselben Konten gezeigt werden)
    if (keySets.size === 1 && sums.some((x) => !near(x, sums[0]))) fail(where, `Summe der Säulen ändert sich zwischen den Stellen (${sums.join(" / ")})`);
  }
  // Die gesuchte Säule trägt keine Beschreibung der Stelle („Feder halb leer“, „halb hoch“): sie verriete die Lösung (steht im Lösungsweg)
  for (const node of nodesOf<KontenContent>([task.intro, task.steps.map((st) => st.content)], "konten")) {
    if (alt.has(node)) continue;
    for (const stelle of node.stellen) if (stelle.draw && stelle.caption && /Feder|Pfeil|Hügel|Hang|gespannt|leer|hoch|Bogen|Fahrrad|Auto/.test(stelle.caption)) fail(where, `Gesuchte Säule mit verratender Beschreibung: „${stelle.caption}“`);
  }
  // Szenen-Sätze passen zu den Simulationen (Bogenschuss ohne „senkrecht“, Fahrrad ohne Dynamo)
  const mitKonten = nodesOf<KontenContent>([task.intro, task.steps], "konten").length > 0;
  for (const text of mitKonten ? strings([task.intro, task.steps.map((st) => st.instruction)]) : []) {
    if (/Dynamo/.test(text) && /Fahrrad rollt/.test(text)) fail(where, `Fahrrad bergab ohne Dynamo in der Simulation: „${text.slice(0, 80)}“`);
    if (/Pfeil wird senkrecht/.test(text)) fail(where, `Der Pfeil fliegt nicht senkrecht gerade: „${text.slice(0, 80)}“`);
  }
  // Zahlenlücken in Kästchen: nur ganze oder halbe Werte
  for (const step of task.steps) {
    for (const gap of collectGaps(step)) {
      if ("gap" in gap && gap.gap === "number" && gap.unit && /Kästchen/.test(gap.unit) && !isHalf(gap.answer)) fail(where, `Zahlenlücke in Kästchen: ${gap.answer} (nur ganze und halbe Werte)`);
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Sprache

/** Namen mit Geschlecht: „Der Muskel“ → m, „Die Pumpe“ → f, „Das Wasserrad“ → n */
function genderTable(): Map<string, "m" | "f" | "n"> {
  const out = new Map<string, "m" | "f" | "n">();
  const add = (name: string, det: string) => out.set(name, det.toLowerCase() === "der" ? "m" : det.toLowerCase() === "die" ? "f" : "n");
  for (const [name, det] of Object.entries(ART)) add(name, det);
  for (const g of Object.values(GERAETE_TABELLE)) add(g.name, g.det);
  for (const s of Object.values(SPEICHER)) add(s.name, s.det);
  return out;
}
const GENDER = genderTable();
const ARTICLE_RE = new RegExp(`(?<![\\p{L}-])(Der|Die|Das|der|die|das) (${[...GENDER.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}-])`, "gu");
/** erlaubte Artikel je Geschlecht (Nominativ/Akkusativ/Dativ/Genitiv, soweit mit „der/die/das“ geschrieben) */
const OK_ARTICLES: Record<"m" | "f" | "n", string[]> = { m: ["der", "den"], f: ["die", "der"], n: ["das"] };

function checkLanguage(task: Task, where: string, fail: Fail) {
  for (const problem of energieSprachProblems(task)) fail(where, problem);
  const seen = new Set<string>();
  for (const text of strings([task.intro, task.steps])) {
    if (seen.has(text)) continue;
    seen.add(text);
    for (const m of text.matchAll(ARTICLE_RE)) {
      const gender = GENDER.get(m[2]);
      if (gender && !OK_ARTICLES[gender].includes(m[1].toLowerCase())) fail(where, `Artikel passt nicht: „${m[1]} ${m[2]}“ (in „${text.slice(0, 70)}“)`);
    }
    if (/\bBild (?:I|II|III)\b|\bStelle (?:I|II|III)\b/.test(text)) fail(where, `„Bild I/II/III“ bzw. „Stelle I“: einheitlich „Bild 1/2/3“ und „Stelle A/1“ (in „${text.slice(0, 70)}“)`);
    if (/(?<![\p{L}])(?!(?:die|der|das|den|dem|sie|wir)\b)(\p{L}{3,}) \1(?![\p{L}])/iu.test(text)) fail(where, `doppeltes Wort in „${text.slice(0, 80)}“`);
    if (/ {2,}| ,|\.\p{Lu}\p{Ll}/u.test(text.replace(/\d\.\d/g, ""))) fail(where, `Satzzeichen/Leerzeichen in „${text.slice(0, 80)}“`);
  }
}

// ---------------------------------------------------------------------------
// Aufruf

/** Szene (Kontext) einer Aufgabe, ohne Zufallsanteile */
const contextOf = (task: Task) => task.context ?? "";

/**
 * Der Lösungsweg und die Erklärung eines Schritts verraten nie die Antwort eines späteren Schritts (Runde 2, C12):
 * Welcher Wandler Stufe 3 (kein „macht es umgekehrt“ vor dem Übertragungsschritt), Wandler oder Speicher? Stufe 3 (vor der Begründung weder
 * „Beim Laden wird …“ noch ein Diagramm mit „(wird geladen)“ zu einem „beides“), Je-desto-Bildvergleich (Schritt 1 ohne den Je-desto-Satz).
 */
function checkLecks(id: string, level: number, task: Task, where: string, fail: Fail) {
  const vor = task.steps.slice(0, -1);
  const text = (steps: Step[]) => strings(steps.map((st) => [st.worked, st.explanation])).join(" ");
  if (id === "welcher-wandler" && level === 3 && /macht es umgekehrt/.test(text(vor))) fail(where, "Schritt 1 verrät mit „macht es umgekehrt“ den Wandler aus Schritt 2");
  if (id === "wandler-oder-speicher" && level === 3) {
    if (/Beim (Laden|Abgeben|Aufblasen) wird/.test(text(vor))) fail(where, "Schritt 1 oder 2 verrät die Umwandlung aus der Begründung (letzter Schritt)");
    for (const flow of nodesOf<FlowContent>(vor.map((st) => st.worked), "flow")) {
      const loads = flow.chain.filter((l): l is FlowBox => isFlowBox(l) && !!l.sub?.startsWith("(wird")).map((b) => b.name);
      const gives = flow.chain.filter((l): l is FlowBox => isFlowBox(l) && l.sub === "(gibt ab)").map((b) => b.name);
      if (loads.some((n) => gives.includes(n)) && /Akku|Batterie|Powerbank|Luftballon/.test(loads.join(" "))) fail(where, "Diagramm eines „beides“-Gegenstands vor der Begründung");
    }
  }
  if (id === "wandler-oder-speicher") for (const flow of nodesOf<FlowContent>([task.steps.map((st) => st.worked)], "flow")) {
    if (flow.chain.some((l) => isFlowBox(l) && l.name === "Holzscheit" && l.sub === "(wird geladen)")) fail(where, "„Strahlungsenergie → Holzscheit (wird geladen)“: der Baum lädt, nicht das Holz");
  }
  if (id === "je-desto" && level === 1 && /^Bildvergleich/.test(contextOf(task)) && task.steps.length === 2 && /Je /.test(strings([task.steps[0].worked, task.steps[0].explanation]).join(" "))) fail(where, "Schritt 1 des Bildvergleichs nennt schon den Je-desto-Satz");
}

export function runEnergieUebungenSelftest(fail: Fail, seeds = 40) {
  const known = new Set<string>();
  for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) known.add(block.id);
  // Geräte-Tabelle: Ventilator, Schall-Ziele
  const vent = GERAETE_TABELLE.ventilator;
  if (vent.from !== "elektrisch" || vent.to !== "bewegung") fail("Energie Geräte-Tabelle", "Ventilator muss elektrisch → Bewegung sein");
  for (const name of NUR_SCHALL) {
    const dev = TABELLE.get(name);
    if (!dev) fail("Energie Geräte-Tabelle", `${name} fehlt in der Tabelle`);
    else if (dev.env.length) fail("Energie Geräte-Tabelle", `${name} darf keine Pfeile an die Umgebung haben`);
  }
  // „Windrad“ heißt im Unterricht die Windkraftanlage (Bewegung → elektrisch); das Rädchen über der Kerze ist ein Heißluft-Windrädchen
  for (const dev of Object.values(GERAETE_TABELLE)) {
    if (/^Windrad$/.test(dev.name) && dev.from !== "bewegung") fail("Energie Geräte-Tabelle", "„Windrad“ nimmt thermische Energie auf: das Rädchen heißt Heißluft-Windrädchen");
  }
  for (const id of ENERGIE_UEBUNGEN) {
    const def = blockDefs.find((d) => d.id === id);
    if (!def) { fail(`Energie ${id}`, "Übung fehlt"); continue; }
    if (!known.has(id)) fail(`Energie ${id}`, "Übung steht in keinem Buch des Katalogs");
    if (def.levels.length !== 3) fail(`Energie ${id}`, "nicht alle drei Stufen");
    for (const level of def.levels) {
      const keys = new Map<string, number>();
      const contexts = new Set<string>();
      const first8: Task[] = [];
      const kontexte: string[] = [];
      for (let n = 1; n <= seeds; n++) {
        const where = `Energie ${id} L${level} seed ${seedOf(level, n)}`;
        let task: Task;
        try { task = generateTask(def, level, createRng(seedOf(level, n))); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
        checkSolutionAndMistakes(task, where, fail);
        for (const flow of nodesOf<FlowContent>([task.intro, task.steps], "flow")) checkFlowModel(flow, where, fail);
        checkSchallText(task, where, fail);
        if (SCHALL_REGEL_UEBUNGEN.includes(id)) checkSchallRegel(task, where, fail);
        checkKonten(task, where, fail);
        checkLanguage(task, where, fail);
        checkLecks(id, level, task, where, fail);
        kontexte.push(contextOf(task));
        if (n <= 8) {
          first8.push(task);
          keys.set(task.key, (keys.get(task.key) ?? 0) + 1);
          contexts.add(contextOf(task));
        }
      }
      // 4. Vielfalt (Startwerte 1…8)
      for (const [key, count] of keys) if (count > 1) fail(`Energie ${id} L${level}`, `dieselbe Aufgabe (taskKey ${key}) ${count}× in den Startwerten 1…8`);
      const perScene = new Map<string, number>();
      for (const task of first8) perScene.set(contextOf(task), (perScene.get(contextOf(task)) ?? 0) + 1);
      for (const [scene, count] of perScene) if (count > 3) fail(`Energie ${id} L${level}`, `dieselbe Szene „${scene}“ ${count}× in den Startwerten 1…8`);
      if (contexts.size < 3) fail(`Energie ${id} L${level}`, `nur ${contexts.size} verschiedene Szenen in den Startwerten 1…8 (mindestens 3)`);
      // 8. Energiearten erkennen, Stufe 3: mehrere Ausgänge gleichzeitig (Lagerfeuer, Gasherd, Rakete …) in mindestens der Hälfte der Startwerte 1…8
      if (id === "energiearten-erkennen" && level === 3) {
        const mehrere = first8.filter((task) => nodesOf<FlowContent>([task.intro, task.steps], "flow").some((flow) => flow.chain.some((link) => Array.isArray(link) && link.length >= 2))).length;
        if (mehrere < first8.length / 2) fail(`Energie ${id} L${level}`, `nur ${mehrere} von ${first8.length} Aufgaben mit mehreren Ausgängen (mindestens die Hälfte)`);
      }
      if (id === "kette-ordnen") {
        const chains = new Set(kontexte);
        if (chains.size < 3) fail(`Energie ${id} L${level}`, `nur ${chains.size} verschiedene Ketten in ${seeds} Aufgaben (mindestens 3)`);
        const lang = kontexte.filter((c) => /Lange Kette/.test(c)).length;
        if (lang > Math.ceil(kontexte.length * 0.4)) fail(`Energie ${id} L${level}`, `die lange Kette in ${lang} von ${kontexte.length} Aufgaben (höchstens etwa jede dritte)`);
      }
    }
  }
}
