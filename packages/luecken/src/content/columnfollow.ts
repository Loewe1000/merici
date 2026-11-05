// Folgefehler und Rückmeldung zu Notizen beim schriftlichen Rechnen (column mit follow, PLAN-SCHRIFTLICH-DYNAMISCH 2.4).
// Verfahrensunabhängig und nur von den Eingaben des Kindes abhängig, nie von seinem Weg: Die Prüfung der Ergebnisziffern
// bleibt, wie sie ist (jede Ziffer eine Zahlenlücke mit ihren Fehlerhinweisen). Hier kommt nur ein Nachlauf dazu:
// - Folgefehler: Ist eine Ziffer falsch, weil eine Ziffer weiter rechts falsch war (mit dem Übertrag des Kindes richtig gerechnet),
//   wird sie nur noch eine Anmerkung. Sie kostet keinen Versuch und ist keine zweite Fehlvorstellung.
// - Notizen sind nie ein Fehler. Ist das Ergebnis einer Spalte falsch und steht in der Übertrags-Notiz eine andere Zahl als
//   die nötige, steht das leise im „Warum?“ der Fehlerkarte (Frage 4 der Lehrkraft, 23.10.2026).

import type { Content, GapInput, GapVerdict, NumberGap } from "@app/src/content/types";

type ColumnNode = Extract<Content, { t: "column" }>;
type LatticeNode = Extract<Content, { t: "lattice" }>;
type Cell = ColumnNode["rows"][number]["cells"][number];

const isGap = (cell: Cell | undefined): cell is NumberGap => typeof cell === "object" && cell !== null;
const PLACE_DATIVE = ["Einern", "Zehnern", "Hundertern", "Tausendern", "Zehntausendern", "Hunderttausendern", "Millionen", "Zehnmillionen"];
const mod10 = (n: number) => ((n % 10) + 10) % 10;
const isDigit = (cell: Cell | undefined): cell is string => typeof cell === "string" && /^\d$/.test(cell);
/** „bei den Zehnern“ – nur bei ganzen Zahlen; mit Komma ist die Zählung von rechts nicht die Stelle, dann „in dieser Spalte“ */
const placeText = (node: ColumnNode, fromRight: number): string => (node.rows.some((row) => row.cells.includes(",")) ? "in dieser Spalte" : `bei den ${PLACE_DATIVE[fromRight] ?? "dieser Spalte"}`);

/** einzelne Ziffer aus der Eingabe (null = leer oder keine einzelne Ziffer) */
function digitOf(input: GapInput | undefined): number | null {
  if (input?.kind !== "number") return null;
  const text = input.text.trim();
  return /^\d$/.test(text) ? Number(text) : null;
}

/**
 * Addition: Nachlauf über die Spalten von rechts nach links. verdicts wird verändert (Folgefehler → remark; Hinweis in why).
 * Dezimalzahlen: Spalten ohne Ziffer (Komma) werden übersprungen, der Übertrag läuft durch.
 */
export function checkFollowAdd(node: ColumnNode, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const mains = node.rows.map((row, r) => ({ row, r })).filter(({ row }) => !row.carry);
  const resultRow = mains[mains.length - 1];
  if (!resultRow || mains.length < 2) return;
  const summands = mains.slice(0, -1).map(({ row }) => row);
  const carryRows = node.rows.filter((row) => row.carry);
  const width = Math.max(...node.rows.map((row) => row.cells.length));
  let trueIn = 0; // richtiger Übertrag in die Spalte
  let kidIn = 0; // Übertrag, mit dem das Kind (nach seinen Ziffern und Notizen) gerechnet hat
  let anyError = false;
  let digitPos = -1; // Stelle von rechts (Komma zählt nicht)
  for (let c = width - 1; c >= 0; c--) {
    const cell = resultRow.row.cells[c];
    const isDigitColumn = isGap(cell) || summands.some((row) => typeof row.cells[c] === "string" && /^\d$/.test(row.cells[c] as string));
    if (!isDigitColumn) continue; // Komma oder leere Spalte: Übertrag läuft durch
    digitPos++;
    const digits = summands.reduce((sum, row) => {
      const own = row.cells[c];
      if (isGap(own)) return sum + (own.blank || own.free ? 0 : own.answer);
      return sum + (typeof own === "string" && /^\d$/.test(own) ? Number(own) : 0);
    }, 0);
    // Übertrag laut Notiz des Kindes (steht in der Spalte, in die er kommt), sonst aus seinen Ziffern erschlossen
    const note = carryRows.map((row) => row.cells[c]).find(isGap);
    const noteValue = note ? digitOf(inputs[indexOf.get(note) ?? -1]) : null;
    if (noteValue !== null && noteValue > 0) kidIn = noteValue;
    const trueSum = digits + trueIn;
    const kidBase = digits + kidIn;
    const index = isGap(cell) ? indexOf.get(cell) : undefined;
    const typed = index === undefined ? null : digitOf(inputs[index]);
    const verdict = index === undefined ? undefined : verdicts[index];
    if (index !== undefined && verdict?.status === "error") {
      if (anyError && typed !== null && typed === kidBase % 10 && typed !== trueSum % 10) {
        verdicts[index] = {
          status: "remark",
          message: "Folgefehler: Mit deinem Übertrag stimmt diese Ziffer.",
          why: "Weiter rechts steckt ein Fehler, und diese Ziffer baut darauf auf. Sie ist mit dem Übertrag, den du hattest, richtig gerechnet. Verbessere zuerst die Spalte weiter rechts und rechne diese Spalte danach noch einmal.",
          next: "Verbessere zuerst die Spalte weiter rechts.",
        };
      } else {
        anyError = true;
        // leiser Hinweis auf eine nicht passende Übertrags-Notiz (kostet nichts, verändert die Meldung nicht)
        if (noteValue !== null && noteValue !== trueIn && trueIn > 0 && c < width - 1 && verdict.message) {
          const hint = `Dein Übertrag ${placeText(node, digitPos)}: ${noteValue}. Nötig wäre ${trueIn}.`;
          verdicts[index] = { ...verdict, why: verdict.why ? `${verdict.why} ${hint}` : hint };
        }
      }
    }
    // Übertrag in die nächste Spalte links: richtig; und so, wie das Kind gerechnet hat (seine Ziffer, Summe nächstliegend)
    trueIn = Math.floor(trueSum / 10);
    if (typed === null) kidIn = trueIn;
    else {
      const shift = (((typed - kidBase) % 10) + 10) % 10; // 0…9
      const own = kidBase + (shift > 5 ? shift - 10 : shift);
      kidIn = Math.max(0, Math.floor(own / 10));
    }
  }
}

/** Folgefehler-Anmerkung (Text für Addition und Subtraktion gleich gebaut) */
const followRemark = (why: string, message = "Folgefehler: Mit deiner Rechnung davor stimmt diese Ziffer.", next = "Verbessere zuerst die Spalte weiter rechts."): GapVerdict => ({
  status: "remark",
  message,
  why,
  next,
});

/**
 * Subtraktion: Nachlauf über die Spalten von rechts nach links. Je nach Verfahren des Gitters:
 * - Entbündeln (Zeile mit stampBy/strikeBy): siehe checkFollowSubAe
 * - Ergänzen (Übertragszeile unter dem Subtrahenden): Spalte für Spalte wie bei der Addition, nur umgekehrt – die Ziffer ist
 *   (obere Ziffer − untere Ziffern − Übertrag) mod 10, der Übertrag in die nächste Spalte die „Zehnerzahl“, bis zu der ergänzt wurde.
 */
export function checkFollowSub(node: ColumnNode, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  if (node.rows.some((row) => row.strikeBy !== undefined)) { checkFollowSubAe(node, indexOf, inputs, verdicts); return; }
  const mains = node.rows.filter((row) => !row.carry);
  if (mains.length < 3) return; // Minuend, mindestens ein Subtrahend, Ergebnis
  const minuend = mains[0];
  const resultRow = mains[mains.length - 1];
  const subs = mains.slice(1, -1);
  const carryRows = node.rows.filter((row) => row.carry);
  const width = Math.max(...node.rows.map((row) => row.cells.length));
  let trueIn = 0;
  let kidIn = 0;
  let anyError = false;
  let digitPos = -1;
  for (let c = width - 1; c >= 0; c--) {
    const top = minuend.cells[c];
    if (!isDigit(top)) continue; // Komma oder leere Spalte
    digitPos++;
    const lows = subs.reduce((sum, row) => sum + (isDigit(row.cells[c]) ? Number(row.cells[c]) : 0), 0);
    const note = carryRows.map((row) => row.cells[c]).find(isGap);
    const noteValue = note ? digitOf(inputs[indexOf.get(note) ?? -1]) : null;
    if (noteValue !== null && noteValue > 0) kidIn = noteValue;
    const digit = Number(top);
    const trueNeed = lows + trueIn;
    const kidNeed = lows + kidIn;
    const trueDigit = mod10(digit - trueNeed);
    const kidDigit = mod10(digit - kidNeed);
    const cell = resultRow.cells[c];
    const index = isGap(cell) ? indexOf.get(cell) : undefined;
    const typed = index === undefined || (cell as NumberGap).blank ? null : digitOf(inputs[index]);
    const verdict = index === undefined ? undefined : verdicts[index];
    if (index !== undefined && verdict?.status === "error" && !(cell as NumberGap).blank) {
      if (anyError && typed !== null && typed === kidDigit && typed !== trueDigit) {
        verdicts[index] = followRemark("Weiter rechts steckt ein Fehler, und diese Ziffer baut darauf auf. Sie ist mit dem Übertrag, den du hattest, richtig gerechnet. Verbessere zuerst die Spalte weiter rechts und rechne diese Spalte danach noch einmal.");
      } else {
        anyError = true;
        if (noteValue !== null && noteValue !== trueIn && trueIn > 0 && digitPos > 0 && verdict.message) {
          const hint = `Dein Übertrag ${placeText(node, digitPos)}: ${noteValue}. Nötig wäre ${trueIn}.`;
          verdicts[index] = { ...verdict, why: verdict.why ? `${verdict.why} ${hint}` : hint };
        }
      }
    }
    // Übertrag in die nächste Spalte: bis zu welcher Zahl wurde ergänzt (untere Summe + Ziffer), Zehnerzahl davon. Beim Kind
    // gilt seine Ziffer: Sie passt zu der unteren Summe, die der eingetippten Ziffer am nächsten liegt (nicht zu seinem Übertrag)
    trueIn = Math.floor((trueNeed + trueDigit) / 10);
    if (typed === null) kidIn = Math.floor((kidNeed + kidDigit) / 10);
    else {
      const shift = (((typed - kidDigit) % 10) + 10) % 10; // 0…9
      kidIn = Math.max(0, Math.floor((kidNeed - (shift > 5 ? shift - 10 : shift) + typed) / 10));
    }
  }
}

/**
 * Entbündeln: Hat das Kind in einer Spalte nicht entbündelt (Fehler) und deshalb die Nachbarziffer links nicht verringert, ist die
 * Ziffer der Nachbarspalte, mit der unverringerten Ziffer gerechnet, richtig – nur noch eine Anmerkung („Folgefehler“).
 * Eine falsche verringerte Ziffer (Notiz) steht leise im „Warum?“ der Spalte, ändert aber nie ein Urteil.
 */
function checkFollowSubAe(node: ColumnNode, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const lessRow = node.rows.find((row) => row.note === "less");
  const mains = node.rows.filter((row) => !row.carry);
  if (mains.length < 3) return;
  const minuend = mains[0];
  const subRow = mains[1];
  const resultRow = mains[mains.length - 1];
  const width = Math.max(...node.rows.map((row) => row.cells.length));
  // Stellen von rechts: Zellenspalte, obere und untere Ziffer
  const cols: { c: number; t: number; s: number }[] = [];
  for (let c = width - 1; c >= 0; c--) if (isDigit(minuend.cells[c])) cols.push({ c, t: Number(minuend.cells[c]), s: isDigit(subRow.cells[c]) ? Number(subRow.cells[c]) : 0 });
  // richtige Notation: Spalte k gibt ab (dec), wenn k − 1 entbündelt hat (ten); alles folgt aus dem Übertrag des Ergänzens
  const dec: boolean[] = [];
  const ten: boolean[] = [];
  const digit: number[] = [];
  const reduced: number[] = [];
  let carry = 0;
  cols.forEach(({ t, s }, k) => {
    const need = s + carry;
    const r = mod10(t - need);
    const out = (need + r - t) / 10;
    dec[k] = carry > 0;
    ten[k] = out > 0;
    digit[k] = r;
    reduced[k] = carry > 0 ? (t === 0 && out > 0 ? 9 : t - 1) : t;
    carry = out;
  });
  const gapAt = (k: number): { index: number; cell: NumberGap } | null => {
    const cell = resultRow.cells[cols[k].c];
    const index = isGap(cell) ? indexOf.get(cell) : undefined;
    return index === undefined || (cell as NumberGap).blank ? null : { index, cell: cell as NumberGap };
  };
  for (let k = 0; k < cols.length; k++) {
    const mine = gapAt(k);
    if (!mine) continue;
    const verdict = verdicts[mine.index];
    if (verdict?.status !== "error") continue;
    const typed = digitOf(inputs[mine.index]);
    const right = k > 0 ? gapAt(k - 1) : null;
    const rightStatus = right ? verdicts[right.index]?.status : undefined;
    const note = lessRow ? lessRow.cells[cols[k].c] : undefined;
    const noteValue = isGap(note) ? digitOf(inputs[indexOf.get(note) ?? -1]) : null;
    const notReduced = noteValue === null || noteValue === cols[k].t;
    if (dec[k] && ten[k - 1] && (rightStatus === "error" || rightStatus === "remark") && typed !== null && typed === mod10(digit[k] + 1) && notReduced) {
      verdicts[mine.index] = followRemark("Weiter rechts wurde nicht entbündelt (Fehler), und deshalb hast du diese Ziffer nicht verringert. Mit der unverringerten Ziffer ist deine Rechnung hier richtig. Verbessere zuerst die Spalte weiter rechts und rechne diese Spalte danach noch einmal.");
    } else if (dec[k] && noteValue !== null && noteValue !== reduced[k] && verdict.message) {
      const hint = `Deine verringerte Ziffer ${placeText(node, k)}: ${noteValue}. Richtig wäre ${reduced[k]}.`;
      verdicts[mine.index] = { ...verdict, why: verdict.why ? `${verdict.why} ${hint}` : hint };
    }
  }
}

// ---------------------------------------------------------------------------
// Division (follow "div"): Teilrechnung für Teilrechnung von oben nach unten. Das Kind „steht“ bei einer Zahl (kidCur: der Rest der
// Teilrechnung davor mit der heruntergeholten Ziffer). Folgefehler sind nur Anmerkungen:
// - Ergebnisziffer: passt zu kidCur (Ziffer = kidCur : Divisor), obwohl kidCur wegen eines früheren Fehlers nicht stimmt
// - Produkt: passt zur Ergebnisziffer des Kindes · Divisor
// - Rest: passt zu kidCur − Produkt des Kindes
// Eine zu kleine Ziffer (Rest ≥ Divisor) bleibt ein Fehler (nur die Zeilen darunter sind dann Folgefehler). Notizen sind nie ein Fehler;
// steht in der Restzeile (Notizen) eine Zahl, mit der das Kind weiterrechnet, gilt sie (leiser Hinweis, wenn sie nicht stimmt).

interface DivStep { pos: number; cur: number; q: number; prod: number; rest: number }

function divSteps(ds: readonly number[], divisor: number, lastStart = ds.length - 1): DivStep[] {
  let pos = 0;
  let cur = ds[0];
  while (cur < divisor && pos < lastStart) { pos++; cur = cur * 10 + ds[pos]; }
  const out: DivStep[] = [];
  for (;;) {
    const q = Math.floor(cur / divisor);
    const rest = cur - q * divisor;
    out.push({ pos, cur, q, prod: q * divisor, rest });
    if (pos === ds.length - 1) return out;
    pos++;
    cur = rest * 10 + ds[pos];
  }
}

export function checkFollowDiv(node: ColumnNode, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const head = node.rows[0];
  const colon = head?.cells.indexOf(":") ?? -1;
  const eq = head?.cells.indexOf("=") ?? -1;
  if (!head || colon < 0 || eq < colon) return;
  const ds: number[] = [];
  const dcol: number[] = [];
  head.cells.slice(0, colon).forEach((cell, c) => { if (typeof cell === "string" && /^\d/.test(cell)) { ds.push(Number(cell[0])); dcol.push(c); } });
  const divisor = Number(head.cells.slice(colon + 1, eq).filter((cell): cell is string => typeof cell === "string" && /^\d$/.test(cell)).join(""));
  if (!ds.length || !divisor) return;
  // Dezimalzahlen: die erste Teilrechnung beginnt spätestens bei der Einerstelle (die Ziffer mit dem Komma dahinter)
  // (das Komma ist eine eigene Spalte „,“ hinter der Einerziffer; ältere Darstellung: „7,“ in einer Zelle)
  const commaCol = head.cells.slice(0, colon).indexOf(",");
  const commaAt = commaCol >= 0 ? dcol.filter((c) => c < commaCol).length - 1 : head.cells.slice(0, colon).filter((cell) => typeof cell === "string" && /^\d/.test(cell)).findIndex((cell) => /^\d,$/.test(cell as string));
  const steps = divSteps(ds, divisor, commaAt >= 0 ? commaAt : ds.length - 1);
  const range = head.quotient ?? [eq + 1, head.cells.length];
  const real = (cells: readonly Cell[]) => cells.filter((cell): cell is NumberGap => isGap(cell) && !cell.blank && !cell.free);
  const qGaps = real(head.cells.slice(range[0], range[1]));
  if (qGaps.length !== steps.length) return;
  const rAt = head.cells.indexOf("R");
  const restGaps = rAt >= 0 ? real(head.cells.slice(rAt + 1)) : [];
  const digitAt = (gap: NumberGap | undefined) => (gap ? digitOf(inputs[indexOf.get(gap) ?? -1]) : null);
  const isError = (gap: NumberGap) => verdicts[indexOf.get(gap) ?? -1]?.status === "error";
  /** Zahl aus den Ziffernfeldern einer Zeile (null = ein Feld leer oder keines da) */
  const numberOf = (gaps: readonly NumberGap[]): number | null => {
    if (!gaps.length) return null;
    const digits = gaps.map(digitAt);
    return digits.some((d) => d === null) ? null : Number(digits.join(""));
  };
  const remarkAll = (gaps: readonly NumberGap[], message: string, why: string) => {
    for (const gap of gaps) { const i = indexOf.get(gap); if (i !== undefined && verdicts[i]?.status === "error") verdicts[i] = followRemark(why, message, "Verbessere zuerst die Zeile darüber."); }
  };
  const hint = (gap: NumberGap, text: string) => {
    const i = indexOf.get(gap);
    const verdict = i === undefined ? undefined : verdicts[i];
    if (i !== undefined && verdict?.status === "error") verdicts[i] = { ...verdict, why: verdict.why ? `${verdict.why} ${text}` : text };
  };
  let kidCur: number | null = steps[0].cur;
  let kidRest: number | null = null;
  let anyError = false;
  steps.forEach((st, k) => {
    const rowsOf = node.rows.filter((row) => row.step === k);
    const prodRow = rowsOf.find((row) => row.note === "prod");
    const restRow = rowsOf.find((row) => row.note === "rest");
    // 1. Ergebnisziffer
    const q = qGaps[k];
    const typedQ = digitAt(q);
    if (isError(q)) {
      const wanted = kidCur !== null ? Math.floor(kidCur / divisor) : null;
      if (anyError && kidCur !== null && kidCur !== st.cur && typedQ !== null && wanted === typedQ && typedQ !== st.q) {
        remarkAll([q], "Folgefehler: Mit deiner Zahl davor stimmt diese Ziffer.", `Weiter oben steckt ein Fehler, und diese Ziffer baut darauf auf: Du hast mit ${kidCur} weitergerechnet, und ${divisor} passt ${typedQ}-mal hinein. Verbessere zuerst die Zeilen darüber und rechne diese Stelle danach noch einmal.`);
      } else {
        anyError = true;
        if (kidCur !== null && kidCur !== st.cur && k > 0) hint(q, `In deiner Rechnung davor steht ${kidCur}. Nötig wäre ${st.cur}.`);
      }
    }
    const kidQ = typedQ ?? st.q;
    // 2. Produkt (Langform; geprüft in Stufe 1)
    let kidProd = kidQ * divisor;
    const prodGaps = prodRow ? real(prodRow.cells) : [];
    if (prodGaps.length) {
      const typed = numberOf(prodGaps);
      if (prodGaps.some(isError)) {
        if (anyError && typed !== null && typed === kidQ * divisor && typed !== st.prod) remarkAll(prodGaps, "Folgefehler: Dieses Produkt passt zu deiner Ergebnisziffer.", `Die Ergebnisziffer ${kidQ} davor stimmt nicht. Mit ihr ist ${kidQ} · ${divisor} = ${typed} richtig gerechnet. Verbessere zuerst die Ergebnisziffer und rechne dieses Produkt danach noch einmal.`);
        else anyError = true;
      }
      if (typed !== null) kidProd = typed;
    }
    // 3. Rest (geprüft in Stufe 1; sonst Notiz)
    const kidRestCalc = kidCur !== null ? kidCur - kidProd : null;
    kidRest = kidRestCalc;
    const restGapsRow = restRow ? real(restRow.cells) : [];
    if (restGapsRow.length) {
      const typed = numberOf(restGapsRow);
      if (restGapsRow.some(isError)) {
        if (anyError && typed !== null && kidRestCalc !== null && typed === kidRestCalc && typed !== st.rest) remarkAll(restGapsRow, "Folgefehler: Dieser Rest passt zu deinem Produkt.", `Das Produkt davor oder die Ergebnisziffer stimmt nicht. Mit ${kidProd} ist ${kidCur} − ${kidProd} = ${typed} richtig gerechnet. Verbessere zuerst die Zeilen darüber und rechne diesen Rest danach noch einmal.`);
        else anyError = true;
      }
      if (typed !== null) kidRest = typed;
    }
    // 4. Weiter mit der nächsten Zahl: die Notiz des Kindes (Rest mit heruntergeholter Ziffer), sonst aus Rest und Ziffer
    if (k === steps.length - 1) return;
    const nextDigit = ds[steps[k + 1].pos];
    let noted: number | null = null;
    if (restRow) {
      const at = new Map<number, number>();
      restRow.cells.forEach((cell, c) => { if (isGap(cell) && cell.free) { const d = digitAt(cell); if (d !== null) at.set(c, d); } });
      const endCol = dcol[steps[k + 1].pos];
      // Zahl, die in der Zeile bis zur heruntergeholten Ziffer (oder bis zum Rest) zusammenhängend steht
      const read = (to: number) => { let text = ""; for (let c = to; at.has(c) || (c === commaCol && c > 0); c--) if (c !== commaCol) text = String(at.get(c)) + text; return text; };
      const withDown = at.has(endCol) ? read(endCol) : "";
      const onlyRest = at.has(dcol[st.pos]) ? read(dcol[st.pos]) : "";
      if (withDown) noted = Number(withDown);
      else if (onlyRest) noted = Number(onlyRest) * 10 + nextDigit;
    }
    if (noted !== null && noted !== (kidRest ?? -1) * 10 + nextDigit) kidCur = noted;
    else kidCur = kidRest !== null && kidRest >= 0 ? kidRest * 10 + nextDigit : null;
  });
  // 5. Rest im Kopf („mit Rest“)
  if (restGaps.length) {
    const typed = numberOf(restGaps);
    const last = steps[steps.length - 1];
    if (restGaps.some(isError)) {
      if (anyError && typed !== null && kidRest !== null && typed === kidRest && typed !== last.rest) remarkAll(restGaps, "Folgefehler: Dieser Rest passt zu deiner Rechnung davor.", `Weiter oben steckt ein Fehler. Mit deiner Zahl und deinem Produkt ist der Rest ${typed} richtig gerechnet. Verbessere zuerst die Zeilen darüber und rechne den Rest danach noch einmal.`);
      else anyError = true;
    }
  }
}

// ---------------------------------------------------------------------------
// Multiplikation (follow "mul", P4): Spalte für Spalte von rechts nach links, überall dieselbe Kette wie bei der Addition:
// Jede Spalte hat eine Summe aus den Ziffern, die das Kind dort hatte (einstellig: Ziffer · Faktor; Teilprodukte addieren: die Ziffern
// seiner Teilprodukte; Gitter: die Ziffern in den Kästchen der Diagonale) plus seinem Übertrag. Passt eine falsche Ziffer zu dieser
// Rechnung des Kindes, obwohl weiter rechts schon ein Fehler war, ist sie nur noch eine Anmerkung. Notizen sind nie ein Fehler.

interface ChainCol {
  /** richtige Summe der Ziffern der Spalte (ohne Übertrag) */
  base: number;
  /** Summe der Ziffern, die das Kind dort hat (Notizen oder geprüfte Felder; fehlt etwas, gilt die richtige Ziffer) */
  kidBase: number;
  /** Ziffer der Spalte (Ergebnis des Schritts) */
  result?: NumberGap;
  /** Übertrags-Notiz, die zu dieser Spalte gehört (der Übertrag kommt aus der Spalte rechts) */
  note?: NumberGap;
  /** Stelle von rechts, für „bei den Zehnern“ */
  fromRight: number;
  /** leiser Hinweis auf eine nicht passende Notiz der Spalte (nur an der ersten falschen Ziffer) */
  extraHint?: string | null;
}

/** Folgefehler-Kette; liefert, ob ein echter Fehler vorkam */
function followChain(node: { rows?: ColumnNode["rows"] }, cols: readonly ChainCol[], indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[], startError: boolean, remark: { message: string; why: string }): boolean {
  let trueIn = 0;
  let kidIn = 0;
  let anyError = startError;
  const plural = (fromRight: number) => (node.rows?.some((row) => row.cells.includes(",")) ? "in dieser Spalte" : `bei den ${PLACE_DATIVE[fromRight] ?? "dieser Spalte"}`);
  cols.forEach((col, k) => {
    const noteValue = col.note ? digitOf(inputs[indexOf.get(col.note) ?? -1]) : null;
    if (noteValue !== null && noteValue > 0) kidIn = noteValue;
    const trueSum = col.base + trueIn;
    const kidSum = col.kidBase + kidIn;
    const index = col.result ? indexOf.get(col.result) : undefined;
    const typed = index === undefined ? null : digitOf(inputs[index]);
    const verdict = index === undefined ? undefined : verdicts[index];
    if (index !== undefined && verdict?.status === "error") {
      if (anyError && typed !== null && typed === kidSum % 10 && typed !== trueSum % 10) {
        verdicts[index] = { status: "remark", message: remark.message, why: remark.why, next: "Verbessere zuerst die Spalte weiter rechts." };
      } else {
        const first = !anyError;
        anyError = true;
        const hints: string[] = [];
        if (noteValue !== null && noteValue !== trueIn && trueIn > 0 && k > 0 && verdict.message) hints.push(`Dein Übertrag ${plural(col.fromRight)}: ${noteValue}. Nötig wäre ${trueIn}.`);
        if (first && col.extraHint) hints.push(col.extraHint);
        if (hints.length) verdicts[index] = { ...verdict, why: verdict.why ? `${verdict.why} ${hints.join(" ")}` : hints.join(" ") };
      }
    }
    trueIn = Math.floor(trueSum / 10);
    if (typed === null) kidIn = col.kidBase === col.base ? trueIn : Math.floor(kidSum / 10);
    else {
      // Übertrag, mit dem die Ziffer des Kindes aufgeht (eindeutig, weil ein Übertrag hier höchstens 9 ist). Glaubhaft ist ein vergessener
      // oder um 1 danebenliegender Übertrag; sonst war es ein Ausrutscher in der Ziffer selbst, der Übertrag bleibt der aus der Rechnung.
      const used = (((typed - col.kidBase) % 10) + 10) % 10;
      const plausible = [0, kidIn, kidIn - 1, kidIn + 1, trueIn, trueIn - 1, trueIn + 1];
      kidIn = Math.floor((col.kidBase + (plausible.includes(used) ? used : kidSum - col.kidBase)) / 10);
    }
  });
  return anyError;
}

/** Ziffer in der Zelle (null = leer); gesetzte Zahl der Zeile: null = ganze Zeile leer */
function rowDigits(cells: readonly Cell[], from: number, to: number, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[]): (number | null)[] | null {
  const out: (number | null)[] = [];
  let any = false;
  for (let c = to; c >= from; c--) {
    const cell = cells[c];
    const value = isGap(cell) && !cell.blank ? digitOf(inputs[indexOf.get(cell) ?? -1]) : null;
    if (value !== null) any = true;
    out.push(value);
  }
  return any ? out : null;
}

const dAtNum = (n: number, i: number) => Math.floor(n / 10 ** i) % 10;

/** Standardverfahren der Multiplikation */
export function checkFollowMul(node: ColumnNode, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const head = node.rows[0]?.cells ?? [];
  const dot = head.indexOf("·");
  if (dot <= 0) return;
  const aDigits = head.slice(0, dot).map((cell) => (isDigit(cell) ? Number(cell) : NaN));
  const bDigits = head.slice(dot + 1).map((cell) => (isDigit(cell) ? Number(cell) : NaN));
  if (!aDigits.length || !bDigits.length || [...aDigits, ...bDigits].some(Number.isNaN)) return;
  const la = aDigits.length;
  const lb = bDigits.length;
  const a = Number(aDigits.join(""));
  const w = head.length;
  const resultRow = node.rows[node.rows.length - 1];
  const sumCarry = node.rows.find((row) => row.note === "carry");
  const real = (cell: Cell | undefined): NumberGap | undefined => (isGap(cell) && !cell.blank && !cell.free ? cell : undefined);
  const chainOf = (base: (i: number) => number, count: number, resultAt: (i: number) => Cell | undefined, noteAt: (i: number) => Cell | undefined, kidBase?: (i: number) => number, hint?: (i: number) => string | null): ChainCol[] =>
    Array.from({ length: count }, (_, i) => {
      const own = resultAt(i);
      const note = noteAt(i);
      return { base: base(i), kidBase: kidBase ? kidBase(i) : base(i), result: isGap(own) && !own.free ? own : undefined, note: isGap(note) ? note : undefined, fromRight: i, extraHint: hint?.(i) ?? null };
    });
  const aAt = (i: number) => (i < la ? aDigits[la - 1 - i] : 0);
  if (lb === 1) {
    const b = bDigits[0];
    const carryRow = node.rows[1];
    followChain(node, chainOf((i) => aAt(i) * b, la + 1, (i) => resultRow.cells[w - 1 - i], (i) => carryRow?.cells[w - 1 - i]), indexOf, inputs, verdicts, false,
      { message: "Folgefehler: Mit deinem Übertrag stimmt diese Ziffer.", why: "Weiter rechts steckt ein Fehler, und diese Ziffer baut darauf auf. Sie ist mit dem Übertrag, den du hattest, richtig gerechnet. Verbessere zuerst die Stelle weiter rechts und rechne diese Stelle danach noch einmal." });
    return;
  }
  // mehrere Teilprodukte: erst jedes geprüfte Teilprodukt für sich (Stufe 1), dann die Summe
  const parts = node.rows.map((row, r) => ({ row, r })).filter(({ row }) => row.note === "teil");
  let partError = false;
  const kidParts: ((number | null)[] | null)[] = [];
  parts.forEach(({ row, r }, q) => {
    const digit = bDigits[q];
    const end = la + 1 + q;
    const merk = node.rows[r - 1];
    const gaps = Array.from({ length: la + 1 }, (_, i) => real(row.cells[end - i]));
    if (gaps.some((g) => g)) {
      const error = followChain(node, chainOf((i) => aAt(i) * digit, la + 1, (i) => gaps[i], (i) => merk?.cells[end - i]), indexOf, inputs, verdicts, false,
        { message: "Folgefehler: Mit deinem Übertrag stimmt diese Ziffer.", why: "Weiter rechts steckt ein Fehler, und diese Ziffer baut darauf auf. Sie ist mit dem Übertrag, den du hattest, richtig gerechnet. Verbessere zuerst die Stelle weiter rechts und rechne diese Stelle danach noch einmal." });
      partError = partError || error;
    }
    kidParts[q] = rowDigits(row.cells, end - la, end, indexOf, inputs);
  });
  // Ziffern der Teilprodukte in der Spalte i des Ergebnisses (von rechts): richtig und beim Kind
  const trueDigit = (q: number, i: number) => {
    const j = i - (lb - 1 - q);
    return j >= 0 && j <= la && bDigits[q] > 0 ? dAtNum(a * bDigits[q], j) : 0;
  };
  const kidDigit = (q: number, i: number) => {
    const row = kidParts[q];
    const j = i - (lb - 1 - q);
    if (!row) return trueDigit(q, i);
    return j >= 0 && j <= la ? row[j] ?? 0 : 0;
  };
  const digits = la + lb;
  const base = (i: number) => bDigits.reduce((sum, _, q) => sum + trueDigit(q, i), 0);
  const kidBase = (i: number) => bDigits.reduce((sum, _, q) => sum + kidDigit(q, i), 0);
  const differs = (i: number) => bDigits.findIndex((_, q) => kidDigit(q, i) !== trueDigit(q, i));
  const hint = (i: number) => { const q = differs(i); return q < 0 ? null : `In deinem ${q + 1}. Teilprodukt steht in dieser Spalte ${kidDigit(q, i)}. Nötig wäre ${trueDigit(q, i)}.`; };
  followChain(node, chainOf(base, digits, (i) => resultRow.cells[w - 1 - i], (i) => sumCarry?.cells[w - 1 - i], kidBase, hint), indexOf, inputs, verdicts, partError,
    { message: "Folgefehler: Mit deinen Teilprodukten stimmt diese Ziffer.", why: "Weiter oben oder rechts steckt ein Fehler, und diese Ziffer baut darauf auf. Sie ist mit deinen Teilprodukten und deinem Übertrag richtig gerechnet. Verbessere zuerst die Teilprodukte oder die Stelle weiter rechts und rechne diese Stelle danach noch einmal." });
}

/** Gittermethode: Randziffer der Diagonale k aus den Kästchen und dem Übertrag des Kindes */
export function checkFollowLattice(node: LatticeNode, indexOf: ReadonlyMap<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const rows = node.cells.length;
  const cols = node.cells[0]?.length ?? 0;
  const K = rows + cols;
  if (!rows || !cols || node.diag.length !== K) return;
  const ad = String(node.a).split("").map(Number);
  const bd = String(node.b).split("").map(Number);
  const base: number[] = Array(K).fill(0);
  const kid: number[] = Array(K).fill(0);
  let boxError = false;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const p = ad[j] * bd[i];
    const parts: [string | NumberGap | null, number, number][] = [[node.cells[i][j].ones, p % 10, (cols - 1 - j) + (rows - 1 - i)], [node.cells[i][j].tens, Math.floor(p / 10), (cols - 1 - j) + (rows - 1 - i) + 1]];
    for (const [cell, truth, k] of parts) {
      base[k] += truth;
      const typed = isGap(cell) ? digitOf(inputs[indexOf.get(cell) ?? -1]) : null;
      kid[k] += typed ?? truth;
      if (isGap(cell) && !cell.free && verdicts[indexOf.get(cell) ?? -1]?.status === "error") boxError = true;
    }
  }
  const diffs = (k: number) => kid[k] !== base[k];
  const cellsOf = Array.from({ length: K }, (_, k) => {
    const own = node.diag[k];
    const note = node.carries?.[k];
    return { base: base[k], kidBase: kid[k], result: isGap(own) ? own : undefined, note: isGap(note) ? note : undefined, fromRight: k, extraHint: diffs(k) ? "In den Kästchen dieser Diagonale steht bei dir etwas anderes als nötig." : null } satisfies ChainCol;
  });
  followChain({}, cellsOf, indexOf, inputs, verdicts, boxError,
    { message: "Folgefehler: Mit deinen Kästchen stimmt diese Ziffer.", why: "Weiter rechts oder in den Kästchen steckt ein Fehler, und diese Ziffer baut darauf auf. Sie ist mit deinen Kästchen und deinem Übertrag richtig gerechnet. Verbessere zuerst die Kästchen oder die Diagonale weiter rechts und rechne diese Diagonale danach noch einmal." });
}
