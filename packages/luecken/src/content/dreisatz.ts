// Dreisatz-Tabelle mit frei gewählter Kette (table.chain): Das Kind wählt den Zwischenwert selbst – über 1, über einen anderen
// Wert oder direkt mit einem Faktor (die Zeile in chain.free bleibt dann ganz leer). Fest sind nur Ausgangs- und Zielzeile.
//
// Geprüft wird die Kette statt fester Werte (überschreibt die Einzelprüfung der Felder der Tabelle):
//  · links: x(davor) (Zeichen, Zahl) → x; ein vorgegebener Zielwert muss genau getroffen werden („dreisatz.ziel“),
//    ein Zwischenwert muss zur eigenen Rechnung passen („dreisatz.rechnung“) und glatt sein („dreisatz.unglatt“);
//  · rechts: derselbe Schritt (anti: das Gegenteil mit derselben Zahl) – Zeichen („dreisatz.gegenteil“ / „dreisatz.gleich“),
//    Zahl („dreisatz.rechts-zahl“), Werte wie links; rechts andersherum gerechnet → „dreisatz.richtung“;
//  · Folgefehler: Ein Wert passt zum eigenen (falschen) Wert davor bzw. zum eigenen falschen Zeichen rechts → gelbe Anmerkung
//    („dreisatz.folge“), der Fehler liegt weiter oben. Der Weg zum Ziel wird mit den richtig gerechneten Werten geprüft.
// Folgt das Kind genau dem Musterweg, bleiben die gezielten Fehlerhinweise der Felder (mistakes) erhalten.
import type { Content, DreisatzChain, GapInput, GapVerdict, Inline, NumberGap, SelectGap } from "@app/src/content/types";

type Table = Extract<Content, { t: "table" }>;
type Op = ":" | "·";
interface Field<G> { gap: G; i: number }
interface Row { lSel?: Field<SelectGap>; lNum?: Field<NumberGap>; x?: Field<NumberGap>; y?: Field<NumberGap>; rSel?: Field<SelectGap>; rNum?: Field<NumberGap>; all: number[] }

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const smooth = (v: number) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6;
const apply = (v: number, op: Op, n: number) => (op === ":" ? v / n : v * n);
const other = (op: Op): Op => (op === ":" ? "·" : ":");
const fmt = (v: number) => { const r = Math.round(v * 1e6) / 1e6; return (r < 0 ? "−" : "") + String(Math.abs(r)).replace(".", ","); };
const verb = (op: Op) => (op === ":" ? "geteilt" : "malgenommen");

/** Fehlerarten (Kennung für Auswertung/Lehrkraft, Stichwort für „Deine Antwort“) */
const K = {
  ziel: { code: "dreisatz.ziel", tag: "Ziel verfehlt" },
  rechnung: { code: "dreisatz.rechnung", tag: "Rechenfehler" },
  unglatt: { code: "dreisatz.unglatt", tag: "Zwischenwert nicht glatt" },
  zwischenzeile: { code: "dreisatz.zwischenzeile", tag: "Zwischenzeile halb" },
  null: { code: "dreisatz.null", tag: "Rechenschritt mit 0" },
  gegenteil: { code: "dreisatz.gegenteil", tag: "Gleiche Rechenart" },
  gleich: { code: "dreisatz.gleich", tag: "Andere Rechenart" },
  richtung: { code: "dreisatz.richtung", tag: "Andere Rechenart" },
  richtungAnti: { code: "dreisatz.richtung", tag: "Gleiche Rechenart" },
  rechtsZahl: { code: "dreisatz.rechts-zahl", tag: "andere Zahl rechts" },
};

/** Lücken einer Zelle: Auswahl (Rechenzeichen) und Zahl; „gleiche Zahl“ (signSame) = keine Zahl-Lücke, rechts gilt die Zahl von links */
function cellFields(cell: readonly Inline[] | undefined, indexOf: Map<object, number>): { sel?: Field<SelectGap>; num?: Field<NumberGap> } {
  const out: { sel?: Field<SelectGap>; num?: Field<NumberGap> } = {};
  for (const part of cell ?? []) {
    if (!part || typeof part !== "object" || !("gap" in part)) continue;
    const i = indexOf.get(part);
    if (i === undefined) continue;
    if (part.gap === "select") out.sel = { gap: part, i };
    else if (part.gap === "number") out.num = { gap: part, i };
  }
  return out;
}

/** Tabelle mit chain: Kette prüfen und die Bewertungen ihrer Felder ersetzen */
export function checkDreisatz(node: Table, indexOf: Map<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[], parseNumber: (text: string) => number | null): void {
  const ch: DreisatzChain | undefined = node.chain;
  if (!ch || node.rows.length < 2) return;
  const cols = Math.max(node.head?.length ?? 0, ...node.rows.map((r) => r.length));
  const rows: Row[] = node.rows.map((cells) => {
    const l = cellFields(cells[0], indexOf), x = cellFields(cells[1], indexOf), y = cellFields(cells[2], indexOf);
    const r = cols >= 4 ? cellFields(cells[3], indexOf) : {};
    const row: Row = { lSel: l.sel, lNum: l.num, x: x.num, y: y.num, rSel: r.sel, rNum: r.num, all: [] };
    row.all = [row.lSel, row.lNum, row.x, row.y, row.rSel, row.rNum].flatMap((fd) => (fd ? [fd.i] : []));
    return row;
  });
  const base = [...verdicts];
  const ok = (i: number) => { verdicts[i] = { status: "ok" }; };
  const err = (i: number, message: string, kind: { code: string; tag: string }, next?: string) => { verdicts[i] = { status: "error", message, ...kind, ...(next ? { next } : {}) }; };
  const empty = (i: number) => { verdicts[i] = { status: "empty" }; };
  /** Zahl eines Felds: null = leer, NaN = nicht lesbar */
  const numOf = (fd: Field<NumberGap>): number | null => {
    const input = inputs[fd.i];
    if (input?.kind !== "number" || !input.text.trim()) return null;
    return parseNumber(input.text) ?? NaN;
  };
  const opOf = (fd: Field<SelectGap>): Op | null => {
    const input = inputs[fd.i];
    if (input?.kind !== "select" || input.index === null) return null;
    const label = fd.gap.options[input.index] ?? "";
    return label.includes(":") ? ":" : label.includes("·") ? "·" : null;
  };
  const isEmpty = (i: number) => {
    const input = inputs[i];
    return !input || (input.kind === "number" && !input.text.trim()) || (input.kind === "select" && input.index === null);
  };
  /** Musterweg-Feld falsch: gezielter Hinweis der Einzelprüfung, sonst der Ketten-Hinweis */
  const keepBase = (i: number) => { const b = base[i]; if (b.status === "error" && b.message) { verdicts[i] = b; return true; } return false; };
  const folge = (i: number, message: string) => { verdicts[i] = { status: "remark", message, code: "dreisatz.folge", tag: "Folgefehler", next: "Verbessere zuerst den Fehler weiter oben und rechne dann von dort aus neu." }; };

  const bail = (from: number) => { for (const row of rows.slice(from)) for (const i of row.all) if (!isEmpty(i)) verdicts[i] = base[i]; };

  // alle Felder der Tabelle zuerst neutral (Einzelprüfung mit fester Lösung gilt hier nicht)
  for (const row of rows) for (const i of row.all) if (!isEmpty(i)) ok(i); else empty(i);

  let tx = ch.x[0], ty = ch.y[0];          // richtig gerechnete Werte der eigenen Kette
  let ox = tx, oy = ty;                     // eigene Werte (für Folgefehler)
  let xWrong = false, yWrong = false;       // eigener Wert davor falsch
  let onStd = true, prev = 0;
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const optional = ch.free?.includes(r) && r < rows.length - 1;
    if (optional && row.all.length && row.all.every(isEmpty)) { for (const i of row.all) ok(i); onStd = false; continue; }
    // direkt gemeint, aber oben schon ein Rechenschritt: die Zwischenzeile bleibt dann ganz leer
    if (optional && [row.x, row.y].every((fd) => !fd || isEmpty(fd.i))) {
      for (const i of row.all) if (isEmpty(i)) ok(i); else err(i, "Rechnest du direkt, bleibt die mittlere Zeile ganz leer – auch ihr Rechenschritt. Sonst trag den Zwischenwert ein.", K.zwischenzeile);
      onStd = false;
      continue;
    }
    const std = ch.ops[r - 1];
    const sign = row.lSel ? opOf(row.lSel) : std.op;
    const nRaw = row.lNum ? numOf(row.lNum) : std.n;
    if (sign === null || nRaw === null || Number.isNaN(nRaw)) {
      // Schritt fehlt bzw. nicht lesbar: ab hier lässt sich die Kette nicht prüfen – eingetragene Felder wie mit fester Lösung
      bail(r + 1);
      for (const fd of [row.lNum, row.x, row.y, row.rNum]) if (fd && Number.isNaN(numOf(fd) ?? 0)) verdicts[fd.i] = base[fd.i];
      return;
    }
    const n = nRaw;
    if (n <= 0) {
      bail(r + 1);
      if (row.lNum) err(row.lNum.i, n === 0 ? "Mit 0 kommst du nicht weiter: Durch 0 kann man nicht teilen, mal 0 gibt immer 0." : "Rechne mit einer positiven Zahl.", K.null);
      return;
    }
    if (prev !== r - 1 || sign !== std.op || !close(n, std.n)) onStd = false;
    const opWords = `${sign} ${fmt(n)}`;
    const lFields = [row.lSel, row.lNum].filter((fd): fd is Field<SelectGap> | Field<NumberGap> => !!fd);
    // --- links
    const tX = apply(tx, sign, n);
    let stepWrong = false, rough = false;
    if (!row.x) {
      if (!close(tX, ch.x[r])) {
        stepWrong = true;
        const msg = `Mit ${opWords} kommst du links von ${fmt(tx)} nicht auf ${fmt(ch.x[r])}.`;
        for (const fd of lFields) if (!(onStd && keepBase(fd.i))) err(fd.i, msg, K.ziel, `Mit welchem Rechenschritt kommst du von ${fmt(tx)} genau auf ${fmt(ch.x[r])}?`);
      }
    } else if (!smooth(tX)) {
      stepWrong = true;
      rough = true;
      for (const fd of lFields) err(fd.i, `Mit ${opWords} entsteht links keine glatte Zahl. Wähle einen anderen Rechenschritt – oder rechne direkt.`, K.unglatt);
      if (!isEmpty(row.x.i)) err(row.x.i, "Passe zuerst den Rechenschritt an.", K.unglatt);
    } else {
      const own = numOf(row.x);
      if (own === null) { /* leer bleibt leer */ }
      else if (Number.isNaN(own)) verdicts[row.x.i] = base[row.x.i];
      else if (close(own, tX)) { /* richtig */ }
      else if (xWrong && close(own, apply(ox, sign, n))) folge(row.x.i, "Mit deinem Wert darüber hast du richtig weitergerechnet – aber der Wert darüber stimmt noch nicht.");
      else if (!(onStd && keepBase(row.x.i))) err(row.x.i, `Rechne links noch einmal nach: ${fmt(ox)} ${opWords} = …`, K.rechnung);
      const ownX = own === null || Number.isNaN(own) ? tX : own;
      xWrong = !close(ownX, tX);
      ox = ownX;
    }
    if (!row.x) { ox = ch.x[r]; xWrong = false; }
    // --- rechts: Schritt
    const want: Op = ch.anti ? other(sign) : sign;
    const rSign = row.rSel ? opOf(row.rSel) : want;
    const rN = row.rNum ? numOf(row.rNum) : n;
    let rightWrong = false;
    if (row.rSel && rSign !== null && rSign !== want) {
      rightWrong = true;
      if (!(onStd && keepBase(row.rSel.i))) {
        err(row.rSel.i, ch.anti
          ? `Antiproportional: Links wird ${verb(sign)}, rechts deshalb ${verb(want)} – das Gegenteil.`
          : `Proportional: Rechts rechnest du dasselbe wie links – links wird ${verb(sign)}.`, ch.anti ? K.gegenteil : K.gleich);
      }
    }
    if (row.rNum && rN !== null && !Number.isNaN(rN) && !close(rN, n)) {
      rightWrong = true;
      if (!(onStd && keepBase(row.rNum.i))) err(row.rNum.i, "Rechts rechnest du mit derselben Zahl wie links.", K.rechtsZahl);
    }
    // --- rechts: Wert
    const tY = apply(ty, want, n);
    if (!row.y) {
      if (!close(tY, ch.y[r]) && !stepWrong) for (const fd of lFields) err(fd.i, `Mit ${opWords} kommst du rechts nicht auf ${fmt(ch.y[r])}.`, K.ziel);
      oy = ch.y[r]; yWrong = false;
    } else if (rough || (!smooth(tY) && !stepWrong)) {
      if (!rough) for (const fd of lFields) err(fd.i, `Mit ${opWords} entsteht rechts keine glatte Zahl. Wähle einen anderen Rechenschritt – oder rechne direkt.`, K.unglatt);
      if (!isEmpty(row.y.i)) err(row.y.i, "Passe zuerst den Rechenschritt an.", K.unglatt);
      oy = tY;
    } else {
      const own = numOf(row.y);
      const last = r === rows.length - 1;
      const right = last ? row.y.gap.answer : tY;
      const ownStep = (v: number) => apply(v, rSign ?? want, rN !== null && !Number.isNaN(rN) ? rN : n);
      if (own === null) { /* leer */ }
      else if (Number.isNaN(own)) verdicts[row.y.i] = base[row.y.i];
      else if (close(own, right)) { /* richtig */ }
      else if (close(own, tY) && (stepWrong || xWrong)) folge(row.y.i, "Du hast rechts richtig gerechnet – aber der Rechenschritt links führt noch nicht zum Ziel.");
      else if ((yWrong && close(own, ownStep(oy))) || (rightWrong && close(own, ownStep(oy)))) folge(row.y.i, yWrong ? "Mit deinem Wert darüber hast du richtig weitergerechnet – aber der Wert darüber stimmt noch nicht." : "Das passt zu deinem Rechenschritt rechts – aber der Rechenschritt rechts stimmt noch nicht.");
      else if (onStd && keepBase(row.y.i)) { /* gezielter Hinweis */ }
      else if (close(own, apply(oy, other(want), n))) {
        err(row.y.i, ch.anti
          ? `Antiproportional: Links wird ${verb(sign)}, rechts deshalb ${verb(want)} – nicht dasselbe wie links.`
          : `Rechts rechnest du dasselbe wie links: ${opWords}.`, ch.anti ? K.richtungAnti : K.richtung);
      } else err(row.y.i, `Rechne rechts noch einmal nach: ${fmt(oy)} ${want} ${fmt(n)} = …`, K.rechnung);
      const ownY = own === null || Number.isNaN(own) ? tY : own;
      yWrong = !close(ownY, tY);
      oy = ownY;
    }
    tx = row.x ? tX : ch.x[r];
    ty = row.y ? tY : ch.y[r];
    prev = r;
  }
}
