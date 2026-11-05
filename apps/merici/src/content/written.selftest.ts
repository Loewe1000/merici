/// <reference types="node" />
// Selbsttest „Schriftlich rechnen zum Selbermachen“ (Aufbau-Gitter, PLAN-SCHRIFTLICH-DYNAMISCH; von selftest.ts aufgerufen).
// Je migriertem Block × Stufe × Verfahren × Seeds:
//  - Musterlösung (inkl. Notizen mit Musterwert) besteht; nur das Ergebnis ausfüllen und alle Notizen leer lassen besteht;
//    beliebige Notizen (auch falsche) ändern nie ein Urteil.
//  - Notizfelder haben einen Musterwert (= richtiger Übertrag) und stehen in jeder Spalte außer ganz rechts; das Ergebnis hat links
//    eine Reservestelle (blank), wenn die Summe nicht länger wird – die Ziffernzahl verrät nichts.
//  - Der Aufbau-Knoten zählt wie die alte Darstellung (keyAs); das Schlüssel-Verfahren liefert den Schlüssel der Aufgabe.
//  - Folgefehler (Addition): Vergisst das Kind einen Übertrag und rechnet danach mit seinem eigenen weiter, ist genau EINE Ziffer ein
//    Fehler; passende spätere Ziffern sind nur Anmerkungen („Folgefehler“) und kosten keinen Versuch.
//  - Subtraktion (P2): Ergänzen mit Übertrags-Notizen, Entbündeln mit Stempel „10“ (Tipp auf die Ziffer) und Notizfeldern für die
//    verringerte Ziffer (Durchstreichen abgeleitet): Aufbau, Musterwerte, Notizen nie Fehler, Folgefehler (Übertrag vergessen bzw.
//    nicht entbündelt), leiser Hinweis auf falsche Notizen; mehrere Subtrahenden beim Entbündeln = zwei echte Schritte mit Ausgangsaufgabe.
//  - Division (P3): Aufbau-Gitter, das Zeile für Zeile wächst (Zeilen mit step, Ergebnisfelder mit Reservefeld hinten), Musterwerte =
//    Standardweg, Stufe 1 geführt (Produkt/Rest geprüft), ab Stufe 2 nur Ergebnis (+ Rest); Notizen nie Fehler; Folgefehler (falsches
//    Produkt/Rest/Notiz → spätere passende Felder nur Anmerkungen); zu kleine Ziffer bleibt Fehler; lang und kurz.
//  - Multiplikation (P4): Standardverfahren (Merkzahl-Notizen, je Ziffer des zweiten Faktors eine Merkzahl- und eine Teilprodukt-Zeile mit
//    step, Einrückung durch die Lage der Felder, Übertrags-Notizen beim Addieren, Reservestellen) und Gittermethode (Kästchen als Notizen
//    mit Musterwert bzw. geprüft auf Stufe 1, Überträge als Notizen, Reservestelle am Rand); Stufe 1 geführt, ab Stufe 2 nur das Ergebnis;
//    Notizen nie Fehler; Folgefehler (vergessener Übertrag, falsches Teilprodukt/Kästchen) = ein Fehler, passende spätere Ziffern Anmerkungen.
// Aufruf allein: npx tsx src/content/written.selftest.ts
import { blockDefs } from "./index";
import { checkStep, collectGaps, solutionInput, stepStatus } from "./check";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { CALC_METHODS, setMethodPrefs } from "@schule/luecken/src/content/methods";
import type { Content, GapInput, GapVerdict, NumberGap, Task } from "./types";

type Fail = (where: string, message: string) => void;
type ColumnNode = Extract<Content, { t: "column" }>;

/** Blöcke mit Aufbau-Gitter (je Paket ergänzen): Addition (P1) */
export const WRITTEN_ADD_BLOCKS = ["schriftl-add-zwei", "schriftl-add-mehrere", "dezimal-add-schriftlich", "schriftl-sub-probe"] as const;
/** Blöcke mit Aufbau-Gitter der Subtraktion (P2): Ergänzen (ee) und Entbündeln (ae) */
export const WRITTEN_SUB_BLOCKS = ["schriftl-sub-einfach", "schriftl-sub-mehrere", "dezimal-sub-schriftlich"] as const;

const isGap = (cell: unknown): cell is NumberGap => typeof cell === "object" && cell !== null && (cell as NumberGap).gap === "number";
const text = (value: string): GapInput => ({ kind: "number", text: value });

/** alle Aufbau-Gitter eines Schritts (column mit build) */
const buildColumns = (content: readonly Content[]) => content.filter((node): node is ColumnNode => node.t === "column" && !!node.build);

interface Col { c: number; digits: number; result: NumberGap | null }

/** Ziffernspalten einer Addition (von rechts), Komma übersprungen: Summe der Summanden-Ziffern und Ergebnisfeld */
function addColumns(node: ColumnNode): Col[] {
  const mains = node.rows.filter((row) => !row.carry);
  const resultRow = mains[mains.length - 1];
  const summands = mains.slice(0, -1);
  const width = Math.max(...node.rows.map((row) => row.cells.length));
  const out: Col[] = [];
  for (let c = width - 1; c >= 0; c--) {
    const own = resultRow.cells[c];
    const has = isGap(own) || summands.some((row) => typeof row.cells[c] === "string" && /^\d$/.test(row.cells[c] as string));
    if (!has) continue;
    out.push({ c, digits: summands.reduce((sum, row) => sum + (typeof row.cells[c] === "string" && /^\d$/.test(row.cells[c] as string) ? Number(row.cells[c]) : 0), 0), result: isGap(own) ? own : null });
  }
  return out;
}

export const writtenStats = { tasks: 0, follow: 0, followRemarks: 0 };

export function runWrittenSelftest(fail: Fail, seeds = 6) {
  runSubTests(fail, seeds);
  runDivTests(fail, seeds);
  runMulTests(fail, seeds);
  runDecTests(fail, seeds);
  const defs = WRITTEN_ADD_BLOCKS.map((id) => blockDefs.find((def) => def.id === id)).filter((def) => !!def);
  if (defs.length !== WRITTEN_ADD_BLOCKS.length) fail("Schriftlich/Aufbau", "Block mit Aufbau-Gitter nicht gefunden");
  for (const def of defs) for (const level of def!.levels) for (const method of CALC_METHODS.add) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Aufbau ${def!.id} Stufe ${level} add=${method} Seed ${seed}`;
    setMethodPrefs({ add: method });
    let task: Task;
    try { task = generateTask(def!, level, createRng(level * 1000 + seed)); } finally { setMethodPrefs(null); }
    const calcStep = task.steps.find((step) => buildColumns(step.content).length > 0);
    if (!calcStep) { fail(where, "kein Aufbau-Gitter (column mit build) im Schritt"); continue; }
    const node = buildColumns(calcStep.content)[0];
    if (!node.keyAs?.length) fail(where, "Aufbau-Gitter ohne keyAs: der Fingerabdruck der Aufgabe würde sich ändern");
    if (method === "oben" && !node.rows[0].carry) fail(where, "add=oben: Übertragszeile steht nicht oben");
    if (method === "unten" && !node.rows[node.rows.length - 2].carry) fail(where, "add=unten: Übertragszeile steht nicht zwischen letztem Summanden und Strich");
    writtenStats.tasks++;
    const gaps = collectGaps(calcStep);
    const notes = gaps.filter((gap): gap is NumberGap => isGap(gap) && !!gap.free);
    const resultGaps = gaps.filter((gap): gap is NumberGap => isGap(gap) && !gap.free);
    const solution = gaps.map(solutionInput);
    const verdict = (inputs: GapInput[]) => checkStep(calcStep, inputs);
    // Musterlösung, nur Ergebnis, Notizen beliebig
    if (stepStatus(verdict(solution)) !== "ok") fail(where, "Musterlösung (mit Notizen) wird nicht als richtig erkannt");
    const onlyResult = gaps.map((gap, i) => (isGap(gap) && gap.free ? text("") : solution[i]));
    if (stepStatus(verdict(onlyResult)) !== "ok") fail(where, "nur das Ergebnis (Notizen leer) wird nicht als richtig erkannt");
    const junk = gaps.map((gap, i) => (isGap(gap) && gap.free ? text("7") : solution[i]));
    if (stepStatus(verdict(junk)) !== "ok") fail(where, "falsche Notizen ändern das Urteil");
    if (notes.some((gap) => ((solutionInput(gap) as { text: string }).text !== "") !== (gap.sample !== undefined))) fail(where, "Musterwert der Notiz wird nicht eingetragen");
    // Aufbau: Notizfelder in jeder Spalte außer ganz rechts (je Übertragszeile), Reservestelle im Ergebnis
    const carryRows = node.rows.filter((row) => row.carry);
    if (carryRows.length !== 1) fail(where, `${carryRows.length} Übertragszeilen statt einer`);
    const carryRow = carryRows[0];
    const colsInfo = addColumns(node);
    const digitCols = new Set(colsInfo.map((col) => col.c));
    const lastCol = Math.max(...digitCols);
    for (const col of digitCols) if (col < lastCol && !isGap(carryRow.cells[col])) fail(where, `Spalte ${col}: kein Notizfeld für den Übertrag`);
    if (isGap(carryRow.cells[lastCol])) fail(where, "Notizfeld in der Einerspalte (kein Übertrag möglich)");
    if (!resultGaps.some((gap) => gap.blank)) {
      const longer = colsInfo[colsInfo.length - 1];
      if (!longer.result || longer.result.blank) fail(where, "Ergebnis ohne Reservestelle und ohne führende Ziffer");
    }
    // Übertrag richtig gemustert
    let carry = 0;
    for (const col of colsInfo) {
      const note = carryRow.cells[col.c];
      if (isGap(note) && (note.sample ?? 0) !== carry) fail(where, `Musterwert des Übertrags in Spalte ${col.c} ist ${note.sample ?? 0}, nötig ${carry}`);
      carry = Math.floor((col.digits + carry) / 10);
    }
    // Folgefehler: Übertrag in einer Spalte vergessen, danach mit dem eigenen Übertrag weitergerechnet
    carry = 0;
    const carryIn = colsInfo.map((col) => { const c = carry; carry = Math.floor((col.digits + carry) / 10); return c; });
    const forget = carryIn.findIndex((c, k) => k > 0 && c > 0);
    if (forget < 0) continue;
    let kid = 0;
    const typed: string[] = [];
    colsInfo.forEach((col, k) => {
      const own = k === forget ? 0 : kid; // an dieser Stelle den Übertrag vergessen
      const sum = col.digits + own;
      typed[k] = col.result?.blank && sum === 0 ? "" : String(sum % 10);
      kid = Math.floor(sum / 10);
    });
    const inputs = gaps.map((gap, i) => {
      if (isGap(gap) && gap.free) return text("");
      const k = colsInfo.findIndex((col) => col.result === gap);
      return k >= 0 ? text(typed[k] ?? "") : solution[i];
    });
    const verdicts = verdict(inputs);
    writtenStats.follow++;
    const status = (gap: NumberGap): GapVerdict["status"] | undefined => verdicts[gaps.indexOf(gap)]?.status;
    const wrongCols = colsInfo.filter((col, k) => col.result && !col.result.blank && String(col.result.answer) !== typed[k]);
    const blankFilled = colsInfo.filter((col, k) => col.result?.blank && typed[k] !== "");
    const deviating = [...wrongCols.map((col) => col.result!), ...blankFilled.map((col) => col.result!)];
    if (!deviating.length) fail(where, "Test-Fehler: Der vergessene Übertrag ändert keine Ziffer");
    else {
      const first = colsInfo.find((col) => deviating.includes(col.result!))!;
      if (status(first.result!) !== "error") fail(where, `erste falsche Ziffer (Spalte ${first.c}) ist kein Fehler (${status(first.result!)})`);
      for (const gap of deviating) {
        if (gap === first.result) continue;
        const v = verdicts[gaps.indexOf(gap)];
        writtenStats.followRemarks++;
        if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `spätere passende Ziffer ist keine Anmerkung „Folgefehler“ (${v.status})`);
      }
      if (stepStatus(verdicts) !== "error") fail(where, "Folgefehler: der Schritt gilt trotz Fehler nicht als falsch");
    }
    // Notiz mit falschem Übertrag: leiser Hinweis im „Warum?“ der ersten falschen Ziffer, nie ein Fehler an der Notiz
    const firstGap = colsInfo[forget].result;
    const note = carryRow.cells[colsInfo[forget].c];
    if (firstGap && isGap(note)) {
      const wrongNote = String(carryIn[forget] + 1);
      const noted = inputs.map((input, i) => (gaps[i] === note ? text(wrongNote) : input));
      const v = verdict(noted)[gaps.indexOf(firstGap)];
      if (v.status === "error" && v.message && !v.why?.includes("Dein Übertrag")) fail(where, "Notiz mit falschem Übertrag: kein leiser Hinweis im „Warum?“");
      if (verdict(noted)[gaps.indexOf(note)]?.status !== "ok") fail(where, "Notizfeld wird bewertet");
    }
  }
}


// ---------------------------------------------------------------------------
// Subtraktion (P2)

const subColumns = (content: readonly Content[]) => content.filter((node): node is ColumnNode => node.t === "column" && !!node.build && node.follow === "sub");
const digitOfCell = (cell: unknown): number | null => (typeof cell === "string" && /^\d$/.test(cell) ? Number(cell) : null);

interface SubModel {
  /** Ziffernspalten (Zellenindex) von rechts, mit oberer Ziffer und Summe der unteren */
  cols: { c: number; t: number; s: number }[];
  carryIn: number[];
  digit: number[];
  /** Entbündeln: Spalte gibt ab / entbündelt selbst / aus der 0 wird 9; verringerte Ziffer */
  dec: boolean[];
  own: boolean[];
  nine: boolean[];
  reduced: number[];
}

/** Rechnung des Gitters unabhängig von den Hilfsfunktionen des Generators nachgerechnet (nur aus den Ziffern im Knoten) */
function subModel(node: ColumnNode): SubModel {
  const mains = node.rows.filter((row) => !row.carry);
  const result = mains[mains.length - 1];
  const subs = mains.slice(1, -1);
  const width = Math.max(...node.rows.map((row) => row.cells.length));
  const cols: SubModel["cols"] = [];
  for (let c = width - 1; c >= 0; c--) {
    const t = digitOfCell(mains[0].cells[c]);
    if (t !== null) cols.push({ c, t, s: subs.reduce((sum, row) => sum + (digitOfCell(row.cells[c]) ?? 0), 0) });
  }
  const m: SubModel = { cols, carryIn: [0], digit: [], dec: [], own: [], nine: [], reduced: [] };
  cols.forEach(({ t, s }, k) => {
    const need = s + m.carryIn[k];
    const r = (((t - need) % 10) + 10) % 10;
    const out = (need + r - t) / 10;
    m.digit.push(r);
    m.carryIn.push(out);
    m.dec.push(m.carryIn[k] > 0);
    m.own.push(out > 0);
    m.nine.push(m.carryIn[k] > 0 && out > 0 && t === 0);
    m.reduced.push(m.carryIn[k] > 0 ? (t === 0 && out > 0 ? 9 : t - 1) : t);
  });
  void result;
  return m;
}

export const subStats = { tasks: 0, followEe: 0, followAe: 0, noteHints: 0, twoStep: 0, remarks: 0 };

function runSubTests(fail: Fail, seeds: number) {
  const defs = WRITTEN_SUB_BLOCKS.map((id) => blockDefs.find((def) => def.id === id)).filter((def) => !!def);
  if (defs.length !== WRITTEN_SUB_BLOCKS.length) fail("Schriftlich/Subtraktion", "Block mit Aufbau-Gitter nicht gefunden");
  for (const def of defs) for (const level of def!.levels) for (const method of CALC_METHODS.sub) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Subtraktion ${def!.id} Stufe ${level} sub=${method} Seed ${seed}`;
    setMethodPrefs({ sub: method });
    let task: Task;
    try { task = generateTask(def!, level, createRng(level * 1000 + seed)); } finally { setMethodPrefs(null); }
    const calcStep = task.steps.find((step) => subColumns(step.content).length > 0);
    if (!calcStep) { fail(where, "kein Aufbau-Gitter der Subtraktion (column mit build und follow sub) im Schritt"); continue; }
    const node = subColumns(calcStep.content)[0];
    subStats.tasks++;
    if (!node.keyAs?.length) fail(where, "Aufbau-Gitter ohne keyAs: der Fingerabdruck der Aufgabe würde sich ändern");
    const ae = method === "ae" && !node.rows.some((row) => row.note === "carry");
    if (method === "ae" && def!.id !== "schriftl-sub-mehrere" && !ae) fail(where, "sub=ae: Entbündeln-Gitter erwartet");
    if (method === "ee" && ae) fail(where, "sub=ee: Ergänzen-Gitter erwartet");
    const model = subModel(node);
    const n = model.cols.length;
    const gaps = collectGaps(calcStep);
    const solution = gaps.map(solutionInput);
    const verdict = (inputs: GapInput[]) => checkStep(calcStep, inputs);
    const isNote = (gap: unknown): gap is NumberGap => isGap(gap) && !!gap.free;
    // Musterlösung / nur Ergebnis / beliebige Notizen und Stempel
    if (stepStatus(verdict(solution)) !== "ok") fail(where, "Musterlösung (mit Notizen und Stempeln) wird nicht als richtig erkannt");
    const onlyResult = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
    if (stepStatus(verdict(onlyResult)) !== "ok") fail(where, "nur das Ergebnis (Notizen leer) wird nicht als richtig erkannt");
    const junk = gaps.map((gap, i) => (isNote(gap) ? text(gap.stamp ? gap.stamp : "7") : solution[i]));
    if (stepStatus(verdict(junk)) !== "ok") fail(where, "falsche Notizen oder Stempel ändern das Urteil");
    // Ergebniszeile: in jeder Ziffernspalte ein Feld (Reservestellen verraten die Ziffernzahl nicht)
    const resultRow = node.rows[node.rows.length - 1];
    for (const { c } of model.cols) if (!isGap(resultRow.cells[c])) fail(where, `Spalte ${c}: kein Ergebnisfeld (verrät die Stellenzahl)`);
    const digitAt = (k: number): NumberGap | null => { const cell = resultRow.cells[model.cols[k].c]; return isGap(cell) && !cell.blank ? cell : null; };
    for (let k = 0; k < n; k++) { const g = digitAt(k); if (g && g.answer !== model.digit[k]) fail(where, `Ergebnisziffer ${k} ist ${g.answer}, nachgerechnet ${model.digit[k]}`); }
    if (ae) {
      const lessRow = node.rows.find((row) => row.note === "less");
      const tenRow = node.rows.find((row) => row.note === "ten");
      const minuendRow = node.rows.find((row) => row.strikeBy !== undefined);
      if (!lessRow || !tenRow || !minuendRow) { fail(where, "Entbündeln: Zeilen less/ten oder strikeBy fehlt"); continue; }
      if (node.rows[minuendRow.strikeBy!] !== lessRow || node.rows[minuendRow.stampBy!] !== tenRow) fail(where, "strikeBy/stampBy zeigen nicht auf die Notizzeilen");
      if (node.rows.some((row) => (row.strike?.length ?? 0) > 0)) fail(where, "festes Durchstreichen im Aufbau-Gitter (soll aus der Eingabe abgeleitet werden)");
      if (node.verfahren !== "sub=ae") fail(where, `verfahren ${node.verfahren}`);
      model.cols.forEach(({ c }, k) => {
        const less = lessRow.cells[c];
        const ten = tenRow.cells[c];
        if (k === 0 && (less !== null || (isGap(less)))) fail(where, "Notizfeld für die verringerte Ziffer in der letzten Stelle (sie gibt nie ab)");
        if (k > 0) {
          if (!isNote(less) || less.stamp !== undefined) fail(where, `Stelle ${k}: kein Notizfeld für die verringerte Ziffer`);
          else if (less.sample !== (model.dec[k] ? model.reduced[k] : undefined)) fail(where, `Stelle ${k}: Musterwert ${less.sample}, nötig ${model.dec[k] ? model.reduced[k] : "keiner"}`);
        }
        if (k === n - 1) { if (ten !== null) fail(where, "Stempel in der ersten Stelle (sie kann nicht entbündeln)"); }
        else if (!isNote(ten) || ten.stamp !== "10") fail(where, `Stelle ${k}: kein Stempel „10“`);
        else if (ten.sample !== (model.own[k] && !model.nine[k] ? 10 : undefined)) fail(where, `Stelle ${k}: Stempel-Muster ${ten.sample}, nötig ${model.own[k] && !model.nine[k] ? 10 : "keines"}`);
      });
      // Folgefehler Entbündeln: in Stelle j nicht entbündelt (kleinere von größerer Ziffer), deshalb Stelle j + 1 nicht verringert
      const j = model.cols.findIndex((_, k) => k + 1 < n && model.own[k] && !model.nine[k] && model.dec[k + 1] && !model.nine[k + 1] && model.digit[k + 1] < 9 && digitAt(k + 1) !== null && digitAt(k) !== null);
      if (j >= 0) {
        const own = model.reduced[j] + 10 - model.cols[j].s;
        const flip = model.cols[j].s - model.reduced[j];
        if (flip >= 0 && flip <= 9 && flip !== own) {
          const typed = model.digit.map((d, k) => (k === j ? flip : k === j + 1 ? d + 1 : d));
          const inputs = gaps.map((gap, i) => {
            if (isNote(gap)) return text("");
            const k = model.cols.findIndex((col) => (resultRow.cells[col.c] as unknown) === gap);
            return k >= 0 ? text(String(typed[k])) : solution[i];
          });
          // führende Reservestellen bleiben leer, nichts anderes abweichend
          const verdicts = verdict(inputs);
          subStats.followAe++;
          const st = (k: number) => { const g = digitAt(k); return g ? verdicts[gaps.indexOf(g)]?.status : undefined; };
          if (st(j) !== "error") fail(where, `Entbündeln: nicht entbündelt in Stelle ${j} ist kein Fehler (${st(j)})`);
          const next = verdicts[gaps.indexOf(digitAt(j + 1)!)];
          subStats.remarks++;
          if (next?.status !== "remark" || !("message" in next) || !next.message.startsWith("Folgefehler")) fail(where, `Entbündeln: Stelle ${j + 1} (nicht verringert) ist keine Anmerkung „Folgefehler“ (${next?.status})`);
          for (let k = 0; k < n; k++) if (k !== j && k !== j + 1 && digitAt(k) && st(k) !== "ok") fail(where, `Entbündeln: Stelle ${k} bekommt ${st(k)}, obwohl richtig`);
        }
      }
      // leiser Hinweis auf eine nicht passende verringerte Ziffer
      const h = model.cols.findIndex((_, k) => k > 0 && model.dec[k] && !model.nine[k] && digitAt(k) !== null);
      if (h >= 0) {
        const typed = model.digit.map((d, k) => (k === h ? (d + 1) % 10 : d));
        const note = lessRow.cells[model.cols[h].c];
        const wrongNote = String((model.reduced[h] + 1) % 10);
        const inputs = gaps.map((gap, i) => {
          if (gap === note) return text(wrongNote);
          if (isNote(gap)) return text("");
          const k = model.cols.findIndex((col) => (resultRow.cells[col.c] as unknown) === gap);
          return k >= 0 ? text(String(typed[k])) : solution[i];
        });
        const verdicts = verdict(inputs);
        const v = verdicts[gaps.indexOf(digitAt(h)!)];
        subStats.noteHints++;
        if (v.status !== "error") fail(where, `Entbündeln: vergessene Verringerung ist kein Fehler (${v.status})`);
        else if (v.message && !v.why?.includes("Deine verringerte Ziffer")) fail(where, "Entbündeln: falsche verringerte Ziffer ohne leisen Hinweis im „Warum?“");
        if (verdicts[gaps.indexOf(note as NumberGap)]?.status !== "ok") fail(where, "Notizfeld (verringerte Ziffer) wird bewertet");
      }
    } else {
      const carryRow = node.rows.find((row) => row.note === "carry");
      if (!carryRow) { fail(where, "Ergänzen: Übertragszeile (note carry) fehlt"); continue; }
      if (node.rows.indexOf(carryRow) !== node.rows.length - 2) fail(where, "Ergänzen: Übertragszeile steht nicht zwischen dem letzten Subtrahenden und dem Strich");
      if (node.rules.join() !== String(node.rows.length - 2)) fail(where, `Strich unter Zeile ${node.rules.join()}`);
      model.cols.forEach(({ c }, k) => {
        const note = carryRow.cells[c];
        if (k === 0) { if (isGap(note)) fail(where, "Notizfeld in der letzten Stelle (kein Übertrag möglich)"); return; }
        if (!isNote(note)) fail(where, `Stelle ${k}: kein Notizfeld für den Übertrag`);
        else if (note.sample !== (model.carryIn[k] > 0 ? model.carryIn[k] : undefined)) fail(where, `Stelle ${k}: Musterwert ${note.sample}, nötig ${model.carryIn[k]}`);
      });
      // Folgefehler Ergänzen: Übertrag in Stelle j vergessen, danach mit dem eigenen weitergerechnet
      const j = model.cols.findIndex((_, k) => k > 0 && model.carryIn[k] > 0);
      if (j >= 0) {
        let kid = 0;
        const typed: number[] = [];
        model.cols.forEach(({ t, s }, k) => {
          const own = k === j ? 0 : kid;
          const d = (((t - (s + own)) % 10) + 10) % 10;
          typed.push(d);
          kid = Math.floor((s + own + d) / 10);
        });
        const inputs = gaps.map((gap, i) => {
          if (isNote(gap)) return text("");
          const k = model.cols.findIndex((col) => (resultRow.cells[col.c] as unknown) === gap);
          return k >= 0 ? text(String(typed[k])) : solution[i];
        });
        // Reservestellen: eine Ziffer 0 ganz vorn bleibt leer
        const fixed = inputs.map((input, i) => { const g = gaps[i]; return isGap(g) && g.blank ? text("") : input; });
        const verdicts = verdict(fixed);
        subStats.followEe++;
        const deviating = model.cols.map((_, k) => k).filter((k) => digitAt(k) && typed[k] !== model.digit[k]);
        if (!deviating.length) fail(where, "Test-Fehler: Der vergessene Übertrag ändert keine Ziffer");
        else {
          const status = (k: number) => verdicts[gaps.indexOf(digitAt(k)!)];
          if (status(deviating[0]).status !== "error") fail(where, `Ergänzen: erste falsche Ziffer (Stelle ${deviating[0]}) ist kein Fehler (${status(deviating[0]).status})`);
          for (const k of deviating.slice(1)) {
            const v = status(k);
            subStats.remarks++;
            if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `Ergänzen: spätere passende Ziffer (Stelle ${k}) ist keine Anmerkung „Folgefehler“ (${v.status})`);
          }
          if (stepStatus(verdicts) !== "error") fail(where, "Ergänzen: Folgefehler: der Schritt gilt trotz Fehler nicht als falsch");
        }
        // leiser Hinweis auf einen nicht passenden Übertrag
        const firstGap = digitAt(deviating[0]);
        const note = carryRow.cells[model.cols[j].c];
        if (firstGap && isGap(note) && deviating[0] === j) {
          const noted = fixed.map((input, i) => (gaps[i] === note ? text(String(model.carryIn[j] + 1)) : input));
          const v = verdict(noted)[gaps.indexOf(firstGap)];
          subStats.noteHints++;
          if (v.status === "error" && v.message && !v.why?.includes("Dein Übertrag")) fail(where, "Ergänzen: Notiz mit falschem Übertrag: kein leiser Hinweis im „Warum?“");
          if (verdict(noted)[gaps.indexOf(note)]?.status !== "ok") fail(where, "Übertrags-Notiz wird bewertet");
        }
      }
    }
  }
  // mehrere Subtrahenden beim Entbündeln: zwei echte Schritte unter der Ausgangsaufgabe
  const multi = blockDefs.find((def) => def.id === "schriftl-sub-mehrere");
  if (multi) for (const level of multi.levels) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Subtraktion schriftl-sub-mehrere Stufe ${level} sub=ae Seed ${seed} (zwei Schritte)`;
    setMethodPrefs({ sub: "ae" });
    let task: Task;
    try { task = generateTask(multi, level, createRng(level * 1000 + seed)); } finally { setMethodPrefs(null); }
    subStats.twoStep++;
    if (task.steps.length !== 2) { fail(where, `${task.steps.length} statt 2 Schritte`); continue; }
    const intro = JSON.stringify(task.intro ?? []);
    if (!/Berechne .+ − .+ − .+\./.test(intro)) fail(where, "Ausgangsaufgabe (intro „Berechne a − b − c.“) fehlt");
    const addNode = buildColumns(task.steps[0].content)[0];
    const subNode = subColumns(task.steps[1].content)[0];
    if (!addNode || !subNode) { fail(where, "Schritt 1 ist kein Additions-Gitter oder Schritt 2 kein Subtraktions-Gitter"); continue; }
    if (!subNode.rows.some((row) => row.stampBy !== undefined)) fail(where, "Schritt 2 ist kein Entbündeln-Gitter");
    // Subtrahend in Schritt 2 = Summe aus Schritt 1 (fest, keine zweite Eingabe)
    const sum = addNode.rows[addNode.rows.length - 1].cells.map((cell) => (isGap(cell) && !cell.blank ? String(cell.answer) : "")).join("");
    const subRow = subNode.rows.find((row) => row.op === "−");
    const shown = subRow?.cells.map((cell) => (typeof cell === "string" ? cell : "")).join("") ?? "";
    if (sum !== shown) fail(where, `Subtrahend in Schritt 2 (${shown}) ist nicht die Summe aus Schritt 1 (${sum})`);
    if (subRow?.cells.some(isGap)) fail(where, "Subtrahend in Schritt 2 ist eine Lücke (die Summe würde zweimal getippt)");
    const digitsInIntro = (intro.replace(/[ .\u202f\u00a0]/g, "").match(/\d+/g) ?? []) as string[];
    const addends = addNode.rows.filter((row) => row.op === "+" || (!row.carry && row !== addNode.rows[addNode.rows.length - 1])).map((row) => row.cells.map((cell) => (typeof cell === "string" ? cell : "")).join("").replace(/^0+/, ""));
    for (const x of addends) if (x && !digitsInIntro.includes(x)) fail(where, `Subtrahend ${x} steht nicht in der Ausgangsaufgabe`);
  }
}


// ---------------------------------------------------------------------------
// Division (P3)

/** Blöcke mit Aufbau-Gitter der Division */
export const WRITTEN_DIV_BLOCKS = ["schriftl-div-einstellig", "schriftl-div-mehrstellig", "schriftl-div-rest", "schriftl-div-nullen", "dezimal-div-nat-schriftlich"] as const;
const divColumns = (content: readonly Content[]) => content.filter((node): node is ColumnNode => node.t === "column" && !!node.build && node.follow === "div");

export const divStats = { tasks: 0, followProd: 0, followNote: 0, noteHints: 0, tooSmall: 0, remarks: 0, skipped: 0 };

interface TrueStep { pos: number; cur: number; q: number; prod: number; rest: number }
/** Teilrechnungen unabhängig vom Generator nachgerechnet (nur aus den Ziffern) */
function trueSteps(ds: readonly number[], v: number, lastStart = ds.length - 1): TrueStep[] {
  let pos = 0;
  let cur = ds[0];
  while (cur < v && pos < lastStart) { pos++; cur = cur * 10 + ds[pos]; }
  const out: TrueStep[] = [];
  for (;;) {
    const q = Math.floor(cur / v);
    out.push({ pos, cur, q, prod: q * v, rest: cur - q * v });
    if (pos === ds.length - 1) return out;
    pos++;
    cur = (cur - q * v) * 10 + ds[pos];
  }
}

function runDivTests(fail: Fail, seeds: number) {
  const defs = WRITTEN_DIV_BLOCKS.map((id) => blockDefs.find((def) => def.id === id)).filter((def) => !!def);
  if (defs.length !== WRITTEN_DIV_BLOCKS.length) fail("Schriftlich/Division", "Block mit Aufbau-Gitter nicht gefunden");
  for (const def of defs) for (const level of def!.levels) for (const method of CALC_METHODS.div) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Division ${def!.id} Stufe ${level} div=${method} Seed ${seed}`;
    setMethodPrefs({ div: method });
    let task: Task;
    try { task = generateTask(def!, level, createRng(level * 1000 + seed)); } finally { setMethodPrefs(null); }
    const calcStep = task.steps.find((step) => divColumns(step.content).length > 0);
    if (!calcStep) {
      // „mit Rest“ auf Stufe 3 bleibt die Gleichung d = q · v + r (kein Rechenschema)
      if (!(def!.id === "schriftl-div-rest" && level === 3)) fail(where, "kein Aufbau-Gitter der Division (column mit build und follow div) im Schritt");
      continue;
    }
    divStats.tasks++;
    const node = divColumns(calcStep.content)[0];
    // keyAs [] = Nebenrechnung, die nicht zum Fingerabdruck zählt (Stufe 3 „mit Rest“)
    if (node.keyAs === undefined) fail(where, "Aufbau-Gitter ohne keyAs: der Fingerabdruck der Aufgabe würde sich ändern");
    const guided = level === 1;
    const kurz = method === "kurz";
    const lead = 0;
    const head = node.rows[0];
    const colon = head.cells.indexOf(":");
    const eq = head.cells.indexOf("=") >= 0 ? head.cells.indexOf("=") : head.cells.length;
    const dsCells = head.cells.slice(0, colon).filter((cell): cell is string => typeof cell === "string" && /^\d/.test(cell));
    const ds = dsCells.map((cell) => Number(cell[0]));
    const v = Number(head.cells.slice(colon + 1, eq).join(""));
    // Dezimalzahlen (P5): das Komma des Dividenden ist eine eigene Spalte „,“ (nie „7,“ in einer Zelle); alle Zeilen darunter lassen sie frei
    const dcols = head.cells.slice(0, colon).flatMap((cell, c) => (typeof cell === "string" && /^\d/.test(cell) ? [c] : []));
    const commaCol = head.cells.slice(0, colon).indexOf(",");
    if (dsCells.some((cell) => cell.length > 1)) fail(where, "Komma in der Ziffernzelle statt in einer eigenen Komma-Spalte");
    if (head.cells.slice(0, colon).filter((cell) => cell === ",").length > 1) fail(where, "mehr als ein Komma im Dividenden");
    if (commaCol >= 0) for (const [r, row] of node.rows.entries()) if (r > 0 && row.cells[commaCol] !== null && row.cells[commaCol] !== undefined) fail(where, `Zeile ${r}: die Komma-Spalte ist nicht frei`);
    const commaAt = commaCol >= 0 ? dcols.filter((c) => c < commaCol).length - 1 : -1;
    /** Spalte der Stelle p des Dividenden (Komma-Spalte übersprungen) */
    const colOf = (p: number) => (commaCol >= 0 && p >= commaCol ? p + 1 : p);
    const steps = trueSteps(ds, v, commaAt >= 0 ? commaAt : ds.length - 1);
    const S = steps.length;
    const n = ds.length;
    const maxQ = n - (String(v).length - 1);
    const gaps = collectGaps(calcStep);
    const solution = gaps.map(solutionInput);
    const verdict = (inputs: GapInput[]) => checkStep(calcStep, inputs);
    const isNote = (gap: unknown): gap is NumberGap => isGap(gap) && !!gap.free;
    // Musterlösung / nur das Ergebnis / beliebige Notizen
    if (stepStatus(verdict(solution)) !== "ok") fail(where, "Musterlösung wird nicht als richtig erkannt");
    const onlyResult = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
    if (stepStatus(verdict(onlyResult)) !== "ok") fail(where, "nur das Ergebnis (Notizen leer) wird nicht als richtig erkannt");
    const junk = gaps.map((gap, i) => (isNote(gap) ? text("7") : solution[i]));
    if (stepStatus(verdict(junk)) !== "ok") fail(where, "falsche Notizen ändern das Urteil");
    // Dezimalzahlen ab Stufe 2: das Ergebnis steht in einem eigenen Feld außerhalb des Gitters – hier nur der Grundaufbau
    if (!head.quotient) {
      if (!node.rows.some((row) => row.step !== undefined)) fail(where, "Gitter ohne Zeilen (step)");
      continue;
    }
    // Kopfzeile: Ergebnisfelder – geführt genau S, frei S echte + Reservefelder hinten (maxQ + 1 insgesamt), Rest ebenso
    const [qFrom, qTo] = head.quotient ?? [0, 0];
    const qCells = head.cells.slice(qFrom, qTo);
    const qReal = qCells.filter((cell): cell is NumberGap => isGap(cell) && !cell.blank);
    const qWant = steps.map((st) => st.q).join("");
    if (qReal.map((gap) => gap.answer).join("") !== qWant) fail(where, `Ergebnisziffern ${qReal.map((gap) => gap.answer).join("")} statt ${qWant}`);
    if (guided && qCells.filter(isGap).length !== S) fail(where, `Stufe 1: ${qCells.filter(isGap).length} Ergebnisfelder statt ${S}`);
    if (!guided) {
      if (qCells.length !== maxQ + 1) fail(where, `${qCells.length} Ergebnisfelder statt ${maxQ + 1} (Reservefelder verraten die Stellenzahl)`);
      if (!qCells.slice(S).every((cell) => isGap(cell) && cell.blank)) fail(where, "Reservefelder hinter dem Ergebnis sind keine blank-Felder");
      if (!head.grow?.some(([from, to]) => from === qFrom && to === qTo)) fail(where, "Ergebnisfelder erscheinen nicht eins nach dem anderen (grow fehlt)");
    }
    // Zeilen: Zeilenpaare je Teilrechnung, alle Notizfelder/Gaps in den Dividenden-Spalten
    const rowsOf = (k: number, note: "prod" | "rest") => node.rows.filter((row) => row.step === k && row.note === note);
    if (!guided) {
      for (let k = 0; k < maxQ; k++) {
        if (rowsOf(k, "rest").length !== 1) fail(where, `Teilrechnung ${k}: ${rowsOf(k, "rest").length} Restzeilen statt einer`);
        if (!kurz && rowsOf(k, "prod").length !== 1) fail(where, `Teilrechnung ${k}: Produktzeile fehlt`);
        for (const row of [...rowsOf(k, "rest"), ...rowsOf(k, "prod")]) for (let p = 0; p < n; p++) if (!isNote(row.cells[lead + colOf(p)])) fail(where, `Teilrechnung ${k}: kein Notizfeld in Spalte ${p} (verrät die Stellenzahl der Zeile)`);
      }
      // Musterwerte = Standardweg
      for (let k = 0; k < S && !kurz; k++) {
        const prodRow = rowsOf(k, "prod")[0];
        const got = prodRow.cells.map((cell) => (isNote(cell) && cell.sample !== undefined ? String(cell.sample) : "")).join("");
        if (got !== String(steps[k].prod)) fail(where, `Produkt der Teilrechnung ${k}: Muster ${got} statt ${steps[k].prod}`);
        const restRow = rowsOf(k, "rest")[0];
        const gotRest = restRow.cells.map((cell) => (isNote(cell) && cell.sample !== undefined ? String(cell.sample) : "")).join("");
        const down = k < S - 1 ? ds[steps[k].pos + 1] : null;
        const want = String(Number(String(steps[k].rest) + (down === null ? "" : String(down))));
        if (gotRest !== want && gotRest !== String(steps[k].rest) + (down === null ? "" : String(down))) fail(where, `Rest der Teilrechnung ${k}: Muster ${gotRest} statt ${want}`);
      }
    } else {
      // geführt: Produkt- und Restziffern sind geprüfte Felder; das Herunterholen ist eine Notiz
      const checked = node.rows.filter((row) => row.step !== undefined).flatMap((row) => row.cells.filter((cell): cell is NumberGap => isGap(cell) && !cell.free));
      if (!checked.length && !kurz) fail(where, "Stufe 1: keine geprüften Zwischenzeilen");
      for (const row of node.rows) if (row.step !== undefined && row.cells.some((cell) => isGap(cell) && cell.free && cell.sample === undefined)) fail(where, "Stufe 1: Notizfeld ohne Musterwert (nur das Herunterholen ist Notiz)");
    }
    // Eingabereihenfolge: jedes geprüfte Feld kommt vor
    const orderCells = new Set((node.entry ?? []).map(([r, c]) => node.rows[r]?.cells[c]));
    for (const gap of gaps) if (isGap(gap) && !gap.free && !orderCells.has(gap)) fail(where, "geprüftes Feld fehlt in der Eingabereihenfolge (entry)");

    // ---- Folgefehler -------------------------------------------------------
    /** Zahl, zu der eine Ziffer gehört: Ergebnisziffer (je eine), Rest im Kopf, Zeile der Teilrechnung */
    const groupOf = (gap: NumberGap): string => {
      const r = node.rows.findIndex((row) => row.cells.includes(gap));
      if (r !== 0) return `z${r}`;
      return head.cells.indexOf(gap) > head.cells.indexOf("R") && head.cells.includes("R") ? "R" : `q${head.cells.indexOf(gap)}`;
    };
    const orderIndex = (gap: NumberGap) => (node.entry ?? []).findIndex(([r, c]) => node.rows[r]?.cells[c] === gap);
    const checkedGaps = gaps.filter((gap): gap is NumberGap => isGap(gap) && !gap.free && !gap.blank);
    const digitsOf = (x: number) => String(x).split("").map(Number);
    /** Rechnung des Kindes: ab Teilrechnung errAt ist der Rest um delta daneben (im Kopf bzw. beim Abziehen), danach rechnet es folgerichtig weiter */
    const kidChain = (errAt: number, delta: number) => {
      let cur = steps[0].cur;
      const out: { q: number; prod: number; rest: number; cur: number }[] = [];
      for (let k = 0; k < S; k++) {
        const q = Math.floor(cur / v);
        if (q > 9 || q < 0 || cur < 0) return null;
        const prod = q * v;
        const rest = cur - prod + (k === errAt ? delta : 0);
        if (rest < 0) return null;
        out.push({ q, prod, rest, cur });
        if (k < S - 1) cur = rest * 10 + ds[steps[k + 1].pos];
      }
      return out;
    };
    /** Eingaben aus der Rechnung des Kindes: Ergebnisziffern, geführt auch Produkt- und Restziffern; frei die Rest-Notiz der Teilrechnung errAt */
    const typeChain = (chain: NonNullable<ReturnType<typeof kidChain>>, noteAt: number | null): GapInput[] | null => {
      const inputs = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
      const put = (gap: unknown, value: string) => { const i = gaps.indexOf(gap as NumberGap); if (i >= 0) inputs[i] = text(value); };
      for (let k = 0; k < S; k++) {
        put(qReal[k], String(chain[k].q));
        if (guided) {
          const prodGaps = rowsOf(k, "prod").flatMap((row) => row.cells.filter((cell): cell is NumberGap => isGap(cell) && !cell.free));
          if (prodGaps.length) {
            const d = digitsOf(chain[k].prod);
            if (d.length !== prodGaps.length) return null;
            prodGaps.forEach((gap, j) => put(gap, String(d[j])));
          }
          const restGaps = rowsOf(k, "rest").flatMap((row) => row.cells.filter((cell): cell is NumberGap => isGap(cell) && !cell.free));
          if (restGaps.length) {
            const d = digitsOf(chain[k].rest);
            const wantLen = restGaps.length;
            if (d.length !== wantLen) return null;
            restGaps.forEach((gap, j) => put(gap, String(d[j])));
          }
        }
      }
      if (noteAt !== null && !guided) {
        // Rest-Notiz des Kindes in der Teilrechnung noteAt: Ziffern rechtsbündig bis zur Spalte der letzten Ziffer des Rests
        const row = rowsOf(noteAt, "rest")[0];
        const d = digitsOf(chain[noteAt].rest);
        d.forEach((digit, j) => put(row.cells[lead + colOf(steps[noteAt].pos - d.length + 1 + j)], String(digit)));
      }
      // Rest im Kopf (mit Rest): Ziffern des Kindes in die Restfelder
      const rAt = head.cells.indexOf("R");
      if (rAt >= 0) {
        const restFields = head.cells.slice(rAt + 1).filter(isGap);
        const real = restFields.filter((cell) => !cell.blank);
        const d = digitsOf(chain[S - 1].rest);
        if (d.length !== real.length) return null;
        real.forEach((gap, j) => put(gap, String(d[j])));
      }
      return inputs;
    };
    const statusAt = (verdicts: GapVerdict[], gap: NumberGap) => verdicts[gaps.indexOf(gap)];
    const errAts = [...Array(S).keys()];
    for (const errAt of errAts) for (const delta of [1, -1]) {
      const chain = kidChain(errAt, delta);
      if (!chain) { continue; }
      // geführt: der Fehler muss in einem geprüften Restfeld sichtbar sein (ein weggelassenes „0“ davor lässt sich nicht erschließen)
      if (guided && !rowsOf(errAt, "rest").some((row) => row.cells.some((cell) => isGap(cell) && !cell.free))) { divStats.skipped++; continue; }
      const inputs = typeChain(chain, errAt);
      if (!inputs) { divStats.skipped++; continue; }
      // bei der Division nur Fälle, in denen das Kind tatsächlich abweicht
      const deviating = checkedGaps.filter((gap) => { const i = gaps.indexOf(gap); return (inputs[i] as { text: string }).text !== (solution[i] as { text: string }).text; });
      const verdicts = verdict(inputs);
      if (!deviating.length) continue;
      divStats.followNote++;
      if (guided || !deviating.length) {
        // geführt: das erste abweichende Feld (Eingabereihenfolge) ist der Fehler, jedes spätere passende nur eine Anmerkung
        const sorted = [...deviating].sort((a, b) => orderIndex(a) - orderIndex(b));
        const first = statusAt(verdicts, sorted[0]);
        if (first.status !== "error") fail(where, `Folgefehler (Teilrechnung ${errAt}, ${delta > 0 ? "+" : ""}${delta}): erstes abweichendes Feld ist kein Fehler (${first.status})`);
        // Ziffern derselben Zahl (Produkt, Rest, Rest im Kopf) gehören zusammen: weicht die Zahl ab, sind alle abweichenden Ziffern Fehler
        for (const gap of sorted.slice(1).filter((g) => groupOf(g) === groupOf(sorted[0]))) if (statusAt(verdicts, gap).status !== "error") fail(where, "weitere abweichende Ziffer derselben Zahl ist kein Fehler");
        for (const gap of sorted.slice(1).filter((g) => groupOf(g) !== groupOf(sorted[0]))) {
          const v2 = statusAt(verdicts, gap);
          divStats.remarks++;
          if (v2.status !== "remark" || !("message" in v2) || !v2.message.startsWith("Folgefehler")) fail(where, `Folgefehler (Teilrechnung ${errAt}): spätere passende Eingabe ist keine Anmerkung „Folgefehler“ (${v2.status})`);
        }
      } else {
        // frei: die falsch notierte Rest-Zahl ist nie ein Fehler; die nächste abweichende Ergebnisziffer schon, danach nur noch Anmerkungen
        const sorted = [...deviating].sort((a, b) => orderIndex(a) - orderIndex(b));
        const first = statusAt(verdicts, sorted[0]);
        if (first.status !== "error") fail(where, `Folgefehler (Notiz in Teilrechnung ${errAt}, ${delta > 0 ? "+" : ""}${delta}): erste abweichende Ziffer ist kein Fehler (${first.status})`);
        else if (errAt > 0 || first.message) {
          // leiser Hinweis auf die abweichende Zahl, wenn die Notiz in der Zeile davor steht
          const k = qReal.indexOf(sorted[0]);
          if (k >= 1 && k === errAt + 1 && first.status === "error" && !first.why?.includes("steht")) fail(where, `Notiz-Hinweis fehlt (Teilrechnung ${errAt})`);
          else if (k >= 1 && k === errAt + 1) divStats.noteHints++;
        }
        for (const gap of sorted.slice(1).filter((g) => groupOf(g) === groupOf(sorted[0]))) if (statusAt(verdicts, gap).status !== "error") fail(where, "weitere abweichende Ziffer derselben Zahl ist kein Fehler");
        for (const gap of sorted.slice(1).filter((g) => groupOf(g) !== groupOf(sorted[0]))) {
          const v2 = statusAt(verdicts, gap);
          divStats.remarks++;
          if (v2.status !== "remark" || !("message" in v2) || !v2.message.startsWith("Folgefehler")) fail(where, `Folgefehler (Notiz in Teilrechnung ${errAt}): spätere passende Ziffer ist keine Anmerkung „Folgefehler“ (${v2.status})`);
        }
      }
      if (stepStatus(verdicts) !== "error") fail(where, "Folgefehler: der Schritt gilt trotz Fehler nicht als falsch");
      for (const gap of checkedGaps) if (!deviating.includes(gap) && statusAt(verdicts, gap).status !== "ok") fail(where, "richtiges Feld wird bemängelt");
      // Notizfelder werden nie bewertet
      for (const gap of gaps) if (isNote(gap) && statusAt(verdicts, gap)?.status !== "ok") fail(where, "Notizfeld wird bewertet");
    }
    // zu kleine Ergebnisziffer (Rest ≥ Divisor) bleibt ein Fehler; Produkt und Rest darunter passen dazu (nur Anmerkungen)
    const k0 = steps.findIndex((st) => st.q >= 1);
    if (k0 >= 0) {
      const inputs = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
      const set = (gap: unknown, value: string) => { inputs[gaps.indexOf(gap as NumberGap)] = text(value); };
      set(qReal[k0], String(steps[k0].q - 1));
      let ok = true;
      if (guided) {
        const prodGaps = rowsOf(k0, "prod").flatMap((row) => row.cells.filter((cell): cell is NumberGap => isGap(cell) && !cell.free));
        const prod = digitsOf((steps[k0].q - 1) * v);
        if (prodGaps.length) { if (prod.length === prodGaps.length) prodGaps.forEach((gap, j) => set(gap, String(prod[j]))); else ok = false; }
        const restGaps = rowsOf(k0, "rest").flatMap((row) => row.cells.filter((cell): cell is NumberGap => isGap(cell) && !cell.free));
        const rest = digitsOf(steps[k0].cur - (steps[k0].q - 1) * v);
        if (restGaps.length) { if (rest.length === restGaps.length) restGaps.forEach((gap, j) => set(gap, String(rest[j]))); else ok = false; }
      }
      if (ok) {
        divStats.tooSmall++;
        const verdicts = verdict(inputs);
        if (statusAt(verdicts, qReal[k0]).status !== "error") fail(where, "zu kleine Ergebnisziffer ist kein Fehler");
        if (guided) for (const row of node.rows.filter((r) => r.step === k0)) for (const cell of row.cells) if (isGap(cell) && !cell.free && statusAt(verdicts, cell).status === "error") fail(where, "Produkt/Rest passend zur zu kleinen Ziffer ist ein Fehler statt Anmerkung");
      }
    }
  }
}


// ---------------------------------------------------------------------------
// Multiplikation (P4)

/** Blöcke mit Aufbau-Gitter der Multiplikation (nullen: nur Stufe 3 hat ein Rechengitter) */
export const WRITTEN_MUL_BLOCKS = ["schriftl-mult-einstellig", "schriftl-mult-mehrstellig", "schriftl-mult-nullen", "dezimal-mult-schriftlich"] as const;
type LatticeNode = Extract<Content, { t: "lattice" }>;
const mulNodes = (content: readonly Content[]) => content.filter((node): node is ColumnNode | LatticeNode => (node.t === "column" || node.t === "lattice") && !!node.build && node.follow === "mul");

export const mulStats = { tasks: 0, standard: 0, lattice: 0, follow: 0, remarks: 0, noteHints: 0, skipped: 0 };

/** Ziffern von rechts (Stelle 0 = Einer) */
const digitsFromRight = (n: number): number[] => String(n).split("").reverse().map(Number);
/** Spaltensummen (von rechts) addieren: Ziffern mit Übertrag; forget = in dieser Stelle den Übertrag vergessen */
function addSums(sums: readonly number[], forget = -1): number[] {
  let carry = 0;
  const out: number[] = [];
  for (let i = 0; i < sums.length; i++) {
    const total = sums[i] + (i === forget ? 0 : carry);
    out.push(total % 10);
    carry = Math.floor(total / 10);
  }
  while (carry > 0) { out.push(carry % 10); carry = Math.floor(carry / 10); }
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

function runMulTests(fail: Fail, seeds: number) {
  const defs = WRITTEN_MUL_BLOCKS.map((id) => blockDefs.find((def) => def.id === id)).filter((def) => !!def);
  if (defs.length !== WRITTEN_MUL_BLOCKS.length) fail("Schriftlich/Multiplikation", "Block mit Aufbau-Gitter nicht gefunden");
  for (const def of defs) for (const level of def!.levels) for (const method of CALC_METHODS.mul) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Multiplikation ${def!.id} Stufe ${level} mul=${method} Seed ${seed}`;
    setMethodPrefs({ mul: method });
    let task: Task;
    try { task = generateTask(def!, level, createRng(level * 1000 + seed)); } finally { setMethodPrefs(null); }
    const calcStep = task.steps.find((step) => mulNodes(step.content).length > 0);
    if (!calcStep) {
      // nullen Stufe 1/2: Kopf-Schritte ohne Rechengitter
      if (!(def!.id === "schriftl-mult-nullen" && level < 3)) fail(where, "kein Aufbau-Gitter der Multiplikation (build und follow mul) im Schritt");
      continue;
    }
    mulStats.tasks++;
    const node = mulNodes(calcStep.content)[0];
    if (!node.keyAs?.length) fail(where, "Aufbau-Gitter ohne keyAs: der Fingerabdruck der Aufgabe würde sich ändern");
    if ((node.t === "lattice") !== (method === "gitter")) fail(where, `Verfahren ${method}, aber Knoten ${node.t}`);
    const guided = level === 1;
    const gaps = collectGaps(calcStep);
    const solution = gaps.map(solutionInput);
    const verdict = (inputs: GapInput[]) => checkStep(calcStep, inputs);
    const isNote = (gap: unknown): gap is NumberGap => isGap(gap) && !!gap.free;
    if (stepStatus(verdict(solution)) !== "ok") fail(where, "Musterlösung (mit Notizen) wird nicht als richtig erkannt");
    const onlyResult = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
    if (stepStatus(verdict(onlyResult)) !== "ok") fail(where, "nur das Ergebnis (und auf Stufe 1 die geprüften Felder) ohne Notizen wird nicht als richtig erkannt");
    const junk = gaps.map((gap, i) => (isNote(gap) ? text("7") : solution[i]));
    if (stepStatus(verdict(junk)) !== "ok") fail(where, "falsche Notizen ändern das Urteil");
    if (!guided) {
      // ab Stufe 2 zählt nur das Ergebnis: ohne alle Zwischenrechnungen richtig
      const checked = gaps.filter((gap): gap is NumberGap => isGap(gap) && !gap.free && !gap.blank);
      const resultOnly = node.t === "lattice" ? node.diag.filter((cell): cell is NumberGap => isGap(cell) && !cell.blank) : checked;
      if (node.t === "lattice" && checked.length !== resultOnly.length) fail(where, `Stufe ${level}: ${checked.length} geprüfte Felder statt der ${resultOnly.length} Randziffern`);
    }
    // Eingabereihenfolge: jedes geprüfte Feld kommt vor
    const orderCells = new Set((node.entry ?? []).map(([r, c]) => (node.t === "column" ? node.rows[r]?.cells[c] : r === 0 ? (node.cells[Math.floor(Math.floor(c / 2) / node.cells[0].length)]?.[Math.floor(c / 2) % node.cells[0].length]?.[c % 2 === 0 ? "tens" : "ones"]) : r === 1 ? node.diag[c] : node.carries?.[c])));
    for (const gap of gaps) if (isGap(gap) && !gap.free && !orderCells.has(gap)) fail(where, "geprüftes Feld fehlt in der Eingabereihenfolge (entry)");
    const statusAt = (verdicts: GapVerdict[], gap: unknown) => verdicts[gaps.indexOf(gap as NumberGap)];
    /** Prüft: erste abweichende Ziffer = Fehler, jede spätere abweichende (außer guided: alle) = Anmerkung „Folgefehler“; richtige Felder bleiben ok */
    const expectFollow = (what: string, typed: Map<NumberGap, string>, resultCells: readonly NumberGap[], startError: boolean, hintWord?: string) => {
      const inputs = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
      for (const [gap, value] of typed) inputs[gaps.indexOf(gap)] = text(value);
      const deviating = resultCells.filter((gap) => typed.get(gap) !== undefined && typed.get(gap) !== String(gap.answer));
      const verdicts = verdict(inputs);
      mulStats.follow++;
      if (!deviating.length) { mulStats.skipped++; return; }
      if (stepStatus(verdicts) !== "error") fail(where, `${what}: der Schritt gilt trotz Fehler nicht als falsch`);
      deviating.forEach((gap, k) => {
        const v = statusAt(verdicts, gap);
        if (k === 0 && !startError) {
          if (v.status !== "error") fail(where, `${what}: erste falsche Randziffer ist kein Fehler (${v.status})`);
          else if (hintWord) { if (v.why?.includes(hintWord)) mulStats.noteHints++; else fail(where, `${what}: leiser Hinweis auf die Notiz fehlt („${hintWord}“)`); }
        } else {
          mulStats.remarks++;
          if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `${what}: spätere passende Ziffer ist keine Anmerkung „Folgefehler“ (${v.status})`);
        }
      });
      for (const gap of resultCells) if (!deviating.includes(gap) && typed.get(gap) !== undefined && statusAt(verdicts, gap).status !== "ok") fail(where, `${what}: richtige Ziffer wird bemängelt`);
      for (const gap of gaps) if (isNote(gap) && statusAt(verdicts, gap)?.status !== "ok") fail(where, `${what}: Notizfeld wird bewertet`);
    };

    if (node.t === "lattice") {
      mulStats.lattice++;
      const ad = String(node.a).split("").map(Number);
      const bd = String(node.b).split("").map(Number);
      const rows = bd.length;
      const cols = ad.length;
      const K = rows + cols;
      if (node.cells.length !== rows || node.cells.some((row) => row.length !== cols)) fail(where, "Kästchen passen nicht zu den Faktoren");
      // Kästchen: Stufe 1 geprüft, sonst Notizen mit Musterwert (auch 0)
      const sums: number[] = Array(K).fill(0);
      const boxOnes: NumberGap[][] = [];
      node.cells.forEach((row, i) => { boxOnes[i] = []; row.forEach((box, j) => {
        const p = ad[j] * bd[i];
        const k = (cols - 1 - j) + (rows - 1 - i);
        sums[k] += p % 10;
        sums[k + 1] += Math.floor(p / 10);
        for (const [cell, want] of [[box.tens, Math.floor(p / 10)], [box.ones, p % 10]] as const) {
          if (!isGap(cell)) { fail(where, `Kästchen ${i},${j}: kein Feld`); continue; }
          if (guided) { if (cell.free || cell.answer !== want) fail(where, `Stufe 1: Kästchen ${i},${j} nicht geprüft oder falsch (${cell.answer} statt ${want})`); }
          else if (!cell.free || cell.sample !== want) fail(where, `Kästchen ${i},${j}: Notiz mit Muster ${cell.sample} statt ${want}`);
        }
        boxOnes[i][j] = box.ones as NumberGap;
      }); });
      // Rand: K Felder, die oberste bleibt leer, wenn das Produkt eine Stelle kürzer ist (Reservestelle)
      const digits = addSums(sums);
      const product = Number(node.a) * Number(node.b);
      if (digits.join("") !== digitsFromRight(product).join("")) fail(where, "Test-Fehler: Summen ergeben nicht das Produkt");
      if (node.diag.length !== K) fail(where, `${node.diag.length} Randfelder statt ${K}`);
      node.diag.forEach((cell, k) => {
        const lead = k === K - 1 && (digits[k] ?? 0) === 0;
        if (!isGap(cell)) fail(where, `Randfeld ${k}: kein Feld`);
        else if (lead !== !!cell.blank) fail(where, `Randfeld ${k}: Reservestelle ${cell.blank ? "da" : "fehlt"} (Produkt ${product})`);
        else if (!lead && cell.answer !== digits[k]) fail(where, `Randfeld ${k}: ${cell.answer} statt ${digits[k]}`);
      });
      // Überträge: Notizen in jeder Diagonale außer der ersten, Muster = richtiger Übertrag
      let carry = 0;
      for (let k = 0; k < K; k++) {
        const note = node.carries?.[k];
        if (k === 0) { if (note) fail(where, "Übertrags-Notiz in der ersten Diagonale"); }
        else if (!isNote(note)) fail(where, `Diagonale ${k}: keine Übertrags-Notiz`);
        else if ((note.sample ?? 0) !== carry) fail(where, `Diagonale ${k}: Muster ${note.sample ?? 0} statt Übertrag ${carry}`);
        carry = Math.floor((sums[k] + carry) / 10);
      }
      const resultCells = node.diag.filter((cell): cell is NumberGap => isGap(cell));
      const typedFrom = (kidDigits: readonly number[]) => {
        const m = new Map<NumberGap, string>();
        resultCells.forEach((gap, k) => { const d = kidDigits[k]; if (gap.blank) { if (d) m.set(gap, String(d)); } else m.set(gap, String(d ?? 0)); });
        return m;
      };
      // Folgefehler 1: in einer Diagonale den Übertrag vergessen
      let c2 = 0;
      const carriesIn = sums.map((sum) => { const c = c2; c2 = Math.floor((sum + c) / 10); return c; });
      const forget = carriesIn.findIndex((c, k) => k > 0 && c > 0);
      if (forget >= 0) {
        const kid = addSums(sums, forget);
        if (kid.length <= K) expectFollow(`Folgefehler (Übertrag in Diagonale ${forget} vergessen)`, typedFrom(kid), resultCells, false);
        else mulStats.skipped++;
      }
      // Folgefehler 2: ein Kästchen falsch (Einer + 1), rechnet danach folgerichtig weiter
      const target = node.cells.flatMap((row, i) => row.map((_, j) => [i, j] as const)).find(([i, j]) => ad[j] * bd[i] % 10 < 9 && ad[j] * bd[i] > 0);
      if (target) {
        const [i, j] = target;
        const k = (cols - 1 - j) + (rows - 1 - i);
        const kidSums = sums.map((sum, kk) => (kk === k ? sum + 1 : sum));
        const kid = addSums(kidSums);
        const typed = typedFrom(kid);
        const box = boxOnes[i][j];
        if (kid.length > K) mulStats.skipped++;
        else {
          // geführt: das Kästchen selbst ist der Fehler; frei: die Kästchen-Notiz wird nie bewertet, die erste abweichende Randziffer ist der Fehler
          if (guided) typed.set(box, String(box.answer + 1));
          const inputs = gaps.map((gap, idx) => (isNote(gap) ? text("") : solution[idx]));
          if (!guided) inputs[gaps.indexOf(box)] = text(String(box.sample! + 1));
          for (const [gap, value] of typed) inputs[gaps.indexOf(gap)] = text(value);
          const verdicts = verdict(inputs);
          mulStats.follow++;
          const deviating = resultCells.filter((gap) => typed.get(gap) !== undefined && typed.get(gap) !== String(gap.answer));
          if (guided) {
            if (statusAt(verdicts, box).status !== "error") fail(where, "Stufe 1: falsches Kästchen ist kein Fehler");
            for (const gap of deviating) { mulStats.remarks++; const v = statusAt(verdicts, gap); if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `Stufe 1: Randziffer passend zum falschen Kästchen ist keine Anmerkung (${v.status})`); }
          } else {
            if (!deviating.length) mulStats.skipped++;
            else {
              if (stepStatus(verdicts) !== "error") fail(where, "falsches Kästchen: der Schritt gilt nicht als falsch");
              deviating.forEach((gap, n) => {
                const v = statusAt(verdicts, gap);
                if (n === 0) { if (v.status !== "error") fail(where, `falsches Kästchen (Notiz): erste abweichende Randziffer ist kein Fehler (${v.status})`); else if (v.why?.includes("Kästchen")) mulStats.noteHints++; else fail(where, "falsches Kästchen (Notiz): leiser Hinweis auf die Kästchen fehlt"); }
                else { mulStats.remarks++; if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `falsches Kästchen (Notiz): spätere passende Randziffer ist keine Anmerkung (${v.status})`); }
              });
            }
          }
          for (const gap of gaps) if (isNote(gap) && statusAt(verdicts, gap)?.status !== "ok") fail(where, "falsches Kästchen: Notizfeld wird bewertet");
        }
      }
      continue;
    }

    // ---- Standardverfahren ----------------------------------------------------
    mulStats.standard++;
    const head = node.rows[0].cells;
    const dot = head.indexOf("·");
    const aDigits = head.slice(0, dot).map(Number);
    const bDigits = head.slice(dot + 1).map(Number);
    const la = aDigits.length;
    const lb = bDigits.length;
    const w = head.length;
    const a = Number(aDigits.join(""));
    const b = Number(bDigits.join(""));
    const product = a * b;
    const resultRow = node.rows[node.rows.length - 1];
    const resultDigits = digitsFromRight(product);
    const nCells = lb === 1 ? la + 1 : la + lb;
    // Ergebniszeile: nCells Felder rechtsbündig, Reservestelle wenn das Produkt kürzer ist; alles links davon leer
    const resultCells: NumberGap[] = [];
    for (let i = 0; i < nCells; i++) {
      const cell = resultRow.cells[w - 1 - i];
      if (!isGap(cell)) { fail(where, `Ergebnis: kein Feld an Stelle ${i}`); continue; }
      resultCells.push(cell);
      const lead = i >= resultDigits.length;
      if (lead !== !!cell.blank) fail(where, `Ergebnis Stelle ${i}: Reservestelle ${cell.blank ? "da" : "fehlt"}`);
      else if (!lead && cell.answer !== resultDigits[i]) fail(where, `Ergebnis Stelle ${i}: ${cell.answer} statt ${resultDigits[i]}`);
    }
    for (let c = 0; c < w - nCells; c++) if (resultRow.cells[c] !== null) fail(where, "Ergebniszeile: Feld links von den Ergebnisstellen");
    const typedResult = (kidDigits: readonly number[]) => {
      const m = new Map<NumberGap, string>();
      resultCells.forEach((gap, i) => { const d = kidDigits[i]; if (gap.blank) { if (d) m.set(gap, String(d)); } else m.set(gap, String(d ?? 0)); });
      return m;
    };
    const carryRow = lb === 1 ? node.rows[1] : node.rows.find((row) => row.note === "carry")!;
    if (!carryRow?.carry) { fail(where, "keine Übertragszeile"); continue; }
    if (lb === 1) {
      // Merkzahl-Notizen in den Spalten der Ergebniszeile (außer ganz rechts), Muster = Übertrag
      const info = digitsFromRight(a).map((d) => d * b);
      let carry = 0;
      const carryIn: number[] = [];
      for (let i = 0; i <= la; i++) { carryIn.push(carry); carry = Math.floor(((info[i] ?? 0) + carry) / 10); }
      for (let i = 1; i <= la; i++) {
        const note = carryRow.cells[w - 1 - i];
        if (!isNote(note)) fail(where, `Merkzahl-Notiz an Stelle ${i} fehlt`);
        else if ((note.sample ?? 0) !== carryIn[i]) fail(where, `Merkzahl Stelle ${i}: Muster ${note.sample ?? 0} statt ${carryIn[i]}`);
      }
      if (isNote(carryRow.cells[w - 1])) fail(where, "Merkzahl-Notiz an der Einerstelle");
      if (node.rows.some((row) => row.step !== undefined)) fail(where, "einstelliger Faktor: Zeilen mit step");
      // Folgefehler: Merkzahl vergessen
      const forget = carryIn.findIndex((c, i) => i > 0 && c > 0);
      if (forget >= 0) {
        let kc = 0;
        const kidDigits: number[] = [];
        for (let i = 0; i <= la; i++) { const p = (info[i] ?? 0) + (i === forget ? 0 : kc); kidDigits.push(p % 10); kc = Math.floor(p / 10); }
        if (kc > 0) mulStats.skipped++;
        else expectFollow(`Folgefehler (Merkzahl bei Stelle ${forget} vergessen)`, typedResult(kidDigits), resultCells, false);
      }
      continue;
    }
    // mehrere Teilprodukte: je Ziffer von b eine Merkzahl- und eine Teilprodukt-Zeile, Einrückung durch die Lage
    const parts = bDigits.map((digit, q) => ({ digit, q, end: la + 1 + q, value: a * digit }));
    const colSums: number[] = Array(la + lb).fill(0);
    for (const part of parts) {
      const ds = part.digit > 0 ? digitsFromRight(part.value) : [];
      ds.forEach((d, j) => { colSums[j + (lb - 1 - part.q)] += d; });
    }
    if (addSums(colSums).join("") !== resultDigits.join("")) fail(where, "Test-Fehler: Spalten ergeben nicht das Produkt");
    const partGaps: NumberGap[][] = [];
    parts.forEach((part) => {
      const partRows = node.rows.filter((row) => row.step === part.q);
      const merk = partRows.find((row) => row.note === "merk");
      const teil = partRows.find((row) => row.note === "teil");
      if (!merk || !teil || partRows.length !== 2) { fail(where, `Ziffer ${part.q + 1} von b: Zeilen (merk/teil) nicht da`); return; }
      if (!merk.carry) fail(where, "Merkzahl-Zeile ist keine Übertragszeile");
      if (!!teil.op !== (part.q > 0) || (teil.op ?? "+") !== "+") fail(where, `Teilprodukt ${part.q + 1}: Rechenzeichen „${teil.op}“`);
      // Lage: Teilprodukt endet in der Spalte unter der Ziffer, mit der malgenommen wird; la + 1 Felder
      const dsPart = part.digit > 0 ? digitsFromRight(part.value) : [];
      const own: NumberGap[] = [];
      for (let c = 0; c < w; c++) {
        const cell = teil.cells[c];
        const inside = c >= part.end - la && c <= part.end;
        if (!inside) { if (cell !== null) fail(where, `Teilprodukt ${part.q + 1}: Feld außerhalb von Spalte ${part.end - la}…${part.end}`); continue; }
        const j = part.end - c;
        if (!isGap(cell)) { fail(where, `Teilprodukt ${part.q + 1}: kein Feld an Stelle ${j}`); continue; }
        own.push(cell);
        const real = j < dsPart.length;
        if (guided && part.digit > 0) {
          if (real) { if (cell.free || cell.answer !== dsPart[j]) fail(where, `Stufe 1: Teilprodukt ${part.q + 1} Stelle ${j} nicht geprüft oder falsch`); }
          else if (!cell.blank) fail(where, `Stufe 1: Teilprodukt ${part.q + 1} Stelle ${j}: Reservestelle fehlt`);
        } else if (!cell.free || cell.sample !== (real ? dsPart[j] : undefined)) fail(where, `Teilprodukt ${part.q + 1} Stelle ${j}: Notiz mit Muster ${cell.sample} statt ${real ? dsPart[j] : "keinem"}`);
      }
      partGaps[part.q] = own;
      // Merkzahlen
      const info = part.digit > 0 ? digitsFromRight(a).map((d) => d * part.digit) : [];
      let carry = 0;
      const carryIn: number[] = [];
      for (let i = 0; i <= la; i++) { carryIn.push(carry); carry = Math.floor(((info[i] ?? 0) + carry) / 10); }
      for (let i = 1; i <= la; i++) {
        const note = merk.cells[part.end - i];
        if (!isNote(note)) fail(where, `Teilprodukt ${part.q + 1}: Merkzahl-Notiz an Stelle ${i} fehlt`);
        else if ((note.sample ?? 0) !== (part.digit > 0 ? carryIn[i] : 0)) fail(where, `Teilprodukt ${part.q + 1}: Merkzahl Stelle ${i}: Muster ${note.sample ?? 0} statt ${carryIn[i]}`);
      }
    });
    // Übertrags-Notizen beim Addieren der Teilprodukte, Strich unter Kopf und Übertragszeile
    let carry = 0;
    colSums.forEach((sum, i) => {
      const note = carryRow.cells[w - 1 - i];
      if (i === 0) { if (isNote(note)) fail(where, "Übertrags-Notiz in der Einerspalte"); }
      else if (!isNote(note)) fail(where, `Addieren: Übertrags-Notiz an Stelle ${i} fehlt`);
      else if ((note.sample ?? 0) !== carry) fail(where, `Addieren: Übertrag Stelle ${i}: Muster ${note.sample ?? 0} statt ${carry}`);
      carry = Math.floor((sum + carry) / 10);
    });
    if (!node.rules.includes(0) || !node.rules.includes(node.rows.indexOf(carryRow))) fail(where, "Striche unter Kopfzeile und Übertragszeile fehlen");
    // Folgefehler 1: beim Addieren der Teilprodukte einen Übertrag vergessen
    let c2 = 0;
    const carriesIn = colSums.map((sum) => { const c = c2; c2 = Math.floor((sum + c) / 10); return c; });
    const forget = carriesIn.findIndex((c, i) => i > 0 && c > 0);
    if (forget >= 0) {
      const kid = addSums(colSums, forget);
      if (kid.length > nCells) mulStats.skipped++;
      else expectFollow(`Folgefehler (Übertrag beim Addieren, Stelle ${forget} vergessen)`, typedResult(kid), resultCells, false);
    }
    // Folgefehler 2: ein Teilprodukt hat eine falsche Ziffer, die Summe passt dazu
    const tp = parts.find((part) => part.digit > 0 && digitsFromRight(part.value).length > 1 && digitsFromRight(part.value)[1] < 9);
    if (tp) {
      const own = partGaps[tp.q];
      const dsPart = digitsFromRight(tp.value);
      const kidSums = colSums.map((sum, i) => (i === 1 + (lb - 1 - tp.q) ? sum + 1 : sum));
      const kid = addSums(kidSums);
      if (kid.length > nCells || !own) mulStats.skipped++;
      else {
        const typed = typedResult(kid);
        // das Kind trägt sein Teilprodukt (mit der falschen Ziffer an Stelle 1) in die Felder ein
        const inputs = gaps.map((gap, i) => (isNote(gap) ? text("") : solution[i]));
        const kidPart = dsPart.map((d, j) => (j === 1 ? d + 1 : d));
        own.forEach((gap, idx) => { const j = la - idx; if (j < kidPart.length) inputs[gaps.indexOf(gap)] = text(String(kidPart[j])); });
        for (const [gap, value] of typed) inputs[gaps.indexOf(gap)] = text(value);
        const verdicts = verdict(inputs);
        mulStats.follow++;
        const deviating = resultCells.filter((gap) => typed.get(gap) !== undefined && typed.get(gap) !== String(gap.answer));
        if (guided) {
          if (statusAt(verdicts, own[la - 1]).status !== "error") fail(where, "Stufe 1: falsche Teilprodukt-Ziffer ist kein Fehler");
          for (const gap of deviating) { mulStats.remarks++; const v = statusAt(verdicts, gap); if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `Stufe 1: Ziffer passend zum falschen Teilprodukt ist keine Anmerkung (${v.status})`); }
        } else if (!deviating.length) mulStats.skipped++;
        else {
          if (stepStatus(verdicts) !== "error") fail(where, "falsches Teilprodukt (Notiz): der Schritt gilt nicht als falsch");
          deviating.forEach((gap, n) => {
            const v = statusAt(verdicts, gap);
            if (n === 0) { if (v.status !== "error") fail(where, `falsches Teilprodukt (Notiz): erste abweichende Ziffer ist kein Fehler (${v.status})`); else if (v.why?.includes("Teilprodukt")) mulStats.noteHints++; else fail(where, "falsches Teilprodukt (Notiz): leiser Hinweis fehlt"); }
            else { mulStats.remarks++; if (v.status !== "remark" || !("message" in v) || !v.message.startsWith("Folgefehler")) fail(where, `falsches Teilprodukt (Notiz): spätere passende Ziffer ist keine Anmerkung (${v.status})`); }
          });
        }
        for (const gap of gaps) if (isNote(gap) && statusAt(verdicts, gap)?.status !== "ok") fail(where, "falsches Teilprodukt: Notizfeld wird bewertet");
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Dezimalzahlen (P5): einheitliche Kommadarstellung und Nebenrechnungen

export const decStats = { grids: 0, scratch: 0, notes: 0 };

/** Alle Divisions-Gitter der Dezimal-Blöcke: das Komma ist überall eine eigene Spalte, alle anderen Zeilen lassen sie frei */
function checkDecGrid(fail: Fail, where: string, calcStep: Task["steps"][number], node: ColumnNode, opts: { scratch: boolean }) {
  const head = node.rows[0];
  const colon = head.cells.indexOf(":");
  const isNote = (gap: unknown): gap is NumberGap => isGap(gap) && !!gap.free;
  if (head.cells.some((cell) => typeof cell === "string" && /^\d,$/.test(cell))) fail(where, "Komma in der Ziffernzelle statt in einer eigenen Komma-Spalte");
  const commas = head.cells.slice(0, colon).flatMap((cell, c) => (cell === "," ? [c] : []));
  if (commas.length !== 1) fail(where, `${commas.length} Kommas im Dividenden statt einem`);
  const commaCol = commas[0] ?? -1;
  node.rows.forEach((row, r) => { if (r > 0 && commaCol >= 0 && row.cells[commaCol] !== null && row.cells[commaCol] !== undefined) fail(where, `Zeile ${r}: die Komma-Spalte ist nicht frei`); });
  // frei: jede Zeile der Teilrechnungen hat in jeder Ziffernspalte des Dividenden (auch den angehängten Nullen) ein Notizfeld
  const lastCol = Math.max(...head.cells.slice(0, colon).map((cell, c) => (cell === null ? -1 : c)));
  for (const row of node.rows.filter((item) => item.step !== undefined)) {
    for (let c = 0; c < colon; c++) {
      if (c === commaCol) continue;
      if (row.cells[c] === undefined || !isNote(row.cells[c])) { if (!node.rows.some((item) => item.step !== undefined && item.cells.some((cell) => isGap(cell) && !cell.free))) fail(where, `Spalte ${c}: kein Notizfeld (verrät die Stellenzahl)`); break; }
    }
  }
  if (opts.scratch) {
    if (node.keyAs === undefined || node.keyAs.length !== 0) fail(where, "Nebenrechnung zählt zum Fingerabdruck (keyAs muss [] sein)");
    const checked = collectGaps(calcStep).length;
    if (!checked) fail(where, "Schritt ohne Lücken");
    for (const row of node.rows) for (const cell of row.cells) if (isGap(cell) && !cell.free && !cell.blank) fail(where, "Nebenrechnung hat ein geprüftes Feld");
    // Endnullen als Notizen mit Musterwert (Lösung zeigen), mindestens ein überzähliges Feld ohne Muster
    const zeros = head.cells.slice(colon > 0 ? 0 : 0, colon).filter(isNote);
    if (!zeros.length) fail(where, "keine Notizfelder für angehängte Nullen");
    else if (zeros.every((gap) => gap.sample !== undefined)) fail(where, "alle Nullen-Felder haben einen Musterwert (verrät, wie viele Nullen nötig sind)");
    if (lastCol < 0) fail(where, "leerer Kopf");
  }
}

function runDecTests(fail: Fail, seeds: number) {
  const def = (id: string) => blockDefs.find((item) => item.id === id);
  // Nebenrechnung (zählt nicht zum Fingerabdruck): Rest weiterrechnen. Bei der Kommaverschiebung gibt es keine – sie würde die gesuchten Zahlen verraten.
  for (const [id, levels] of [["dezimal-div-rest-dezimal", [1, 2, 3]]] as const) {
    const block = def(id);
    if (!block) { fail("Schriftlich/Dezimal", `Block ${id} nicht gefunden`); continue; }
    for (const level of levels) {
      let found = 0;
      for (let seed = 1; seed <= seeds; seed++) {
        const where = `Schriftlich/Dezimal ${id} Stufe ${level} Seed ${seed}`;
        const task = generateTask(block, level, createRng(level * 1000 + seed));
        for (const calcStep of task.steps) for (const node of divColumns(calcStep.content)) {
          found++;
          decStats.scratch++;
          checkDecGrid(fail, where, calcStep, node, { scratch: true });
          const gaps = collectGaps(calcStep);
          const solution = gaps.map(solutionInput);
          if (stepStatus(checkStep(calcStep, solution)) !== "ok") fail(where, "Musterlösung wird nicht als richtig erkannt");
          const empty = gaps.map((gap, i) => (isGap(gap) && gap.free ? text("") : solution[i]));
          if (stepStatus(checkStep(calcStep, empty)) !== "ok") fail(where, "ohne Nebenrechnung (nur die Antworten) wird nicht als richtig erkannt");
          const junk = gaps.map((gap, i) => (isGap(gap) && gap.free ? text("7") : solution[i]));
          if (stepStatus(checkStep(calcStep, junk)) !== "ok") fail(where, "falsche Notizen ändern das Urteil");
        }
      }
      if (!found) fail(`Schriftlich/Dezimal ${id} Stufe ${level}`, `in ${seeds} Seeds keine Nebenrechnung`);
    }
  }
  // dezimal-div: Stufe 2 mit Aufbau-Gitter (Notizen), Fingerabdruck der alten Darstellung
  const block = def("dezimal-div");
  if (block) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Dezimal dezimal-div Stufe 2 Seed ${seed}`;
    const task = generateTask(block, 2, createRng(2000 + seed));
    const calcStep = task.steps.find((step) => divColumns(step.content).length > 0);
    if (!calcStep) { fail(where, "kein Aufbau-Gitter der Division im Schritt"); continue; }
    const node = divColumns(calcStep.content)[0];
    decStats.grids++;
    if (!node.keyAs?.length) fail(where, "Aufbau-Gitter ohne keyAs: der Fingerabdruck der Aufgabe würde sich ändern");
    checkDecGrid(fail, where, calcStep, node, { scratch: false });
    const gaps = collectGaps(calcStep);
    const solution = gaps.map(solutionInput);
    if (stepStatus(checkStep(calcStep, solution)) !== "ok") fail(where, "Musterlösung wird nicht als richtig erkannt");
    const empty = gaps.map((gap, i) => (isGap(gap) && gap.free ? text("") : solution[i]));
    if (stepStatus(checkStep(calcStep, empty)) !== "ok") fail(where, "ohne Notizen (nur das Ergebnis) wird nicht als richtig erkannt");
  }
  // dezimal-div-nat-schriftlich Stufe 2/3: Notizen in jeder Spalte, Komma-Spalte frei
  const nat = def("dezimal-div-nat-schriftlich");
  if (nat) for (const level of [2, 3] as const) for (let seed = 1; seed <= seeds; seed++) {
    const where = `Schriftlich/Dezimal dezimal-div-nat-schriftlich Stufe ${level} Seed ${seed}`;
    const task = generateTask(nat, level, createRng(level * 1000 + seed));
    const calcStep = task.steps.find((step) => divColumns(step.content).length > 0);
    if (!calcStep) { fail(where, "kein Aufbau-Gitter der Division im Schritt"); continue; }
    decStats.grids++;
    checkDecGrid(fail, where, calcStep, divColumns(calcStep.content)[0], { scratch: false });
  }
}

// Einzelaufruf
if (process.argv[1]?.endsWith("written.selftest.ts")) {
  const errors: string[] = [];
  runWrittenSelftest((where, message) => errors.push(`${where}: ${message}`), Number(process.env.SEEDS) || 12);
  for (const line of errors.slice(0, 40)) console.log("FEHLER", line);
  console.log(errors.length ? `${errors.length} Fehler` : `Schriftlich/Aufbau: alles in Ordnung (Addition: ${writtenStats.tasks} Aufgaben, ${writtenStats.follow} Folgefehler-Läufe, ${writtenStats.followRemarks} Folgefehler-Anmerkungen; Division: ${divStats.tasks} Aufgaben, ${divStats.followNote} Folgefehler-Läufe, ${divStats.remarks} Anmerkungen, ${divStats.noteHints} Notiz-Hinweise, ${divStats.tooSmall}× zu kleine Ziffer, ${divStats.skipped} übersprungen; Subtraktion: ${subStats.tasks} Aufgaben, Folgefehler ${subStats.followEe}× Ergänzen / ${subStats.followAe}× Entbündeln, ${subStats.remarks} Folgefehler-Anmerkungen, ${subStats.noteHints} Notiz-Hinweise, ${subStats.twoStep} Zwei-Schritt-Aufgaben; Multiplikation: ${mulStats.tasks} Aufgaben (${mulStats.standard} Standard, ${mulStats.lattice} Gitter), ${mulStats.follow} Folgefehler-Läufe, ${mulStats.remarks} Anmerkungen, ${mulStats.noteHints} Notiz-Hinweise, ${mulStats.skipped} übersprungen; Dezimal: ${decStats.grids} Gitter, ${decStats.scratch} Nebenrechnungen)`);
  process.exit(errors.length ? 1 : 0);
}
