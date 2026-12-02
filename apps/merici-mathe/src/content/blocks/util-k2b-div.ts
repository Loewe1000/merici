// Schriftliches Dividieren: Schritte, Schema, Fehler an Quotienten-, Produkt- und Restziffern, Lösungsweg (aus util-k2b.ts aufgeteilt).

import type { Content, Mistake, NumberGap, WorkedLine } from "../types";
import { useMethod } from "@schule/luecken/src/content/methods";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { fmt } from "./util-k1a";
import { mistake } from "./util-k2a";
import { KURZ_KIND } from "./kinds-div-kurz";
import { type Cell, type ColRow, column, dAt, dgap, digitGapsWithWrong, digitsOf, keyView, lenOf, MINUS, mw, numberCells, packLines, place, roundLead, shown, uniqueMistakes, wl } from "./util-k2b-base";
import { subDigitMistakesW, subInfo } from "./util-k2b-sub";
import { mulOneInfo, mulOneMistakesW } from "./util-k2b-mul";

export interface DivStep {
  /** Stelle des Dividenden (Index von links), unter der das Teilprodukt endet */
  pos: number;
  q: number;
  /** Zahl, die gerade geteilt wird */
  cur: number;
  prod: number;
  rest: number;
}

export interface DivInfo {
  quotient: number;
  rest: number;
  steps: DivStep[];
  /** Zeilen unter dem Dividenden: Teilprodukt oder Rest-Zeile (Rest + heruntergezogene Ziffern) */
  lines: ({ kind: "prod"; value: number; end: number } | { kind: "rest"; rest: string; restEnd: number; down: { digit: number; col: number }[] })[];
}

export function divInfo(dividend: number, divisor: number): DivInfo {
  return divInfoDigits(digitsOf(dividend), divisor);
}

/**
 * Teilrechnungen einer Division, deren Dividend als Ziffernfolge vorliegt (Dezimalzahlen: Ziffern ohne Komma, ggf. mit angehängten Nullen).
 * lastStart = späteste Stelle, an der die erste Teilrechnung beginnt (Dezimalzahlen: die Einerstelle, davor steht „0,“).
 */
export function divInfoDigits(ds: readonly number[], divisor: number, lastStart = ds.length - 1): DivInfo {
  let pos = 0;
  let cur = ds[0];
  while (cur < divisor && pos < lastStart) { pos++; cur = cur * 10 + ds[pos]; }
  const steps: DivStep[] = [];
  const lines: DivInfo["lines"] = [];
  let q = "";
  // cur steht in der „aktuellen“ Zeile (beim ersten Schritt im Dividenden selbst)
  for (;;) {
    const digit = Math.floor(cur / divisor);
    q += String(digit);
    const prod = digit * divisor;
    const rest = cur - prod;
    steps.push({ pos, q: digit, cur, prod, rest });
    let restLine: DivInfo["lines"][number] | null = null;
    if (digit > 0) {
      lines.push({ kind: "prod", value: prod, end: pos });
      restLine = { kind: "rest", rest: String(rest), restEnd: pos, down: [] };
      lines.push(restLine);
    } else {
      // Ziffer 0 im Quotienten: keine Teilprodukt-Zeile, weiter in derselben Zeile herunterziehen
      const last = lines[lines.length - 1];
      restLine = last && last.kind === "rest" ? last : null;
    }
    if (pos === ds.length - 1) break;
    pos++;
    cur = rest * 10 + ds[pos];
    if (restLine && restLine.kind === "rest") restLine.down.push({ digit: ds[pos], col: pos });
  }
  const quotient = Number(q);
  return { quotient, rest: steps[steps.length - 1].rest, steps, lines };
}

export interface DivSchemaOpts {
  quotient: "gap" | "show" | { wrong: number };
  /** Zwischenzeilen: Lücken, gezeigt oder weggelassen */
  lines: "gap" | "show" | "none";
  /** heruntergezogene Ziffern als Lücken (sonst fest) */
  downGaps?: boolean;
  /** Rest „R …“ im Schema (bei Division mit Rest) */
  rest?: "gap" | "show";
  /** eigene Zwischenzeilen (Fehler-Aufgaben): Liste von [Startspalte des Dividenden, Text, istTeilprodukt] */
  customLines?: { end: number; text: string; minus: boolean }[];
  /** Fehlerhinweise mit ausführlicher Erklärung („Warum?“) */
  why?: boolean;
  /**
   * Restzeilen der Kurzform (Verfahrenswahl div=kurz): geprüfte Lücken, freiwillige Notizfelder (nie geprüft), gezeigt
   * oder weggelassen. Standard = lines. Ist es (auch über lines) "none", wird das Verfahren nicht abgefragt – die Aufgabe
   * bleibt dann verfahrensunabhängig. Entscheidung der Lehrkraft: Niveau 1 "gap", ab Niveau 2 "free".
   */
  kurz?: "gap" | "free" | "show" | "none";
  /** nur Kurzform, „Fehler finden“: gezeigter (falscher) letzter Rest – letzte Restzeile und „R …“ */
  kurzLastRest?: number;
}

/**
 * Division im Rechenschema: „d : v = q“, darunter die Zwischenzeilen mit „−“ und Strichen (Langform, Schlüssel-Fassung).
 * Kurzform (div=kurz): nur die Restzeilen mit heruntergeholter Ziffer, ohne Teilprodukte, „−“ und Striche (divKurzSchema).
 */
export function divSchema(dividend: number, divisor: number, opts: DivSchemaOpts): Content {
  const kurzMode = opts.customLines ? "none" : opts.kurz ?? opts.lines;
  if (kurzMode !== "none" && useMethod("div") === "kurz") return divKurzSchema(dividend, divisor, opts, kurzMode);
  const info = divInfo(dividend, divisor);
  const n = lenOf(dividend);
  const qShown = typeof opts.quotient === "object" ? opts.quotient.wrong : info.quotient;
  const restPart = opts.rest ? 1 + lenOf(info.rest) : 0;
  const w = 1 + n + 1 + lenOf(divisor) + 1 + lenOf(qShown) + restPart;
  const col = (pos: number) => 1 + pos;
  const head: Cell[] = [null, ...shown(dividend), ":", ...shown(divisor), "="];
  if (opts.quotient === "gap") {
    head.push(...digitsOf(info.quotient).map((d, k) => dgap(d, opts.why ? quotientDigitMistakesW(dividend, divisor, info, k) : quotientDigitMistakes(info, k, divisor))));
  } else head.push(...shown(qShown));
  if (opts.rest) head.push("R", ...(opts.rest === "gap" ? (opts.why ? restGapsW(divisor, info) : digitsOf(info.rest).map((d) => dgap(d))) : shown(info.rest)));
  const rows: ColRow[] = [{ cells: head }];
  const rules: number[] = [];
  if (opts.customLines) {
    for (const line of opts.customLines) {
      const cells = shown(line.text);
      rows.push({ cells: place(w, col(line.end), line.minus ? [MINUS, ...cells] : cells) });
      if (line.minus) rules.push(rows.length - 1);
    }
    return column(rows, rules);
  }
  if (opts.lines !== "none") {
    const mode = opts.lines;
    let lastProd = 0;
    for (const line of info.lines) {
      if (line.kind === "prod") {
        const qd = line.value / divisor;
        const mInfo = mulOneInfo(divisor, qd);
        lastProd = line.value;
        const stepCur = info.steps.find((st) => st.pos === line.end && st.prod === line.value)?.cur ?? line.value;
        rows.push({ cells: place(w, col(line.end), [MINUS, ...numberCells(line.value, mode, opts.why
          ? (i, d) => (divisor < 10 ? divProdMistakes(divisor, qd, stepCur, line.value, i, d) : mulOneMistakesW(divisor, qd, mInfo, i, d, false))
          : undefined)]) });
        rules.push(rows.length - 1);
      } else {
        // Rest und heruntergeholte Ziffern bilden eine Zahl; führende Nullen werden nicht geschrieben
        const start = col(line.restEnd) - line.rest.length + 1;
        const chars = [...line.rest.split("").map((ch) => ({ ch, down: false })), ...line.down.map((d) => ({ ch: String(d.digit), down: true }))];
        let skip = 0;
        while (skip < chars.length - 1 && chars[skip].ch === "0") skip++;
        const cells: Cell[] = Array.from({ length: w }, () => null);
        const cur = lastProd + Number(line.rest);
        const sInfo = subInfo(cur, [lastProd]);
        const ds = digitsOf(dividend);
        chars.forEach((c, k) => {
          if (k < skip) return;
          const gapHere = mode === "gap" && (!c.down || opts.downGaps);
          let why: Mistake[] = [];
          if (gapHere && opts.why) {
            if (!c.down) why = divisor < 10 ? divRestMistakes(cur, lastProd, line.rest.length - 1 - k, Number(c.ch)) : subDigitMistakesW(cur, [lastProd], sInfo, line.rest.length - 1 - k, Number(c.ch), false);
            else {
              const d = line.down[k - line.rest.length];
              const skipped = d && d.col + 1 < ds.length ? ds[d.col + 1] : null;
              if (skipped !== null) why = [mw(skipped, "Hole die Ziffer herunter, die im Dividenden als nächste kommt.",
                `Heruntergeholt wird immer genau die nächste Ziffer des Dividenden ${fmt(dividend)}, die du noch nicht benutzt hast. Du hast eine Ziffer übersprungen.`, "sw.div-runterholen")];
            }
          }
          cells[start + k] = gapHere ? dgap(Number(c.ch), why) : c.ch;
        });
        rows.push({ cells });
      }
    }
  }
  return column(rows, rules);
}

// ---------------------------------------------------------------------------
// Kurzform (div=kurz): Multiplizieren und Subtrahieren in einem Schritt im Kopf, aufgeschrieben wird nur der Rest
// mit der heruntergeholten Ziffer. 7344 : 4 = 1836 → Zeilen 33, 14, 24, 0.

/** Restzeilen der Kurzform: Zeichen (Rest und heruntergeholte Ziffern, ohne führende Nullen) samt Schritt, zu dem sie gehören */
interface KurzLine { start: number; chars: KurzChar[]; lead: KurzChar[]; cur: number; prod: number; q: number; /** Teilrechnung (Ergebnisziffer), zu der die Zeile gehört */ k: number }
interface KurzChar { ch: string; down: boolean; step: number; col: number }

function kurzLines(info: DivInfo): KurzLine[] {
  const withQ = info.steps.map((st, k) => ({ st, k })).filter(({ st }) => st.q > 0);
  const out: KurzLine[] = [];
  let j = 0;
  for (const line of info.lines) {
    if (line.kind !== "rest") continue;
    const { st, k } = withQ[j++];
    const start = 1 + line.restEnd - line.rest.length + 1;
    const chars = [
      ...line.rest.split("").map((ch) => ({ ch, down: false, step: k })),
      ...line.down.map((d, t) => ({ ch: String(d.digit), down: true, step: k + t })),
    ].map((c, i) => ({ ...c, col: start + i }));
    let skip = 0;
    while (skip < chars.length - 1 && chars[skip].ch === "0") skip++;
    out.push({ start, chars: chars.slice(skip), lead: chars.slice(0, skip), cur: st.cur, prod: st.prod, q: st.q, k });
  }
  return out;
}

/** Rest-Ziffer der Kurzform an Stelle i: das Kind rechnet q · v im Kopf und ergänzt bis zur Zahl darüber */
export function kurzRestMistakes(cur: number, divisor: number, q: number, i: number, d: number): Mistake[] {
  const prod = q * divisor;
  const rest = cur - prod;
  const say = `Sprich: ${divisor} in ${fmt(cur)} passt ${q}-mal, ${q} · ${divisor} = ${fmt(prod)}, bis ${fmt(cur)} fehlen …`;
  const wrongs: Mistake[] = [
    mw(cur, "Hier steht, was übrig bleibt – nicht die Zahl von oben.", `In der Kurzform rechnest du im Kopf: Ziffer mal Divisor, dann ergänzt du bis zur Zahl darüber. Nur dieser Rest kommt in die Zeile. ${say}`, "sw.div-abziehen"),
    ...(prod !== cur ? [mw(prod, "Hier steht der Rest, nicht das Produkt.", `In der Kurzform schreibst du das Produkt ${q} · ${divisor} nicht auf. Du rechnest es im Kopf und schreibst nur, was bis ${fmt(cur)} fehlt.`, KURZ_KIND.produktStattRest)] : []),
    mw(rest + 1, "Rechne den Rest noch einmal.", `Prüfe: Produkt plus Rest muss die Zahl darüber ergeben. ${say}`, KURZ_KIND.restFalsch),
    ...(rest >= 1 ? [mw(rest - 1, "Rechne den Rest noch einmal.", `Prüfe: Produkt plus Rest muss die Zahl darüber ergeben. ${say}`, KURZ_KIND.restFalsch)] : []),
  ];
  const out: Mistake[] = [];
  for (const w of wrongs) if (lenOf(w.value) > i && dAt(w.value, i) !== d) out.push({ ...w, value: dAt(w.value, i) });
  return uniqueMistakes(out, d);
}

/** freiwilliges Notizfeld (nie geprüft) */
const noteCell = (): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true });

/**
 * Kurzform: Kopfzeile „d : v = q“ wie in der Langform, darunter nur die Restzeilen. mode "gap": alle Ziffern der Restzeilen
 * (Rest und heruntergeholte Ziffer – beides schreibt das Kind in die Zeile) als geprüfte Lücken; "free": alle Ziffern der Restzeilen als freiwillige
 * Notizfelder (geprüft wird nur der Quotient); "show": gezeigt. entry = Eingabereihenfolge Quotientenziffer → ihre Restzeile.
 */
function divKurzSchema(dividend: number, divisor: number, opts: DivSchemaOpts, mode: "gap" | "free" | "show"): Content {
  const info = divInfo(dividend, divisor);
  const n = lenOf(dividend);
  const qShown = typeof opts.quotient === "object" ? opts.quotient.wrong : info.quotient;
  const restShown = opts.kurzLastRest ?? info.rest;
  const restPart = opts.rest ? 1 + lenOf(restShown) : 0;
  const w = 1 + n + 1 + lenOf(divisor) + 1 + lenOf(qShown) + restPart;
  const head: Cell[] = [null, ...shown(dividend), ":", ...shown(divisor), "="];
  const qStart = head.length;
  if (opts.quotient === "gap") {
    head.push(...digitsOf(info.quotient).map((d, k) => dgap(d, opts.why ? quotientDigitMistakesW(dividend, divisor, info, k) : quotientDigitMistakes(info, k, divisor))));
  } else head.push(...shown(qShown));
  const rStart = head.length + 1;
  if (opts.rest) head.push("R", ...(opts.rest === "gap" ? (opts.why ? restGapsW(divisor, info, true) : digitsOf(info.rest).map((d) => dgap(d))) : shown(restShown)));
  const rows: ColRow[] = [{ cells: head }];
  const lines = kurzLines(info);
  const ds = digitsOf(dividend);
  /** Lücken je Schritt (für entry): [Zeile, Spalte] */
  const byStep = new Map<number, [number, number][]>();
  lines.forEach((line, j) => {
    const cells: Cell[] = Array.from({ length: w }, () => null);
    const last = j === lines.length - 1;
    // Notizfelder auch dort, wo eine führende Null stehen könnte („04“) – wer sie hinschreibt, macht nichts falsch
    if (mode === "free") for (const c of line.lead) {
      cells[c.col] = noteCell();
      byStep.set(c.step, [...(byStep.get(c.step) ?? []), [rows.length, c.col]]);
    }
    line.chars.forEach((c, k) => {
      const ch = last && opts.kurzLastRest !== undefined ? null : c.ch;
      let cell: Cell = ch;
      if (mode === "free") cell = noteCell();
      else if (mode === "gap") {
        let why: Mistake[] = [];
        if (opts.why) {
          if (!c.down) why = kurzRestMistakes(line.cur, divisor, line.q, line.chars.filter((x) => !x.down).length - 1 - k, Number(c.ch));
          else {
            const skipped = c.col < ds.length ? ds[c.col] : null;
            if (skipped !== null) why = [mw(skipped, "Hole die Ziffer herunter, die im Dividenden als nächste kommt.",
              `Heruntergeholt wird immer genau die nächste Ziffer des Dividenden ${fmt(dividend)}, die du noch nicht benutzt hast. Du hast eine Ziffer übersprungen.`, "sw.div-runterholen")];
          }
        }
        cell = dgap(Number(c.ch), why);
      }
      if (ch !== null || mode !== "show") cells[c.col] = cell;
      if (typeof cell === "object" && cell !== null) {
        const list = byStep.get(c.step) ?? [];
        list.push([rows.length, c.col]);
        byStep.set(c.step, list);
      }
    });
    if (last && opts.kurzLastRest !== undefined) {
      const wrong = shown(opts.kurzLastRest);
      const end = line.chars[line.chars.length - 1]?.col ?? 1 + n - 1;
      wrong.forEach((ch, k) => { cells[end - wrong.length + 1 + k] = ch; });
    }
    rows.push({ cells });
  });
  const entry: [number, number][] = [];
  info.steps.forEach((_, k) => {
    if (opts.quotient === "gap") entry.push([0, qStart + k]);
    entry.push(...(byStep.get(k) ?? []));
  });
  if (opts.rest === "gap") digitsOf(info.rest).forEach((_, k) => entry.push([0, rStart + k]));
  return dropLeadCol(entry.length ? { t: "column", rows, rules: [], entry } : column(rows, []));
}

// ---------------------------------------------------------------------------
// Aufbau-Gitter der Division (PLAN-SCHRIFTLICH-DYNAMISCH P3): Die Aufgabe steht da, sonst nichts. Das Gitter wächst Zeile für Zeile:
// Zu jeder Ergebnisziffer erscheinen darunter die Zeilen der Teilrechnung (Langform: Produkt mit „−“ und Strich, Rest mit heruntergeholter
// Ziffer; Kurzform: nur die Restzeile) – erst durch die Eingabe (Ansicht: column.tsx, Zeilen mit step). Die Ergebnisfelder erscheinen
// eins nach dem anderen, hinten steht immer ein Reservefeld (blank): Stellenzahl und Nullen im Ergebnis verraten sich nicht.
// - Stufe 1 (geführt): Produkt- und Restziffern der Teilrechnungen (wie der Weg sie verlangt) sind geprüft, das Herunterholen ist Notiz.
// - ab Stufe 2 (frei): geprüft wird nur das Ergebnis (bei „mit Rest“ auch der Rest); alle Zeilen sind Notizen in jeder Spalte,
//   je Ergebnisziffer eine Teilrechnung (auch bei einer 0: Produkt 0, Rest bleibt) – Musterwerte für „Lösung zeigen“.
// Der Fingerabdruck bleibt der der alten Darstellung `legacy` (keyLike).

/** Notizfeld für eine Ziffer (nie geprüft), optional mit Musterwert (auch 0 ist ein Musterwert) */
export const digitNote = (sample?: number): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true, ...(sample !== undefined ? { sample } : {}) });
/** Reservefeld hinter dem Ergebnis bzw. dem Rest: bleibt leer */
const spareGap = (what: string): NumberGap => ({ gap: "number", answer: 0, width: 1, blank: true, blankMessage: `${what} hat hier keine Ziffer mehr.` });

export interface DivBuildOpts {
  /** Stufe 1: Produkt- und Restziffern sind geprüfte Felder (ab Stufe 2: nur Notizen) */
  guided: boolean;
  /** Division mit Rest: „R …“ im Kopf, der Rest wird geprüft */
  rest?: boolean;
}

/** Beschreibung eines Divisions-Gitters (ganze Zahlen: divBuild; Dezimalzahlen: decDivBuild in util-f6-k4b.ts) */
export interface DivGridSpec extends DivBuildOpts {
  info: DivInfo;
  /** Ziffern des Dividenden, mit denen gerechnet wird (Dezimalzahlen: ohne Komma, ggf. mit angehängten Nullen) */
  ds: readonly number[];
  divisor: number;
  /**
   * Zellen des Dividenden in der Kopfzeile, eine je Spalte (Dezimalzahlen: das Komma ist eine eigene Spalte „,“ – commaAfter;
   * hinten Notizfelder für Endnullen)
   */
  dividendCells: Cell[];
  /**
   * Dezimalzahlen: Das Komma des Dividenden steht in einer eigenen Spalte direkt hinter der Ziffer mit diesem Index (wie bei Addition und
   * Subtraktion mit Komma). Alle Zeilen darunter lassen diese Spalte frei; Zahlen, die über sie hinweglaufen, überspringen sie.
   */
  commaAfter?: number;
  /** Ganze Zahlen: der Dividend – dann gibt es Fehlerhinweise mit Erklärung an Ergebnis-, Produkt- und Restziffern */
  natural?: number;
  /** Das Ergebnis steht in Feldern der Kopfzeile ("gap") oder in einem eigenen Feld außerhalb ("none") */
  quotient: "gap" | "none";
  /** Komma im Ergebnis nach der Ziffer mit diesem Index (nur Dezimalzahlen, quotient "gap") */
  qCommaAfter?: number;
  /** Höchstens so viele Ergebnisziffern: so viele Teilrechnungen hält das freie Gitter bereit */
  maxQ: number;
}

/**
 * Platz für die Nebenrechnung zu einer Aufgabe, die das Ergebnis woanders abfragt (z. B. „d = q · v + r“): dieselbe wachsende Division
 * aus Notizfeldern, ohne geprüfte Felder, mit Musterwerten; zählt nicht zum Fingerabdruck.
 */
export function divScratch(dividend: number, divisor: number): Content {
  const ds = digitsOf(dividend);
  return divBuildGrid({ guided: false, info: divInfo(dividend, divisor), ds, divisor, dividendCells: shown(dividend), natural: dividend, quotient: "none", maxQ: ds.length - (lenOf(divisor) - 1) }, null);
}

/**
 * Division zum Selbermachen (Langform oder Kurzform je nach Verfahrenswahl div). legacy = Optionen der bisherigen Darstellung bzw.
 * der bisherige Knoten (nur für den Fingerabdruck).
 */
export function divBuild(dividend: number, divisor: number, opts: DivBuildOpts, legacy: DivSchemaOpts | Content): Content {
  const ds = digitsOf(dividend);
  return divBuildGrid({
    ...opts, info: divInfo(dividend, divisor), ds, divisor, dividendCells: shown(dividend), natural: dividend, quotient: "gap",
    maxQ: ds.length - (lenOf(divisor) - 1),
  }, "t" in legacy ? legacy : divSchema(dividend, divisor, legacy));
}

export function divBuildGrid(spec: DivGridSpec, legacy: Content | null): Content {
  const { info, ds, divisor, natural } = spec;
  const n = spec.dividendCells.length;
  const S = info.steps.length;
  const kurz = useMethod("div") === "kurz";
  // Dezimalzahlen: Spalte der Stelle p des Dividenden (die Komma-Spalte bleibt unter dem Komma frei)
  const commaCol = spec.commaAfter !== undefined ? spec.commaAfter + 1 : -1;
  const cc = (p: number) => (commaCol >= 0 && p >= commaCol ? p + 1 : p);
  /** Zellen so in eine leere Zeile schreiben, dass die letzte unter Stelle end des Dividenden steht (Komma-Spalte wird übersprungen) */
  const putEnding = (cells: Cell[], end: number, items: readonly Cell[]) => items.forEach((item, i) => { cells[cc(end - items.length + 1 + i)] = item; });
  // Das Minuszeichen der Produktzeilen steht in der Zeichenspalte links (row.op), nicht in einer Zelle
  const maxQ = spec.maxQ;
  // Ergebnis in einem eigenen Feld außerhalb des Gitters: kein „=“ im Kopf (dahinter gäbe es nichts zu schreiben)
  const head: Cell[] = [...spec.dividendCells, ":", ...shown(divisor), ...(spec.quotient === "gap" ? ["="] : [])];
  const qFrom = head.length;
  if (spec.quotient === "gap") {
    info.steps.forEach((st, k) => {
      head.push(dgap(st.q, natural !== undefined ? quotientDigitMistakesW(natural, divisor, info, k) : []));
      if (spec.qCommaAfter === k) head.push(",");
    });
    if (!spec.guided) for (let j = S; j < maxQ + 1; j++) head.push(spareGap("Das Ergebnis"));
  }
  const qTo = head.length;
  const grow: [number, number][] = spec.guided || spec.quotient === "none" ? [] : [[qFrom, qTo]];
  const restFrom = spec.rest ? head.length + 1 : 0;
  const restAt: number[] = [];
  if (spec.rest) {
    head.push("R");
    const restCells = natural !== undefined ? restGapsW(divisor, info, kurz) : digitsOf(info.rest).map((d) => dgap(d));
    restCells.forEach(() => restAt.push(head.length + restAt.length));
    head.push(...restCells);
    if (!spec.guided) { for (let j = restCells.length; j < lenOf(divisor) + 1; j++) head.push(spareGap("Der Rest")); grow.push([restFrom, head.length]); }
  }
  const w = head.length;
  const blankRow = (): Cell[] => Array.from({ length: w }, () => null);
  const rows: ColRow[] = [{ cells: head, ...(spec.quotient === "gap" ? { quotient: [qFrom, qTo] as [number, number] } : {}), ...(grow.length ? { grow } : {}) }];
  const rules: number[] = [];
  const entry: [number, number][] = [];
  const qCol = (k: number) => qFrom + k + (spec.qCommaAfter !== undefined && spec.qCommaAfter >= 0 && k > spec.qCommaAfter ? 1 : 0);
  if (spec.guided) {
    // geführt: die Zeilen des Standardwegs, Produkt- und Restziffern geprüft; heruntergeholte Ziffern sind Notizen
    if (kurz) {
      kurzLines(info).forEach((line) => {
        const cells = blankRow();
        const ownDigits = line.chars.filter((x) => !x.down).length;
        line.chars.forEach((c, i) => {
          // kurzLines rechnet mit der freien ersten Spalte der Langform (col = 1 + Stelle)
          cells[cc(c.col - 1)] = c.down ? digitNote(Number(c.ch)) : dgap(Number(c.ch), kurzRestMistakes(line.cur, divisor, line.q, ownDigits - 1 - i, Number(c.ch)));
        });
        rows.push({ cells, note: "rest", step: line.k });
      });
    } else {
      let k = -1;
      let lastProd = 0;
      for (const line of info.lines) {
        if (line.kind === "prod") {
          do { k++; } while (info.steps[k].q === 0);
          const qd = line.value / divisor;
          const mInfo = mulOneInfo(divisor, qd);
          lastProd = line.value;
          const stepCur = info.steps[k].cur;
          const prodCells = blankRow();
          putEnding(prodCells, line.end, numberCells(line.value, "gap", natural === undefined ? undefined : (i, d) => (divisor < 10 ? divProdMistakes(divisor, qd, stepCur, line.value, i, d) : mulOneMistakesW(divisor, qd, mInfo, i, d, false))));
          rows.push({ op: MINUS, cells: prodCells, note: "prod", step: k });
          rules.push(rows.length - 1);
        } else {
          const start = line.restEnd - line.rest.length + 1;
          const chars = [...line.rest.split("").map((ch) => ({ ch, down: false })), ...line.down.map((d) => ({ ch: String(d.digit), down: true }))];
          let skip = 0;
          while (skip < chars.length - 1 && chars[skip].ch === "0") skip++;
          const cells = blankRow();
          const cur = lastProd + Number(line.rest);
          const sInfo = subInfo(cur, [lastProd]);
          chars.forEach((c, i) => {
            if (i < skip) return;
            const fromRight = line.rest.length - 1 - i;
            cells[cc(start + i)] = c.down ? digitNote(Number(c.ch))
              : dgap(Number(c.ch), natural === undefined ? [] : divisor < 10 ? divRestMistakes(cur, lastProd, fromRight, Number(c.ch)) : subDigitMistakesW(cur, [lastProd], sInfo, fromRight, Number(c.ch), false));
          });
          rows.push({ cells, note: "rest", step: k });
        }
      }
    }
    // Eingabereihenfolge: Ergebnisziffer k, dann Produkt und Rest ihrer Teilrechnung, samt heruntergeholter Ziffer (Notizfeld).
    // Ohne die Notiz sprang der Cursor nach dem Rest (bei Rest 0 schon nach dem Produkt) zur nächsten Ergebnisziffer,
    // bevor die Ziffer heruntergeholt war (Meldung 16.11.2026); im Heft holt man erst herunter und teilt dann weiter.
    const cellsOf = (r: number): [number, number][] => rows[r].cells.flatMap((cell, c) => (typeof cell === "object" && cell !== null ? [[r, c] as [number, number]] : []));
    info.steps.forEach((_, k) => {
      if (spec.quotient === "gap") entry.push([0, qCol(k)]);
      rows.forEach((row, r) => { if (row.step === k) entry.push(...cellsOf(r)); });
    });
  } else {
    // frei: je Ergebnisziffer eine Teilrechnung aus Notizfeldern in jeder Spalte (Musterwerte = der Standardweg, bei 0: Produkt 0)
    const sampleRest = (k: number): { text: string; end: number } => {
      const st = info.steps[k];
      const down = k < S - 1 ? ds[st.pos + 1] : null;
      let text = String(st.rest) + (down === null ? "" : String(down));
      while (text.length > 1 && text[0] === "0") text = text.slice(1);
      return { text, end: st.pos + (down === null ? 0 : 1) };
    };
    // Kurzform: Nullen im Ergebnis haben keine eigene Zeile – die Ziffern werden in derselben Zeile heruntergeholt
    const kurzText = (k: number): { text: string; end: number } | null => {
      const st = info.steps[k];
      if (st.q === 0 && k > 0) return null;
      let end = st.pos;
      let text = String(st.rest);
      for (let j = k + 1; j < S; j++) {
        end = info.steps[j].pos;
        text += String(ds[end]);
        if (info.steps[j].q > 0) break;
      }
      while (text.length > 1 && text[0] === "0") text = text.slice(1);
      return { text, end };
    };
    const putDigits = (cells: Cell[], end: number, text: string) => putEnding(cells, end, text.split("").map((ch) => digitNote(Number(ch))));
    const noteRow = (): Cell[] => { const cells = blankRow(); for (let c = 0; c < n; c++) if (c !== commaCol) cells[c] = digitNote(); return cells; };
    for (let k = 0; k < maxQ; k++) {
      const st = k < S ? info.steps[k] : null;
      if (!kurz) {
        const cells = noteRow();
        if (st) putDigits(cells, st.pos, String(st.prod));
        rows.push({ op: MINUS, cells, note: "prod", step: k });
        rules.push(rows.length - 1);
      }
      const cells = noteRow();
      const sample = st ? (kurz ? kurzText(k) : sampleRest(k)) : null;
      if (sample) putDigits(cells, sample.end, sample.text);
      rows.push({ cells, note: "rest", step: k });
    }
    if (spec.quotient === "gap") for (let j = 0; j < qTo - qFrom; j++) if (typeof head[qFrom + j] === "object") entry.push([0, qFrom + j]);
  }
  restAt.forEach((c) => entry.push([0, c]));
  if (!spec.guided && spec.rest) for (let c = restAt.length ? restAt[restAt.length - 1] + 1 : restFrom; c < head.length; c++) entry.push([0, c]);
  const node: Content = { t: "column", rows, rules, entry, build: true, follow: "div" };
  // legacy null: reine Nebenrechnung zu einer anderen Aufgabe – zählt nicht zum Fingerabdruck
  return legacy === null ? keyless(node) : keyLike(node, keyView(legacy));
}

/**
 * Kurzform ohne „−“-Zeilen: die freie erste Spalte (in der Langform Platz für das Minuszeichen) entfällt – die Anzeige
 * setzt bei Divisionen ohnehin eine Randspalte davor. Sonst passt z. B. 27,18 : 3 auf dem Handy (375 px) nicht in die Breite.
 */
export function dropLeadCol(node: Content): Content {
  if (node.t !== "column" || !node.rows.every((row) => row.cells[0] === null || row.cells[0] === undefined)) return node;
  return {
    ...node,
    rows: node.rows.map((row) => ({ ...row, cells: row.cells.slice(1), ...(row.strike ? { strike: row.strike.map((c) => c - 1) } : {}) })),
    ...(node.entry ? { entry: node.entry.map(([r, c]) => [r, c - 1] as [number, number]) } : {}),
  };
}

/** Rest als Ziffernlücken: Rest zu groß, nicht abgezogen, Rest vergessen (kurz: Rest-Ziffern wie in den Restzeilen der Kurzform) */
function restGapsW(divisor: number, info: DivInfo, kurz = false): Cell[] {
  const last = info.steps[info.steps.length - 1];
  const wrongs: Mistake[] = [];
  if (last.q >= 1) wrongs.push(mw(info.rest + divisor, "Der Rest muss kleiner als der Divisor sein.",
    `Ein Rest, der ${divisor} oder größer ist, geht nicht: Dann passt ${divisor} noch einmal hinein, und die letzte Ziffer im Ergebnis ist zu klein. Prüfe den letzten Schritt.`, "sw.div-rest-zu-gross"));
  if (last.cur !== info.rest) wrongs.push(mw(last.cur, "Hast du im letzten Schritt vergessen abzuziehen?",
    `Im letzten Schritt teilst du ${fmt(last.cur)} durch ${divisor}. Der Rest ist das, was nach dem Abziehen von ${last.q} · ${divisor} übrig bleibt – nicht die Zahl ${fmt(last.cur)} selbst.`, "sw.div-abziehen"));
  if (kurz) return digitGapsWithWrong(info.rest, wrongs, (i, d) => kurzRestMistakes(last.cur, divisor, last.q, i, d));
  const sInfo = subInfo(last.cur, [last.prod]);
  return digitGapsWithWrong(info.rest, wrongs, (i, d) => (divisor < 10 ? divRestMistakes(last.cur, last.prod, i, d) : subDigitMistakesW(last.cur, [last.prod], sInfo, i, d, false)));
}

function quotientDigitMistakes(info: DivInfo, k: number, divisor: number): Mistake[] {
  const st = info.steps[k];
  if (!st) return [];
  const out: Mistake[] = [];
  if (st.q + 1 <= 9 && (st.q + 1) * divisor > st.cur) out.push(mistake(st.q + 1, `${st.q + 1} · ${divisor} = ${fmt((st.q + 1) * divisor)} ist größer als ${fmt(st.cur)}. Das passt nicht mehr hinein.`, undefined, "sw.div-zu-gross"));
  if (st.q >= 1) out.push(mistake(st.q - 1, `Da passt noch mehr hinein: Der Rest wäre ${fmt(st.cur - (st.q - 1) * divisor)} und damit nicht kleiner als ${divisor}.`, undefined, "sw.div-zu-klein"));
  return out;
}

// ---------------------------------------------------------------------------
// Kleine Bausteine

export function quotientDigitMistakesW(dividend: number, divisor: number, info: DivInfo, k: number): Mistake[] {
  const st = info.steps[k];
  if (!st) return [];
  const out: Mistake[] = [];
  const next = info.steps[k + 1];
  if (st.q === 0 && next && next.q !== 0) {
    out.push(mw(next.q, "Hast du hier eine Stelle übersprungen?",
      `An dieser Stelle teilst du ${fmt(st.cur)} durch ${divisor}. Für jede heruntergeholte Ziffer kommt genau eine Ziffer ins Ergebnis – auch dann, wenn ${divisor} nicht hineinpasst. Sonst rutschen die folgenden Ziffern nach vorn und das Ergebnis wird viel zu klein.`, "sw.div-stelle-uebersprungen"));
  }
  if (st.q + 1 <= 9 && (st.q + 1) * divisor > st.cur) {
    out.push(mw(st.q + 1, st.q === 0 ? `Passt ${divisor} in ${fmt(st.cur)}?` : `${st.q + 1} · ${divisor} = ${fmt((st.q + 1) * divisor)} ist größer als ${fmt(st.cur)}.`,
      `Die Ziffer im Ergebnis sagt, wie oft ${divisor} ganz in ${fmt(st.cur)} hineinpasst. Mit deiner Ziffer wird das Produkt größer als ${fmt(st.cur)} – das kannst du nicht mehr abziehen.`, "sw.div-zu-gross"));
  }
  if (st.q >= 1) {
    out.push(mw(st.q - 1, `Da passt noch mehr hinein: Der Rest wäre ${fmt(st.cur - (st.q - 1) * divisor)} und damit nicht kleiner als ${divisor}.`,
      `Der Rest muss immer kleiner als ${divisor} sein – sonst passt ${divisor} noch einmal hinein.`, "sw.div-zu-klein"));
  }
  if (divisor >= 10) {
    const rl = roundLead(divisor);
    const est = Math.min(9, Math.floor(st.cur / rl));
    if (est !== st.q) out.push(mw(est, `Prüfe deine Schätzung genau: Rechne ${divisor} · Ziffer aus.`,
      `Du hast mit dem gerundeten Divisor ${rl} geschätzt. Das ist ein guter Anfang – prüfe aber immer mit dem genauen Divisor: Das Produkt darf nicht größer als ${fmt(st.cur)} sein, und der Rest muss kleiner als ${divisor} bleiben.`, "sw.div-schaetzung"));
  }
  if (k >= 1) {
    const prevRest = info.steps[k - 1].rest;
    const digit = dAt(dividend, lenOf(dividend) - 1 - st.pos);
    const kidQ = Math.floor(digit / divisor);
    if (prevRest > 0 && kidQ !== st.q) {
      out.push(mw(kidQ, "Hast du den Rest von eben vergessen?",
        `Im Schritt davor ist ein Rest geblieben. Die heruntergeholte Ziffer ${digit} wird rechts an diesen Rest angehängt – du teilst also nicht nur die ${digit}.`, "sw.div-rest-vergessen"));
    }
  }
  const have = new Set(uniqueMistakes(out, st.q).map((m) => m.value));
  if (have.size < 2) for (const v of [st.q + 2, st.q - 2]) if (have.size < 2 && v >= 0 && v <= 9 && !have.has(v)) { out.push(mw(v, "Prüfe deine Ziffer mit der Multiplikation.", `Rechne das Produkt aus deiner Ziffer und ${divisor} aus und vergleiche mit ${fmt(st.cur)}: Es darf nicht größer sein, und der Rest muss kleiner als ${divisor} bleiben.`, "sw.div-ziffer-pruefen")); have.add(v); }
  return uniqueMistakes(out, st.q);
}

/** Produktzeile der Division bei einstelligem Divisor: das Kind rechnet q · v im Kopf – eigene, einfache Meldungen */
export function divProdMistakes(divisor: number, q: number, cur: number, prod: number, i: number, d: number): Mistake[] {
  const wrongs: Mistake[] = [];
  if (q + 1 <= 9) wrongs.push(mw((q + 1) * divisor, "Prüfe das Einmaleins.", `Hier steht das Produkt aus der Ergebnisziffer und ${divisor}. Rechne ${q} · ${divisor} noch einmal – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins"));
  if (q >= 1) wrongs.push(mw((q - 1) * divisor, "Prüfe das Einmaleins.", `Hier steht das Produkt aus der Ergebnisziffer und ${divisor}. Rechne ${q} · ${divisor} noch einmal – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins"));
  if (cur !== prod) wrongs.push(mw(cur, "Hier gehört das Produkt hin, nicht die Zahl von oben.", `In diese Zeile schreibst du ${q} · ${divisor} – das, was du gleich abziehst. Die Zahl von oben hast du nur abgeschrieben.`, "sw.div-produkt"));
  const out: Mistake[] = [];
  if (prod >= 10 && i === 0) out.push(mw(prod, "Schreibe beide Ziffern des Produkts hin – in jedes Kästchen eine.", "Das Produkt ist zweistellig: Die Einerziffer kommt in dieses Kästchen, die Zehnerziffer in das Kästchen links davor.", "sw.div-produkt-ziffern"));
  for (const w of wrongs) if (lenOf(w.value) > i && dAt(w.value, i) !== d) out.push({ ...w, value: dAt(w.value, i) });
  return uniqueMistakes(out, d);
}

/** Restzeile der Division bei einstelligem Divisor: cur − prod im Kopf */
export function divRestMistakes(cur: number, prod: number, i: number, d: number): Mistake[] {
  const rest = cur - prod;
  const wrongs: Mistake[] = [
    mw(cur, "Hast du vergessen abzuziehen?", "Unter den Strich kommt, was nach dem Abziehen des Produkts übrig bleibt – nicht die Zahl von oben.", "sw.div-abziehen"),
    mw(rest + 1, "Rechne die Subtraktion noch einmal.", `Prüfe mit der Umkehraufgabe: ${fmt(prod)} + deine Zahl muss ${fmt(cur)} ergeben.`, "sw.div-subtraktion"),
  ];
  if (rest >= 1) wrongs.push(mw(rest - 1, "Rechne die Subtraktion noch einmal.", `Prüfe mit der Umkehraufgabe: ${fmt(prod)} + deine Zahl muss ${fmt(cur)} ergeben.`, "sw.div-subtraktion"));
  const out: Mistake[] = [];
  for (const w of wrongs) if (lenOf(w.value) > i && dAt(w.value, i) !== d) out.push({ ...w, value: dAt(w.value, i) });
  return uniqueMistakes(out, d);
}

/** Erste Zeile des Lösungswegs: womit die Division beginnt */
const divStart = (divisor: number, ds: number[], first: DivStep) => (first.pos === 0
  ? `Beginne links: ${divisor} passt in die erste Ziffer ${ds[0]}.`
  : `Beginne links: ${ds[0]} ist kleiner als ${divisor}, also nimmst du die ersten ${first.pos + 1} Ziffern zusammen: ${fmt(first.cur)}.`);

/**
 * Schriftliche Division Schritt für Schritt (Schreibweise des Buchs). Kurzform (div=kurz): Sprechweise
 * „4 in 7 passt 1-mal, 1 · 4 = 4, bis 7 fehlen 3; hole die 3 herunter: 33“, Schema nur mit Restzeilen, dazu die Probe.
 */
export function divWorked(dividend: number, divisor: number, opts: { intro?: string | null; result?: string; rest?: boolean } = {}): WorkedLine[] {
  if (useMethod("div") === "kurz") return divWorkedKurz(dividend, divisor, opts);
  const info = divInfo(dividend, divisor);
  const ds = digitsOf(dividend);
  const lines: WorkedLine[] = [];
  const first = info.steps[0];
  if (opts.intro !== null) lines.push(wl(opts.intro ?? divStart(divisor, ds, first)));
  const parts = info.steps.map((st, k) => {
    const lastStep = k === info.steps.length - 1;
    const down = lastStep ? "" : ` Hole die nächste Ziffer ${ds[st.pos + 1]} herunter: ${fmt(st.rest * 10 + ds[st.pos + 1])}.`;
    if (st.q === 0) return st.cur === 0 ? `0 : ${divisor} = 0. Schreibe 0 ins Ergebnis.${down}` : `${fmt(st.cur)} : ${divisor} geht nicht – ${divisor} passt 0-mal hinein. Schreibe 0 ins Ergebnis.${down}`;
    return `${fmt(st.cur)} : ${divisor} = ${st.q}, denn ${st.q} · ${divisor} = ${fmt(st.prod)}. ${fmt(st.cur)} − ${fmt(st.prod)} = ${st.rest}.${lastStep ? (st.rest ? ` Es bleibt der Rest ${st.rest}.` : " Es bleibt kein Rest.") : down}`;
  });
  lines.push(...packLines(parts, 4).map((t) => wl(t)));
  lines.push(wl(opts.result ?? `Ergebnis: **${fmt(info.quotient)}${info.rest ? ` Rest ${info.rest}` : ""}**`,
    divSchema(dividend, divisor, { quotient: "show", lines: "show", ...(opts.rest || info.rest ? { rest: "show" as const } : {}) })));
  return lines;
}

/** Lösungsweg der Kurzform: Multiplizieren und Subtrahieren in einem Schritt, aufgeschrieben wird nur der Rest */
function divWorkedKurz(dividend: number, divisor: number, opts: { intro?: string | null; result?: string; rest?: boolean }): WorkedLine[] {
  const info = divInfo(dividend, divisor);
  const ds = digitsOf(dividend);
  const lines: WorkedLine[] = [];
  if (opts.intro !== null) lines.push(wl(opts.intro ?? `${divStart(divisor, ds, info.steps[0])} In der Kurzform rechnest du Malnehmen und Abziehen im Kopf und schreibst nur den Rest auf.`));
  const parts = info.steps.map((st, k) => {
    const lastStep = k === info.steps.length - 1;
    const down = lastStep ? "" : ` Hole die ${ds[st.pos + 1]} herunter: ${fmt(st.rest * 10 + ds[st.pos + 1])}.`;
    if (st.q === 0) return `${divisor} in ${fmt(st.cur)} passt 0-mal – schreibe 0 ins Ergebnis.${lastStep ? (st.rest ? ` Es bleibt der Rest ${st.rest}.` : "") : down}`;
    return `${divisor} in ${fmt(st.cur)} passt ${st.q}-mal, ${st.q} · ${divisor} = ${fmt(st.prod)}, bis ${fmt(st.cur)} fehlen ${st.rest}.${lastStep ? (st.rest ? ` Es bleibt der Rest ${st.rest}.` : " Es bleibt kein Rest.") : down}`;
  });
  lines.push(...packLines(parts, 4).map((t) => wl(t)));
  const probe = `Probe: ${fmt(info.quotient)} · ${divisor}${info.rest ? ` + ${info.rest}` : ""} = ${fmt(dividend)}.`;
  lines.push(wl(opts.result ?? `Ergebnis: **${fmt(info.quotient)}${info.rest ? ` Rest ${info.rest}` : ""}**. ${probe}`,
    divSchema(dividend, divisor, { quotient: "show", lines: "show", ...(opts.rest || info.rest ? { rest: "show" as const } : {}) })));
  return lines;
}

/** Tipp zum schriftlichen Dividieren (Langform: Produkt abziehen; Kurzform: Rest im Kopf) */
export function divHint(): string {
  return useMethod("div") === "kurz"
    ? "Beginne links: Wie oft passt der Divisor in die ersten Ziffern? Schreibe die Ziffer ins Ergebnis, rechne im Kopf aus, was übrig bleibt, schreibe den Rest darunter und hole die nächste Ziffer herunter."
    : "Beginne links: Wie oft passt der Divisor in die ersten Ziffern? Schreibe das Ergebnis hin, ziehe das Produkt ab und hole die nächste Ziffer herunter.";
}
