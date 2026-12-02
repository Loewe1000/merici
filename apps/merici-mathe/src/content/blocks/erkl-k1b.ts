// Helfer für ausführliche Lösungswege (worked) und Fehlererklärungen (why) in Kapitel 1.5–1.8
// (Größen, Kommaschreibweise, Maßstab). Nur von k1-groessen, k1-komma und k1-massstab benutzt.
// Keine Zufallsaufrufe hier – die Aufgaben selbst bleiben unverändert.
//
// Struktur (Fehlerkarte + Lösungsweg-Tabelle):
// - W(title, text, ...show) / WC(title, text, calc, ...show): eine Zeile „Was ich mache | Rechnung / Bild“.
// - mk(value, message, why, { tag, rule, next, nextShow, row, short }): vorhergesehener Fehler.
//   why/rule/next/nextShow verraten die Lösung nicht; short (erst nach dem 2. Versuch) darf konkret sein.
// - atRow(row, list) setzt die Lösungsweg-Zeile für Fehler ohne eigene Zeile; defaultRow(content, row) tut das
//   für alle Lücken in einem Inhalt (Auswahl, Zuordnen, Sortieren …).

import type { Content, Mistake, MistakeDetail, NumberGap, SelectGap, WorkedLine } from "../types";
import { U, UNITS_OF, convertLine, factor, fmt, num, type Qty, type Unit } from "./util-k1b";
import { aeSchema } from "./util-k2b-sub";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";

/** Zusatzangaben zu einem Fehler (ohne why) */
export type Detail = Omit<MistakeDetail, "why">;

/** eine Zeile des Lösungswegs mit Titel, optional mit Darstellung (ohne Lücken) */
export const W = (title: string, text: string, ...show: Content[]): WorkedLine => (show.length ? { title, text, show } : { title, text });

/** eine Zeile des Lösungswegs mit Rechnung(en) rechts, optional mit Darstellung */
export const WC = (title: string, text: string, calc: string[], ...show: Content[]): WorkedLine =>
  (show.length ? { title, text, calc, show } : { title, text, calc });

/** erwarteter Fehler mit kurzer Meldung, Erklärung und Zusatzangaben */
export const mk = (value: number, message: string, why: string, detail: Detail = {}): Mistake => ({ value, message, why, ...detail });

/** setzt die Lösungsweg-Zeile für alle Fehler, die noch keine haben */
export const atRow = <T extends MistakeDetail>(row: number, list: T[]): T[] => list.map((item) => (item.row === undefined ? { ...item, row } : item));

/** setzt die Lösungsweg-Zeile für alle Fehler in einem Inhalt (alle Lückenarten), die noch keine haben */
export function defaultRow<T>(node: T, row: number): T {
  if (Array.isArray(node)) return node.map((item) => defaultRow(item, row)) as T;
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    out[key] = key === "mistakes" && Array.isArray(value) ? atRow(row, value as MistakeDetail[]) : defaultRow(value, row);
  }
  return out as T;
}

const clean = (value: number) => (Number.isInteger(value) ? value : Math.round(value * 1e9) / 1e9);

/** Enthält der Text die Zahl als eigenes Wort? (wie im Selbsttest; auch „82 000“ zählt für 82) */
export function mentionsNumber(text: string, value: number): boolean {
  const spaces = /[\u202f\u00a0\u2009]/g;
  const variants = [...new Set([fmt(value).replace(spaces, " "), fmt(value).replace(spaces, "").replace(/ /g, ""), String(value).replace(".", ",")])];
  const plain = text.replace(spaces, " ");
  return variants.some((v) => new RegExp(`(^|[^\\d,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?")}(?![\\d]|,\\d)`).test(plain));
}

/**
 * Zahlenlücke mit erwarteten Fehlern. Entfernt Werte, die nicht passen: negativ, nicht endlich, gleich der Lösung,
 * doppelt, mit Komma, obwohl die Lücke keine Komma-Taste hat, oder gleich einer Lösung aus `avoid` (andere Lücken).
 */
export function numW(answer: number, extra: Partial<NumberGap> & { avoid?: number[]; fallback?: Mistake[] } = {}): NumberGap {
  const { avoid = [], mistakes = [], fallback = [], ...rest } = extra;
  const comma = !Number.isInteger(answer) || !!rest.decimal || !!rest.money;
  const small = Math.abs(answer) < 10 && Number.isInteger(answer);
  const valid = (list: Mistake[]) => list
    .map((item) => ({ ...item, value: clean(item.value) }))
    // eine Regel, die zufällig die Lösung nennt (z. B. „mal 100“ bei Lösung 100), fällt weg – der Fehler bleibt
    .map((item) => (item.rule && !small && mentionsNumber(item.rule, answer) ? (({ rule: _rule, ...other }) => other)(item) : item))
    .filter((item) => Number.isFinite(item.value) && item.value >= 0 && (comma || Number.isInteger(item.value)))
    .filter((item) => !avoid.some((other) => Math.abs(other - item.value) < 1e-9))
    // Meldung, Erklärung und nächster Schritt dürfen die Lösung nicht nennen (ab zweistellig bzw. Kommazahl). Die Texte
    // sind so geschrieben, dass das nicht vorkommt; nennt ein Text die Lösung doch einmal zufällig, fällt dieser Fehler weg.
    .filter((item) => small || ![item.why, item.message, item.next].some((line) => line && mentionsNumber(line, answer)))
    .filter((item) => Math.abs(item.value - answer) > 1e-9);
  const list = valid(mistakes).filter((item, i, all) => all.findIndex((other) => Math.abs(other.value - item.value) < 1e-9) === i);
  // seltenere Fehler nur, wenn es sonst zu wenige vorhergesehene Fehler gäbe
  for (const item of valid(fallback)) {
    if (list.length >= 4) break;
    if (!list.some((other) => Math.abs(other.value - item.value) < 1e-9)) list.push(item);
  }
  return num(answer, { ...rest, mistakes: list });
}

type OptionMistake = { option: number; message: string; why?: string } & Detail;

/** Auswahllücke mit Fehlerhinweisen je falscher Option */
export function selW(options: string[], answer: number, mistakes: OptionMistake[]): SelectGap {
  const seen = new Set<number>();
  const list = mistakes.filter((item) => {
    if (item.option === answer || item.option < 0 || item.option >= options.length || seen.has(item.option)) return false;
    seen.add(item.option);
    return true;
  });
  return list.length ? { gap: "select", options, answer, mistakes: list } : { gap: "select", options, answer };
}

/** Hängt an eine Auswahl (t: "choice") Fehlerhinweise an – zugeordnet über den Optionstext. */
export function withChoiceMistakes(node: Content, byText: Map<string, { message: string; why: string } & Detail>): Content {
  if (node.t !== "choice") return node;
  const mistakes = node.options
    .map((option, index) => ({ option: index, hint: byText.get(option) }))
    .filter((item) => item.hint && (node.multiple || !node.answer.includes(item.option)))
    .map((item) => ({ ...item.hint!, option: item.option }));
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Hängt an eine Zuordnung (t: "match") Fehlerhinweise für falsche Paare an – über die Texte links/rechts. */
export function withMatchMistakes(node: Content, pairs: ({ left: string; right: string; message: string; why: string } & Detail)[]): Content {
  if (node.t !== "match") return node;
  const seen = new Set<string>();
  const mistakes = pairs.flatMap((pair) => {
    const left = node.left.indexOf(pair.left);
    const right = node.right.indexOf(pair.right);
    if (left < 0 || right < 0 || node.answer[left] === right || seen.has(`${left}/${right}`)) return [];
    seen.add(`${left}/${right}`);
    const { left: _left, right: _right, ...detail } = pair;
    return [{ ...detail, left, right }];
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

// ---------------------------------------------------------------------------
// Einheitentafel (ohne Lücken)

interface Col { label: string; f: number }

/** Spalten je Größenart, groß → klein; H und Z gehören zur Einheit rechts daneben. */
export const TAFEL: Partial<Record<Qty, Col[]>> = {
  laenge: [
    { label: "H", f: 100_000_000 }, { label: "Z", f: 10_000_000 }, { label: "km", f: 1_000_000 }, { label: "H", f: 100_000 }, { label: "Z", f: 10_000 }, { label: "m", f: 1000 },
    { label: "dm", f: 100 }, { label: "cm", f: 10 }, { label: "mm", f: 1 },
  ],
  masse: [
    { label: "T", f: 1_000_000_000_000 }, { label: "H", f: 100_000_000_000 }, { label: "Z", f: 10_000_000_000 }, { label: "t", f: 1_000_000_000 }, { label: "H", f: 100_000_000 }, { label: "Z", f: 10_000_000 },
    { label: "kg", f: 1_000_000 }, { label: "H", f: 100_000 }, { label: "Z", f: 10_000 }, { label: "g", f: 1000 },
    { label: "H", f: 100 }, { label: "Z", f: 10 }, { label: "mg", f: 1 },
  ],
  geld: [{ label: "H", f: 10_000 }, { label: "Z", f: 1000 }, { label: "€", f: 100 }, { label: "Z", f: 10 }, { label: "ct", f: 1 }],
};

/**
 * Ausgefüllte Einheitentafel für v (kleinste Einheit): Ziffern von der ersten Ziffer (bzw. der Spalte `comma`) bis zur
 * Spalte `to`, mit Nullen aufgefüllt; optional Komma hinter der Spalte `comma`. Zeit hat keine Einheitentafel (null).
 */
export function tafelShow(v: number, to: Unit, comma?: Unit): Content | null {
  const cols = TAFEL[to.qty];
  if (!cols) return null;
  const toIdx = cols.findIndex((col) => col.f === to.f);
  const commaIdx = comma ? cols.findIndex((col) => col.f === comma.f) : -1;
  const lead = cols.findIndex((col) => v >= col.f);
  const start = commaIdx >= 0 ? Math.min(lead < 0 ? commaIdx : lead, commaIdx) : Math.max(0, lead);
  let last = cols.length - 1;
  const digit = (i: number) => Math.floor(v / cols[i].f) % 10;
  while (last > 0 && digit(last) === 0) last--;
  const end = Math.max(toIdx, last);
  // die Spalte der Einheit ganz links mit zeigen, damit man sieht, wohin die Ziffern gehören
  const unitIdx = (i: number) => { let j = i; while (j < cols.length - 1 && (cols[j].label === "H" || cols[j].label === "Z")) j++; return j; };
  const to2 = Math.max(end, unitIdx(start));
  const row: (string | null)[] = [];
  for (let i = start; i <= to2; i++) row.push(i <= end ? String(digit(i)) : null);
  return { t: "placevalue", columns: cols.slice(start, to2 + 1).map((col) => col.label), rows: [row], ...(commaIdx >= 0 ? { commaAfter: commaIdx - start } : {}) };
}

/** Nur die Tafel, falls es eine gibt (für W(text, ...showIf(...))) */
export const showIf = (node: Content | null): Content[] => (node ? [node] : []);

// ---------------------------------------------------------------------------
// Umrechnen: Texte

/** Kette der Einheiten von big nach small (inklusive), z. B. m → dm → cm */
export function chainUnits(big: Unit, small: Unit): Unit[] {
  const units = UNITS_OF[big.qty];
  const a = units.indexOf(big);
  const b = units.indexOf(small);
  return a <= b ? units.slice(a, b + 1) : units.slice(b, a + 1).reverse();
}
export const chainText = (big: Unit, small: Unit) => chainUnits(big, small).map((unit) => unit.sym).join(" → ");

/** Spalten der Einheitentafel von big bis small, z. B. „km | H | Z | m“ */
export function tafelPath(big: Unit, small: Unit): string {
  const cols = TAFEL[big.qty];
  if (!cols) return chainText(big, small);
  const a = cols.findIndex((col) => col.f === big.f);
  const b = cols.findIndex((col) => col.f === small.f);
  return cols.slice(a, b + 1).map((col) => col.label).join(" | ");
}

/** Leere Einheitentafel von big bis small: vorn `lead`, hinten „?“ (Bild für „So kommst du weiter“, ohne Lösung) */
export function tafelAsk(big: Unit, small: Unit, lead = "1"): Content | null {
  const cols = TAFEL[big.qty];
  if (!cols) return null;
  const a = cols.findIndex((col) => col.f === big.f);
  const b = cols.findIndex((col) => col.f === small.f);
  if (a < 0 || b <= a) return null;
  const row: (string | null)[] = cols.slice(a, b + 1).map((_, i) => (i === 0 ? lead : i === b - a ? "?" : null));
  return { t: "placevalue", columns: cols.slice(a, b + 1).map((col) => col.label), rows: [row] };
}

/** nextShow nur, wenn es eine Tafel gibt */
export const askShow = (big: Unit, small: Unit, lead?: string): Detail => {
  const node = tafelAsk(big, small, lead);
  return node ? { nextShow: [node] } : {};
};

/** Warum ist die Umrechnungszahl so? (ohne die Zahl selbst zu nennen) */
export function factorReason(big: Unit, small: Unit): string {
  if (big.qty === "zeit") {
    if (big === U.d) return "Ein Tag reicht von Mitternacht bis Mitternacht – der Stundenzeiger läuft dabei zweimal ganz herum.";
    if (big === U.h) return "Der Minutenzeiger läuft in einer Stunde einmal ganz herum – zähle die Minutenstriche auf der Uhr.";
    if (big === U.min) return "Der Sekundenzeiger läuft in einer Minute einmal ganz herum – zähle die Sekundenstriche auf der Uhr.";
  }
  if (big.qty === "geld") return "Überlege, wie viele 1-Cent-Münzen so viel wert sind wie eine 1-Euro-Münze.";
  return `Zähle in der Einheitentafel die Schritte von ${big.sym} nach ${small.sym} (${tafelPath(big, small)}). Mit jedem Schritt nach rechts wird die Einheit zehnmal kleiner – du brauchst zehnmal so viele davon.`;
}

/** nächster Handgriff, um die Umrechnungszahl zu finden (ohne sie zu nennen) */
export function factorNext(big: Unit, small: Unit): string {
  if (big.qty === "zeit") return factorReason(big, small);
  if (big.qty === "geld") return "Überlege, wie viele 1-Cent-Münzen so viel wert sind wie eine 1-Euro-Münze.";
  return `Zähle in der Einheitentafel die Schritte von ${big.sym} nach ${small.sym}: Jeder Schritt nach rechts heißt mal zehn.`;
}

/** Regel zur Umrechnungszahl ohne Zahl (für Aufgaben, in denen die Umrechnungszahl selbst gesucht ist) */
function factorRule(qty: Qty): string | undefined {
  if (qty === "zeit") return "Bei der Zeit gibt es keine Zehnerschritte: Denk an die Uhr und an den Tag.";
  if (qty === "geld") return undefined;
  return "Ein Schritt nach rechts in der Einheitentafel: Die Einheit wird zehnmal kleiner, die Maßzahl zehnmal größer.";
}

/** kurzer Name für eine Umrechnungszahl, um zu sagen, wohin sie gehört */
function whereFactor(x: number): string {
  if (x === 10) return "10 passt z. B. zu 1 cm = 10 mm";
  if (x === 100) return "100 passt z. B. zu 1 m = 100 cm oder 1 € = 100 ct";
  if (x === 1000) return "1000 passt z. B. zu 1 km = 1000 m oder 1 kg = 1000 g";
  if (x === 60) return "60 gehört zur Uhr: 1 h = 60 min und 1 min = 60 s";
  if (x === 24) return "24 gehört zum Tag: 1 d = 24 h";
  return "";
}

/** Nullen einer Umrechnungszahl mit passendem Verb, z. B. „kommen nur 3 Nullen dazu“ / „fällt nur eine Null weg“ */
const zerosDo = (x: number, verb: "dazu" | "weg") => {
  const n = String(x).length - 1;
  const one = n === 1;
  return verb === "dazu" ? `${one ? "kommt" : "kommen"} nur ${one ? "eine Null" : `${n} Nullen`} dazu` : `${one ? "fällt" : "fallen"} nur ${one ? "eine Null" : `${n} Nullen`} weg`;
};

/**
 * Fehler bei der Umrechnungszahl selbst (die Umrechnungszahl ist die Lösung – why, rule und next nennen sie nicht).
 * row: Zeile im Lösungsweg, in der die Umrechnungszahl begründet wird.
 */
export function umrechnungszahlMistakesW(big: Unit, small: Unit, row?: number): Mistake[] {
  const f = factor(big, small);
  const time = big.qty === "zeit";
  const candidates = time ? [10, 100, 1000, 60, 24] : [10, 100, 1000];
  return candidates.filter((x) => x !== f).map((x) => {
    let message: string;
    let tag: string;
    if (time && [10, 100, 1000].includes(x)) { message = "Bei der Zeit ist die Umrechnungszahl nie 10, 100 oder 1000. Denk an die Uhr."; tag = "wie bei Metern"; }
    else if (time) { message = `${fmt(x)} ist nicht die Umrechnungszahl von ${big.sym} nach ${small.sym}. Prüfe die Zeitspanne zwischen diesen beiden Einheiten.`; tag = "falsche Zeitzahl"; }
    else if (big.qty === "masse") { message = `${fmt(x)} reicht für die Umrechnung von ${big.sym} nach ${small.sym} nicht aus. Zähle die Stellen in der Einheitentafel.`; tag = "falscher Schritt"; }
    else if (big.qty === "geld") { message = "Wie viele Cent hat ein Euro?"; tag = "falsche Zahl"; }
    else { message = x > f ? `${fmt(x)} ist zu groß: Zähle die Schritte von ${big.sym} nach ${small.sym}.` : `${fmt(x)} ist zu klein: Zähle die Schritte von ${big.sym} nach ${small.sym}.`; tag = x > f ? "zu groß" : "zu klein"; }
    // keine Beispiel-Umrechnungen nennen – sie könnten eine andere Lücke derselben Aufgabe verraten
    const why = time || big.qty === "geld"
      ? `Hier geht es um ${big.sym} und ${small.sym}. ${time && [10, 100, 1000].includes(x) ? "Bei der Zeit gibt es keine Einheitentafel mit Zehnerschritten wie bei Metern." : `${fmt(x)} gehört zu einem anderen Einheitenpaar.`}`
      : x > f
        ? `Mit dem Faktor ${fmt(x)} gehst du in der Einheitentafel über ${small.sym} hinaus.`
        : `Mit dem Faktor ${fmt(x)} kommst du in der Einheitentafel noch nicht bis ${small.sym}.`;
    return mk(x, message, why, {
      tag, rule: factorRule(big.qty), next: factorNext(big, small), ...askShow(big, small), row,
      short: `${convertLine(big, small)}, nicht ${fmt(x)}.`,
    });
  });
}

/**
 * Fehler beim Umrechnen mit bekannter Umrechnungszahl.
 * down: a (in big) → a · f (in small) · up: a (in small) → a : f (in big)
 * rows: Zeilen im Lösungsweg für Richtung (dir), Umrechnungszahl (factor) und Rechnung (calc).
 */
export function convMistakesW(a: number, big: Unit, small: Unit, dir: "down" | "up", rows: { dir?: number; factor?: number; calc?: number } = {}): Mistake[] {
  const f = factor(big, small);
  const out: Mistake[] = [];
  const time = big.qty === "zeit";
  const down = dir === "down";
  // bei 1 big = ? small ist die Umrechnungszahl selbst die Lösung – dann nur den Weg beschreiben
  const factorIsAnswer = down && a === 1;
  const line = factorIsAnswer ? factorReason(big, small) : `Es gilt ${convertLine(big, small)}.`;
  const convRule = factorRule(big.qty);
  const dirRule = down ? "In die kleinere Einheit wird die Maßzahl größer: malnehmen." : "In die größere Einheit wird die Maßzahl kleiner: teilen.";
  const right = down ? `${fmt(a)} · ${fmt(f)} = ${fmt(a * f)}` : `${fmt(a)} : ${fmt(f)} = ${fmt(a / f)}`;
  // der nächste Handgriff ist das Finden der Umrechnungszahl – nicht die fertige Rechnung
  const factorDetail: Detail = {
    rule: convRule,
    next: big.qty === "laenge" || big.qty === "masse" ? `Welche Umrechnungszahl gehört zu ${big.sym} → ${small.sym}? ${factorNext(big, small)}` : factorNext(big, small),
    ...askShow(big, small), row: rows.factor,
  };
  const others = time ? [100, 10, f === 24 ? 60 : 24] : [10, 100, 1000, f * 10].filter((x, i, list) => list.indexOf(x) === i);
  for (const x of others) {
    if (x === f) continue;
    const exact = down ? a * x : a / x;
    // beim Teilen: zu viele Stellen weggestrichen (nur Längen/Gewichte/Geld)
    const struck = !Number.isInteger(exact);
    const value = !struck ? exact : !time && !down ? Math.floor(exact) : NaN;
    if (!Number.isInteger(value) || value <= 0) continue;
    let message: string;
    let why: string;
    let detail: Detail;
    if (struck) {
      message = "Du hast zu viele Stellen weggestrichen.";
      why = "Du darfst am Ende nur so viele Nullen streichen, wie die Umrechnungszahl hat. Dabei sind Ziffern verloren gegangen, die keine Nullen sind.";
      detail = { tag: "zu viel gestrichen", rule: "Streiche nur so viele Nullen, wie die Umrechnungszahl hat.", next: `Prüfe die Umrechnungszahl von ${small.sym} in ${big.sym} und zähle ihre Nullen.`,
        row: rows.calc, short: `Bei ${fmt(f)} ${zerosDo(f, "weg")}.` };
    } else if (time) {
      message = [10, 100, 1000].includes(x) ? "Bei der Zeit rechnet man nicht mit 10, 100 oder 1000." : `${x} ist hier nicht die Umrechnungszahl.`;
      why = [10, 100, 1000].includes(x)
        ? `Du hast mit ${fmt(x)} gerechnet – so wie bei Metern und Zentimetern.`
        : `${whereFactor(x)}. Hier geht es aber um ${big.sym} und ${small.sym}.`;
      detail = { ...factorDetail, tag: [10, 100, 1000].includes(x) ? "wie bei Metern" : "falsche Zeitzahl", short: `Mit ${fmt(x)} statt mit ${fmt(f)} gerechnet.` };
    } else if (x === f * 10) {
      message = down ? "Da ist eine Null zu viel angehängt." : "Da ist eine Null zu viel gestrichen.";
      why = `Die Umrechnungszahl hat so viele Nullen, wie du ${down ? "anhängst" : "streichst"} – nicht mehr.`;
      detail = { ...factorDetail, tag: down ? "Null zu viel" : "zu viel gestrichen", short: `Bei ${fmt(f)} ${zerosDo(f, down ? "dazu" : "weg")}.` };
    } else if (x < f) {
      message = down ? "Da fehlen Nullen – die Umrechnungszahl ist größer." : "Da sind noch Nullen übrig – die Umrechnungszahl ist größer.";
      why = `Zwischen ${big.sym} und ${small.sym} ist der Schritt größer als ${fmt(x)}.`;
      detail = { ...factorDetail, tag: "Umrechnungszahl zu klein", short: `Mit ${fmt(x)} statt mit ${fmt(f)} gerechnet.` };
    } else {
      message = down ? "Da sind zu viele Nullen angehängt – die Umrechnungszahl ist kleiner." : "Da sind zu viele Nullen gestrichen – die Umrechnungszahl ist kleiner.";
      why = `Zwischen ${big.sym} und ${small.sym} ist der Schritt kleiner als ${fmt(x)}.`;
      detail = { ...factorDetail, tag: "Umrechnungszahl zu groß", short: `Mit ${fmt(x)} statt mit ${fmt(f)} gerechnet.` };
    }
    // die Umrechnung steht schon in der Regel – why nennt sie nur, wenn die Umrechnungszahl selbst gesucht ist
    out.push(mk(value, message, factorIsAnswer ? `${why} ${line}` : why, detail));
  }
  // additive Fehlvorstellung (Umrechnen als „Umrechnungszahl dazuzählen“)
  if (down && a > 1 && !time) out.push(mk(a + f, "Nicht addieren – malnehmen.",
    `Aus jedem einzelnen ${big.sym} werden so viele ${small.sym}, wie die Umrechnungszahl sagt.`,
    { tag: "addiert", rule: "Umrechnen heißt malnehmen, nicht dazuzählen.", next: `Nimm ${fmt(a)} mit der Umrechnungszahl mal.`, row: rows.calc, short: `Nicht ${fmt(a)} + ${fmt(f)}, sondern ${fmt(a)} · ${fmt(f)}.` }));
  if (down) {
    out.push(mk(a, "Du hast die Zahl nur abgeschrieben. Rechne noch um.",
      `1 ${small.sym} ist viel weniger als 1 ${big.sym}. In der kleineren Einheit brauchst du mehr Stück – die Zahl wird größer.`,
      { tag: "nicht umgerechnet", rule: dirRule, next: `Nimm ${fmt(a)} mit der Umrechnungszahl von ${big.sym} in ${small.sym} mal.`, row: rows.dir, short: `Die Zahl muss noch umgerechnet werden: ${right}.` }));
    if (Number.isInteger(a / f)) out.push(mk(a / f, "Du hast geteilt. In die kleinere Einheit wird die Zahl größer.",
      `${small.sym} ist die kleinere Einheit – davon brauchst du mehr Stück. Deshalb nimmst du mit der Umrechnungszahl mal.`,
      { tag: "falsche Richtung", rule: dirRule, next: `Nimm ${fmt(a)} mit der Umrechnungszahl mal, statt zu teilen.`, row: rows.dir, short: `Mal statt geteilt: ${right}.` }));
  } else {
    out.push(mk(a * f, "Du hast malgenommen. In die größere Einheit wird die Zahl kleiner.",
      `${big.sym} ist die größere Einheit – davon brauchst du weniger Stück. Deshalb teilst du durch die Umrechnungszahl.`,
      { tag: "falsche Richtung", rule: dirRule, next: "Teile durch die Umrechnungszahl, statt malzunehmen.", row: rows.dir, short: `Geteilt statt mal: ${right}.` }));
    out.push(mk(a, "Du hast die Zahl nur abgeschrieben. Rechne noch um.",
      `1 ${big.sym} ist viel mehr als 1 ${small.sym}. In der größeren Einheit brauchst du weniger Stück – die Zahl wird kleiner.`,
      { tag: "nicht umgerechnet", rule: dirRule, next: `Teile die Zahl durch die Umrechnungszahl von ${small.sym} in ${big.sym}.`, row: rows.dir, short: `Die Zahl muss noch umgerechnet werden: ${right}.` }));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Schriftliches Addieren/Subtrahieren: typische Fehler und fertige Rechnung (ohne Lücken)

const digitsOf = (n: number, w: number) => String(n).padStart(w, "0").split("").map(Number);

/** in jeder Spalte die kleinere von der größeren Ziffer abgezogen */
export function digitAbsDiff(x: number, y: number): number {
  const w = Math.max(String(x).length, String(y).length);
  const a = digitsOf(x, w);
  const b = digitsOf(y, w);
  return Number(a.map((d, i) => Math.abs(d - b[i])).join(""));
}

/** ergänzt, aber den Übertrag in der nächsten Spalte vergessen */
export function subNoBorrow(x: number, y: number): number {
  const w = Math.max(String(x).length, String(y).length);
  const a = digitsOf(x, w);
  const b = digitsOf(y, w);
  return Number(a.map((d, i) => (d >= b[i] ? d - b[i] : d + 10 - b[i])).join(""));
}

/** Addition ohne Übertrag */
export function addNoCarry(x: number, y: number): number {
  const w = Math.max(String(x).length, String(y).length);
  const a = digitsOf(x, w);
  const b = digitsOf(y, w);
  return Number(a.map((d, i) => (d + b[i]) % 10).join(""));
}

/** Entbündeln über Nullen: Die Nullen im Minuenden werden als 10 behandelt, ohne zur 9 zu werden (2000 − 943 → 1167). */
export function subZeroBorrow(x: number, y: number): number {
  const w = String(x).length;
  const a = digitsOf(x, w);
  const b = digitsOf(y, w);
  const out: number[] = [];
  let pending = 0;
  for (let i = w - 1; i >= 0; i--) {
    let m = a[i];
    if (m === 0 && (pending || b[i] > 0)) { out.unshift(10 - b[i]); pending = 1; continue; }
    if (pending) { m -= 1; pending = 0; }
    if (m < b[i]) { m += 10; pending = 1; }
    out.unshift(m - b[i]);
  }
  return Number(out.map((d) => (d === 10 ? 0 : d)).join(""));
}

/** Text je Subtraktionsverfahren (methods.ts): Ergänzen (Schlüssel-Fassung) oder Entbündeln */
const bySub = <T,>(ee: T, ae: T): T => byMethod<"sub", T>("sub", { ee, ae });

/**
 * typische Fehler beim schriftlichen Subtrahieren x − y (nur, wenn sie vom richtigen Ergebnis abweichen).
 * Die falschen Werte sind in beiden Verfahren dieselben, nur die Erklärung folgt dem gewählten Verfahren (sub=ee/ae):
 * subZeroBorrow = Übertrag bei den Nullen vergessen ↔ 0 nicht zur 9 geworden, subNoBorrow = Übertrag vergessen ↔
 * Nachbarziffer nach dem Entbündeln nicht verringert, digitAbsDiff = umgedreht gerechnet (statt ergänzt ↔ statt entbündelt).
 */
export function subMistakes(x: number, y: number, unit: string, bundle?: { big: string; f: number }): Mistake[] {
  const out: Mistake[] = [];
  const right = x - y;
  const zb = subZeroBorrow(x, y);
  if (zb !== right && zb !== digitAbsDiff(x, y) && zb !== subNoBorrow(x, y)) out.push(bySub(
    mk(zb, "Vorsicht bei den Nullen: Auch dort kommt der Übertrag unten dazu.",
      "Oben stehen Nullen. Du ergänzt dort bis 10 – aber zuerst kommt der Übertrag aus der Spalte rechts zur unteren Ziffer dazu.",
      { tag: "Nullen ergänzt", rule: "Steht oben eine 0, ergänzt du von unten (mit Übertrag) bis 10 und gibst wieder 1 weiter.", next: "Rechne die Spalten mit den Nullen von rechts nach links noch einmal – mit Übertrag.", short: "Auch bei einer 0 oben zählt der Übertrag mit." }),
    mk(zb, "Vorsicht bei den Nullen: Beim Entbündeln wird aus der 0 eine 9.",
      "Oben stehen Nullen. Beim Entbündeln über die Nullen hinweg wird die nächste Ziffer links eins kleiner.",
      { tag: "Nullen entbündelt", rule: "Beim Entbündeln über Nullen wird jede 0 zur 9.", next: "Rechne die Spalten mit den Nullen von rechts nach links noch einmal.", short: "Beim Entbündeln wird jede 0 zur 9, nicht zur 10." })));
  const abs = digitAbsDiff(x, y);
  if (abs !== right) out.push(mk(abs, "Du hast die kleinere Ziffer von der größeren abgezogen.",
    `Beim Subtrahieren von ${fmt(y)} ${unit} steht oben in manchen Spalten die kleinere Ziffer. Dort darfst du nicht einfach andersherum rechnen.`,
    bySub(
      { tag: "umgedreht gerechnet", rule: "Immer von unten nach oben ergänzen – reicht es nicht, gibt es einen Übertrag.", next: "Ergänze in jeder Spalte von der unteren bis zur oberen Ziffer und schreibe Überträge auf.", short: "Oben minus unten, nicht die kleinere von der größeren Ziffer." },
      { tag: "nicht entbündelt", rule: "Ist die obere Ziffer zu klein, wird entbündelt: links 1 weg, hier 10 mehr.", next: "Entbündele in diesen Spalten und ziehe dann oben minus unten ab.", short: "Oben minus unten, nicht die kleinere von der größeren Ziffer." })));
  const nb = subNoBorrow(x, y);
  if (nb !== right && nb !== abs) out.push(bundle && x % bundle.f === 0
    ? mk(nb, `Du hast 1 ${bundle.big} umgewandelt – dann bleibt aber 1 ${bundle.big} weniger übrig.`,
      `Um die ${unit} abziehen zu können, hast du 1 ${bundle.big} in ${fmt(bundle.f)} ${unit} umgewandelt. Dieser eine ${bundle.big} fehlt dann bei den ganzen ${bundle.big}. Zieh ihn dort ab.`,
      { tag: `1 ${bundle.big} zu viel`, rule: `Wer 1 ${bundle.big} umwandelt, hat danach 1 ${bundle.big} weniger.`, next: `Zieh bei den ganzen ${bundle.big} den umgewandelten ab.`, short: `Der umgewandelte ${bundle.big} fehlt bei den ganzen ${bundle.big}.` })
    : bySub(
      mk(nb, "Übertrag vergessen.",
        "In den Spalten hast du richtig ergänzt. Aber wenn du in einer Spalte über die Zehn ergänzt, musst du in der nächsten Spalte links einen Übertrag 1 mitrechnen. Den hast du vergessen.",
        { tag: "Übertrag vergessen", rule: "Nach dem Ergänzen über 10 kommt in der nächsten Spalte 1 unten dazu.", next: "Rechne Spalte für Spalte von rechts und schreibe jeden Übertrag klein auf.", short: "Hier fehlt ein Übertrag." }),
      mk(nb, "Nach dem Entbündeln die Ziffer links nicht verringert.",
        "In den Spalten hast du richtig entbündelt und abgezogen. Aber die Ziffer links daneben hat dabei 1 abgegeben – sie wird durchgestrichen und um 1 kleiner. Das hast du vergessen.",
        { tag: "Nachbarziffer nicht verringert", rule: "Wird entbündelt, gibt die Stelle links daneben 1 ab: Ihre Ziffer wird um 1 kleiner.", next: "Rechne Spalte für Spalte von rechts und notiere jede verringerte Ziffer klein darüber.", short: "Die Ziffer links daneben wird beim Entbündeln kleiner." })));
  out.push(mk(x + y, "Du hast addiert. Hier wird etwas weggenommen.",
    `Es wird etwas weggenommen oder abgezogen – das Ergebnis muss kleiner sein als der Wert, mit dem du anfängst. Subtrahiere den zweiten Wert.`,
    { tag: "addiert", rule: "Wegnehmen heißt subtrahieren.", next: "Ziehe den zweiten Wert ab, statt zu addieren.", short: `Minus statt plus: ${fmt(x)} − ${fmt(y)}.` }));
  out.push(mk(y, "Das ist der Teil, der abgezogen wird.",
    `Das ist das, was weggenommen wird. Gefragt ist, was übrig bleibt: Ziehe diesen Teil vom ganzen Wert (in ${unit}) ab.`,
    { tag: "Teil statt Rest", rule: "Rest = Ganzes minus weggenommener Teil.", next: "Ziehe diesen Teil vom ganzen Wert ab.", short: "Das ist der Teil, der weggenommen wird." }));
  out.push(mk(x, "Du hast nur umgerechnet. Ziehe noch ab.",
    `Das Umrechnen in ${unit} stimmt. Jetzt musst du noch den zweiten Wert abziehen.`,
    { tag: "nicht abgezogen", next: "Ziehe jetzt noch den zweiten Wert ab.", short: `Hier fehlt noch − ${fmt(y)} ${unit}.` }));
  return out;
}

/** typischer Fehler beim schriftlichen Addieren: Übertrag vergessen */
export function addMistakes(x: number, y: number, _unit: string): Mistake[] {
  const nc = addNoCarry(x, y);
  return nc !== x + y ? [mk(nc, "Übertrag vergessen.",
    `Beim Addieren kommt in einer Spalte 10 oder mehr heraus. Dann schreibst du nur die Einer-Ziffer hin und gibst 1 als Übertrag in die nächste Spalte links weiter.`,
    { tag: "Übertrag vergessen", rule: "Ab 10 in einer Spalte: Einer hinschreiben, 1 in die nächste Spalte weitergeben.", next: "Addiere Spalte für Spalte von rechts und schreibe jeden Übertrag klein auf.", short: "Hier fehlt ein Übertrag." })] : [];
}

/** fertig gerechnete schriftliche Subtraktion x − y: Übertragszeile (Ergänzen) bzw. Durchstreichen und Notizzeilen (Entbündeln, sub=ae) */
export function columnSub(x: number, y: number): Content {
  if (useMethod("sub") === "ae") return aeSchema(x, y, { carry: subNoBorrow(x, y) === x - y ? "none" : "show", result: "show" });
  const w = String(x).length;
  const a = digitsOf(x, w);
  const b = digitsOf(y, w);
  const carries: (string | null)[] = Array.from({ length: w }, () => null);
  let carry = 0;
  for (let i = w - 1; i >= 0; i--) {
    const need = b[i] + carry;
    carry = a[i] < need ? 1 : 0;
    if (carry && i > 0) carries[i - 1] = "1";
  }
  const cells = (n: number) => { const s = String(n); return Array.from({ length: w }, (_, i) => (i < w - s.length ? null : s[i - (w - s.length)])); };
  return { t: "column", rows: [{ cells: cells(x) }, { op: "−", cells: cells(y) }, { cells: carries, carry: true }, { cells: cells(x - y) }], rules: [2] };
}

/** fertig gerechnete schriftliche Addition x + y mit Übertragszeile */
export function columnAdd(x: number, y: number): Content {
  const w = String(x + y).length;
  const a = digitsOf(x, w);
  const b = digitsOf(y, w);
  const carries: (string | null)[] = Array.from({ length: w }, () => null);
  let carry = 0;
  for (let i = w - 1; i >= 0; i--) {
    carry = a[i] + b[i] + carry >= 10 ? 1 : 0;
    if (carry && i > 0) carries[i - 1] = "1";
  }
  const cells = (n: number) => { const s = String(n); return Array.from({ length: w }, (_, i) => (i < w - s.length ? null : s[i - (w - s.length)])); };
  // Übertrag oben (add=oben) über dem ersten Summanden – nur gefragt, wenn es überhaupt einen Übertrag gibt
  if (carries.some((c) => c !== null) && useMethod("add") === "oben") return { t: "column", rows: [{ cells: carries, carry: true }, { cells: cells(x) }, { op: "+", cells: cells(y) }, { cells: cells(x + y) }], rules: [2] };
  return { t: "column", rows: [{ cells: cells(x) }, { op: "+", cells: cells(y) }, { cells: carries, carry: true }, { cells: cells(x + y) }], rules: [2] };
}

// ---------------------------------------------------------------------------
// Sortieren: typische falsche Reihenfolgen

type SortCandidate = { key: (text: string) => number; message: string; why: string } & Detail;

/** Zeilen im Lösungsweg: compare = wo die Angaben vergleichbar gemacht werden, order = Ergebnis-Reihenfolge */
type SortRows = { compare?: number; order?: number; swapNext?: string; swapRule?: string };

/**
 * Hängt an ein Sortier-Kärtchen-Feld (t: "sort") typische falsche Reihenfolgen an.
 * value = wahrer Wert je Kärtchentext; wrongKeys = falsche Denkweisen (Schlüssel je Kärtchen, bei Gleichstand wahrer Wert);
 * dazu immer „genau umgekehrt“ und 1–2 vertauschte Nachbarn an der knappsten Stelle.
 */
export function withSortMistakes(node: Content, value: (text: string) => number, ascending: boolean, wrongKeys: SortCandidate[],
  swapWhy: (first: string, second: string) => string, rows: SortRows = {}): Content {
  if (node.t !== "sort") return node;
  const items = node.items;
  const dir = ascending ? 1 : -1;
  const goal = ascending ? "die kleinste zuerst" : "die größte zuerst";
  const orderBy = (key: (text: string) => number) =>
    items.map((_, i) => i).sort((a, b) => dir * (key(items[a]) - key(items[b])) || dir * (value(items[a]) - value(items[b])));
  const right = node.answer;
  // die Denkfehler zuerst: Fällt einer mit „genau umgekehrt“ zusammen, gewinnt die inhaltliche Meldung
  const swapNext = rows.swapNext ?? "Vergleiche die beiden Angaben noch einmal in derselben Einheit.";
  const swapped = (p: string, r: string): Detail => ({ tag: "vertauscht", rule: rows.swapRule ?? "Erst alles in dieselbe Einheit, dann vergleichen.", next: swapNext, row: rows.compare, short: `${p} und ${r} sind vertauscht.` });
  const list: ({ order: number[]; message: string; why: string } & Detail)[] = [
    ...wrongKeys.map(({ key, ...cand }) => ({ row: rows.compare, ...cand, order: orderBy(key) })),
    { order: [...right].reverse(), message: `Genau andersherum – gefragt ist ${goal}.`,
      why: `Deine Reihenfolge stimmt, nur die Richtung nicht: Du hast ${ascending ? "mit der größten" : "mit der kleinsten"} Angabe angefangen. Lies die Aufgabe noch einmal – gesucht ist ${goal}.`,
      tag: "falsche Richtung", rule: `Gesucht ist ${goal}.`, next: "Lies in der Aufgabe nach, womit du anfangen sollst.", row: rows.order, short: "Die Reihenfolge ist genau andersherum." },
  ];
  // Nachbarn vertauscht: die zwei knappsten Stellen (kleinster Unterschied im Verhältnis)
  const gaps = right.slice(0, -1).map((a, i) => ({ i, ratio: Math.abs(Math.log(value(items[right[i + 1]]) / value(items[a]))) }))
    .sort((x, y) => x.ratio - y.ratio).slice(0, 3);
  for (const { i } of gaps) {
    const order = [...right];
    [order[i], order[i + 1]] = [order[i + 1], order[i]];
    const [p, q] = [items[right[i]], items[right[i + 1]]];
    list.push({ order, message: "Fast – zwei Kärtchen, die nebeneinander liegen, sind vertauscht.", why: swapWhy(p, q), ...swapped(p, q) });
  }
  const seen = new Set<string>([right.join(",")]);
  const mistakes = list.filter((item) => {
    const k = item.order.join(",");
    if (seen.has(k) || item.order.length !== items.length || new Set(item.order).size !== items.length) return false;
    seen.add(k);
    return true;
  });
  // falls die Denkfehler zusammenfallen: ein Kärtchen an den Anfang bzw. ans Ende gerutscht
  for (let from = 0; from < right.length && mistakes.length < 4; from++) {
    for (const to of [0, right.length - 1]) {
      if (mistakes.length >= 4 || to === from) continue;
      const order = [...right];
      const [card] = order.splice(from, 1);
      order.splice(to, 0, card);
      const k = order.join(",");
      if (seen.has(k)) continue;
      seen.add(k);
      const neighbour = items[right[to]];
      mistakes.push({ order, message: `${items[card]} steht an der falschen Stelle.`, why: swapWhy(items[card], neighbour), ...swapped(items[card], neighbour),
        short: `${items[card]} gehört an eine andere Stelle.` });
    }
  }
  return mistakes.length ? { ...node, mistakes } : node;
}

/** erste Zahl einer Angabe („12 500 g“ → 12500, „3,45 m“ → 3.45, „3 kg 450 g“ → 3) */
export function firstNumber(label: string): number {
  const match = label.match(/^\d[\d \u00a0\u202f]*?(,\d+)?(?=\s*[^\d\s,])/u);
  return match ? Number(match[0].replace(/[ \u00a0\u202f]/g, "").replace(",", ".")) : Number.NaN;
}
