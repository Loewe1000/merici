// Kapitel 1.7 Größen in Kommaschreibweise.
// Werte intern ganzzahlig in mm, mg, ct. Zeit kommt hier nie vor (Zeit nie mit Komma).

import type { BlockDef, Content, Level, Mistake, NumberGap, Rng, Step, WorkedLine } from "../types";
import {
  NAMES, U, canWrite, choice, factor, fmt, mixed, num, pick, q, randInt, sample, shuffle, sortNode, text, whole, type Qty, type Unit,
} from "./util-k1b";
import { W, WC, firstNumber, mk, numW, showIf, tafelShow, withChoiceMistakes, withSortMistakes, type Detail } from "./erkl-k1b";

// ---------------------------------------------------------------------------
// Einheitentafel

interface Col { label: string; f: number }

/** Spalten je Größenart, groß → klein; H und Z gehören zur Einheit rechts daneben. */
const TAFEL: Partial<Record<Qty, Col[]>> = {
  laenge: [
    { label: "H", f: 100_000_000 }, { label: "Z", f: 10_000_000 }, { label: "km", f: 1_000_000 }, { label: "H", f: 100_000 }, { label: "Z", f: 10_000 }, { label: "m", f: 1000 },
    { label: "dm", f: 100 }, { label: "cm", f: 10 }, { label: "mm", f: 1 },
  ],
  masse: [
    { label: "H", f: 100_000_000_000 }, { label: "Z", f: 10_000_000_000 }, { label: "t", f: 1_000_000_000 }, { label: "H", f: 100_000_000 }, { label: "Z", f: 10_000_000 },
    { label: "kg", f: 1_000_000 }, { label: "H", f: 100_000 }, { label: "Z", f: 10_000 }, { label: "g", f: 1000 },
    { label: "H", f: 100 }, { label: "Z", f: 10 }, { label: "mg", f: 1 },
  ],
  geld: [{ label: "H", f: 10_000 }, { label: "Z", f: 1000 }, { label: "€", f: 100 }, { label: "Z", f: 10 }, { label: "ct", f: 1 }],
};

const digitGap = (answer: number): NumberGap => ({ gap: "number", answer, width: 1 });

/** Einheitentafel für v (kleinste Einheit), Komma hinter der Spalte von src, ausgefüllt bis zur Spalte von tgt. */
/** Spaltenfenster einer Tafel, das alle Werte umfasst (davor und dahinter je eine leere Spalte) */
function tafelWindow(values: number[], src: Unit, tgt: Unit): { from: number; to: number } {
  const cols = TAFEL[src.qty]!;
  const srcIdx = cols.findIndex((col) => col.f === src.f);
  const tgtIdx = cols.findIndex((col) => col.f === tgt.f);
  let start = srcIdx;
  let end = tgtIdx;
  for (const v of values) {
    const lead = cols.findIndex((col) => v >= col.f);
    let last = cols.length - 1;
    while (last > 0 && Math.floor(v / cols[last].f) % 10 === 0) last--;
    start = Math.min(start, lead);
    end = Math.max(end, last);
  }
  return { from: Math.max(0, start - 1), to: Math.min(cols.length - 1, end + 1) };
}

function tafel(v: number, src: Unit, tgt: Unit, opts: { gaps: boolean; window?: { from: number; to: number } } = { gaps: true }): Content {
  const cols = TAFEL[src.qty]!;
  const srcIdx = cols.findIndex((col) => col.f === src.f);
  const tgtIdx = cols.findIndex((col) => col.f === tgt.f);
  const digit = (i: number) => Math.floor(v / cols[i].f) % 10;
  const lead = cols.findIndex((col) => v >= col.f);
  let last = cols.length - 1;
  while (last > 0 && digit(last) === 0) last--;
  const start = Math.min(lead, srcIdx);
  const end = Math.max(tgtIdx, last);
  const from = opts.window ? opts.window.from : Math.max(0, start - 1);
  const to = opts.window ? opts.window.to : Math.min(cols.length - 1, end + 1);
  const row: (string | NumberGap | null)[] = [];
  for (let i = from; i <= to; i++) {
    if (i < start || i > end) row.push(null);
    else row.push(opts.gaps ? digitGap(digit(i)) : String(digit(i)));
  }
  return { t: "placevalue", columns: cols.slice(from, to + 1).map((col) => col.label), rows: [row], commaAfter: srcIdx - from };
}

const blankGap = (): NumberGap => ({ gap: "number", answer: 0, width: 1, blank: true });

/**
 * Einheitentafel zum Eintragen: breiter als die Größe. Spalten ohne Ziffer (vorn und hinten) sind Leerfelder,
 * die frei bleiben müssen; Nullen als Platzhalter (0,05 t, 3,05 m, Auffüllen bis tgt) sind echte Ziffern-Lücken.
 */
function tafelToFill(rng: Rng, v: number, src: Unit, tgt: Unit): Content {
  const cols = TAFEL[src.qty]!;
  const srcIdx = cols.findIndex((col) => col.f === src.f);
  const tgtIdx = cols.findIndex((col) => col.f === tgt.f);
  const digit = (i: number) => Math.floor(v / cols[i].f) % 10;
  const lead = cols.findIndex((col) => v >= col.f);
  const start = Math.min(lead, srcIdx);
  const end = tgtIdx;
  // 2–4 Leerspalten, zufällig auf vorn und hinten verteilt (so weit die Tafel reicht)
  const roomLeft = start;
  const roomRight = cols.length - 1 - end;
  const extra = Math.min(randInt(rng, 2, 4), roomLeft + roomRight);
  let left = Math.min(roomLeft, randInt(rng, 0, extra));
  let right = Math.min(roomRight, extra - left);
  left = Math.min(roomLeft, extra - right);
  const from = start - left;
  const to = end + right;
  const message = `Die Ziffer direkt vor dem Komma gehört in die Spalte der Einheit (${src.sym}). Die anderen Ziffern folgen der Reihe nach.`;
  // letzte Ziffer ≠ 0: dahinter (bis tgt) stehen die Nullen zum Auffüllen
  let lastDigit = end;
  while (lastDigit > start && digit(lastDigit) === 0) lastDigit--;
  // ohne die Nullen am Ende abgelesen (6,5 km → „65 m“) – so wie in den Rückmeldungen der Kinder
  const short = `${fmt(Math.floor(v / cols[lastDigit].f))} ${tgt.sym}`;
  const fillRule = `Beim Umrechnen trägst du bis zur Spalte der neuen Einheit (${tgt.sym}) ein. Leere Spalten bis dahin bekommen eine 0, rechts davon bleibt alles leer.`;
  // Null bis zur Zielspalte vergessen (Rückmeldung 25.10.: „Nullen sollen sonst nicht geschrieben werden“)
  const zeroMissing = (i: number): NumberGap["ifEmpty"] => {
    if (i === srcIdx) return {
      message: `Vor dem Komma steht eine 0 – sie kommt in die Spalte ${src.sym}.`,
      why: `In der Spalte ${src.sym} steht die Ziffer direkt vor dem Komma. Bei ${q(v, src)} ist das die 0.`,
      rule: fillRule, tag: "0 vor dem Komma fehlt", code: "einheitentafel.null-vor-komma", row: 0,
      next: `Trage unter ${src.sym} eine 0 ein und mach dann rechts weiter.`, short: `Unter ${src.sym} gehört die 0 vor dem Komma.`,
    };
    if (i < lastDigit) return {
      message: "Zwischen zwei Ziffern bleibt keine Spalte leer – hier gehört eine 0 hin.",
      why: "Die 0 zeigt: In dieser Spalte steht nichts. Ohne sie rutschen die Ziffern dahinter eine Spalte nach links.",
      rule: fillRule, tag: "0 dazwischen fehlt", code: "einheitentafel.null-dazwischen", row: 1,
      next: "Trage in jede leere Spalte zwischen zwei Ziffern eine 0 ein.", short: "Zwischen zwei Ziffern fehlt eine 0.",
    };
    return {
      message: `Bis zur Spalte ${tgt.sym} steht in jeder Spalte eine Ziffer – hier fehlt eine 0.`,
      why: `Vorne schreibt man keine Nullen, aber bis zur Spalte ${tgt.sym} schon: Erst dann steht die letzte Ziffer unter ${tgt.sym}. Ohne die Nullen würdest du nur ${short} ablesen.`,
      rule: fillRule, tag: "Nullen fehlen", code: "einheitentafel.auffuellen", row: 2,
      next: `Trage in jede leere Spalte bis einschließlich ${tgt.sym} eine 0 ein.`, short: `Bis zur Spalte ${tgt.sym} fehlt eine 0.`,
      groupMessage: `Bis zur Spalte ${tgt.sym} fehlen Nullen.`,
    };
  };
  // Ziffer rechts von der Zielspalte (Rückmeldung 25.10.: eine 0 zu viel unter mm bei „bis zur Spalte cm“)
  const tooFar = (label: string): NumberGap["blankMistake"] => ({
    open: true,
    message: `Rechts von der Spalte ${tgt.sym} bleibt alles leer.`,
    why: `Du sollst bis zur Spalte ${tgt.sym} eintragen – dort steht die letzte Ziffer. Mit einer Ziffer unter ${label} hätte die Zahl zu viele Stellen und wäre viel zu groß.`,
    rule: fillRule, tag: "zu weit aufgefüllt", code: "einheitentafel.zu-weit", row: 2,
    next: `Lösche alles rechts von ${tgt.sym}.`, short: `Rechts von ${tgt.sym} bleibt alles leer.`,
    groupMessage: `Rechts von der Spalte ${tgt.sym} bleibt alles leer.`,
  });
  const row: NumberGap[] = [];
  for (let i = from; i <= to; i++) {
    if (i < start) {
      row.push(blankGap());
      continue;
    }
    if (i > end) {
      row.push({ ...blankGap(), blankMistake: tooFar(cols[i].label) });
      continue;
    }
    // Lösungsweg-Zeile 0 („Vor dem Komma“): dort beginnt das Eintragen
    const shifted = [i - 1, i + 1].filter((j) => j >= start && j <= end).map((j) => ({
      value: digit(j), message,
      why: "Deine Ziffern sind um eine Spalte verrutscht. Jede Ziffer bekommt genau eine Spalte – und die Ziffer vor dem Komma bestimmt, wo alles anfängt.",
      tag: "verrutscht", rule: "Die Ziffer direkt vor dem Komma steht in der Spalte der Einheit.",
      next: `Setz zuerst die Ziffer direkt vor dem Komma unter ${src.sym}, dann die Ziffern hinter dem Komma der Reihe nach rechts daneben.`,
      row: 0, short: `Diese Ziffer gehört eine Spalte weiter ${j < i ? "links" : "rechts"} hin.`,
    }));
    row.push({ ...num(digit(i), { width: 1, mistakes: shifted }), ...(digit(i) === 0 ? { ifEmpty: zeroMissing(i) } : {}) });
  }
  return { t: "placevalue", columns: cols.slice(from, to + 1).map((col) => col.label), rows: [row], commaAfter: srcIdx - from };
}

/** Fehlerbild: Ziffern von w stehen rechtsbündig bis zur Spalte tgt, die Spalte src bleibt leer. */
function wrongTafel(w: number, src: Unit, tgt: Unit, window?: { from: number; to: number }): Content {
  const cols = TAFEL[src.qty]!;
  const srcIdx = cols.findIndex((col) => col.f === src.f);
  const tgtIdx = cols.findIndex((col) => col.f === tgt.f);
  const lead = cols.findIndex((col) => w >= col.f);
  const from = window ? window.from : Math.max(0, srcIdx - 1);
  const to = window ? window.to : Math.min(cols.length - 1, tgtIdx + 1);
  const row: (string | null)[] = [];
  for (let i = from; i <= to; i++) row.push(i >= lead && i <= tgtIdx ? String(Math.floor(w / cols[i].f) % 10) : null);
  return { t: "placevalue", columns: cols.slice(from, to + 1).map((col) => col.label), rows: [row], commaAfter: srcIdx - from };
}

/** Ziffern hinter dem Komma, wie sie dastehen („05“ bei 2,05 m) */
function fracDigits(v: number, unit: Unit): string {
  const label = q(v, unit).split(" ")[0];
  return label.includes(",") ? label.split(",")[1] : "";
}

/** 2,05 kg → 25 (Ziffern ohne Nullen aneinandergehängt) */
function glued(v: number, big: Unit): number {
  const label = q(v, big).split(" ")[0].replace(/\s/g, "");
  return Number(label.replace(",", "").replace(/^0+/, "")) || 0;
}

/** 3,04 m → 34 (Nullen hinter dem Komma vergessen) */
function dropZeros(v: number, big: Unit): number {
  const a = Math.floor(v / big.f);
  return Number(`${a}${fracDigits(v, big).replace(/0/g, "")}`);
}

const places = (big: Unit, small: Unit) => String(factor(big, small)).length - 1;

const stellen = (k: number) => (k === 1 ? "eine Stelle" : `${k} Stellen`);
const stehen = (k: number) => (k === 1 ? "steht" : "stehen");
const stellenDat = (k: number) => (k === 1 ? "einer Stelle" : `${k} Stellen`);
/** Dativ Plural: „den Metern“, „den Zentimetern“, „den Gramm“ */
const dativ = (name: string) => (name.endsWith("er") ? name + "n" : name);

/** „Die 3 vor dem Komma gehört in die Spalte m“ – bei mehrstelligen Zahlen nur die Einerziffer */
function wholePart(a: number, sym: string): string {
  if (a < 10) return `Die ${a} vor dem Komma gehört in die Spalte ${sym}`;
  const s = String(a);
  return `Die Einerziffer ${s.slice(-1)} direkt vor dem Komma gehört in die Spalte ${sym}, ${s.length === 2 ? `die ${s[0]} davor` : `die Ziffern ${s.slice(0, -1).split("").join(", ")} davor`} links daneben`;
}

/** „die Ziffer 5“ bzw. „die Ziffern 0, 5“ */
const digitsPhrase = (digits: string) => (digits.length === 1 ? `die Ziffer ${digits}` : `die Ziffern ${digits.split("").join(", ")}`);

/** leere Einheitentafel von big bis small mit Komma hinter big: zeigt, wie viele Stellen hinter dem Komma nötig sind (ohne Lösung) */
function frameShow(big: Unit, small: Unit): Detail {
  const cols = TAFEL[big.qty];
  if (!cols) return {};
  const a = cols.findIndex((col) => col.f === big.f);
  const b = cols.findIndex((col) => col.f === small.f);
  if (a < 0 || b <= a) return {};
  const part = cols.slice(a, b + 1);
  return { nextShow: [{ t: "placevalue", columns: part.map((col) => col.label), rows: [part.map(() => null)], commaAfter: 0 }] };
}

/** mehrere Größen untereinander in einer Einheitentafel, Komma hinter big, bis small mit Nullen aufgefüllt (ohne Lücken) */
function tafelRows(vs: number[], big: Unit, small: Unit): Content {
  const cols = TAFEL[big.qty]!;
  const bigIdx = cols.findIndex((col) => col.f === big.f);
  const end = cols.findIndex((col) => col.f === small.f);
  const leadOf = (v: number) => Math.min(bigIdx, Math.max(0, cols.findIndex((col) => v >= col.f)));
  const start = Math.min(...vs.map(leadOf));
  const rows = vs.map((v) => cols.slice(start, end + 1).map((col, i) => (start + i < leadOf(v) ? null : String(Math.floor(v / col.f) % 10))));
  return { t: "placevalue", columns: cols.slice(start, end + 1).map((col) => col.label), rows, commaAfter: bigIdx - start };
}

/** „1 m = 100 cm“ */
const unitLine = (big: Unit, small: Unit) => `${q(big.f, big)} = ${q(big.f, small)}`;

/** 6,1 m bis cm aufgefüllt: „6,10“ (Maßzahl ohne Einheit) */
const padded = (v: number, big: Unit, small: Unit) => `${fmt(Math.floor(v / big.f))},${fracDigits(v, big).padEnd(places(big, small), "0")}`;

/** Zeilen im Lösungsweg „mit Komma → ohne Komma“: Tafel (Ziffern an ihren Platz), Stellen zählen, auffüllen, ablesen */
type ReadRows = { place: number; count: number; fill: number; read: number };

/** typische Fehler beim Umrechnen „mit Komma → ohne Komma“ (v in kleinster Einheit, Lösung v / small.f); die typischsten zuerst */
function withoutCommaMistakes(v: number, big: Unit, small: Unit, rows: ReadRows): Mistake[] {
  const k = places(big, small);
  const shown = q(v, big);
  const a = Math.floor(v / big.f);
  const digits = fracDigits(v, big);
  const answer = v / small.f;
  const rule = `Bis zur Spalte ${small.sym} ${stehen(k)} hinter dem Komma genau ${stellen(k)} (${unitLine(big, small)}).`;
  const frame = frameShow(big, small);
  const countNext = `Zähle in der Einheitentafel die Spalten hinter dem Komma bis ${small.sym}: So weit füllst du auf.`;
  const fillShort = `Bis ${small.sym} sind es genau ${stellen(k)} hinter dem Komma: ${padded(v, big, small)} ${big.sym}.`;
  const out: Mistake[] = [
    mk(glued(v, big), `Du hast nur das Komma weggelassen – fülle bis zur Spalte ${small.sym} mit Nullen auf.`,
      "Einfach das Komma zu streichen reicht nicht. Fehlende Stellen hinter dem Komma füllst du mit Nullen auf.",
      { tag: "nicht aufgefüllt", rule, next: `Fülle hinter dem Komma bis zur Spalte ${small.sym} mit Nullen auf und lies erst dann ohne Komma ab.`, ...frame,
        row: rows.fill, short: `Erst auffüllen: ${shown} = ${padded(v, big, small)} ${big.sym}.` }),
  ];
  if (digits && a > 0) out.push(mk(a * factor(big, small) + Number(digits), `Die Ziffern hinter dem Komma sind keine einzelnen ${small.name}.`,
    `Du hast ${shown} wie ${fmt(a)} ${big.sym} ${Number(digits)} ${small.sym} gelesen. Die erste Ziffer hinter dem Komma steht aber in der Einheitentafel direkt rechts neben ${big.sym}.`,
    { tag: `Ziffern als ${small.sym}`, rule: `Die erste Ziffer hinter dem Komma steht für ${q(big.f / 10, small)}.`,
      next: `Trage ${shown} in die Einheitentafel ein: jede Ziffer hinter dem Komma in ihre eigene Spalte.`, ...frame,
      row: rows.place, short: `${shown} = ${padded(v, big, small)} ${big.sym} – nicht ${fmt(a)} ${big.sym} ${Number(digits)} ${small.sym}.` }));
  if (digits.includes("0")) out.push(mk(dropZeros(v, big), "Die Nullen hinter dem Komma gehören dazu.",
    "Lässt du die Nullen hinter dem Komma weg, rutschen die anderen Ziffern in die falschen Spalten.",
    { tag: "Nullen weggelassen", rule: "Jede Null hinter dem Komma hält eine Spalte frei.",
      next: "Trage die Zahl Ziffer für Ziffer in die Einheitentafel ein – auch jede Null.", ...frame,
      row: rows.place, short: `Die ${digits.replace(/[^0]/g, "").length === 1 ? "0 hinter dem Komma fehlt" : "Nullen hinter dem Komma fehlen"}.` }));
  if (digits && a > 0) out.push(mk(a * factor(big, small), "Die Stellen hinter dem Komma fehlen.",
    `${shown} ist mehr als ${fmt(a)} ${big.sym}: Die Ziffern hinter dem Komma gehören auch dazu.`,
    { tag: "Rest vergessen", next: `Lies alle Ziffern bis zur Spalte ${small.sym} ab – auch die hinter dem Komma.`,
      row: rows.read, short: `Das sind nur die ${fmt(a)} ${big.sym} – die Stellen hinter dem Komma fehlen.` }));
  out.push(mk(answer * 10, "Da ist eine Null zu viel.", "Du hast eine Stelle zu viel aufgefüllt.",
    { tag: "Null zu viel", rule, next: countNext, ...frame, row: rows.fill, short: fillShort }));
  if (Number.isInteger(answer / 10)) out.push(mk(answer / 10, "Da fehlt eine Null.", "Du hast eine Stelle zu wenig aufgefüllt.",
    { tag: "Null fehlt", rule, next: countNext, ...frame, row: rows.fill, short: fillShort }));
  if (a > 0) out.push(mk(a, "Du hast nur die Zahl vor dem Komma abgeschrieben.",
    `Gefragt ist die ganze Angabe in ${dativ(small.name)}. Dazu gehören auch die Ziffern hinter dem Komma.`,
    { tag: "nur vor dem Komma", next: `Rechne die ${big.sym} vor dem Komma um – die Ziffern hinter dem Komma kommen dazu.`,
      row: rows.read, short: "Das ist nur die Zahl vor dem Komma." }));
  // seltener, aber möglich
  if (!Number.isInteger(answer / 10) && answer >= 10) out.push(mk(Math.floor(answer / 10), "Du hast eine Spalte zu früh aufgehört.",
    "Dabei ist die letzte Ziffer verloren gegangen.",
    { tag: "zu früh aufgehört", rule, next: countNext, ...frame, row: rows.fill, short: `Die letzte Ziffer gehört in die Spalte ${small.sym}.` }));
  out.push(mk(answer * 100, "Da sind zwei Nullen zu viel.", "Du hast zu weit aufgefüllt.",
    { tag: "zwei Nullen zu viel", rule, next: countNext, ...frame, row: rows.fill, short: fillShort }));
  if (k === 3) out.push(mk(answer * 1000, "Du bist eine Einheit zu weit gegangen.", "Das wäre schon die nächste, noch kleinere Einheit.",
    { tag: "Einheit zu weit", rule, next: countNext, ...frame, row: rows.count, short: `Von ${big.sym} bis ${small.sym} sind es nur ${stellen(k)}.` }));
  return out;
}

/** Zeilen im Lösungsweg „ohne Komma → mit Komma“: ganze Einheiten, Komma setzen, Nullen ergänzen, Ergebnis */
type CommaRows = { whole: number; comma: number; zeros: number; result: number };

/** typische Fehler beim Umrechnen „ohne Komma → mit Komma“ (Lösung v / big.f) */
function withCommaMistakes(v: number, big: Unit, small: Unit, rows: CommaRows): Mistake[] {
  const a = Math.floor(v / big.f);
  const rest = (v % big.f) / small.f;
  const k = places(big, small);
  const answer = v / big.f;
  const restPad = String(rest).padStart(k, "0");
  const rule = `${unitLine(big, small)}: Das Komma rückt ${stellen(k)} nach links, und hinter dem Komma ${stehen(k)} ${stellen(k)} bis zur Spalte ${small.sym}.`;
  const frame = frameShow(big, small);
  const countNext = `Zähle in der Einheitentafel die Spalten rechts von ${big.sym} bis einschließlich ${small.sym}: So viele Stellen stehen hinter dem Komma.`;
  const out: Mistake[] = [];
  if (rest > 0) out.push(mk(Number(`${a}.${rest}`), "Achtung, Nullen hinter dem Komma!",
    `Du hast die ${fmt(rest)} ${small.sym} direkt hinter das Komma geschrieben. Sie haben aber weniger Ziffern, als Spalten bis ${small.sym} da sind.`,
    { tag: "Nullen fehlen", rule, next: `Trage die Zahl in die Einheitentafel ein: Die letzte Ziffer kommt unter ${small.sym}, leere Spalten hinter dem Komma bekommen eine 0.`, ...frame,
      row: rows.zeros, short: `${fmt(rest)} ${small.sym} = 0,${restPad} ${big.sym} – die Nullen hinter dem Komma fehlen.` }));
  out.push(mk(v / small.f, `Du hast noch nicht umgerechnet. Setze das Komma hinter die Spalte ${big.sym}.`,
    `Das ist noch die Zahl in ${dativ(small.name)}. In ${dativ(big.name)} wird die Zahl kleiner – dafür setzt du ein Komma.`,
    { tag: "nicht umgerechnet", rule, next: `Trage die Zahl in die Einheitentafel ein und setze das Komma direkt hinter die Spalte ${big.sym}.`, ...frame,
      row: rows.comma, short: `Das ist noch die Zahl in ${small.sym}.` }));
  out.push(mk(answer * 10, "Das Komma steht eine Stelle zu weit rechts.",
    "Das Komma rückt so viele Stellen, wie die Umrechnungszahl Nullen hat.",
    { tag: "Komma zu weit rechts", rule, next: countNext, ...frame, row: rows.comma, short: "Das Komma steht eine Stelle zu weit rechts – das ist 10-mal so viel." }));
  out.push(mk(answer / 10, "Das Komma steht eine Stelle zu weit links.",
    "Das Komma rückt so viele Stellen, wie die Umrechnungszahl Nullen hat – nicht mehr.",
    { tag: "Komma zu weit links", rule, next: countNext, ...frame, row: rows.comma, short: "Das Komma steht eine Stelle zu weit links – das ist 10-mal zu wenig." }));
  if (rest > 0 && a > 0) out.push(mk(a, "Die Stellen hinter dem Komma fehlen.",
    `Du hast nur die ganzen ${big.name} aufgeschrieben. Die ${fmt(rest)} ${small.sym} fehlen.`,
    { tag: `${small.sym} fehlen`, next: `Schreibe die ${fmt(rest)} ${small.sym} mit ${stellenDat(k)} hinter das Komma.`, ...frame,
      row: rows.result, short: `Die ${fmt(rest)} ${small.sym} fehlen hinter dem Komma.` }));
  if (rest > 0 && a > 0) out.push(mk(answer - a, `Die ganzen ${big.name} fehlen vor dem Komma.`,
    `Du hast nur die ${small.name} hinter das Komma geschrieben. Vor das Komma gehören die ganzen ${big.name}.`,
    { tag: "Ganze fehlen", next: `Überlege, wie viele ganze ${big.name} in der Zahl stecken, und schreibe sie vor das Komma.`,
      row: rows.whole, short: `Vor das Komma gehören die ${fmt(a)} ganzen ${big.sym}.` }));
  out.push(mk(answer / 100, "Das Komma steht zwei Stellen zu weit links.", "Hinter dem Komma stehen bei dir zu viele Stellen.",
    { tag: "Komma zu weit links", rule, next: countNext, ...frame, row: rows.comma, short: "Das Komma steht zwei Stellen zu weit links." }));
  return out;
}

/** Zeilen für ReadRows in readWay */
const READ_ROWS: ReadRows = { place: 0, count: 1, fill: 2, read: 3 };

/** Lösungsweg: Kommazahl in der Einheitentafel ohne Komma ablesen (Zeilen wie READ_ROWS) */
function readWay(v: number, big: Unit, small: Unit): WorkedLine[] {
  const shown = q(v, big);
  const a = Math.floor(v / big.f);
  const digits = fracDigits(v, big);
  const k = places(big, small);
  const pad = digits.padEnd(k, "0");
  return [
    W("Einheitentafel", `${wholePart(a, big.sym)}. Die Ziffern hinter dem Komma folgen der Reihe nach rechts daneben.`, ...showIf(tafelShow(v, big, big))),
    WC("Stellen zählen", `Von ${big.sym} bis ${small.sym} sind es ${stellen(k)} hinter dem Komma.`, [unitLine(big, small)]),
    pad !== digits
      ? WC("Mit Nullen auffüllen", `Leere Stellen bis zur Spalte ${small.sym} füllst du mit 0 auf.`, [`${shown} = ${padded(v, big, small)} ${big.sym}`], tafel(v, big, small, { gaps: false }))
      : W("Mit Nullen auffüllen", `Die letzte Ziffer steht schon in der Spalte ${small.sym} – es fehlt keine 0.`),
    WC("Ohne Komma ablesen", `Lies alle Ziffern bis zur Spalte ${small.sym} ohne Komma ab.${a === 0 ? " Nullen am Anfang fallen weg." : ""}`,
      [`${padded(v, big, small)} ${big.sym} = **${q(v, small)}**`]),
  ];
}

// ---------------------------------------------------------------------------
// Zahlen „mit Komma“ erzeugen (v in kleinster Einheit)

/** a,xyz in big mit genau `decimals` Stellen (die letzte ≠ 0) */
function commaValue(rng: Rng, big: Unit, a: number, decimals: number): number {
  const unit = big.f / 10 ** decimals;
  const frac = randInt(rng, 1, 10 ** decimals - 1);
  const fixed = frac % 10 === 0 ? frac + randInt(rng, 1, 9) : frac;
  return a * big.f + Math.min(fixed, 10 ** decimals - 1) * unit;
}

/** a,0…0d – eine Ziffer mit Nullen davor (Nullenfalle) */
function zeroValue(rng: Rng, big: Unit, small: Unit, a: number): number {
  const k = places(big, small);
  const d = randInt(rng, 1, 9);
  const pos = randInt(rng, 1, k); // Stelle der Ziffer hinter dem Komma
  const unit = big.f / 10 ** pos;
  return a * big.f + d * unit;
}

// ---------------------------------------------------------------------------
// komma-einheitentafel

const kommaEinheitentafel: BlockDef = {
  id: "komma-einheitentafel",
  levels: [1, 2, 3],
  generate(level, rng) {
    let v: number;
    let src: Unit;
    let tgt: Unit;
    if (level === 1) {
      [src, tgt] = pick(rng, [[U.m, U.cm], [U.m, U.dm], [U.m, U.mm], [U.km, U.m], [U.cm, U.mm]] as [Unit, Unit][]);
      v = commaValue(rng, src, randInt(rng, 1, src === U.km ? 9 : 19), 1);
    } else if (level === 2) {
      [src, tgt] = pick(rng, [[U.kg, U.g], [U.t, U.kg], [U.g, U.mg], [U.kg, U.g]] as [Unit, Unit][]);
      v = commaValue(rng, src, randInt(rng, 1, 9), pick(rng, [3, 3, 2]));
    } else {
      [src, tgt] = pick(rng, [[U.t, U.kg], [U.kg, U.g], [U.km, U.m], [U.m, U.cm], [U.m, U.mm], [U.eur, U.ct], [U.g, U.mg]] as [Unit, Unit][]);
      const k = places(src, tgt);
      v = rng() < 0.5 ? zeroValue(rng, src, tgt, 0) : commaValue(rng, src, 0, randInt(rng, 1, k));
      if (!whole(v, tgt)) v = zeroValue(rng, src, tgt, 0);
    }
    const shown = q(v, src);
    const a = Math.floor(v / src.f);
    const digits = fracDigits(v, src);
    const k = places(src, tgt);
    const pad = digits.padEnd(k, "0");
    const digitsText = digitsPhrase(digits)[0].toUpperCase() + digitsPhrase(digits).slice(1);
    const filled = tafel(v, src, tgt, { gaps: false });
    // Eintragen: 0 vor dem Komma · 1 hinter dem Komma · 2 auffüllen
    const fillLines = [
      W("Vor dem Komma", `${wholePart(a, src.sym)}.`),
      W("Hinter dem Komma", `${digitsText} hinter dem Komma ${digits.length === 1 ? "kommt in die Spalte" : "kommen der Reihe nach in die Spalten"} rechts daneben.`, ...(pad !== digits ? showIf(tafelShow(v, src, src)) : [])),
      WC("Mit Nullen auffüllen", `${pad !== digits
        ? `Bis zur Spalte ${tgt.sym} füllst du mit 0 auf – erst dann steht die letzte Ziffer unter ${tgt.sym}. Ohne die Nullen würdest du nur ${fmt(Number(`${a}${digits}`))} ${tgt.sym} ablesen.`
        : `Die letzte Ziffer steht schon unter ${tgt.sym}, es fehlt keine 0.`} Rechts von ${tgt.sym} und vor der ersten Ziffer bleibt alles leer.`,
        [unitLine(src, tgt), `→ ${stellen(k)} hinter dem Komma`], filled),
    ];
    const readLine = WC("Ohne Komma ablesen", `Lies alle Ziffern bis zur Spalte ${tgt.sym} ohne Komma ab.${a === 0 ? " Nullen am Anfang fallen weg." : ""}`,
      [`${padded(v, src, tgt)} ${src.sym} = **${q(v, tgt)}**`]);
    const readContent = (rows: ReadRows) => [text(`${shown} = `, numW(v / tgt.f, { unit: tgt.sym, mistakes: withoutCommaMistakes(v, src, tgt, rows) }))];
    const read: Step = {
      instruction: `Lies ab: Wie viel ${tgt.sym} sind das?`,
      // Ablesen allein: 0 Stellen zählen · 1 aufgefüllte Tafel · 2 ablesen
      content: readContent({ place: 1, count: 0, fill: 1, read: 2 }),
      hint: pad !== digits
        ? `Hinter dem Komma von ${shown} stehen weniger Stellen als bis ${tgt.sym}. Welche Spalten bekommen eine 0?`
        : `In ${shown} stehen die Ziffern bis ${tgt.sym} in der Tafel. Setze sie ohne Komma zu einer Zahl zusammen.`,
      explanation: `${shown} = ${q(v, tgt)}`,
      worked: [
        WC("Stellen zählen", `Von ${src.sym} bis ${tgt.sym} sind es ${stellen(k)} hinter dem Komma.`, [unitLine(src, tgt)]),
        pad !== digits
          ? WC("Aufgefüllt", `Die letzte Ziffer steht jetzt in der Spalte ${tgt.sym}.`, [`${shown} = ${padded(v, src, tgt)} ${src.sym}`], filled)
          : W("Aufgefüllt", `Die letzte Ziffer steht schon in der Spalte ${tgt.sym}.`, filled),
        readLine,
      ],
    };
    const hintFill = `Welche Ziffern stehen in ${shown} vor dem Komma? In welche Spalten gehören sie?`;
    if (level === 1) {
      return {
        steps: [
          {
            instruction: `Trage ${shown} in die Einheitentafel ein – bis zur Spalte ${tgt.sym}.`,
            content: [tafelToFill(rng, v, src, tgt)],
            hint: hintFill,
            hintRetry: `Die ${a % 10} steht in ${shown} direkt vor dem Komma. Sie gehört in die Spalte ${src.sym}.`,
            explanation: `${wholePart(a, src.sym)}. ${digitsText} hinter dem Komma ${digits.length === 1 ? "kommt in die Spalte" : "kommen der Reihe nach in die Spalten"} rechts daneben. ${pad !== digits ? `Bis zur Spalte ${tgt.sym} füllst du mit 0 auf.` : `Die letzte Ziffer steht schon in der Spalte ${tgt.sym}.`} Spalten ohne Ziffer bleiben leer.`,
            worked: fillLines,
          },
          read,
        ],
      };
    }
    return {
      steps: [{
        instruction: `Trage ${shown} in die Einheitentafel ein – bis zur Spalte ${tgt.sym}. Lies dann ab.`,
        // Eintragen und Ablesen: 0 vor · 1 hinter dem Komma · 2 auffüllen (mit Stellen) · 3 ablesen
        content: [tafelToFill(rng, v, src, tgt), ...readContent({ place: 1, count: 2, fill: 2, read: 3 })],
        hint: hintFill,
        hintRetry: `Die ${a % 10} steht in ${shown} direkt vor dem Komma. Sie gehört in die Spalte ${src.sym}.`,
        explanation: `${shown} = ${q(v, tgt)}`,
        worked: [...fillLines, readLine],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// komma-ohne-komma

const kommaOhneKomma: BlockDef = {
  id: "komma-ohne-komma",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 2) {
      // gleiche Ziffern, verschieden viele Nachkommastellen: 6,2 km / 6,02 km / 6,002 km
      const [big, small] = pick(rng, [[U.km, U.m], [U.kg, U.g], [U.t, U.kg], [U.g, U.mg], [U.m, U.mm]] as [Unit, Unit][]);
      const a = randInt(rng, 1, 20);
      const d = randInt(rng, 1, 9);
      const values = shuffle(rng, [1, 2, 3].map((pos) => a * big.f + d * (big.f / 10 ** pos)));
      const sorted = [...values].sort((x, y) => y - x);
      const rowOf = (v: number) => 2 + sorted.indexOf(v);
      return {
        steps: [{
          instruction: `Schreibe ohne Komma in ${small.sym}.`,
          // wichtigster Fehler: die Ziffer an der falschen Stelle hinter dem Komma gelesen (Ergebnis einer anderen Zeile)
          content: values.map((v) => text(`${q(v, big)} = `, numW(v / small.f, { unit: small.sym, mistakes: [
            ...values.filter((other) => other !== v).map((other) => mk(other / small.f, "Die Ziffer steht an einer anderen Stelle, als du abgelesen hast.",
              `In ${q(v, big)} steht die ${d} an der ${fracDigits(v, big).length}. Stelle hinter dem Komma.`,
              { tag: "falsche Stelle", rule: "Jede Stelle hinter dem Komma hat ihre eigene Spalte in der Einheitentafel.",
                next: `Schau in der Einheitentafel, in welcher Spalte die ${d} dann steht, und fülle bis zur Spalte ${small.sym} mit Nullen auf.`, ...frameShow(big, small),
                row: rowOf(v), short: `Die ${d} steht hier an der ${fracDigits(v, big).length}. Stelle hinter dem Komma. Ordne sie in der Einheitentafel zuerst dieser Spalte zu.` })),
            ...withoutCommaMistakes(v, big, small, { place: 1, count: 0, fill: rowOf(v), read: rowOf(v) }),
          ] }))),
          hint: `Welche Stelle hinter dem Komma hat die ${d} in ${q(values[0], big)}? Und in ${q(values[1], big)}?`,
          hintRetry: `Bei ${q(values[0], big)} steht die ${d} an der letzten Stelle hinter dem Komma. Ordne diese Stelle in der Einheitentafel zu.`,
          explanation: values.map((v) => `${q(v, big)} = ${q(v, small)}`).join("; "),
          // 0 Stellen zählen · 1 Tafel mit allen drei Angaben · 2–4 je Angabe (1., 2., 3. Stelle)
          worked: [
            WC("Stellen zählen", `Bis zur Spalte ${small.sym} sind es ${stellen(places(big, small))} hinter dem Komma.`, [unitLine(big, small)]),
            W("Einheitentafel", `Die ${d} steht jedes Mal in einer anderen Spalte – darauf kommt es an.`, tafelRows(sorted, big, small)),
            ...sorted.map((v) => WC(`${fracDigits(v, big).length}. Stelle`, `In ${q(v, big)} steht die ${d} an der ${fracDigits(v, big).length}. Stelle hinter dem Komma.`,
              [`${padded(v, big, small)} ${big.sym} = **${q(v, small)}**`])),
          ],
        }],
      };
    }
    let big: Unit;
    let small: Unit;
    let v: number;
    if (level === 1) {
      [big, small] = pick(rng, [[U.km, U.m], [U.kg, U.g], [U.t, U.kg], [U.m, U.cm], [U.cm, U.mm], [U.m, U.dm]] as [Unit, Unit][]);
      v = commaValue(rng, big, randInt(rng, 1, 25), 1);
    } else {
      const cases: (() => [Unit, Unit, number])[] = [
        () => [U.m, U.mm, commaValue(rng, U.m, randInt(rng, 0, 9), randInt(rng, 2, 3))],
        () => [U.km, U.cm, commaValue(rng, U.km, randInt(rng, 0, 5), randInt(rng, 1, 3))],
        () => [U.eur, U.ct, zeroValue(rng, U.eur, U.ct, randInt(rng, 1, 30))],
        () => [U.kg, U.g, commaValue(rng, U.kg, 0, randInt(rng, 1, 3))],
        () => [U.m, U.cm, zeroValue(rng, U.m, U.cm, randInt(rng, 1, 9))],
        () => [U.t, U.kg, zeroValue(rng, U.t, U.kg, randInt(rng, 1, 9))],
        () => [U.kg, U.mg, commaValue(rng, U.kg, 0, randInt(rng, 1, 3))],
      ];
      [big, small, v] = pick(rng, cases)();
    }
    return {
      steps: [{
        instruction: `Schreibe ohne Komma in ${small.sym}.`,
        content: [text(`${q(v, big)} = `, numW(v / small.f, { unit: small.sym, mistakes: withoutCommaMistakes(v, big, small, READ_ROWS) }))],
        hint: `In ${q(v, big)}: Welche Ziffer steht direkt vor dem Komma?`,
        hintRetry: `In ${q(v, big)} steht die ${Math.floor(v / big.f) % 10} direkt vor dem Komma. Sie gehört in die Spalte ${big.sym}.`,
        explanation: `${q(v, big)} = ${v >= big.f && !whole(v, big) && whole(v % big.f, small) ? mixed(v, big, small) + " = " : ""}${q(v, small)}`,
        worked: readWay(v, big, small),
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// komma-mit-komma

/** 5400 kg = 5,400 t = 5,4 t – Komma rückt um so viele Stellen, wie die Umrechnungszahl Nullen hat */
function commaWay(v: number, big: Unit, small: Unit): string {
  const k = places(big, small);
  const a = Math.floor(v / big.f);
  const padded = `${fmt(a)},${String((v % big.f) / small.f).padStart(k, "0")} ${big.sym}`;
  const steps = stellen(k);
  return `${q(big.f, big)} = ${q(big.f, small)}: Das Komma rückt ${steps} nach links. ${q(v, small)} = ${padded}${padded !== q(v, big) ? ` = ${q(v, big)}` : ""}`;
}

const kommaMitKomma: BlockDef = {
  id: "komma-mit-komma",
  levels: [1, 2, 3],
  generate(level, rng) {
    let big: Unit;
    let small: Unit;
    let v: number;
    if (level === 1) {
      [big, small] = pick(rng, [[U.cm, U.mm], [U.dm, U.cm], [U.m, U.dm]] as [Unit, Unit][]);
      let n = randInt(rng, 11, 199);
      if (n % 10 === 0) n += randInt(rng, 1, 9);
      v = n * small.f;
    } else if (level === 2) {
      [big, small] = pick(rng, [[U.km, U.m], [U.kg, U.g], [U.t, U.kg], [U.g, U.mg], [U.m, U.mm]] as [Unit, Unit][]);
      const a = randInt(rng, 1, 9);
      const rest = pick(rng, [100 * randInt(rng, 1, 9), 10 * randInt(rng, 11, 99), randInt(rng, 101, 999), randInt(rng, 11, 99), 10 * randInt(rng, 1, 9)]);
      v = (a * factor(big, small) + rest) * small.f;
      if (v % big.f === 0) v += 5 * small.f;
    } else {
      [big, small] = pick(rng, [[U.g, U.mg], [U.km, U.m], [U.eur, U.ct], [U.kg, U.g], [U.m, U.cm], [U.t, U.kg], [U.m, U.mm]] as [Unit, Unit][]);
      const f = factor(big, small);
      v = (f === 100 ? randInt(rng, 2, 9) : pick(rng, [randInt(rng, 2, 9), randInt(rng, 11, 99), 10 * randInt(rng, 1, 9)])) * small.f;
    }
    return {
      steps: [{
        instruction: `Schreibe mit Komma in ${big.sym}.`,
        content: [text(`${q(v, small)} = `, numW(v / big.f, { unit: big.sym, decimal: true, mistakes: withCommaMistakes(v, big, small, { whole: 1, comma: 1, zeros: 2, result: 2 }) }))],
        hint: level === 3
          ? `In ${q(v, small)} steht die letzte Ziffer in der Spalte ${small.sym}. Wo setzt du das Komma, welche Stellen bekommen eine 0?`
          : `In ${q(v, small)} steht die letzte Ziffer in der Spalte ${small.sym}. Wo setzt du das Komma?`,
        hintRetry: `${unitLine(big, small)}, also ${stellen(places(big, small))} hinter dem Komma bis ${small.sym}. Welche Ziffer steht dann unter ${small.sym}?`,
        explanation: commaWay(v, big, small),
        // 0 Tafel ohne Komma · 1 Komma setzen · 2 Nullen ergänzen · (3 Nullen am Ende weglassen)
        worked: (() => {
          const k = places(big, small);
          const a = Math.floor(v / big.f);
          const rest = String((v % big.f) / small.f).padStart(k, "0");
          const withZeros = `${fmt(a)},${rest} ${big.sym}`;
          const final = withZeros === q(v, big);
          const zeroText = a === 0 && rest.startsWith("0") ? "Vor das Komma kommt eine 0, und leere Stellen direkt hinter dem Komma füllst du mit 0 auf."
            : a === 0 ? "Vor das Komma kommt eine 0."
              : rest.startsWith("0") ? "Leere Stellen direkt hinter dem Komma füllst du mit 0 auf."
                : "Alle Stellen sind besetzt – hier fehlt keine 0.";
          return [
            W("Einheitentafel", v / small.f < 10 ? `Die Ziffer kommt in die Spalte ${small.sym}.` : `Die letzte Ziffer kommt in die Spalte ${small.sym}, die anderen Ziffern der Reihe nach links daneben.`, ...showIf(tafelShow(v, small))),
            WC("Komma setzen", `Das Komma kommt direkt hinter die Spalte ${big.sym}: davor die ganzen ${big.name}, dahinter ${stellen(k)} bis ${small.sym}.`,
              [unitLine(big, small)], tafel(v, big, small, { gaps: false })),
            WC("Nullen ergänzen", zeroText, [`${q(v, small)} = ${final ? `**${withZeros}**` : withZeros}`]),
            ...(final ? [] : [WC("Nullen am Ende", "Nullen am Ende hinter dem Komma darfst du weglassen.", [`${withZeros} = **${q(v, big)}**`])]),
          ];
        })(),
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// komma-gemischt

const kommaGemischt: BlockDef = {
  id: "komma-gemischt",
  levels: [1, 2, 3],
  generate(level, rng) {
    let big: Unit;
    let small: Unit;
    let v: number;
    if (level === 1) {
      [big, small] = pick(rng, [[U.km, U.m], [U.m, U.cm], [U.cm, U.mm]] as [Unit, Unit][]);
      v = commaValue(rng, big, randInt(rng, 1, 25), 1);
    } else if (level === 2) {
      [big, small] = pick(rng, [[U.kg, U.g], [U.t, U.kg], [U.g, U.mg]] as [Unit, Unit][]);
      v = big.f * randInt(rng, 1, 25) + randInt(rng, 101, 999) * small.f;
      if ((v / small.f) % 10 === 0) v += small.f;
    } else {
      [big, small] = pick(rng, [[U.t, U.kg], [U.m, U.cm], [U.eur, U.ct], [U.kg, U.g], [U.km, U.m]] as [Unit, Unit][]);
      v = zeroValue(rng, big, small, randInt(rng, 1, 15));
      if (v % big.f === 0 || !whole(v, small)) v = big.f * randInt(rng, 1, 9) + small.f * randInt(rng, 1, 9);
    }
    const a = Math.floor(v / big.f);
    const b = (v % big.f) / small.f;
    const commaText = q(v, big);
    const mixedText = mixed(v, big, small);
    const k = places(big, small);
    const fillRule = `Bis zur Spalte ${small.sym} ${stehen(k)} hinter dem Komma genau ${stellen(k)} (${unitLine(big, small)}).`;
    const countNext = `Zähle in der Einheitentafel die Spalten hinter dem Komma bis ${small.sym}: So weit füllst du auf.`;
    const toMixed = rng() < 0.5;
    if (toMixed) {
      const digits = Number(fracDigits(v, big));
      return {
        steps: [{
          instruction: `Schreibe mit zwei Einheiten: ${big.sym} und ${small.sym}.`,
          content: [text(`${commaText} = `,
            numW(a, { unit: big.sym, avoid: [b], mistakes: [
              mk(glued(v, big), "Vor das Komma gehören nur die ganzen " + big.name + ".",
                `Du hast alle Ziffern zusammen vor ${big.sym} geschrieben. Vor dem Komma stehen aber nur die ganzen ${big.name}. Die Ziffern hinter dem Komma sind der Rest und gehören zu den ${dativ(small.name)}.`,
                { tag: "alle Ziffern vorn", rule: `Vor dem Komma: die ganzen ${big.name}. Hinter dem Komma: der Rest.`,
                  next: `Schreibe vor ${big.sym} nur, was in ${commaText} vor dem Komma steht.`, row: 0, short: `Vor ${big.sym} kommt nur, was vor dem Komma steht.` }),
              mk(a * factor(big, small), `Die ganzen ${big.sym} bleiben ${big.sym} – nicht umrechnen.`,
                `Du hast die Zahl vor dem Komma in ${small.sym} umgerechnet. Hier sollst du sie aber als ${big.sym} stehen lassen: Die Zahl vor dem Komma sind die ganzen ${big.name}.`,
                { tag: "umgerechnet", next: `Lass die Zahl vor dem Komma unverändert als ${big.sym} stehen.`, row: 0, short: `Die ganzen ${big.sym} bleiben ${big.sym}.` }),
            ] }), " ",
            numW(b, { unit: small.sym, avoid: [a], mistakes: [
              mk(digits, `Hinter dem Komma brauchst du ${stellen(k)} bis zur Spalte ${small.sym}. Fülle mit Nullen auf.`,
                `Du hast die Ziffern hinter dem Komma abgelesen, ohne aufzufüllen. Fehlende Stellen am Ende füllst du mit Nullen auf – erst dann liest du die ${small.sym} ab.`,
                { tag: "nicht aufgefüllt", rule: fillRule, next: `Fülle hinter dem Komma bis zur Spalte ${small.sym} mit Nullen auf und lies dann ab.`, ...frameShow(big, small),
                  row: 2, short: `Fülle bis zur Spalte ${small.sym} mit Nullen auf und lies dann den Rest ab.` }),
              mk(b * 10, "Da ist eine Null zu viel.", "Du hast eine Stelle zu viel aufgefüllt.",
                { tag: "Null zu viel", rule: fillRule, next: countNext, ...frameShow(big, small), row: 1, short: `Bis ${small.sym} sind es nur ${stellen(k)} hinter dem Komma.` }),
              mk(b / 10, "Da fehlt eine Null.", "Du hast eine Stelle zu wenig aufgefüllt.",
                { tag: "Null fehlt", rule: fillRule, next: countNext, ...frameShow(big, small), row: 1, short: `Bis ${small.sym} sind es ${stellen(k)} hinter dem Komma.` }),
              mk(v / small.f, `Hinter ${big.sym} kommt nur der Rest.`,
                `Du hast die ganze Größe in ${small.sym} umgerechnet. Die ganzen ${big.name} stehen aber schon vorne.`,
                { tag: "alles umgerechnet", rule: `Hinter ${big.sym} gehört nur der Teil hinter dem Komma, in ${small.sym}.`,
                  next: `Nimm nur die Ziffern hinter dem Komma und fülle bis zur Spalte ${small.sym} auf.`, row: 3, short: `Die ganzen ${big.name} stehen schon im ersten Feld – hier kommt nur der Rest hin.` }),
            ] }))],
          hint: `In ${commaText} stehen vor dem Komma die ganzen ${big.sym}. Wie viele Stellen brauchst du bis ${small.sym}?`,
          hintRetry: `${unitLine(big, small)}, also ${stellen(k)} hinter dem Komma bis ${small.sym}. Welche Ziffer steht dann unter ${small.sym}?`,
          explanation: `${commaText} = ${mixedText}`,
          // 0 vor dem Komma · 1 Stellen zählen · 2 auffüllen · 3 Rest ablesen
          worked: [
            WC("Vor dem Komma", `Vor dem Komma stehen die ganzen ${big.name}.`, [`**${fmt(a)} ${big.sym}**`]),
            WC("Stellen zählen", `Bis zur Spalte ${small.sym} sind es ${stellen(k)} hinter dem Komma.`, [unitLine(big, small)]),
            padded(v, big, small) !== commaText.split(" ")[0]
              ? WC("Mit Nullen auffüllen", "Leere Stellen am Ende füllst du mit 0 auf.", [`${commaText} = ${padded(v, big, small)} ${big.sym}`], tafel(v, big, small, { gaps: false }))
              : W("Mit Nullen auffüllen", `Die letzte Ziffer steht schon in der Spalte ${small.sym} – es fehlt keine 0.`, tafel(v, big, small, { gaps: false })),
            WC("Rest ablesen", `Die Ziffern hinter dem Komma sind die ${small.name}.`, [`0,${fracDigits(v, big).padEnd(k, "0")} ${big.sym} = **${fmt(b)} ${small.sym}**`]),
          ],
        }],
      };
    }
    const wrong = Number(`${a}.${b}`);
    const bPad = String(b).padStart(k, "0");
    const withZeros = `${fmt(a)},${bPad} ${big.sym}`;
    return {
      steps: [{
        instruction: `Schreibe mit Komma in ${big.sym}.`,
        content: [text(`${mixedText} = `, numW(v / big.f, { unit: big.sym, decimal: true, mistakes: [
          mk(wrong, `${fmt(wrong)} ${big.sym} wäre etwas anderes. Hinter dem Komma brauchst du ${stellen(k)} bis zur Spalte ${small.sym}.`,
            `Du hast die ${fmt(b)} ${small.sym} direkt hinter das Komma geschrieben. Sie haben aber weniger Ziffern, als Spalten bis ${small.sym} da sind.`,
            { tag: "Nullen fehlen", rule: fillRule, next: `Trage die ${fmt(b)} ${small.sym} so in die Einheitentafel ein, dass die letzte Ziffer unter ${small.sym} steht.`, ...frameShow(big, small),
              row: 2, short: `${fmt(b)} ${small.sym} = 0,${bPad} ${big.sym} – die Nullen hinter dem Komma fehlen.` }),
          ...withCommaMistakes(v, big, small, { whole: 0, comma: 1, zeros: 2, result: 3 }).filter((m) => m.value !== wrong),
          mk(a + b, `${big.sym} und ${small.sym} darfst du nicht einfach addieren.`,
            `${fmt(a)} ${big.sym} und ${fmt(b)} ${small.sym} haben verschiedene Einheiten. Die ${small.sym} kommen als Stellen hinter das Komma.`,
            { tag: "addiert", rule: fillRule, next: `Schreibe die ${fmt(b)} ${small.sym} mit ${stellenDat(k)} hinter das Komma.`, ...frameShow(big, small),
              row: 2, short: `Ganze Einheiten und Rest werden nicht als Summe zusammengerechnet. Schreibe den Rest passend hinter das Komma.` }),
        ] }))],
      hint: `Die ${fmt(b)} ${small.sym} stehen hinter dem Komma. Wie viele Stellen sind das bis ${small.sym}?`,
        hintRetry: `${unitLine(big, small)}, also ${stellen(k)} hinter dem Komma bis ${small.sym}. Welche Ziffer steht dann unter ${small.sym}?`,
        explanation: `${mixedText} = ${commaText}`,
        // 0 vor dem Komma · 1 Stellen zählen · 2 hinter das Komma · 3 zusammensetzen
        worked: [
          W("Vor dem Komma", `Die ganzen ${big.name} (${fmt(a)}) kommen vor das Komma.`),
          WC("Stellen zählen", `Bis zur Spalte ${small.sym} sind es ${stellen(k)} hinter dem Komma.`, [unitLine(big, small)]),
          WC("Hinter das Komma", `Die letzte Ziffer der ${fmt(b)} ${small.sym} steht unter ${small.sym}.${bPad !== String(b) ? " Leere Stellen davor füllst du mit 0 auf." : ""}`,
            [`${fmt(b)} ${small.sym} = 0,${bPad} ${big.sym}`], tafel(v, big, small, { gaps: false })),
          withZeros !== q(v, big)
            ? WC("Zusammensetzen", "Ganze und Rest zusammen. Nullen am Ende darfst du weglassen.", [`${mixedText} = ${withZeros}`, `= **${q(v, big)}**`])
            : WC("Zusammensetzen", "Ganze und Rest zusammen.", [`${mixedText} = **${withZeros}**`]),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// Schreibweisen einer Größe

interface Family { units: Unit[]; big: Unit; small: Unit }

const FAMILY_BASIC: Family[] = [
  { units: [U.m, U.cm], big: U.m, small: U.cm },
  { units: [U.kg, U.g], big: U.kg, small: U.g },
  { units: [U.km, U.m], big: U.km, small: U.m },
  { units: [U.eur, U.ct], big: U.eur, small: U.ct },
  { units: [U.t, U.kg], big: U.t, small: U.kg },
];

const FAMILY_WIDE: Family[] = [
  { units: [U.m, U.dm, U.cm, U.mm], big: U.m, small: U.cm },
  { units: [U.kg, U.g, U.mg], big: U.kg, small: U.g },
  { units: [U.km, U.m, U.cm], big: U.km, small: U.m },
  { units: [U.t, U.kg, U.g], big: U.t, small: U.kg },
];

/** alle üblichen Schreibweisen von v (höchstens 3 Nachkommastellen, Maßzahl ≤ 1 000 000) */
function forms(v: number, family: Family): string[] {
  const out: string[] = [];
  for (const unit of family.units) {
    if (canWrite(v, unit) && v / unit.f <= 1_000_000 && v / unit.f >= 0.001) out.push(q(v, unit));
  }
  if (v > family.big.f && !whole(v, family.big) && whole(v % family.big.f, family.small)) out.push(mixed(v, family.big, family.small));
  return out;
}

/** wie wrongForms, zusätzlich mit Erklärung, warum die Angabe nicht gleich groß ist (gleiche Zufallsaufrufe); Zeile 3 im Lösungsweg */
function wrongFormsWithWhy(rng: Rng, v: number, family: Family): ({ label: string; message: string; why: string } & Detail)[] {
  const values = [v * 10, v / 10, v * 100, v / 100].filter((value) => Number.isInteger(value) && value > 0);
  const out: ({ label: string; message: string; why: string } & Detail)[] = [];
  const shown = q(v, family.big);
  const smallest = family.small === U.ct ? U.ct : family.units[family.units.length - 1];
  const next = `Rechne ${shown} in ${smallest.sym} um und vergleiche.`;
  // Nullen-Fehler: 2,05 kg als „2 kg 5 g“ bzw. „25 g“ gelesen
  const digits = fracDigits(v, family.big);
  const a = Math.floor(v / family.big.f);
  if (digits.startsWith("0") || digits.length < String(factor(family.big, family.small)).length - 1) {
    const misread = a * family.big.f + Number(digits) * family.small.f;
    if (misread !== v && a > 0) {
      const label = mixed(misread, family.big, family.small);
      out.push({ label, message: `${label} ist nicht dasselbe wie ${shown}.`,
        why: `Hier wurden die Ziffern hinter dem Komma als ${Number(digits)} ${family.small.sym} gelesen. ${digits.includes("0") ? "Die Null hinter dem Komma zählt aber mit – sie hält eine Spalte frei." : `Die erste Ziffer hinter dem Komma steht aber jeweils für ${q(family.big.f / 10, family.small)}.`}`,
        tag: digits.includes("0") ? "Null übersehen" : "Ziffern falsch gelesen",
        rule: digits.includes("0") ? "Jede Null hinter dem Komma hält eine Spalte frei." : `Die erste Ziffer hinter dem Komma steht für ${q(family.big.f / 10, family.small)}.`,
        next: `Rechne beide Angaben in ${smallest.sym} um und vergleiche.`, row: 3,
        short: `${label} = ${q(misread, smallest)}, aber ${shown} = ${q(v, smallest)}.` });
    }
  }
  for (const value of shuffle(rng, values)) {
    const options = forms(value, family);
    if (options.length) {
      const label = pick(rng, options);
      const ratio = value > v ? value / v : v / value;
      const inSmall = q(value, smallest);
      out.push({ label, message: value > v ? `${label} ist ${ratio}-mal so viel.` : `${label} ist nur der ${ratio}. Teil davon.`,
        why: `${inSmall === label ? "" : `${label} = ${inSmall}. `}Im Vergleich mit ${shown} ${ratio === 10 ? "ist eine Stelle" : "sind zwei Stellen"} verrutscht – das Komma oder eine Null steht an der falschen Stelle.`,
        tag: value > v ? `${ratio}-mal zu groß` : `${ratio}-mal zu klein`,
        rule: ratio === 10
          ? "Rutscht das Komma oder eine Null um eine Stelle, wird die Größe 10-mal so groß oder so klein."
          : "Rutscht das Komma oder eine Null um zwei Stellen, wird die Größe 100-mal so groß oder so klein.",
        next, row: 3, short: `${inSmall === label ? label : `${label} = ${inSmall}`} – ${value > v ? `${ratio}-mal so viel` : `nur der ${ratio}. Teil`}.` });
    }
  }
  const right = forms(v, family);
  return out.filter((item) => !right.includes(item.label));
}

/** Wert mit Komma-Schreibweise in family.big */
function familyValue(rng: Rng, family: Family, level: Level): number {
  const big = family.big;
  const k = places(big, family.small);
  if (level === 1) return commaValue(rng, big, randInt(rng, 1, 9), Math.min(k, 2) === 1 ? 1 : pick(rng, [1, 2]));
  const a = randInt(rng, level === 3 ? 0 : 1, 9);
  const v = rng() < 0.5 ? zeroValue(rng, big, family.small, a) : commaValue(rng, big, a, randInt(rng, 1, Math.min(3, k)));
  return v > 0 ? v : big.f + family.small.f * 5;
}

const kommaGleichwertig: BlockDef = {
  id: "komma-gleichwertig",
  levels: [1, 2, 3],
  generate(level, rng) {
    for (let attempt = 0; attempt < 50; attempt++) {
      const family = pick(rng, level === 3 ? FAMILY_WIDE : FAMILY_BASIC);
      const v = familyValue(rng, family, level);
      const all = forms(v, family);
      const shown = q(v, family.big);
      const others = all.filter((label) => label !== shown);
      const need = level === 1 ? 1 : level === 2 ? 2 : 3;
      if (others.length < need || !shown.includes(",")) continue;
      const correct = sample(rng, others, need);
      const wrongInfo = wrongFormsWithWhy(rng, v, family);
      const wrong = [...new Set(wrongInfo.map((item) => item.label))].slice(0, level === 1 ? 3 : 3);
      if (wrong.length < (level === 1 ? 2 : 3)) continue;
      const smallest = family.small === U.ct ? U.ct : family.units[family.units.length - 1];
      const node = choice(rng, correct, wrong);
      const valueOf = (label: string) => {
        const [numText, sym] = [label.split(" ").slice(0, -1).join(" "), label.split(" ").pop()!];
        return { numText, sym };
      };
      const inSmallest = (label: string) => {
        if (/ .+ .+ /.test(label)) {
          // gemischt: „2 kg 50 g“
          const parts = label.split(" ");
          const big = family.units.find((unit) => unit.sym === parts[1])!;
          const small = family.units.find((unit) => unit.sym === parts[3])!;
          return q(Number(parts[0]) * big.f + Number(parts[2]) * small.f, smallest);
        }
        const { numText, sym } = valueOf(label);
        const unit = family.units.find((item) => item.sym === sym) ?? family.big;
        return q(Math.round(Number(numText.replace(/\s/g, "").replace(",", ".")) * unit.f), smallest);
      };
      const inLine = (label: string) => (inSmallest(label) === label ? label : `${label} = ${inSmallest(label)}`);
      const byText = new Map(wrongInfo.map(({ label, ...item }) => [label, item]));
      // Mehrfachwahl: Rückmeldung auch für vergessene richtige Angaben (Zeile 2 im Lösungsweg)
      if (level > 1) for (const label of correct) byText.set(label, {
        message: "Es gibt noch eine Angabe, die genauso groß ist.",
        why: `Auch Angaben mit zwei Einheiten oder ohne Komma können genauso groß sein wie ${shown}.`,
        tag: "nicht alle gefunden", rule: "Gleich groß heißt: In derselben Einheit steht dieselbe Zahl.",
        next: `Rechne jede Angabe in ${smallest.sym} um und vergleiche mit ${shown}.`, row: 2,
        short: `${inLine(label)} – auch gleich groß.`,
      });
      return {
        steps: [{
          instruction: level === 1 ? `Welche Angabe ist genauso groß wie ${shown}?` : `Markiere alle Angaben, die genauso groß sind wie ${shown}.`,
          content: [withChoiceMistakes(node, byText)],
          hint: `Schreibe ${shown} mit ${places(family.big, smallest)} Stellen hinter dem Komma. Wie viele ${smallest.sym} sind das?`,
          hintRetry: (() => {
            const dec = fracDigits(v, family.big).length;
            const needK = places(family.big, smallest);
            return dec >= needK
              ? `${shown} hat ${stellen(dec)} hinter dem Komma und steht damit schon bis ${smallest.sym}. Vergleiche dann mit den anderen Angaben.`
              : `${shown} hat ${stellen(dec)} hinter dem Komma, bis ${smallest.sym} brauchst du ${stellen(needK)}. Fülle mit ${needK - dec} ${needK - dec === 1 ? "Null" : "Nullen"} auf und vergleiche dann.`;
          })(),
          explanation: [shown, ...correct].join(" = "),
          // 0 gleiche Einheit · 1 Ausgangsangabe · 2 gleich groß · 3 nicht gleich groß
          worked: [
            WC("Gleiche Einheit", `Rechne alle Angaben in ${smallest.sym} um. Achte bei Kommazahlen auf die Stellen hinter dem Komma.`,
              [unitLine(family.big, smallest)]),
            WC("Ausgangsangabe", `Trage ${shown} in die Einheitentafel ein und fülle bis ${smallest.sym} auf.`, [`${shown} = ${q(v, smallest)}`], tafel(v, family.big, smallest, { gaps: false })),
            WC("Gleich groß", `Hier kommt auch ${q(v, smallest)} heraus.`, correct.map(inLine)),
            WC("Nicht gleich groß", "Hier kommt eine andere Zahl heraus.", wrong.map(inLine)),
          ],
        }],
      };
    }
    throw new Error("komma-gleichwertig: keine Aufgabe gefunden");
  },
};

// ---------------------------------------------------------------------------
// komma-vergleichen-ordnen

/** nahe beieinanderliegende Werte mit typischen Verwechslungen (3,4 m / 3,04 m / 3,45 m …) */
function nearCommaValues(rng: Rng, big: Unit, small: Unit, count: number, zeros: boolean): number[] {
  const f = factor(big, small);
  for (let attempt = 0; attempt < 50; attempt++) {
    const a = zeros ? 0 : randInt(rng, 1, 8);
    const d1 = randInt(rng, 1, 9);
    const d2 = ((d1 + randInt(rng, 1, 8)) % 9) + 1;
    const rests = f === 100
      ? [d1 * 10 + d2, d2 * 10 + d1, d1 * 10, d1, d2 * 10, d2]
      : [d1 * 100 + d2 * 10, d1 * 10 + d2, d1 * 100, d1 * 10, d1, d2 * 100 + d1 * 10, d1 * 100 + d2];
    const values = [...new Set(rests.map((r) => (a * f + r) * small.f).filter((value) => value > 0))];
    if (values.length >= count) return shuffle(rng, values).slice(0, count);
  }
  throw new Error("nearCommaValues");
}

const kommaVergleichenOrdnen: BlockDef = {
  id: "komma-vergleichen-ordnen",
  levels: [1, 2, 3],
  generate(level, rng) {
    const family = level === 1
      ? { units: [U.m, U.cm], big: U.m, small: U.cm }
      : level === 2
        ? pick(rng, FAMILY_BASIC)
        : pick(rng, [
          { units: [U.m, U.cm, U.mm], big: U.m, small: U.mm },
          { units: [U.kg, U.g], big: U.kg, small: U.g },
          { units: [U.km, U.m], big: U.km, small: U.m },
          { units: [U.t, U.kg], big: U.t, small: U.kg },
        ] as Family[]);
    const count = level === 1 ? 3 : level === 2 ? 4 : pick(rng, [4, 5]);
    const values = nearCommaValues(rng, family.big, family.small, count, level === 3);
    const ascending = rng() < 0.5;
    const used = new Set<string>();
    const items = values.map((v, index) => {
      const options = forms(v, family).filter((label) => !used.has(label));
      // die erste Angabe immer mit Komma, damit wirklich Schreibweisen gemischt sind
      const withComma = options.filter((label) => label.includes(","));
      const label = index === 0 && withComma.length ? pick(rng, withComma) : pick(rng, options);
      used.add(label);
      return { text: label, key: v };
    });
    const sorted = [...values].sort((x, y) => (ascending ? x - y : y - x));
    const valueOf = (label: string) => items.find((item) => item.text === label)!.key;
    // wie ein Kind, das alles als Kommazahl in family.big schreibt, dann aber falsch vergleicht
    const inBig = (label: string) => { const v = valueOf(label); return { a: Math.floor(v / family.big.f), frac: fracDigits(v, family.big) }; };
    const commaLabels = items.map((item) => item.text).filter((label) => /,\d/.test(label));
    const commaMix = commaLabels.length >= 2 && new Set(commaLabels.map((label) => label.split(",")[1].split(" ")[0].length)).size >= 2;
    const node = withSortMistakes(sortNode(rng, items, ascending, ascending ? "kleinste zuerst" : "größte zuerst"), valueOf, ascending, [
      { key: firstNumber, message: "Du hast nur die Zahlen verglichen – achte auf die Einheiten.",
        why: `Du hast nach den Zahlen sortiert und die Einheiten übersehen. Dieselbe Zahl in ${family.big.sym} ist viel mehr als in ${family.small.sym}.`,
        tag: "Einheiten übersehen", rule: "Vergleichen kannst du nur in derselben Einheit.",
        next: `Schreibe zuerst alle Angaben ohne Komma in ${family.small.sym} und vergleiche dann.`, row: 0,
        short: "Hier wurden nur die Zahlen verglichen, nicht die Größen." },
      // Komma-Denkfehler nur, wenn mindestens zwei Kommaangaben mit verschieden vielen Nachkommastellen dabei sind
      ...(commaMix ? [{ key: (label: string) => { const { a, frac } = inBig(label); return a * 1e6 + Number(frac || 0); },
        message: "Die Ziffern hinter dem Komma sind keine ganze Zahl.",
        why: "Du hast die Ziffern hinter dem Komma wie eine ganze Zahl verglichen. Bei Kommazahlen hat aber jede Ziffer ihren eigenen Stellenwert. Schreibe alle Zahlen mit gleich vielen Nachkommastellen und vergleiche dann Stelle für Stelle.",
        tag: "wie ganze Zahl", rule: "Hinter dem Komma hat jede Stelle ihren eigenen Stellenwert.",
        next: `Fülle mit Nullen auf gleich viele Stellen auf oder rechne alles in ${family.small.sym} um.`, row: 1,
        short: "Die Ziffern hinter dem Komma wurden wie eine ganze Zahl verglichen." },
      { key: (label: string) => { const { a, frac } = inBig(label); return a * 1e6 + frac.length * 1e3 + Number(frac || 0); },
        message: "Mehr Stellen hinter dem Komma heißt nicht größer.",
        why: "Du hast Angaben mit mehr Stellen hinter dem Komma für größer gehalten. Entscheidend ist die erste unterschiedliche Ziffer, wenn alle Zahlen gleich viele Nachkommastellen haben.",
        tag: "mehr Stellen = größer", rule: "Nicht die Anzahl der Stellen zählt, sondern der Wert.",
        next: `Schreibe alle Angaben ohne Komma in ${family.small.sym} und vergleiche dann.`, row: 1,
        short: "Mehr Stellen hinter dem Komma machen eine Angabe nicht größer." }] : []),
    ], (first, second) => `Vergleiche ${first} und ${second} in derselben Einheit. Setze sie so, dass die ${ascending ? "kleinste" : "größte"} Angabe zuerst steht.`,
    { compare: 1, order: 2, swapNext: `Schreibe beide ohne Komma in ${family.small.sym} (Einheitentafel, mit Nullen auffüllen) und vergleiche dann die Zahlen.` });
    return {
      steps: [{
        instruction: `Ordne der Größe nach – ${ascending ? "die kleinste" : "die größte"} Angabe zuerst.`,
        content: [node],
        hint: `Vergleiche ${items[0].text} und ${items[1].text}. Welche ist in ${family.small.sym} ${ascending ? "kleiner" : "größer"}?`,
        hintRetry: `Rechne ${items[0].text} in ${family.small.sym}: ${q(items[0].key, family.small)}. Vergleiche dann mit ${items[1].text}, auch in ${family.small.sym}.`,
        explanation: sorted.map((v) => q(v, family.small)).join(ascending ? " < " : " > "),
        // 0 alles in dieselbe Einheit · 1 Zahlen vergleichen · 2 Reihenfolge
        worked: [
          WC("Gleiche Einheit", `Schreibe alle Angaben ohne Komma in ${family.small.sym}. Achte auf die Nullen hinter dem Komma.`, [unitLine(family.big, family.small)], {
            t: "table", head: [["Angabe"], [`in ${family.small.sym}`]], rows: items.map((item) => [[item.text], [q(item.key, family.small)]]),
          }),
          WC("Vergleichen", "Jetzt vergleichst du nur noch die Zahlen.", [sorted.map((v) => fmt(v / family.small.f)).join(ascending ? " < " : " > ")]),
          WC("Reihenfolge", `${ascending ? "Die kleinste" : "Die größte"} Angabe kommt zuerst.`,
            [`**${sorted.map((v) => items.find((item) => item.key === v)!.text).join(ascending ? " < " : " > ")}**`]),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// komma-fehler-finden

const ERROR_PAIRS: [Unit, Unit][] = [[U.m, U.cm], [U.km, U.m], [U.kg, U.g], [U.cm, U.mm], [U.eur, U.ct], [U.t, U.kg]];

const kommaFehlerFinden: BlockDef = {
  id: "komma-fehler-finden",
  levels: [1, 2, 3],
  generate(level, rng) {
    const name = pick(rng, NAMES);
    const nameGenitive = name.endsWith("s") ? `${name}'` : `${name}s`;
    if (level === 3) {
      const [src, tgt] = pick(rng, [[U.kg, U.g], [U.m, U.cm], [U.km, U.m], [U.t, U.kg], [U.m, U.mm], [U.eur, U.ct]] as [Unit, Unit][]);
      const v = commaValue(rng, src, randInt(rng, 1, 9), pick(rng, [1, 2, places(src, tgt)].filter((k) => k <= places(src, tgt))));
      // Fehlerbild: Ziffern rechtsbündig bis zur Zielspalte geschoben (2,35 kg → 235 g)
      // oder – wenn das zufällig stimmt – eine Spalte zu weit links (9,12 m → 9120 cm)
      const claim = glued(v, src) * tgt.f === v ? v * 10 : glued(v, src) * tgt.f;
      const ok = rng() < 0.4;
      const claimText = q(ok ? v : claim, tgt);
      const shown = q(v, src);
      // gemeinsames Spaltenfenster aus derselben Verteilung (Wert und mögliche Fehlspur): der Ausschnitt verrät nicht, ob richtig eingetragen wurde
      const win = tafelWindow([v, claim], src, tgt);
      return {
        intro: [text(`${name} hat ${shown} in die Einheitentafel eingetragen und liest ab: ${shown} = ${claimText}.`), ok ? tafel(v, src, tgt, { gaps: false, window: win }) : wrongTafel(claim, src, tgt, win)],
        steps: [
          {
            instruction: `Hat ${name} richtig eingetragen?`,
            content: [{ t: "choice", options: ["Ja, alles richtig.", "Nein, die Ziffern stehen in den falschen Spalten."], answer: [ok ? 0 : 1], mistakes: [ok
              ? { option: 1, message: "Prüfe die Tafel Stelle für Stelle.",
                why: "Die Ziffer vor dem Komma muss zur Einheitsspalte passen. Kontrolliere diese Spalte und danach die Stellen rechts daneben.",
                tag: "genau prüfen", rule: "Die Ziffer vor dem Komma steht in der Spalte der Einheit.",
                next: `Such in ${nameGenitive} Tafel die Ziffer vor dem Komma und vergleiche ihre Spalte mit der Einheit.`, row: 2,
                short: `Die ${Math.floor(v / src.f)} steht bei ${name} richtig unter ${src.sym}.` }
              : { option: 0, message: `Schau genau: In welcher Spalte steht die Ziffer vor dem Komma?`,
                why: `Die Ziffer, die in ${shown} direkt vor dem Komma steht, muss in der Tafel in der Spalte ${src.sym} stehen.`,
                tag: "Fehler übersehen", rule: "Die Ziffer vor dem Komma steht in der Spalte der Einheit.",
                next: `Vergleiche mit ${nameGenitive} Tafel: Steht diese Ziffer dort wirklich unter ${src.sym}?`, row: 2,
                short: `Die ${Math.floor(v / src.f)} steht bei ${name} nicht unter ${src.sym}.` }] }],
            hint: `Prüfe zuerst die Spalte ${src.sym}, dann die Stellen rechts daneben. Passt beides zu ${shown}?`,
            explanation: ok
              ? `Die Ziffer ${Math.floor(v / src.f)} steht unter ${src.sym}, die Nachkommaziffern rechts daneben. Alles richtig.`
              : `Die Ziffer ${Math.floor(v / src.f)} gehört in die Spalte ${src.sym}, direkt vor das Komma. Bei ${name} steht sie in einer anderen Spalte.`,
            // 0 Ziffer vor dem Komma · 1 richtige Tafel · 2 Vergleich mit der Tafel des Kindes
            worked: [
              W("Ziffer vor dem Komma", `In ${shown} steht vor dem Komma die ${Math.floor(v / src.f)}. Sie gehört genau in die Spalte ${src.sym}.`),
              W("So ist es richtig", "Die Ziffern hinter dem Komma folgen der Reihe nach rechts daneben.", tafel(v, src, tgt, { gaps: false, window: win })),
              ok
                ? W("Vergleichen", `Bei ${name} steht die ${Math.floor(v / src.f)} unter ${src.sym}, die anderen Ziffern folgen der Reihe nach. **Alles richtig.**`)
                : W("Vergleichen", `Bei ${name} steht die ${Math.floor(v / src.f)} nicht unter ${src.sym} – die Ziffern sind verrutscht. **Falsch eingetragen.**`, wrongTafel(claim, src, tgt, win)),
            ],
          },
          {
            // nur nach „Nein“: bei „Ja, alles richtig“ steht die Ablesung schon im Text und ein Korrekturschritt verriete die Antwort
            showIf: { step: 0, equals: [1] },
            instruction: "Wie heißt die richtige Angabe?",
            content: [text(`${shown} = `, numW(v / tgt.f, { unit: tgt.sym, mistakes: [
              ...(ok ? [] : [mk(claim / tgt.f, `Das ist genau ${nameGenitive} Fehler.`, `So kommt ${name} darauf, weil die Ziffern in der Tafel verrutscht sind.`,
                { tag: "gleicher Fehler", rule: "Die Ziffer vor dem Komma steht in der Spalte der Einheit.",
                  next: `Trage ${shown} neu ein: die Ziffer vor dem Komma genau unter ${src.sym}, dann die anderen Ziffern der Reihe nach, und fülle bis ${tgt.sym} mit Nullen auf.`,
                  row: READ_ROWS.place, short: `Das ist ${nameGenitive} Fehler – die Ziffern sind verrutscht.` })]),
              ...withoutCommaMistakes(v, src, tgt, READ_ROWS),
            ] }))],
            hint: `In ${shown}: Zähle die Spalten von ${src.sym} bis ${tgt.sym}. Wie viele Stellen stehen dann hinter dem Komma?`,
            hintRetry: `${unitLine(src, tgt)}, also ${stellen(places(src, tgt))} hinter dem Komma bis ${tgt.sym}. Welche Ziffer steht dann unter ${tgt.sym}?`,
            explanation: `${shown} = ${q(v, tgt)}`,
            worked: readWay(v, src, tgt),
          },
        ],
      };
    }
    // Stufe 1: Komma um eine Stelle falsch · Stufe 2: Nullen vergessen
    for (let attempt = 0; attempt < 50; attempt++) {
      const pairs = sample(rng, ERROR_PAIRS, 3);
      const lines = pairs.map(([big, small]) => {
        const v = level === 1 ? commaValue(rng, big, randInt(rng, 1, 12), big === U.eur ? 2 : 1) : zeroValue(rng, big, small, randInt(rng, 1, 9));
        return { big, small, v, text: `${q(v, big)} = ${q(v, small)}` };
      });
      const bad = lines[0];
      const wrongValue = level === 1
        ? pick(rng, [bad.v / 10, bad.v * 10].filter((value) => whole(value, bad.small)))
        : pick(rng, [glued(bad.v, bad.big), dropZeros(bad.v, bad.big)].filter((value) => value * bad.small.f !== bad.v)) * bad.small.f;
      if (!Number.isFinite(wrongValue) || wrongValue === bad.v || !whole(bad.v, bad.small)) continue;
      const badText = `${q(bad.v, bad.big)} = ${q(wrongValue, bad.small)}`;
      const zerosLost = fracDigits(bad.v, bad.big).includes("0");
      const reason = level === 1 ? "ist das Komma um eine Stelle verrutscht" : zerosLost ? "wurden Nullen hinter dem Komma vergessen" : "wurde nicht bis zur kleinen Einheit mit Nullen aufgefüllt";
      return {
        steps: [
          {
            instruction: `${name} hat umgerechnet. Eine Umrechnung ist falsch. Welche?`,
            content: [withChoiceMistakes(choice(rng, [badText], lines.slice(1).map((line) => line.text)), new Map(lines.slice(1).map((line, i) => [line.text, {
              message: "Diese Umrechnung stimmt.",
              why: `In der Einheitentafel ergibt ${q(line.v, line.big)} genau ${q(line.v, line.small)}. Die falsche Umrechnung ist eine andere.`,
              tag: "stimmt doch", rule: "Ziffer vor dem Komma unter die große Einheit, dann bis zur kleinen Einheit mit Nullen auffüllen.",
              next: "Prüfe die anderen Umrechnungen genauso mit der Einheitentafel.", row: 1 + i, short: "Diese Umrechnung stimmt.",
            }])))],
            hint: level === 1
              ? `Prüfe die 3 Umrechnungen: ${lines.map((line) => `${line.big.sym} in ${line.small.sym}`).join(", ")}. Ist eine davon 10-mal zu groß oder zu klein?`
              : `Prüfe die 3 Umrechnungen: ${lines.map((line) => `${line.big.sym} in ${line.small.sym}`).join(", ")}. Fehlen in einer Zeile Nullen bis zur kleinen Einheit?`,
            explanation: `Falsch: ${badText}`,
            // 0 so wird geprüft · 1–2 die richtigen Umrechnungen · 3 die falsche
            worked: [
              W("Nachrechnen", "Ziffer vor dem Komma unter die große Einheit, die anderen der Reihe nach daneben. Dann bis zur kleinen Einheit mit Nullen auffüllen."),
              ...lines.slice(1).map((line) => WC("Stimmt", "Aufgefüllt kommt genau das heraus.",
                [padded(line.v, line.big, line.small) !== q(line.v, line.big).split(" ")[0]
                  ? `${q(line.v, line.big)} = ${padded(line.v, line.big, line.small)} ${line.big.sym} = ${q(line.v, line.small)}` : line.text])),
              WC("Der Fehler", `Hier ${reason}.`, [`${badText} – **falsch**`]),
            ],
          },
          {
            instruction: "Verbessere die falsche Umrechnung.",
            content: [text(`${q(bad.v, bad.big)} = `, numW(bad.v / bad.small.f, { unit: bad.small.sym, mistakes: [
              mk(wrongValue / bad.small.f, `Das ist genau der Fehler von ${name}. Trage die Zahl in die Einheitentafel ein.`,
                `Du hast dasselbe gerechnet wie ${name}. ${level === 1 ? "Dabei ist das Komma um eine Stelle verrutscht." : zerosLost ? "Dabei sind die Nullen hinter dem Komma verloren gegangen." : "Dabei wurde nicht mit Nullen aufgefüllt."}`,
                { tag: "gleicher Fehler", rule: `Bis zur Spalte ${bad.small.sym} ${stehen(places(bad.big, bad.small))} hinter dem Komma genau ${stellen(places(bad.big, bad.small))}.`,
                  next: `Trage ${q(bad.v, bad.big)} in die Einheitentafel ein und fülle bis zur Spalte ${bad.small.sym} mit Nullen auf.`, ...frameShow(bad.big, bad.small),
                  row: level === 1 ? READ_ROWS.count : zerosLost ? READ_ROWS.place : READ_ROWS.fill, short: `Das ist ${nameGenitive} Fehler: Hier ${reason}.` }),
              ...withoutCommaMistakes(bad.v, bad.big, bad.small, READ_ROWS),
            ] }))],
            hint: `${q(bad.big.f, bad.big)} = ${q(bad.big.f, bad.small)}. Fülle hinter dem Komma bis zur Spalte ${bad.small.sym} mit Nullen auf.`,
            hintRetry: `${unitLine(bad.big, bad.small)}, also ${stellen(places(bad.big, bad.small))} hinter dem Komma bis ${bad.small.sym}. Welche Ziffer steht dann unter ${bad.small.sym}?`,
            explanation: `${q(bad.v, bad.big)} = ${q(bad.v, bad.small)}`,
            worked: readWay(bad.v, bad.big, bad.small),
          },
        ],
      };
    }
    throw new Error("komma-fehler-finden: keine Aufgabe gefunden");
  },
};

export const kommaBlocks: BlockDef[] = [
  kommaEinheitentafel,
  kommaOhneKomma,
  kommaMitKomma,
  kommaGemischt,
  kommaGleichwertig,
  kommaVergleichenOrdnen,
  kommaFehlerFinden,
];
