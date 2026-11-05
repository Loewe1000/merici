// „Stimmt, aber noch nicht fertig“ → neue Zeile: Ist ein Term (bzw. eine Gleichung) gleichwertig, aber noch nicht in der
// verlangten Form („fasse noch zusammen“, „löse die Klammern noch auf“, „kürze noch“ …), bleibt die Zeile des Kindes so
// stehen, wie sie ist, und darunter beginnt eine neue Zeile mit denselben Feldern. Fertige Seiten werden übernommen, nur
// die noch nicht fertigen Felder sind leer. Kostet keinen Versuch (wie jede Anmerkung).
import { collectGaps, digitTableGaps, type AnyGap } from "@app/src/content/check";
import type { Content, GapInput, GapVerdict, Inline, Step } from "@app/src/content/types";
import { workGaps } from "./work";

/** höchstens so viele frühere Zeilen; danach bleibt es bei der Anmerkung am Feld */
export const MAX_LINES = 4;

/** Anmerkungen „Stimmt …“, die nicht „noch nicht fertig“ meinen (kein neuer Zeilen-Schritt) */
const NOT_UNFINISHED = new Set(["term.linke-seite", "gleichung.funktionswert", "term.hochzahl", "term.funktion", "term.exponent-klammer"]);

/**
 * Anmerkung „Stimmt, aber noch nicht fertig“ (gleichwertig, Form fehlt: zusammenfassen, auflösen, kürzen, Bruch, Wurzel,
 * Normform …) an einem Zahl-, Term-, Gleichungs- oder Intervallfeld – gilt in ALLEN Jahrgängen.
 */
export function isUnfinishedForm(gap: AnyGap | undefined, verdict: GapVerdict | undefined): boolean {
  if (!gap || !verdict || verdict.status !== "remark" || !("gap" in gap)) return false;
  if (gap.gap !== "number" && gap.gap !== "term" && gap.gap !== "equation" && gap.gap !== "interval") return false;
  const code = verdict.code ?? "";
  if (NOT_UNFINISHED.has(code)) return false;
  // Zahlfeld: Zwischenrechnung („Stimmt – rechne jetzt aus.“) und jede „Stimmt – …“-Anmerkung zur Form (Bruch, Wurzel, Normform)
  if (gap.gap === "number") return code === "zahl.zwischenrechnung" || /^(bruch|wurzel|zehnerpotenz|form)\b/.test(code) || (!code && /^Stimmt\b/.test(verdict.message));
  if (code === "form" || code.startsWith("form.")) return true;
  return /^(intervall|wurzel|bruch|zehnerpotenz)\b/.test(code) || (!code && /^Stimmt\b/.test(verdict.message));
}

/** „Stimmt – aber fasse noch zusammen.“ → „Stimmt – fasse jetzt zusammen.“ (kurz, an der neuen Zeile) */
export function continueNote(message: string): string {
  const rest = /^Stimmt\s*[–-]\s*(?:aber\s+)?(.+)$/.exec(message.trim());
  if (!rest) return message;
  const text = /\bnoch\b/.test(rest[1]) ? rest[1].replace(/\bnoch\b/, "jetzt") : rest[1];
  return "Stimmt – " + text;
}

/**
 * Kurzer passender nächster Schritt zu einer Anmerkung „Stimmt – …“ (statt des allgemeinen Schritt-Tipps, der die
 * Wahl der Umformung meint): nur, wenn er sich aus Code oder Text erkennen lässt, sonst undefined (kein Tipp).
 */
export function remarkNext(message: string, code = ""): string | undefined {
  const text = message.toLowerCase();
  if (/wurzel/.test(code + text) && /(zieh|teilweise)/.test(text)) return "Suche in der Zahl unter der Wurzel einen Faktor, aus dem du die Wurzel ziehen kannst.";
  if (/zusammen/.test(text)) return /wurzel/.test(text) ? "Fasse Wurzeln mit gleichem Radikanden zusammen." : "Fasse gleichartige Glieder zusammen.";
  if (/kürz/.test(text) || code === "bruch.kuerzen") return "Teile Zähler und Nenner durch denselben Teiler.";
  if (/klammer/.test(text) && /(auf|löse)/.test(text)) return "Multipliziere jedes Glied in der Klammer und lass die Klammer weg.";
  if (/ausklammer|klammere/.test(text)) return "Suche einen Faktor, der in allen Gliedern steckt.";
  if (/potenz.*aus/.test(text) || /rechne.*aus/.test(text) || code === "zahl.zwischenrechnung") return "Rechne den Wert der Zeile aus und trag ihn ein.";
  return undefined;
}

/** Ergebnis von trimLine: die neue Zeile ohne die Aufgabe darüber */
export interface Trimmed {
  node: Content;
  /** Lücken, die in der neuen Zeile nicht mehr stehen (fertig, übernommen – nur noch in der Zeile darüber) */
  dropped: AnyGap[];
  /** so viele „=“ (oberste Ebene) standen vor dem Schnitt; bei Gleichungsketten (aligned) ist es 0 */
  cut: number;
  /** Gleichungskette (Zeilen mit „=“-Spalte): am „=“ der letzten Zeile darüber ausrichten, sonst am Gleichheitszeichen mit dieser Nummer */
  aligned: boolean;
}

/** Positionen der „=“ auf oberster Ebene (nicht in {…}, \left…\right, Umgebungen) */
function topEquals(tex: string): number[] {
  const found: number[] = [];
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "\\") {
      const word = /^\\([A-Za-z]+)/.exec(tex.slice(i))?.[1] ?? "";
      if (word === "begin" || word === "left") depth++;
      else if (word === "end" || word === "right") depth--;
      i += Math.max(word.length, 1);
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === "=" && depth === 0 && !/[<>!:]/.test(tex[i - 1] ?? "")) found.push(i);
  }
  return found;
}

/** Vorspann, der die Zeile nur einleitet („x“, „f(x)“, „A“): bleibt vor dem „=“ stehen */
const SHORT_LEAD = /^\s*[A-Za-zα-ωΑ-Ω]{1,2}(?:_\{?\w+\}?)?(?:\s*\(\s*[a-z]\s*\))?\s*$/;

const slotIds = (tex: string) => [...tex.matchAll(/\\slot\{(\d+)\}/g)].map((match) => Number(match[1]));

/**
 * Neue Zeile nach „Stimmt, aber …“: nur die Zeile mit den noch offenen Feldern, nicht die Aufgabe darüber
 * (Ausgangsgleichung, Befehl, der Term links vom „=“). Fertige Felder in der Zeile bleiben stehen. null = nicht kürzbar
 * (dann steht die Zeile wie bisher ganz da).
 */
export function trimLine(node: Content, open: readonly object[]): Trimmed | null {
  if (node.t === "math") {
    const slots = node.slots ?? [];
    if (node.groups?.length) return null;
    const openIds = new Set(slots.flatMap((slot, index) => (open.includes(slot) ? [index] : [])));
    if (!openIds.size) return null;
    const dropped = (tex: string) => slotIds(tex).flatMap((id) => (slots[id] ? [slots[id]] : []));
    const head = "\\begin{aligned}", tail = "\\end{aligned}";
    if (node.tex.startsWith(head) && node.tex.endsWith(tail) && node.tex.split("\\begin{").length === 2) {
      const rows = node.tex.slice(head.length, node.tex.length - tail.length).split(/\s*\\\\\s*/);
      const first = rows.findIndex((row) => slotIds(row).some((id) => openIds.has(id)));
      if (first < 0) return null;
      let keep = rows.slice(first);
      const lost = rows.slice(0, first).join(" ");
      const amp = keep[0].indexOf("&");
      let left = "";
      if (amp > 0 && !/\\lbl\{/.test(keep[0].slice(0, amp)) && !slotIds(keep[0].slice(0, amp)).length) { left = keep[0].slice(0, amp); keep = ["&" + keep[0].slice(amp + 1), ...keep.slice(1)]; }
      if (first === 0 && !left) return null;
      return { node: { ...node, tex: head + keep.join(" \\\\ ") + tail }, dropped: dropped(lost + " " + left), cut: 0, aligned: true };
    }
    const eqs = topEquals(node.tex);
    const at = Math.min(...[...openIds].map((id) => node.tex.indexOf(`\\slot{${id}}`)).filter((pos) => pos >= 0));
    const before = eqs.filter((pos) => pos < at);
    if (!before.length || node.tex.includes("&") || node.tex.includes("\\\\")) return null;
    const cutAt = before[before.length - 1];
    const prefix = node.tex.slice(0, cutAt);
    if (SHORT_LEAD.test(prefix)) return null;
    return { node: { ...node, tex: node.tex.slice(cutAt) }, dropped: dropped(prefix), cut: before.length - 1, aligned: false };
  }
  if (node.t === "text") {
    const gapParts = collectGaps({ content: [node] });
    const first = node.parts.findIndex((part) => typeof part === "object" && !("bold" in part) && collectGaps({ content: [{ t: "text", parts: [part] }] }).some((gap) => open.includes(gap)));
    if (first < 0) return null;
    let cutPart = -1, cutAt = -1, count = 0, cut = 0;
    for (let i = 0; i < first; i++) {
      const part = node.parts[i];
      if (typeof part !== "string") continue;
      if (part.includes("$")) return null;
      for (let k = 0; k < part.length; k++) if (part[k] === "=" && !/[<>!:]/.test(part[k - 1] ?? "")) { cutPart = i; cutAt = k; cut = count; count++; }
    }
    if (cutPart < 0) return null;
    const lead: Inline[] = [...node.parts.slice(0, cutPart), (node.parts[cutPart] as string).slice(0, cutAt)];
    const leadText = lead.every((part) => typeof part === "string") ? (lead as string[]).join("") : null;
    if (leadText !== null && SHORT_LEAD.test(leadText)) return null;
    const rest: Inline[] = [(node.parts[cutPart] as string).slice(cutAt), ...node.parts.slice(cutPart + 1)];
    void gapParts;
    return { node: { t: "text", parts: rest }, dropped: collectGaps({ content: [{ t: "text", parts: lead }] }), cut, aligned: false };
  }
  return null;
}

/**
 * Kürzung je Block einer Zeilenfolge: Block 0 steht ganz da, jeder weitere nur mit den Feldern, die zuvor neu geöffnet wurden
 * (open = Feld-Indizes der Zeile davor). Eintrag null = nicht kürzbar (Block ganz). cut = Anzahl „=“ vor dem Schnitt.
 */
export function lineTrims(node: Content, lines: readonly { open?: number[] }[], gaps: readonly AnyGap[]): (Trimmed | null)[] {
  const out: (Trimmed | null)[] = [null];
  for (const line of lines) out.push(trimLine(node, (line.open ?? []).flatMap((index) => (gaps[index] ? [gaps[index]] : []))));
  return out;
}

export interface NextLine {
  /** Index des Inhalts (step.content), in dem die Zeile steht */
  row: number;
  /** Eingaben der neuen Zeile: fertige Felder übernommen, die übrigen leer */
  inputs: GapInput[];
  /** Felder (Index), die mit „Stimmt, aber …“ neu geöffnet wurden */
  open: number[];
  /** erstes leeres Feld (dorthin der Cursor und die Anmerkung) */
  at: number;
  /** Anmerkung für die neue Zeile */
  note: string;
  /** kurzer nächster Schritt dazu (Tipp-Reiter), falls erkennbar */
  next?: string;
}

/**
 * Neue Zeile möglich? Alle Anmerkungen sind „noch nicht fertig“ (Form), alle übrigen Felder stimmen, und alle diese
 * Felder stehen in EINER Textzeile des Schritts. lines = Anzahl schon stehender früherer Zeilen.
 */
export function nextLine(step: Step, gaps: readonly AnyGap[], verdicts: readonly GapVerdict[], inputs: readonly GapInput[], lines: number): NextLine | null {
  if (lines >= MAX_LINES) return null;
  const remarks = verdicts.flatMap((verdict, index) => (verdict.status === "remark" ? [index] : []));
  if (!remarks.length || !remarks.every((index) => isUnfinishedForm(gaps[index], verdicts[index]))) return null;
  if (verdicts.some((verdict) => verdict.status !== "ok" && verdict.status !== "remark")) return null;
  const row = step.content.findIndex((node) => (node.t === "text" || node.t === "math") && remarks.every((index) => collectGaps({ content: [node] }).includes(gaps[index])));
  if (row < 0) return null;
  const rowGaps = collectGaps({ content: [step.content[row]] });
  // nur Zeilen aus Zahl-, Term-, Gleichungs- und Auswahlfeldern (so lässt sich die Zeile darüber unverändert zeigen)
  if (!rowGaps.every((gap) => "gap" in gap && (gap.gap === "number" || gap.gap === "term" || gap.gap === "equation" || gap.gap === "interval" || gap.gap === "select"))) return null;
  const next = inputs.map((input, index) => {
    if (!remarks.includes(index)) return input;
    return { ...input, text: "" } as GapInput;
  });
  const message = verdicts[remarks[0]];
  const text = message.status === "remark" ? message.message : "";
  return { row, inputs: next, open: remarks, at: remarks[0], note: continueNote(text), next: remarkNext(text, message.status === "remark" ? message.code : undefined) };
}

/** ab diesem Jahrgang nehmen Zahlfelder in Rechenschritten eine Zwischenrechnung an (Oberstufe) */
export const WORK_FROM_GRADE = 11;

/** TeX ohne Befehle: \cdot, \times → „·“, übrige Befehle und Umgebungen fallen weg */
const bare = (tex: string) => tex.replace(/\\(?:begin|end)\{[a-z]+\}/g, " ").replace(/\\(?:cdot|times)(?![a-zA-Z])/g, " · ").replace(/\\[a-zA-Z]+/g, " ").replace(/\{,\}/g, ".").replace(/\\,|\\\\/g, " ");

/**
 * Zahlen, die am Ende einer reinen Zahlen-Rechenkette „… = Rechnung (+ − · ^) = Ergebnis“ im Lösungsweg stehen
 * (mindestens zwei Gleichheitszeichen, in der Mitte nur Zahlen und Rechenzeichen). Matrizen: alle Einträge.
 */
function chainResults(tex: string): number[] {
  const parts = tex.split("=");
  if (parts.length < 3) return [];
  const middle = parts.slice(1, -1).map(bare);
  if (!middle.some((part) => !/[a-zA-Z]/.test(part) && (/\d\s*[-+·^]|\)\s*\^/.test(part)))) return [];
  return (bare(parts[parts.length - 1]).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/**
 * Zwischenrechnung einschalten (Standard, wenn der Autor nichts angibt): Jahrgang ab WORK_FROM_GRADE, Zahlfelder, deren Ergebnis am Ende einer
 * Zahlen-Rechenkette im Lösungsweg steht (chainResults), und gewöhnliche Zahlfelder (keine Notiz-, Leer-, Rundungs-, Bedingungs-, Geld-, Einfüge- und Ziffernfelder).
 * Merkt sich die Felder nur im Speicher (work.ts): Aufgabe, Fingerabdruck und gespeicherte Antworten bleiben unverändert.
 */
export function markWork(task: { steps: readonly Step[] }, grade: number | undefined): void {
  if (!grade || grade < WORK_FROM_GRADE) return;
  for (const step of task.steps) {
    const results = (step.worked ?? []).flatMap((line) => (line.math ? chainResults(line.math) : []));
    if (!results.length) continue;
    for (const gap of collectGaps(step)) {
      if (!("gap" in gap) || gap.gap !== "number" || gap.work !== undefined) continue;
      if (!results.some((value) => Math.abs(value - Math.abs(gap.answer)) < 1e-9)) continue;
      if (gap.free || gap.blank || gap.optional || gap.round !== undefined || gap.accept !== undefined || gap.paste || gap.money || digitTableGaps.has(gap)) continue;
      workGaps.add(gap);
    }
  }
}
