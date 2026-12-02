// Gemeinsame Helfer für die Blöcke 2.1–2.5 (Kopfrechnen, Rechenausdrücke, Rechengesetze, Distributivgesetz).
// Rechenzeichen wie im Buch: + − · :   (Minus als U+2212, Mal als Halbhochpunkt)

import { formatNumber } from "../check";
import { KINDS, type Kind, type KindInfo } from "./k2-kinds";
import { SUB_AE_KINDS } from "./kinds-sub-ae";
import { ADD_OBEN_KINDS } from "./kinds-add-oben";
import { MUL_GITTER_KINDS } from "./kinds-mul-gitter";
import { DIV_KURZ_KINDS } from "./kinds-div-kurz";
import { useMethod, type CalcOp } from "@schule/luecken/src/content/methods";
import type { Content, FigureItem, Inline, Mistake, NumberGap, Pt, Rng, SelectGap, Step, Task, WorkedLine } from "../types";

export type Draft = Omit<Task, "blockId" | "level" | "key">;

export const fmt = formatNumber;

// ---------------------------------------------------------------------------
// Zufall

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
export const chance = (rng: Rng, p: number) => rng() < p;

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const sample = <T,>(rng: Rng, items: readonly T[], count: number): T[] => shuffle(rng, items).slice(0, count);

/** Zufällige Zahl aus [min, max], die nicht durch `not` teilbar ist (z. B. keine Zehnerzahl). */
export function randNot(rng: Rng, min: number, max: number, not: number): number {
  for (let i = 0; i < 100; i++) {
    const n = randInt(rng, min, max);
    if (n % not !== 0) return n;
  }
  return min % not === 0 ? min + 1 : min;
}

/** Genitiv eines Vornamens: „Leas“, aber „Jonas’“ */
export const gen = (name: string) => (/[sßxz]$/.test(name) ? `${name}’` : `${name}s`);
/** Vornamen aus NAMES, die Mädchen bezeichnen (für ihr/sein) */
export const FEMALE = new Set(["Lea", "Mia", "Emma", "Hanna", "Mila", "Ella", "Frieda", "Ida"]);

export const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ella", "Noah", "Frieda", "Ben", "Ida", "Emil"];

// ---------------------------------------------------------------------------
// Bausteine

/** Zahlenlücke; Fehlerhinweise für die richtige Antwort, doppelte oder ungültige Werte werden entfernt. */
export function num(answer: number, mistakes?: Mistake[], extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (mistakes) {
    const seen = new Set<number>();
    // erst Hinweise entfernen, deren Warum die Lösung nennen würde – dann Doppelte (der erste gültige gewinnt)
    const list = mistakes.map((item) => (item.why ? { ...item, why: withoutAnswer(item.why, answer) } : item))
      .filter((item) => item.why !== "")
      .filter((item) => {
        if (Math.abs(item.value - answer) < 1e-9 || seen.has(item.value) || !Number.isFinite(item.value) || item.value < 0) return false;
        if (!Number.isInteger(item.value) && !extra.decimal && !extra.money) return false;
        seen.add(item.value);
        return true;
      });
    if (list.length) gap.mistakes = list;
  }
  return gap;
}

/**
 * Früher: Zahlenlücke, aufgefüllt mit allgemeinen Füllfehlern („Ein Zehner zu viel“, „Knapp daneben“). Diese Füller
 * beschreiben keinen beobachteten Denkfehler und nennen den Betrag der Korrektur – sie entfallen. Lieber wenige echte
 * Fehler als viele erfundene. (Signatur bleibt für die Aufrufer gleich.)
 */
export function numMin(answer: number, mistakes: Mistake[], extra: Partial<NumberGap> = {}, _min = 4): NumberGap {
  return num(answer, mistakes, extra);
}

/** Zahl als eigenständiges Wort im Text? (nicht Teil einer längeren Zahl) */
export function mentions(textValue: string, value: number): boolean {
  const forms = [...new Set([fmt(value), String(value).replace(".", ","), String(value), ...(Number.isInteger(value) ? [] : [value.toFixed(2).replace(".", ",")])])].map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`(^|[^\\d,])(${forms.join("|")})(?![\\d]|,\\d)`).test(textValue);
}

/**
 * Sicherheitsnetz: Die „Warum?“-Erklärung darf die Lösung nicht verraten – Sätze, die die Lösungszahl enthalten,
 * werden entfernt (die Texte sind so geschrieben, dass das praktisch nie nötig ist).
 */
function withoutAnswer(why: string, answer: number): string {
  // einstellige Lösungen (0–9) kommen in Erklärungen ständig als Ziffer vor („3 Zehner“) – die gelten nicht als verraten
  if (Number.isInteger(answer) && Math.abs(answer) < 10) return why;
  if (!mentions(why, answer)) return why;
  if ((globalThis as { __K2A_STRICT__?: boolean }).__K2A_STRICT__) return why;
  // Ein Satz würde die Lösung verraten: Dann entfällt dieser Fehlerhinweis ganz (Satzreste lesen sich schlecht).
  return "";
}

/** Protokoll der vom Sicherheitsnetz entfernten Fehlerhinweise (nur für Prüfskripte) */
export const guardLog: { id: string; value: string; why: string; other: number }[] = [];

/**
 * Sicherheitsnetz für Aufgaben mit mehreren Feldern: Meldung und Warum eines Feldes dürfen die Lösung eines ANDEREN
 * Feldes nicht nennen, solange dieser Wert nicht wörtlich in der sichtbaren Aufgabe steht. Auch ableitbare Werte
 * bleiben geschützt, weil sie als erwartete Eingabe eines weiteren Feldes noch nicht genannt werden sollen.
 * Solche Fehlerhinweise werden entfernt (im guardLog vermerkt).
 */
export function guardReveals(d: Draft, id = ""): Draft {
  const strings = (node: unknown, out: string[]) => {
    if (typeof node === "string") out.push(node);
    else if (Array.isArray(node)) node.forEach((n) => strings(n, out));
    else if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) if (k !== "mistakes" && k !== "worked") strings(v, out);
    return out;
  };
  const introText = strings(d.intro ?? [], []).join(" ");
  for (const st of d.steps) {
    const visible = `${introText} ${st.instruction} ${strings(st.content, []).join(" ")}`;
    const answers: { gap: object; value: number }[] = [];
    const holders: Record<string, unknown>[] = [];
    const walk = (node: unknown) => {
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (obj.gap === "number" && typeof obj.answer === "number" && !obj.free && !obj.blank) answers.push({ gap: obj, value: obj.answer });
      if (Array.isArray(obj.mistakes)) holders.push(obj);
      for (const [k, v] of Object.entries(obj)) if (k !== "mistakes") walk(v);
    };
    walk(st.content);
    if (!answers.length) continue;
    // Ein Wert kann sich aus sichtbaren Angaben ableiten lassen und trotzdem
    // die erwartete Eingabe eines anderen Feldes verraten. Schütze deshalb
    // jeden fremden Feldwert, sofern er nicht wörtlich in der Aufgabe steht.
    const protectedAnswers = answers.filter((x) => !mentions(visible, x.value));
    if (!protectedAnswers.length) continue;
    for (const holder of holders) {
      const list = holder.mistakes as { message: string; why?: string; value?: number; option?: number }[];
      const kept = list.filter((m) => {
        const hit = protectedAnswers.find((x) => x.gap !== holder && m.value !== x.value && (mentions(m.message, x.value) || (m.why !== undefined && mentions(m.why, x.value))));
        if (hit) guardLog.push({ id, value: String(m.value ?? m.option), why: `${m.message} | ${m.why ?? ""}`, other: hit.value });
        return !hit;
      });
      if (kept.length) holder.mistakes = kept;
      else delete holder.mistakes;
    }
  }
  return d;
}

/**
 * Folgefehler: Ein späteres Feld wurde mit einem falschen Wert aus einem früheren Feld richtig weitergerechnet.
 * `wrongBefore` = mögliche falsche Werte des früheren Feldes (seine erwarteten Fehler, dazu ±1/±10),
 * `next` = Rechnung, die aus dem früheren Wert den späteren macht. Die Hinweise kommen ans Ende der Liste.
 */
export function followOn(gap: NumberGap, before: NumberGap, next: (x: number) => number, where = "im Feld davor", copy = false): NumberGap {
  // nur echte Fehler des Feldes davor (keine Folgefehler von Folgefehlern, keine Reihenfolge-Hinweise), dazu ±1/±10
  const own = (before.mistakes ?? []).filter((m) => !m.remark && !/^Richtig |^Schreibe die Zahlen/.test(m.message)).map((m) => m.value);
  const candidates = [...own.slice(0, 5), before.answer + 1, before.answer - 1, before.answer + 10, before.answer - 10];
  const list = [...(gap.mistakes ?? [])];
  for (const w of candidates) {
    if (w < 0 || !Number.isInteger(w)) continue;
    const value = next(w);
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0 || value === gap.answer || list.some((m) => m.value === value)) continue;
    list.push(copy
      ? mistake(value, "Richtig übernommen – aber das Feld davor stimmt nicht.", `Du hast deine Zahl ${where} richtig übernommen. Dort stimmt sie aber noch nicht: Prüfe zuerst das Feld davor – dann stimmt auch dieses Feld.`, "gen.folgefehler")
      : mistake(value, "Richtig weitergerechnet – aber ein Feld davor stimmt nicht.", `Mit deinem Wert ${where} hast du richtig weitergerechnet. Der Fehler steckt weiter vorne: Prüfe zuerst das Feld davor – dann stimmt auch dieses Feld.`, "gen.folgefehler"));
  }
  if (list.length) gap.mistakes = list;
  return gap;
}

/** Typischer Fehler: kurze Meldung am Feld, why = ausführliche Erklärung (ohne die Lösung zu verraten). */
export const mistake = (value: number, message: string, why?: string, kind?: Kind): Mistake =>
  ({ value, message, ...(why ? { why } : {}), ...(kind ? { kind } : {}) }) as Mistake;

export const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });

/** Fehlerhinweis zu einer falschen Option (per Text): [Option, Meldung, Warum] */
export type OptionMistake = [option: string, message: string, why: string, kind?: Kind];

/**
 * Auswahl-Lücke, deren richtige Option als Text angegeben wird; optional Fehlerhinweise zu falschen Optionen
 * (Optionen, die es nicht gibt oder die richtig sind, werden ignoriert).
 */
export function selText(options: string[], correct: string, wrong?: OptionMistake[]): SelectGap {
  const gap: SelectGap = { gap: "select", options, answer: options.indexOf(correct) };
  const list = (wrong ?? [])
    .map(([option, message, why, kind]) => ({ option: options.indexOf(option), message, why, ...(kind ? { kind } : {}) }))
    .filter((m, k, all) => m.option >= 0 && m.option !== gap.answer && all.findIndex((x) => x.option === m.option) === k);
  if (list.length) gap.mistakes = list;
  return gap;
}

export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Schritt; worked = ausführlicher Lösungsweg (Zeilen mit optionaler Darstellung ohne Lücken). */
function k2Context(step: Pick<Step, "instruction" | "hint" | "explanation">, mistake = ""): string {
  return `${step.instruction} ${step.hint} ${step.explanation} ${mistake}`.toLocaleLowerCase("de-DE");
}

function isDivisionMultiplicationProbe(context: string): boolean {
  const probe = /probe/.test(context);
  const division = /divisor|divid|quotient|geteilt|division/.test(context);
  return /multiplikationsprobe/.test(context)
    || (probe && division && /umkehraufgabe/.test(context))
    || (probe && division);
}

/** Bekannte Stellenwert-Überschrift „**Einer:**“ am Anfang einer Lösungswegzeile → Titel (aus der Struktur, nicht aus dem Sinn). */
const PLACE_HEAD = /^\*\*(Einer|Zehner|Hunderter|Tausender|Zehntausender|Hunderttausender|Millionen|Zehnmillionen):?\*\*/;

/** Anfangswort einer Lösungswegzeile → Titel. Die Zeile sagt mit ihrem ersten Wort selbst, was sie tut. */
const LEAD_TITLES: [RegExp, string][] = [
  [/^Zerlege\b/, "Zerlegen"], [/^Runde\b|^Rundest\b/, "Runden"], [/^Addiere\b/, "Addieren"], [/^Subtrahiere\b/, "Subtrahieren"],
  [/^Multipliziere\b/, "Multiplizieren"], [/^Teile\b|^Dividiere\b/, "Teilen"], [/^Ergänze\b/, "Ergänzen"], [/^Berechne\b/, "Berechnen"],
  [/^Beginne\b/, "Anfangen"], [/^Vergleiche\b/, "Vergleichen"], [/^Prüfe\b/, "Prüfen"], [/^Probiere\b/, "Ausprobieren"],
  [/^Merke\b/, "Merken"], [/^Schau\b/, "Genau hinsehen"], [/^Achte\b/, "Worauf du achtest"], [/^Streiche\b/, "Nullen streichen"],
  [/^Hänge\b/, "Nullen anhängen"], [/^Gleiche\b/, "Ausgleichen"], [/^Rechne zuerst\b/, "Zuerst rechnen"], [/^Rechne\b/, "Rechnen"],
  [/^Schreibe\b/, "Aufschreiben"], [/^Überlege\b/, "Überlegen"], [/^Bilde\b/, "Bilden"], [/^Suche\b|^Finde\b/, "Finden"],
  [/^Wähle\b/, "Auswählen"], [/^Denke\b/, "Überlegen"], [/^Lies\b/, "Lesen"], [/^Ordne\b/, "Zuordnen"], [/^Setze\b/, "Einsetzen"],
  [/^Nimm\b/, "Nehmen"], [/^Zähle\b/, "Zählen"], [/^Fasse\b/, "Zusammenfassen"], [/^Mache\b/, "Machen"],
];

/**
 * Titel einer Lösungswegzeile. Ein im Generator gesetzter Titel gilt immer (lt/wt). Sonst nur aus dem, was die Zeile selbst
 * ausweist: Stellenwert-Überschrift („**Zehner:**“), fette Überschrift („**Zehner zuerst:**“), „Ergebnis“/„Antwort“/„Also“
 * am Anfang, „Probe“ oder das Anfangswort der Anweisung („Zerlege …“). Alles andere heißt „Rechenschritt“.
 */
function workedTitleFor(line: WorkedLine, index = 1): string {
  if (line.title && line.title !== "Rechenweg") return line.title;
  const head = line.text.match(PLACE_HEAD);
  if (head) return `${head[1]} berechnen`;
  const bold = line.text.match(/^\*\*([^*]{2,40}?):?\*\*:?/);
  if (bold && /[:]\*\*|\*\*:/.test(line.text.slice(0, bold[0].length + 1)) && !/[=+−·:]/.test(bold[1])) return bold[1].replace(/:$/, "");
  if (/^(Ergebnis|Antwort|Also|Das Ergebnis)\b/.test(line.text)) return "Ergebnis";
  if (/^(Die )?Probe\b/.test(line.text)) return "Probe";
  for (const [re, title] of LEAD_TITLES) if (re.test(line.text)) return title;
  // „Erster Sprung: von 7 bis 10 …“ – eine kurze Überschrift vor dem Doppelpunkt (ohne Zahlen und Rechenzeichen)
  const label = line.text.match(/^([A-ZÄÖÜ][^:.=+−·()\d*□]{2,32}):\s/);
  if (label) return label[1];
  return index === 0 ? "Vorgehen" : "Rechenschritt";
}

const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Zeile im Lösungsweg, in der das Feld gerechnet wird: über die Stellenspalte (col) oder über die Antwort des Feldes selbst. */
function rowForGap(gap: Record<string, unknown>, m: Record<string, unknown>, worked: WorkedLine[], ordinal = 0, totalGaps = 2): number {
  const last = worked.length - 1;
  const body = (line: WorkedLine) => `${line.text} ${(line.calc ?? []).join(" ")}`.replace(/[\s\u202f\u00a0](?=\d{3}\b)/g, "");
  if (typeof m.col === "number") {
    const name = PLACE_NOM[m.col];
    const at = name ? worked.findIndex((line) => line.text.includes(`**${name}:**`)) : -1;
    if (at >= 0) return at;
    // Lösungsweg ohne Stellenzeilen: die Stelle bestimmt die Zeile nicht, weiter mit der Zeile des Ergebnisses
  }
  if (typeof m.calcStep === "number") {
    // Rechenketten: „**2. Schritt:** …“ gehört zum 2. Rechenschritt
    const at = worked.findIndex((line) => line.text.startsWith(`**${(m.calcStep as number) + 1}. Schritt:**`));
    if (at >= 0) return at;
  }
  // Auswahl: eine falsch gewählte Option gehört zu der Zeile, in der genau diese Option besprochen wird
  if (typeof m.option === "number" && Array.isArray(gap.options)) {
    const norm = (t: string) => t.replace(/\*\*/g, "").replace(/[\s\u202f\u00a0]/g, "").toLowerCase();
    const text = norm(String((gap.options as string[])[m.option] ?? ""));
    if (text.length >= 3) {
      const hits = worked.flatMap((line, index) => (norm(`${line.text} ${(line.calc ?? []).join(" ")}`).includes(text) ? [index] : []));
      if (hits.length === 1) return hits[0];
      if (hits.length > 1) return hits.find((index) => index > 0) ?? hits[0];
    }
  }
  // Gittermethode: „Kästchen 5 · 8: …“ gehört zur Zeile, in der „5 · 8 = …“ gerechnet wird (Ziffer allein ist mehrdeutig)
  const box = typeof m.message === "string" ? m.message.match(/^Kästchen (\d) · (\d):/) : null;
  if (box) {
    const re = new RegExp(`(?<![\\d])${box[1]} · ${box[2]} = `);
    const hits = worked.flatMap((line, index) => (re.test(body(line)) ? [index] : []));
    const first = worked[0];
    const intro = !!first && !/=/.test(first.text) ? 1 : 0;
    if (hits.length) return hits.reduce((best, index) => (Math.abs(index - (ordinal + intro)) < Math.abs(best - (ordinal + intro)) ? index : best), hits[0]);
  }
  let needle: string | undefined;
  if (typeof gap.answer === "number" && gap.gap === "number") needle = fmt(gap.answer).replace(/[\s\u202f\u00a0]/g, "");
  else if (Array.isArray(gap.options) && typeof gap.answer === "number") needle = String((gap.options as string[])[gap.answer] ?? "");
  else if (Array.isArray(gap.options) && Array.isArray(gap.answer)) needle = String((gap.options as string[])[(gap.answer as number[])[0]] ?? "");
  // Steht der falsche Wert selbst in genau einer Zeile, ist das die Zeile dieser Rechnung
  if (typeof m.value === "number" && Math.abs(m.value) >= 10) {
    const ev = fmt(m.value).replace(/[\s\u202f\u00a0]/g, "");
    const evRe = new RegExp(`(?<![\\d.,])${escapeRe(ev)}(?![\\d]|,\\d)`);
    const own = worked.flatMap((line, index) => (evRe.test(body(line)) ? [index] : []));
    if (own.length === 1) return own[0];
  }
  // Das Ergebnis des Feldes steht dort, wo es als Ergebnis („= x“ oder fett) genannt wird
  if (needle && /^[\d.,]+$/.test(needle) && needle.length >= 2) {
    const prodRe = new RegExp(`=\\s*(\\*\\*)?${escapeRe(needle)}(?![\\d]|,\\d)|\\*\\*${escapeRe(needle)}`);
    const prod = worked.flatMap((line, index) => (prodRe.test(body(line)) ? [index] : []));
    if (prod.length) return prod[prod.length - 1];
  }
  // Beginnt der Lösungsweg mit einem Einleitungssatz (ohne Rechnung), gehört Feld k zur Zeile k + 1, sonst zur Zeile k
  const first = worked[0];
  const hasIntro = !!first && !/=/.test(first.text) && !(first.calc?.length) && !(first.show?.length);
  const expected = Math.max(0, Math.min(ordinal + (hasIntro ? 1 : 0), last));
  if (needle) {
    const numeric = /^[\d.,]+$/.test(needle);
    const re = numeric ? new RegExp(`(?<![\\d.,])${escapeRe(needle)}(?![\\d]|,\\d)`) : new RegExp(escapeRe(needle), "i");
    const hits = worked.flatMap((line, index) => (re.test(body(line)) ? [index] : []));
    if (hits.length === 1) return hits[0];
    // ein einziges Feld: das Ergebnis steht in der letzten Zeile, die es nennt
    if (hits.length > 1 && totalGaps === 1) return hits[hits.length - 1];
    if (hits.length > 1) return hits.reduce((best, index) => (Math.abs(index - expected) < Math.abs(best - expected) ? index : best), hits[0]);
  }
  return expected;
}

/**
 * Setzt an allen Fehlerhinweisen der Lücken im Inhalt die Lösungswegzeile (0-basiert), soweit dort noch keine steht.
 * So legt der Generator selbst fest, in welcher Zeile die jeweilige Rechnung steht; ein eigenes `row` am Hinweis gewinnt.
 */
export function rowsIn<T>(node: T, row: number, byKind: Record<string, number> = {}): T {
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (!n || typeof n !== "object") return;
    const o = n as Record<string, unknown>;
    if (Array.isArray(o.mistakes)) o.mistakes = (o.mistakes as Record<string, unknown>[]).map((m) => (typeof m.row === "number" || typeof m.col === "number" || typeof m.calcStep === "number" ? m : { ...m, row: typeof m.kind === "string" && m.kind in byKind ? byKind[m.kind] : row }));
    for (const [key, value] of Object.entries(o)) if (key !== "mistakes") walk(value);
  };
  walk(node);
  return node;
}

/** Lösungswegzeile (0-basiert) direkt an Fehlerhinweise setzen */
export const atRow = (list: readonly Mistake[], row: number): Mistake[] => list.map((m) => ({ ...m, row }));

/** Überschreibungen der Fehlerart-Texte je gewähltem Rechenverfahren (Verfahrenswahl, methods.ts) */
const KIND_OVERRIDES: readonly { op: CalcOp; method: string; kinds: Readonly<Record<string, KindInfo>> }[] = [
  { op: "sub", method: "ae", kinds: SUB_AE_KINDS },
  { op: "add", method: "oben", kinds: ADD_OBEN_KINDS },
  { op: "mul", method: "gitter", kinds: MUL_GITTER_KINDS },
  { op: "div", method: "kurz", kinds: DIV_KURZ_KINDS },
];

/**
 * Texte einer Fehlerart, passend zum Rechenverfahren der laufenden Erzeugung. Das Verfahren wird nur abgefragt, wenn es
 * für diese Art eine Überschreibung gibt – sonst bleibt die Aufgabe verfahrensunabhängig (keine zusätzlichen Fassungen).
 */
export function kindInfo(kind: string): KindInfo | undefined {
  for (const o of KIND_OVERRIDES) if (Object.prototype.hasOwnProperty.call(o.kinds, kind) && useMethod(o.op) === o.method) return o.kinds[kind];
  return (KINDS as Record<string, KindInfo>)[kind];
}

/** Fehlerart → Stichwort, Regel, nächster Schritt, Kurzzeile (alles direkt aus der im Generator gesetzten Art). */
function withKind(m: Record<string, unknown>): Record<string, unknown> {
  const kind = m.kind;
  if (typeof kind !== "string") return m;
  const info = kindInfo(kind);
  if (!info) throw new Error(`Unbekannte Fehlerart „${kind}“`);
  const { kind: _drop, ...rest } = m;
  // Die Fehlerart bestimmt Stichwort, Regel, nächsten Schritt und Kurzzeile; eigene Werte gelten nur ohne Fehlerart.
  const { tag: _t, rule: _r, next: _n, short: _s, ...bare } = rest;
  return { ...bare, tag: info.tag, ...(info.rule ? { rule: info.rule } : {}), next: info.next, short: info.short, ...(typeof rest.code === "string" ? {} : { code: kind }) };
}

export function completeK2Step(source: Step): Step {
  const context = k2Context(source);
  const isAdditionProbe = /additionsprobe|subtraktionsprobe/.test(context);
  const isMultiplicationProbe = isDivisionMultiplicationProbe(context);
  let worked: WorkedLine[] = source.worked?.length
    ? source.worked.map((line, index) => ({ ...line, title: workedTitleFor(line, index) }))
    : [{ title: "Vorgehen", text: source.hint }, { title: "Ergebnis", text: source.explanation }];
    // Reihenfolge der Felder im Schritt (für die Zuordnung zu den Lösungswegzeilen)
  const order = new Map<object, number>();
  const number = (node: unknown) => {
    if (Array.isArray(node)) { node.forEach(number); return; }
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (Array.isArray(o.mistakes)) order.set(o, order.size);
    for (const [key, value] of Object.entries(o)) if (key !== "mistakes") number(value);
  };
  source.content.forEach(number);
  const enrich = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(enrich);
    if (!node || typeof node !== "object") return node;
    const obj = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) if (key !== "mistakes") out[key] = enrich(value);
    if (Array.isArray(obj.mistakes)) {
      const ordinal = order.get(obj) ?? 0;
      const rowOf = (mistake: Record<string, unknown>) =>
        typeof mistake.row === "number" && mistake.row >= 0 && mistake.row < worked.length ? mistake.row : rowForGap(obj, mistake, worked, ordinal, order.size);
      const enrichedMistakes = obj.mistakes.map((item) => {
        if (!item || typeof item !== "object") return item;
        const mistake = item as Record<string, unknown>;
        if (mistake.remark) { const { kind: _kind, ...plain } = mistake; return plain; }
        const resolved = withKind(mistake);
        const { col: _col, calcStep: _cs, ...rest } = resolved;
        return { ...rest, row: rowOf(mistake) };
      });
      if (obj.t === "choice" && obj.multiple === true && Array.isArray(obj.answer) && Array.isArray(obj.options)) {
        const answers = obj.answer as number[];
        const options = obj.options as string[];
        const originals = obj.mistakes as Record<string, unknown>[];
        const neutralDetail = (item: Record<string, unknown>) => {
          const row = typeof item.row === "number" && item.row >= 0 && item.row < worked.length ? item.row : rowForGap({ options, answer: item.option }, item, worked, ordinal, order.size);
          // Eine Kurzzeile aus der Fehlerart gehört zu einer falschen Wahl und wäre hier das Gegenteil der Wahrheit
          const own = originals.find((m) => m.option === item.option);
          const short = own && typeof own.short === "string" && own.kind === undefined ? own.short : "Auch diese Möglichkeit gehört dazu.";
          if (isAdditionProbe) return {
            ...item,
            message: "Prüfe diese Rechnung mit der Additionsprobe.",
            why: "Addiere das angezeigte Ergebnis und den Subtrahenden. Vergleiche die Summe mit dem Minuenden.",
            tag: "Additionsprobe prüfen",
            rule: "Bei einer Subtraktion muss Ergebnis plus Subtrahend den Minuenden ergeben.",
            next: "Addiere Ergebnis und Subtrahend dieser Rechnung. Vergleiche die Summe mit dem Minuenden.",
            nextShow: undefined,
            row,
            short: "Prüfe die markierte Rechnung mit der Additionsprobe.",
          };
          if (isMultiplicationProbe) return {
            ...item,
            message: "Prüfe diese Rechnung mit der Multiplikationsprobe.",
            why: "Multipliziere Ergebnis und Divisor und vergleiche das Produkt mit dem Dividenden.",
            tag: "Multiplikationsprobe prüfen",
            rule: "Bei einer richtigen Division ergibt Quotient mal Divisor den Dividenden.",
            next: "Rechne bei jeder Möglichkeit Ergebnis mal Divisor und vergleiche mit dem Dividenden.",
            nextShow: undefined,
            row,
            short: "Prüfe die markierte Rechnung mit der Multiplikationsprobe.",
          };
          return {
            ...item,
            message: "Prüfe jede Möglichkeit einzeln.",
            why: "Vergleiche jede Möglichkeit für sich mit dem, was in der Aufgabe verlangt wird.",
            tag: "Möglichkeit nicht geprüft",
            rule: undefined,
            code: undefined,
            next: "Prüfe die Möglichkeiten nacheinander und entscheide bei jeder einzeln.",
            nextShow: undefined,
            row,
            short,
          };
        };
        const normalized = enrichedMistakes.map((item) => {
          if (!item || typeof item !== "object") return item;
          const mistake = item as Record<string, unknown>;
          return answers.includes(mistake.option as number) ? neutralDetail(mistake) : mistake;
        });
        const seen = new Set(normalized.flatMap((item) => item && typeof item === "object" ? [(item as Record<string, unknown>).option] : []));
        for (const option of answers) {
          if (seen.has(option) || !options[option]) continue;
          normalized.push(neutralDetail({ option }));
        }
        out.mistakes = normalized;
      } else out.mistakes = enrichedMistakes;
    }
    return out;
  };
  return { ...source, worked, content: source.content.map((item) => enrich(item) as Content) };
}

/** Kapitel-2-Schritt mit konkretem Lösungsweg und strukturierten, nicht lösungsverratenden Fehlhinweisen. */
export function completeK2Draft(draft: Draft): Draft {
  return { ...draft, steps: draft.steps.map(completeK2Step) };
}

export function step(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  return completeK2Step(worked?.length ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation });
}

/** Wie `step`, aber alle Fehlerhinweise ohne eigene Zeile gehören zur letzten Lösungswegzeile (dort steht das Ergebnis). */
export function stepEnd(instruction: string, content: Content[], hint: string, explanation: string, worked: WorkedLine[]): Step {
  return step(instruction, rowsIn(content, worked.length - 1), hint, explanation, worked);
}

/**
 * Legt für Fehlerarten (Stichwort) fest, dass ihre Rechnung in der letzten Lösungswegzeile steht (dort steht das Ergebnis des Feldes).
 * Wird vom Generator auf den fertigen Schritt angewendet; Hinweise anderer Fehlerarten behalten ihre Zeile.
 */
export function endRowFor<T extends { steps: Step[] }>(draft: T, tags: readonly string[]): T {
  const walk = (n: unknown, last: number): void => {
    if (Array.isArray(n)) { n.forEach((x) => walk(x, last)); return; }
    if (!n || typeof n !== "object") return;
    const o = n as Record<string, unknown>;
    if (Array.isArray(o.mistakes)) for (const m of o.mistakes as Record<string, unknown>[]) if (typeof m.tag === "string" && tags.includes(m.tag)) m.row = last;
    for (const [key, value] of Object.entries(o)) if (key !== "mistakes") walk(value, last);
  };
  for (const st of draft.steps) if (st.worked?.length) walk(st.content, st.worked.length - 1);
  return draft;
}

/** Zeile des Lösungswegs mit eigenem Titel („Was ich mache“). */
export const lt = (title: string, text: string, ...show: Content[]): WorkedLine => ({ title, text, ...(show.length ? { show } : {}) });

/** Eine Zeile des Lösungswegs, optional mit Darstellung(en). */
export const line = (text: string, ...show: Content[]): WorkedLine => (show.length ? { text, show } : { text });

/** Fehlerhinweise an eine Auswahl (choice) hängen – per Optionstext; richtige Optionen werden bei Einfachauswahl übersprungen. */
export function withChoiceMistakes(node: Content, wrong: OptionMistake[]): Content {
  if (node.t !== "choice") return node;
  const list = wrong
    .map(([option, message, why, kind]) => ({ option: node.options.indexOf(option), message, why, ...(kind ? { kind } : {}) }))
    .filter((m, k, all) => m.option >= 0 && (node.multiple || !node.answer.includes(m.option)) && all.findIndex((x) => x.option === m.option) === k);
  return list.length ? { ...node, mistakes: list } : node;
}

/** Fehlerhinweise an eine Zuordnung (match) hängen: [linker Text, rechter Text, Meldung, Warum] – nur falsche Paare. */
export function withMatchMistakes(node: Content, wrong: [left: string, right: string, message: string, why: string, kind?: Kind][]): Content {
  if (node.t !== "match") return node;
  const list = wrong
    .map(([l, r, message, why, kind]) => ({ left: node.left.indexOf(l), right: node.right.indexOf(r), message, why, ...(kind ? { kind } : {}) }))
    .filter((m, k, all) => m.left >= 0 && m.right >= 0 && node.answer[m.left] !== m.right && all.findIndex((x) => x.left === m.left && x.right === m.right) === k);
  return list.length ? { ...node, mistakes: list } : node;
}

/** Einfachauswahl mit gemischten Optionen (Duplikate und die richtige Antwort werden aus den Ablenkern entfernt). */
export function choice(rng: Rng, correct: string, distractors: string[], count = 4): Content {
  const unique: string[] = [];
  for (const option of distractors) if (option !== correct && !unique.includes(option)) unique.push(option);
  const options = shuffle(rng, [correct, ...unique.slice(0, count - 1)]);
  return { t: "choice", options, answer: [options.indexOf(correct)] };
}

/** Mehrfachauswahl: options gemischt, answer = Indizes der richtigen. */
export function multiChoice(rng: Rng, correct: string[], wrong: string[]): Content {
  const options = shuffle(rng, [...correct, ...wrong.filter((item) => !correct.includes(item))]);
  return { t: "choice", options, answer: correct.map((item) => options.indexOf(item)), multiple: true };
}

/** Zuordnen: Paare [links, rechts]; rechts gemischt, optional mit zusätzlichen Ablenkern rechts. */
export function matchNode(rng: Rng, pairs: [string, string][], extraRight: string[] = []): Content {
  const lefts = shuffle(rng, pairs);
  const rights = shuffle(rng, [...new Set([...pairs.map((p) => p[1]), ...extraRight])]);
  return { t: "match", left: lefts.map((p) => p[0]), right: rights, answer: lefts.map((p) => rights.indexOf(p[1])) };
}

/** Geldbetrag aus Cent: 1250 → „12,50 €“ */
export const euro = (ct: number) => `${fmt(Math.floor(ct / 100))},${String(ct % 100).padStart(2, "0")} €`;

// ---------------------------------------------------------------------------
// Rechenausdrücke

export type Op = "+" | "−" | "·" | ":";
export type Expr = number | { op: Op; a: Expr; b: Expr; br?: "()" | "[]" };

export const OPS: Op[] = ["+", "−", "·", ":"];
export const prec = (op: Op) => (op === "+" || op === "−" ? 1 : 2);
export const E = (a: Expr, op: Op, b: Expr): Expr => ({ op, a, b });
/** runde Klammer erzwingen */
export const P = (a: Expr, op: Op, b: Expr): Expr => ({ op, a, b, br: "()" });
/** eckige Klammer erzwingen */
export const Q = (a: Expr, op: Op, b: Expr): Expr => ({ op, a, b, br: "[]" });

export function apply(op: Op, a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  switch (op) {
    case "+": return a + b;
    case "−": return a - b >= 0 ? a - b : NaN;
    case "·": return a * b;
    case ":": return b !== 0 && a % b === 0 ? a / b : NaN;
  }
}

/** Wert im Bereich der natürlichen Zahlen (NaN, wenn unterwegs negativ, nicht ganzzahlig oder durch 0). */
export function evaluate(e: Expr): number {
  if (typeof e === "number") return e;
  return apply(e.op, evaluate(e.a), evaluate(e.b));
}

export const needsParens = (child: Expr, parent: Op, right: boolean) => {
  if (typeof child === "number") return false;
  if (child.br) return false; // eigene Klammer
  return prec(child.op) < prec(parent) || (right && prec(child.op) === prec(parent));
};

/** Ausdruck als Text – Klammern nur, wo nötig oder erzwungen. */
export function show(e: Expr): string {
  if (typeof e === "number") return fmt(e);
  const left = needsParens(e.a, e.op, false) ? `(${show(e.a)})` : show(e.a);
  const right = needsParens(e.b, e.op, true) ? `(${show(e.b)})` : show(e.b);
  const inner = `${left} ${e.op} ${right}`;
  if (e.br === "()") return `(${inner})`;
  if (e.br === "[]") return `[${inner}]`;
  return inner;
}

/** Zahlen und Rechenzeichen ohne Klammern, von links nach rechts */
export function tokens(e: Expr): (number | Op)[] {
  if (typeof e === "number") return [e];
  return [...tokens(e.a), e.op, ...tokens(e.b)];
}

/** Stur von links nach rechts gerechnet (typischer Fehler: Punkt vor Strich / Klammern missachtet). */
export function evalLeftToRight(list: (number | Op)[]): number {
  let value = list[0] as number;
  for (let i = 1; i < list.length; i += 2) value = apply(list[i] as Op, value, list[i + 1] as number);
  return value;
}

/** Mit Punkt vor Strich, aber ohne Klammern gerechnet (typischer Fehler: Klammer übersehen). */
export function evalNoBrackets(list: (number | Op)[]): number {
  const terms: (number | Op)[] = [list[0]];
  for (let i = 1; i < list.length; i += 2) {
    const op = list[i] as Op;
    const n = list[i + 1] as number;
    if (prec(op) === 2) terms[terms.length - 1] = apply(op, terms[terms.length - 1] as number, n);
    else terms.push(op, n);
  }
  return evalLeftToRight(terms);
}

/** Rechenschritte in der Reihenfolge, in der man sie ausführt (links zuerst). */
export interface CalcStep { a: number; op: Op; b: number; value: number; node: Expr }
export function calcSteps(e: Expr, out: CalcStep[] = []): CalcStep[] {
  if (typeof e === "number") return out;
  calcSteps(e.a, out);
  calcSteps(e.b, out);
  out.push({ a: evaluate(e.a), op: e.op, b: evaluate(e.b), value: evaluate(e), node: e });
  return out;
}

/** Rechenweg als Kette „= … = …“: jeweils den innersten, linkesten ausrechenbaren Teil ersetzen. */
export function chain(e: Expr): string {
  const parts = [show(e)];
  let current = e;
  // Ein Schritt: alle „Blätter-Knoten“ gleichzeitig? Nein – immer genau ein Rechenschritt nach den Vorrangregeln.
  while (typeof current !== "number") {
    current = reduceOne(current);
    parts.push(show(current));
  }
  return parts.join(" = ");
}

/** Führt den nächsten Rechenschritt nach den Vorrangregeln aus (Klammer vor Punkt vor Strich, sonst links). */
function reduceOne(e: Expr): Expr {
  if (typeof e === "number") return e;
  const target = nextNode(e);
  const replace = (node: Expr): Expr => {
    if (node === target) return evaluate(node);
    if (typeof node === "number") return node;
    return { ...node, a: replace(node.a), b: replace(node.b) };
  };
  return replace(e);
}

/** Der Knoten, der als Nächstes ausgerechnet wird. */
function nextNode(e: Exclude<Expr, number>): Exclude<Expr, number> {
  // 1. Klammern (auch nötige, nicht erzwungene) – innerste zuerst, links zuerst
  const bracketed = bracketNodes(e, e);
  if (bracketed.length) return deepestReady(bracketed[0]);
  return deepestReady(e);
}

function bracketNodes(e: Expr, root: Expr, parent?: { op: Op; right: boolean }, out: Exclude<Expr, number>[] = []): Exclude<Expr, number>[] {
  if (typeof e === "number") return out;
  const isBr = e !== root && (e.br !== undefined || (parent !== undefined && needsParens(e, parent.op, parent.right)));
  if (isBr) {
    out.push(e);
    return out;
  }
  bracketNodes(e.a, root, { op: e.op, right: false }, out);
  bracketNodes(e.b, root, { op: e.op, right: true }, out);
  return out;
}

/** Innerhalb eines Klammerinhalts: erst innere Klammern, dann Punkt vor Strich, dann links nach rechts. */
function deepestReady(e: Exclude<Expr, number>): Exclude<Expr, number> {
  const inner = bracketNodes(e, e);
  if (inner.length) return deepestReady(inner[0]);
  // ohne innere Klammern: flache Folge; Punktrechnung links zuerst, sonst der linkeste Strich-Knoten
  const leaves: Exclude<Expr, number>[] = [];
  const collect = (node: Expr) => {
    if (typeof node === "number") return;
    if (typeof node.a === "number" && typeof node.b === "number") leaves.push(node);
    collect(node.a);
    collect(node.b);
  };
  collect(e);
  const order = inorderNodes(e);
  const ready = order.filter((n) => leaves.includes(n));
  const point = ready.find((n) => prec(n.op) === 2);
  return point ?? ready[0] ?? e;
}

function inorderNodes(e: Expr, out: Exclude<Expr, number>[] = []): Exclude<Expr, number>[] {
  if (typeof e === "number") return out;
  inorderNodes(e.a, out);
  out.push(e);
  inorderNodes(e.b, out);
  return out;
}

// ---------------------------------------------------------------------------
// Rechenbaum als Zeichnung (Zahlen oben, Rechenzeichen im Knoten, Ergebnis darunter)

/**
 * Zeichnet einen Rechenbaum. `labels` enthält für jeden Knoten in der Reihenfolge von nodesOf (Blätter und
 * Ergebnisse, post-order) die Beschriftung: Zahl als Text oder ein Buchstabe (A, B …) für ein leeres Feld.
 */
export function treeFigure(e: Expr, labels: string[], compact = false): Content {
  const items: FigureItem[] = [];
  let index = 0;
  // compact (Lösungsweg): engere Abstände – kürzere Äste, kleineres Bild, Beschriftungen im Verhältnis größer
  const X0 = compact ? 1 : 1.5, GAP = compact ? 2.2 : 3, DOWN = compact ? 1.6 : 2, RES = compact ? 1.5 : 2;
  let leafX = X0;
  const place = (node: Expr): { x: number; y: number } => {
    if (typeof node === "number") {
      const pos = { x: leafX, y: 1 };
      leafX += GAP;
      drawValue(node, pos);
      return pos;
    }
    const a = place(node.a);
    const b = place(node.b);
    const opY = Math.max(a.y, b.y) + DOWN;
    const x = (a.x + b.x) / 2;
    items.push({ k: "segment", from: [a.x, a.y + 0.5], to: [x, opY - 0.5], color: "muted" });
    items.push({ k: "segment", from: [b.x, b.y + 0.5], to: [x, opY - 0.5], color: "muted" });
    // Rechenzeichen im Kreis am Knoten (wie im Buch) – so ist auch der Malpunkt gut zu sehen
    items.push({ k: "circle", center: [x, opY], r: 0.5, color: "muted" });
    items.push({ k: "text", at: [x, opY], text: node.op === "·" ? "•" : node.op });
    items.push({ k: "segment", from: [x, opY + 0.5], to: [x, opY + RES - 0.5], color: "muted" });
    const pos = { x, y: opY + RES };
    drawValue(node, pos);
    return pos;
  };
  const drawValue = (_node: Expr, pos: { x: number; y: number }) => {
    const shown = labels[index++] ?? "";
    if (/^[A-Z]$/.test(shown)) {
      items.push({ k: "polygon", points: [[pos.x - 1, pos.y - 0.6], [pos.x + 1, pos.y - 0.6], [pos.x + 1, pos.y + 0.6], [pos.x - 1, pos.y + 0.6]], color: "accent" });
    }
    items.push({ k: "text", at: [pos.x, pos.y], text: shown });
  };
  const root = place(e);
  if (compact) {
    // Lösungsweg: hohe, schmale Bäume würden bei 560 px Anlage sehr hoch (lange Äste, viel Leerraum daneben) – Zeichenfläche
    // mindestens 1,3-mal so breit wie hoch, Baum mittig darin; unten nur knapp Platz für das Ergebnis
    const w = Math.max(leafX - GAP + X0, 4), height = root.y + 0.5, width = Math.max(w, height * 1.3), dx = (width - w) / 2;
    const sh = (p: Pt): Pt => [p[0] + dx, p[1]];
    const moved = dx ? items.map((it): FigureItem => it.k === "segment" ? { ...it, from: sh(it.from), to: sh(it.to) } : it.k === "circle" ? { ...it, center: sh(it.center) } : it.k === "text" ? { ...it, at: sh(it.at) } : it.k === "polygon" ? { ...it, points: it.points.map(sh) } : it) : items;
    return { t: "figure", width, height, grid: false, items: moved };
  }
  return { t: "figure", width: Math.max(leafX - 1, 6), height: root.y + 1, grid: false, items };
}

/** Alle Knoten (auch Blätter) in Lesereihenfolge: erst Blätter links → rechts, dann Rechenschritte. */
export function nodesOf(e: Expr): Expr[] {
  if (typeof e === "number") return [e];
  return [...nodesOf(e.a), ...nodesOf(e.b), e];
}

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G"];

// ---------------------------------------------------------------------------
// Ausdrücke aus Zahl-/Zeichenfolgen, Lücken im Ausdruck

/** Baut aus „a op b op c …“ einen Ausdruck nach den Vorrangregeln (Punkt vor Strich, sonst links zuerst). */
export function parseTokens(list: readonly (number | Op | Expr)[]): Expr {
  const items = [...list];
  // erst Punktrechnung zusammenfassen
  const terms: (Expr | Op)[] = [items[0] as Expr];
  for (let i = 1; i < items.length; i += 2) {
    const op = items[i] as Op;
    const n = items[i + 1] as Expr;
    if (prec(op) === 2) terms[terms.length - 1] = E(terms[terms.length - 1] as Expr, op, n);
    else terms.push(op, n);
  }
  let e = terms[0] as Expr;
  for (let i = 1; i < terms.length; i += 2) e = E(e, terms[i] as Op, terms[i + 1] as Expr);
  return e;
}

/** Klammer um die Zahlen i … j (0-basiert) einer Folge a o b o c …; ohne Klammer bei i < 0. */
export function withBracket(nums: readonly number[], ops: readonly Op[], i = -1, j = -1): Expr {
  if (i < 0) return parseTokens(interleave(nums, ops));
  const inner = parseTokens(interleave(nums.slice(i, j + 1), ops.slice(i, j)));
  const bracketed: Expr = typeof inner === "number" ? inner : { ...inner, br: "()" };
  return parseTokens([...interleave(nums.slice(0, i), ops.slice(0, i)), ...(i > 0 ? [ops[i - 1]] : []), bracketed, ...(j < nums.length - 1 ? [ops[j]] : []), ...interleave(nums.slice(j + 1), ops.slice(j + 1))].filter((x) => x !== undefined) as (number | Op | Expr)[]);
}

export function interleave(nums: readonly number[], ops: readonly Op[]): (number | Op)[] {
  const out: (number | Op)[] = [];
  nums.forEach((n, k) => {
    out.push(n);
    if (k < nums.length - 1) out.push(ops[k]);
  });
  return out;
}

/** Ausdruck als Inline-Teile; Knoten aus `sub` werden durch die angegebene Lücke/den Text ersetzt. */
export function inlineExpr(e: Expr, sub: Map<Expr, Inline>): Inline[] {
  const out: Inline[] = [];
  const push = (part: Inline) => {
    if (typeof part === "string" && typeof out[out.length - 1] === "string") out[out.length - 1] = (out[out.length - 1] as string) + part;
    else out.push(part);
  };
  const walk = (node: Expr, wrap: boolean) => {
    if (sub.has(node)) {
      push(sub.get(node)!);
      return;
    }
    if (typeof node === "number") {
      push(fmt(node));
      return;
    }
    const open = node.br === "[]" ? "[" : node.br === "()" || wrap ? "(" : "";
    const close = open === "[" ? "]" : open === "(" ? ")" : "";
    push(open);
    walk(node.a, needsParens(node.a, node.op, false));
    push(` ${node.op} `);
    walk(node.b, needsParens(node.b, node.op, true));
    push(close);
  };
  walk(e, false);
  return out.filter((part) => part !== "");
}

/** Ersetzt einen Knoten im Baum (Objektidentität). */
export function replaceNode(e: Expr, target: Expr, by: Expr): Expr {
  if (e === target) return by;
  if (typeof e === "number") return e;
  return { ...e, a: replaceNode(e.a, target, by), b: replaceNode(e.b, target, by) };
}

/**
 * Rechenweg mit Lücken, Klammer für Klammer von innen nach außen:
 * „6 · [12 − (5 + 3)] = 6 · [12 − ▢] = 6 · ▢ = ▢“. Die Werte der Klammern werden zu Lücken.
 */
export function bracketChainParts(
  e: Expr,
  gap: (value: number, isLast: boolean, node?: Exclude<Expr, number>, follow?: (w: number) => number) => Inline,
): { parts: Inline[]; values: number[]; lines: string[] } {
  const parts: Inline[] = [show(e)];
  const values: number[] = [];
  const lines: string[] = [show(e)];
  let current = e;
  // follow(w): Wert dieses Feldes, wenn im Feld davor w stand (Folgefehler) – nur, wenn das vorige Feld darin steckt
  let prevPath: ("a" | "b")[] | null = null;
  const followFor = (root: Expr, path: ("a" | "b")[]) => (prevPath && path.every((p, k) => prevPath![k] === p)
    ? ((rel: ("a" | "b")[]) => (w: number) => evaluate(setAtPath(root, rel, w)))(prevPath.slice(path.length))
    : undefined);
  for (let guard = 0; guard < 10 && typeof current !== "number"; guard++) {
    const brs = bracketNodesTop(current);
    if (!brs.length) break;
    const target = innermostBracket(brs[0]);
    const value = evaluate(target);
    const path = pathTo(current, target) ?? [];
    const next = replaceNode(current, target, value);
    parts.push(" = ", ...inlineExpr(current, new Map<Expr, Inline>([[target, gap(value, false, target, followFor(target, path))]])));
    values.push(value);
    prevPath = path;
    current = next;
    lines.push(show(current));
  }
  if (typeof current !== "number") {
    const value = evaluate(current);
    parts.push(" = ", gap(value, true, undefined, followFor(current, [])));
    values.push(value);
    lines.push(fmt(value));
  }
  return { parts, values, lines };
}

/** Weg von der Wurzel zu einem Knoten (Objektidentität) */
function pathTo(root: Expr, node: Expr): ("a" | "b")[] | null {
  if (root === node) return [];
  if (typeof root === "number") return null;
  const a = pathTo(root.a, node);
  if (a) return ["a", ...a];
  const b = pathTo(root.b, node);
  return b ? ["b", ...b] : null;
}

/** Knoten am Weg durch eine Zahl ersetzen */
function setAtPath(root: Expr, path: ("a" | "b")[], w: number): Expr {
  if (!path.length || typeof root === "number") return w;
  const [p, ...rest] = path;
  return { ...root, [p]: setAtPath(root[p], rest, w) };
}

function bracketNodesTop(e: Expr): Exclude<Expr, number>[] {
  const out: Exclude<Expr, number>[] = [];
  const walk = (node: Expr, parent?: { op: Op; right: boolean }) => {
    if (typeof node === "number") return;
    if (node.br !== undefined || (parent && needsParens(node, parent.op, parent.right))) {
      out.push(node);
      return;
    }
    walk(node.a, { op: node.op, right: false });
    walk(node.b, { op: node.op, right: true });
  };
  if (typeof e !== "number") {
    walk(e.a, { op: e.op, right: false });
    walk(e.b, { op: e.op, right: true });
  }
  return out;
}

function innermostBracket(e: Exclude<Expr, number>): Exclude<Expr, number> {
  const inner = bracketNodesTop(e);
  return inner.length ? innermostBracket(inner[0]) : e;
}

/** Zwischenwerte eines Ausdrucks (alle Knoten), z. B. um zu große Zwischenergebnisse auszuschließen. */
export function allValues(e: Expr): number[] {
  if (typeof e === "number") return [e];
  return [...allValues(e.a), ...allValues(e.b), evaluate(e)];
}

/** Ausdruck ist im Kopf gut rechenbar: alle Werte natürlich und ≤ max. */
export const friendly = (e: Expr, max: number) => allValues(e).every((v) => Number.isInteger(v) && v >= 0 && v <= max);

/** Rechenweg als Text mit fehlerhafter Reihenfolge (für Stolperstellen): stur links → rechts oder Klammern übersehen. */
export function wrongChain(e: Expr, mode: "ltr" | "nobrackets"): { text: string; value: number } {
  let list = tokens(e);
  const parts = [show(e)];
  while (list.length > 1) {
    let k = 1;
    if (mode === "nobrackets") {
      const point = list.findIndex((item, idx) => idx % 2 === 1 && prec(item as Op) === 2);
      if (point > 0) k = point;
    }
    const value = apply(list[k] as Op, list[k - 1] as number, list[k + 1] as number);
    if (!Number.isFinite(value)) return { text: "", value: NaN };
    list = [...list.slice(0, k - 1), value, ...list.slice(k + 2)];
    parts.push(list.map((item) => (typeof item === "number" ? fmt(item) : item)).join(" "));
  }
  return { text: parts.join(" = "), value: list[0] as number };
}

/** Rechenschritte in der Reihenfolge der Vorrangregeln (Klammer vor Punkt vor Strich, sonst links zuerst). */
export function ruleSteps(e: Expr): CalcStep[] {
  const out: CalcStep[] = [];
  let current = e;
  for (let guard = 0; guard < 20 && typeof current !== "number"; guard++) {
    const target = nextNode(current);
    out.push({ a: evaluate(target.a), op: target.op, b: evaluate(target.b), value: evaluate(target), node: target });
    current = replaceNode(current, target, evaluate(target));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Entartete Ausdrücke ausschließen

function leavesOf(e: Expr): number[] {
  return typeof e === "number" ? [e] : [...leavesOf(e.a), ...leavesOf(e.b)];
}

/**
 * Entartet: ein Rechenschritt ergibt 0 oder eine seiner beiden Zahlen (z. B. 15 − 15, · 1, : 1, + 0),
 * ein Zwischen- oder Endergebnis ist gleich einer Ausgangszahl, oder es steht „x − x“ im Ausdruck.
 */
export function degenerate(e: Expr): boolean {
  if (typeof e === "number") return false;
  const leaves = new Set(leavesOf(e));
  const walk = (node: Expr): boolean => {
    if (typeof node === "number") return false;
    const v = evaluate(node), a = evaluate(node.a), b = evaluate(node.b);
    if (!Number.isFinite(v) || v === 0 || v === a || v === b) return true;
    if (leaves.has(v)) return true;
    return walk(node.a) || walk(node.b);
  };
  return walk(e) || equalSubtraction(e);
}

/** Im Ausdruck steht „x − x“ (gleiche Zahlen direkt subtrahiert), außer beide sind fest in Produkte eingebunden. */
export function equalSubtraction(e: Expr): boolean {
  const list = tokens(e);
  for (let i = 0; i + 2 < list.length; i += 2) {
    if (list[i + 1] !== "−" || list[i] !== list[i + 2]) continue;
    const before = list[i - 1] as Op | undefined, after = list[i + 3] as Op | undefined;
    const bound = before !== undefined && prec(before) === 2 && after !== undefined && prec(after) === 2;
    if (!bound) return true;
  }
  return false;
}

/** Klammergruppen (erzwungene und nötige) – jeweils der Knoten. */
function groups(e: Expr): Exclude<Expr, number>[] {
  const out: Exclude<Expr, number>[] = [];
  const walk = (node: Expr, parent?: { op: Op; right: boolean }) => {
    if (typeof node === "number") return;
    if (node.br !== undefined || (parent && needsParens(node, parent.op, parent.right))) out.push(node);
    walk(node.a, { op: node.op, right: false });
    walk(node.b, { op: node.op, right: true });
  };
  walk(e);
  return out;
}

/** Wert des Ausdrucks, wenn man genau die Klammer um `target` weglässt (Rest bleibt, wie er ist). */
function valueWithout(e: Expr, target: Expr): number {
  // Folge aus Zahlen, Zeichen und Gruppen; die Gruppe `target` wird aufgelöst
  const seq = (node: Expr, parent?: { op: Op; right: boolean }): (number | Op | Expr)[] => {
    if (typeof node === "number") return [node];
    const grouped = node.br !== undefined || (parent !== undefined && needsParens(node, parent.op, parent.right));
    if (grouped && node !== target) {
      const inner = parseTokens([...seq(node.a, { op: node.op, right: false }), node.op, ...seq(node.b, { op: node.op, right: true })]);
      return [typeof inner === "number" ? inner : { ...inner, br: "()" }];
    }
    return [...seq(node.a, { op: node.op, right: false }), node.op, ...seq(node.b, { op: node.op, right: true })];
  };
  const root = typeof e === "number" ? [e] : [...seq(e.a, { op: e.op, right: false }), e.op, ...seq(e.b, { op: e.op, right: true })];
  return evaluate(parseTokens(root));
}

/** Jede Klammer ändert etwas: Ohne sie käme ein anderer Wert heraus. */
export function bracketsMatter(e: Expr): boolean {
  const v = evaluate(e);
  return groups(e).every((g) => valueWithout(e, g) !== v);
}

/** Gut für Aufgaben: nicht entartet und keine überflüssige Klammer. */
export const clean = (e: Expr) => !degenerate(e) && bracketsMatter(e);

// ---------------------------------------------------------------------------
// Lösungswege und typische Fehler zu Rechenausdrücken

/** Rechenbaum mit allen Zahlen (für den Lösungsweg). */
export const fullTree = (e: Expr): Content => treeFigure(e, nodesOf(e).map((node) => fmt(evaluate(node))), true);

const opWord: Record<Op, string> = { "+": "plus", "−": "minus", "·": "mal", ":": "geteilt durch" };

/** Ist node in cur eine Klammergruppe (erzwungen oder nötig)? Liefert die Art der Klammer. */
function groupKind(cur: Expr, node: Expr): "()" | "[]" | null {
  let found: "()" | "[]" | null = null;
  const walk = (n: Expr, parent?: { op: Op; right: boolean }) => {
    if (typeof n === "number") return;
    if (n === node) {
      if (n.br) found = n.br;
      else if (parent && needsParens(n, parent.op, parent.right)) found = "()";
      return;
    }
    walk(n.a, { op: n.op, right: false });
    walk(n.b, { op: n.op, right: true });
  };
  walk(cur);
  return found;
}

const opsOf = (e: Expr): Op[] => (typeof e === "number" ? [] : [...opsOf(e.a), e.op, ...opsOf(e.b)]);

/** Begründung für den nächsten Rechenschritt (Klammer / Punkt vor Strich / von links nach rechts). */
function reasonFor(cur: Exclude<Expr, number>, target: Exclude<Expr, number>, nested: boolean): string {
  const tops = bracketNodesTop(cur);
  const kind = groupKind(cur, target);
  if (tops.length) {
    if (kind === "[]") return "Jetzt die eckige Klammer";
    if (kind) return nested ? "Innere Klammer zuerst" : "Klammer zuerst";
    const group = tops[0];
    const inside = opsOf(group);
    if (prec(target.op) === 2 && inside.some((o) => prec(o) === 1)) return "In der Klammer gilt Punkt vor Strich";
    return "In der Klammer von links nach rechts";
  }
  const ops = opsOf(cur);
  if (ops.length === 1) return "Zum Schluss";
  if (prec(target.op) === 2 && ops.some((o) => prec(o) === 1)) return "Punkt vor Strich";
  return "Von links nach rechts";
}

/** Was steckt im Ausdruck? (für die erste Zeile des Lösungswegs) */
export function exprOverview(e: Expr): string {
  const ops = opsOf(e);
  const brackets = bracketNodesTop(e).length > 0;
  const square = show(e).includes("[");
  const punktOps = ops.some((o) => prec(o) === 2), strichOps = ops.some((o) => prec(o) === 1);
  if (square) return `In **${show(e)}** stecken zwei Klammern ineinander. Du arbeitest von innen nach außen: erst die runde Klammer, dann die eckige, dann der Rest.`;
  if (brackets) return `In **${show(e)}** steht eine Klammer. Was in der Klammer steht, rechnest du immer zuerst – danach ${punktOps && strichOps ? "gilt Punkt vor Strich" : "rechnest du von links nach rechts"}.`;
  if (punktOps && strichOps) return `In **${show(e)}** kommen Punktrechnung (· oder :) und Strichrechnung (+ oder −) vor. Punktrechnung geht vor Strichrechnung.`;
  if (punktOps) return `In **${show(e)}** kommt nur Punktrechnung vor. Dann rechnest du von links nach rechts.`;
  return `In **${show(e)}** kommt nur Strichrechnung vor. Dann rechnest du von links nach rechts.`;
}

/**
 * Lösungsweg zu einem Ausdruck: eine Zeile Überblick, dann die Rechenschritte in der Reihenfolge der Vorrangregeln
 * mit Begründung (gleichartige Schritte hintereinander in einer Zeile), zuletzt das Ergebnis.
 * tree = vollständiger Rechenbaum als Darstellung in der letzten Zeile.
 */
export function exprWorked(e: Expr, opts: { tree?: boolean; overview?: string | false } = {}): WorkedLine[] {
  const out: WorkedLine[] = [];
  if (opts.overview !== false) out.push(line(opts.overview ?? exprOverview(e)));
  let cur = e;
  let group: { reason: string; calcs: string[]; rest: string } | null = null;
  const flush = (last: boolean) => {
    if (!group) return;
    const calcs = group.calcs.join(" und ");
    out.push(line(last ? `**${group.reason}:** ${calcs}. Das ist das Ergebnis.` : `**${group.reason}:** ${calcs}. Es bleibt ${group.rest}.`));
    group = null;
  };
  for (let guard = 0; guard < 20 && typeof cur !== "number"; guard++) {
    const target = nextNode(cur);
    const nested = bracketNodesTop(target).length > 0 || bracketNodesTop(cur).some((g) => g !== target && bracketNodesTop(g).length > 0);
    const reason = reasonFor(cur, target, nested);
    const value = evaluate(target);
    const next = replaceNode(cur, target, value);
    const calc = `${fmt(evaluate(target.a))} ${target.op} ${fmt(evaluate(target.b))} = ${typeof next === "number" ? `**${fmt(value)}**` : fmt(value)}`;
    const current = group as { reason: string; calcs: string[]; rest: string } | null;
    if (current && current.reason === reason && reason !== "Zum Schluss" && !reason.includes("Klammer zuerst")) {
      current.calcs.push(calc);
      current.rest = typeof next === "number" ? "" : show(next);
    } else {
      flush(false);
      group = { reason, calcs: [calc], rest: typeof next === "number" ? "" : show(next) };
    }
    cur = next;
  }
  flush(true);
  if (opts.tree && out.length) out[out.length - 1] = { ...out[out.length - 1], show: [fullTree(e)] };
  return out;
}

/** Wert, wenn man den letzten Rechenschritt mit dem „Gegen“-Rechenzeichen rechnet (+ statt − usw.). */
function lastStepSwapped(e: Exclude<Expr, number>): number {
  const swap: Record<Op, Op> = { "+": "−", "−": "+", "·": ":", ":": "·" };
  return apply(swap[e.op], evaluate(e.a), evaluate(e.b));
}

const PLACE = ["Einern", "Zehnern", "Hundertern", "Tausendern", "Zehntausendern", "Hunderttausendern"];
const PLACE_NOM = ["Einer", "Zehner", "Hunderter", "Tausender", "Zehntausender", "Hunderttausender"];
const PLACE_ONE = ["einen Einer", "einen Zehner", "einen Hunderter", "einen Tausender", "einen Zehntausender", "einen Hunderttausender"];
const PLACE_NEW = ["ein Einer", "ein Zehner", "ein Hunderter", "ein Tausender", "ein Zehntausender", "ein Hunderttausender"];
const digitAt = (n: number, p: number) => Math.floor(n / 10 ** p) % 10;
const trailingZeros = (n: number) => {
  let z = 0;
  while (n > 0 && n % 10 === 0) { n /= 10; z++; }
  return z;
};

/**
 * Warum-Text zu „Nullen beim Multiplizieren“ (a, b mit Endnullen): mit dem Sonderfall, dass das Produkt ohne Nullen
 * selbst schon auf 0 endet (6 · 5 = 30). Nennt weder das Ergebnis noch die Anzahl der Nullen im Ergebnis.
 */
export function zeroWhy(a: number, b: number): string {
  const za = trailingZeros(a), zb = trailingZeros(b);
  const ca = a / 10 ** za, cb = b / 10 ** zb;
  const core = ca * cb;
  const count = za + zb;
  const from = za && zb ? `von ${fmt(a)} und ${fmt(b)}` : `von ${fmt(za ? a : b)}`;
  const theirs = count === 1 ? `die Null ${from}` : `die Nullen ${from}`;
  if (core % 10 === 0)
    return `Rechne zuerst ${fmt(ca)} · ${fmt(cb)} ohne die Nullen. Achtung: Dieses Ergebnis hat selbst schon eine Null am Ende – die gehört zur Rechnung dazu. Danach hängst du noch ${theirs} an.`;
  return `Rechne zuerst ${fmt(ca)} · ${fmt(cb)} ohne die Nullen. Dann hängst du ${count === 1 ? theirs : `alle Nullen ${from}`} an – zähle sie genau ab.`;
}

/** Typischer Rechenfehler in einem Rechenschritt a op b (Wert dieses Schritts), mit Meldung und Warum. */
export interface Slip { value: number; message: string; why: string; kind?: Kind }

/**
 * Typische Rechenfehler in einem einzelnen Rechenschritt a op b – Stelle für Stelle:
 * Übertrag vergessen, kleinere von größerer Ziffer, 0 minus Zahl = 0, Übergang vergessen; beim Malnehmen Nullen,
 * nur den Zehner malgenommen, Teilprodukt vergessen; beim Teilen die Null im Ergebnis.
 * `at` leitet den Warum-Text ein, z. B. „Bei“ oder „Im letzten Schritt“.
 */
export function calcSlips(a: number, op: Op, b: number, at = "Bei", named = true, showA = named): Slip[] {
  const out: Slip[] = [];
  const v = apply(op, a, b);
  if (!Number.isFinite(v)) return out;
  // named = false: Die Zahlen des Schritts nicht nennen (sie sind Lösungen anderer Felder)
  const calc = named ? ` ${fmt(a)} ${op} ${fmt(b)}` : "";
  if (!named && at === "Bei") at = "Hier";
  const ofA = named ? ` von ${fmt(a)}` : "";
  const push = (value: number, message: string, why: string, kind?: Kind) => {
    if (Number.isFinite(value) && Number.isInteger(value) && value >= 0 && value !== v && !out.some((s) => s.value === value)) out.push({ value, message, why, ...(kind ? { kind } : {}) });
  };
  if (op === "+") {
    let carry = 0;
    for (let p = 0; 10 ** p <= Math.max(a, b); p++) {
      const sum = digitAt(a, p) + digitAt(b, p) + carry;
      carry = sum >= 10 ? 1 : 0;
      const lost = v - 10 ** (p + 1);
      if (carry && lost >= 10 ** (p + 1))
        push(lost, "Achte auf den Zehnerübergang.", `${at}${calc} ergeben die ${PLACE_NOM[p]}${p > 0 && sum - digitAt(a, p) - digitAt(b, p) ? " mit dem zusätzlichen Zehner" : ""} zusammen 10 oder mehr. Daraus wird ${PLACE_NEW[p + 1]} – der muss zu den ${PLACE[p + 1]} dazu. Er ist dir verloren gegangen.`, "add.uebertrag");
    }
  }
  if (op === "−") {
    let borrow = 0;
    for (let p = 0; 10 ** p <= a; p++) {
      const da = digitAt(a, p), db = digitAt(b, p);
      const need = da - borrow < db;
      if (need && a >= 10 ** (p + 1)) {
        push(v + 10 ** (p + 1), "Achte auf den Übergang.", `${at}${calc} reichen die ${PLACE_NOM[p]}${ofA} nicht aus. Du musst ${PLACE_ONE[p + 1]} zu Hilfe nehmen – dann sind bei den ${PLACE[p + 1]} einer weniger da. Das hast du vergessen.`, "sub.uebergang");
        if (borrow === 0) {
          const correctDigit = da + 10 - db;
          push(v + (db - da - correctDigit) * 10 ** p + 10 ** (p + 1), "Nicht die kleinere von der größeren Ziffer abziehen.", `${at}${calc} hast du bei den ${PLACE[p]} ${db} − ${da} gerechnet. Es heißt aber ${da} − ${db} – das geht nicht. Nimm ${PLACE_ONE[p + 1]} zu Hilfe.`, "sub.kleinere-groessere");
          if (da === 0) push(v - correctDigit * 10 ** p + 10 ** (p + 1), "0 minus eine Zahl ergibt nicht 0.", `${at}${calc} steht bei den ${PLACE[p]} 0 − ${db}. Das geht nicht – du hast einfach 0 hingeschrieben. Nimm ${PLACE_ONE[p + 1]} zu Hilfe.`, "sub.null-minus");
        }
      }
      borrow = need ? 1 : 0;
    }
  }
  // Kopfrechnen in Zehnerschritten (zweistellige Zahl mit mindestens 2 Zehnern): beim Zählen der Zehnerschritte verzählt
  if ((op === "+" || op === "−") && b >= 20 && b < 100 && a >= (op === "+" ? 2 : 10)) {
    const t = Math.floor(b / 10);
    const why = named
      ? `${at}${calc} ${op === "+" ? "kommen" : "gehen"} ${t} Zehner ${op === "+" ? "dazu" : "weg"}. Zähle die Zehnerschritte noch einmal genau – am besten halblaut mit.`
      : `${at} ${op === "+" ? "kommen" : "gehen"} mehrere Zehner ${op === "+" ? "dazu" : "weg"}. Zähle die Zehnerschritte noch einmal genau – am besten halblaut mit.`;
    push(v + 10, "Zähle die Zehnerschritte noch einmal.", why, "zaehl.zehnerschritte");
    push(v - 10, "Zähle die Zehnerschritte noch einmal.", why, "zaehl.zehnerschritte");
  }
  // Zehnerzahl wie Einer gerechnet (32 + 10 → 33) und beim Weiter-/Rückwärtszählen die Startzahl mitgezählt
  if ((op === "+" || op === "−") && named && b % 10 === 0 && b >= 10 && b < 100)
    push(op === "+" ? a + b / 10 : a - b / 10, `Du ${op === "+" ? "addierst" : "ziehst"} ${b}${op === "+" ? "" : " ab"}, nicht ${b / 10}.`, `Die ${b / 10} in ${b} steht an der Zehnerstelle und bedeutet ${b / 10} Zehner. Zähle in Zehnerschritten ${op === "+" ? "weiter" : "rückwärts"}.`, "zerl.stellenwert");
  if ((op === "+" || op === "−") && b >= 2 && b < 20 && b % 10 !== 0 && a >= (op === "+" ? 2 : 10) && a < 1000)
    push(op === "+" ? v - 1 : v + 1, `Beim ${op === "+" ? "Weiterzählen" : "Rückwärtszählen"} zählt die Startzahl nicht mit.`, `Wenn du ${showA ? `von ${fmt(a)} aus` : "vom Zwischenergebnis aus"}${named ? ` ${b} Schritte` : ""} ${op === "+" ? "weiterzählst" : "zurückzählst"}, zählst du die Startzahl nicht mit. Sicherer: erst bis zur nächsten Zehnerzahl, dann den Rest.`, "zaehl.startzahl");
  // Minus: eine Stelle des Minuenden geht verloren, obwohl der Subtrahend dort 0 hat (710 − 300 → 400)
  if (op === "−" && named) {
    for (let p = 0; 10 ** (p + 1) <= b; p++) {
      const d = digitAt(a, p);
      if (d && digitAt(b, p) === 0) push(v - d * 10 ** p, `Die ${PLACE_NOM[p]} von ${fmt(a)} gehen verloren.`, `Bei${calc} hat ${fmt(b)} keine ${PLACE_NOM[p]}. Die ${PLACE_NOM[p]} von ${fmt(a)} bleiben also stehen. Rechne Stelle für Stelle.`, "sub.stelle-verloren");
    }
  }
  // eine Stelle des zweiten Summanden/Subtrahenden vergessen (Zehner, Hunderter …; die Einer behandelt exprMistakes)
  if ((op === "+" || op === "−") && named) {
    for (let p = 1; 10 ** p <= b; p++) {
      const d = digitAt(b, p);
      if (!d || b === d * 10 ** p) continue;
      push(op === "+" ? a + b - d * 10 ** p : a - b + d * 10 ** p, `Die ${PLACE_NOM[p]} von ${fmt(b)} fehlen.`, `Bei${calc} hast du die ${PLACE_NOM[p]} von ${fmt(b)} vergessen. Rechne Stelle für Stelle: ${PLACE_NOM.slice(0, Math.floor(Math.log10(b)) + 1).reverse().join(", ")} – keine Stelle darf fehlen.`, op === "+" ? "add.stelle-fehlt" : "sub.stelle-fehlt");
    }
  }
  if (op === "·" && !named) {
    if (a > 1 && b > 1) push(a + b, "Hier wird malgenommen.", `${at} steht ein Malpunkt. Du hast addiert.`, "op.mal-plus");
  } else if (op === "·") {
    const za = trailingZeros(a), zb = trailingZeros(b);
    if (za + zb > 0) {
      const core = (a / 10 ** za) * (b / 10 ** zb);
      push(v / 10, "Achte auf die Nullen.", zeroWhy(a, b), "mul.nullen");
      if (za + zb >= 2) push(core, "Die Nullen fehlen.", zeroWhy(a, b), "mul.nullen");
    }
    const [big, small] = a >= b ? [a, b] : [b, a];
    const E1 = big % 10, T1 = big - E1;
    if (small >= 2 && small <= 9 && big > 10 && E1 !== 0 && T1 > 0) {
      push(T1 * small + E1, "Auch die Einer werden malgenommen.", `${at}${calc}: Zerlege ${fmt(big)} in ${fmt(T1)} und ${E1}. Beide Teile werden mit ${small} malgenommen – nicht nur ${fmt(T1)}.`, "mul.teil-fehlt");
      push(T1 * small, "Ein Teil fehlt noch.", `${at}${calc}: ${fmt(big)} besteht aus ${fmt(T1)} und ${E1}. Du hast nur ${fmt(T1)} · ${small} gerechnet – ${E1} · ${small} gehört auch dazu.`, "mul.teil-fehlt");
      if (digitAt(T1 * small, 1) + digitAt(E1 * small, 1) >= 10)
        push(v - 10, "Prüfe das Zusammenzählen.", `${at}${calc}: Rechne ${fmt(T1)} · ${small} und ${E1} · ${small}. Beim Zusammenzählen der beiden Ergebnisse geht es über den nächsten Hunderter – zähle sorgfältig.`, "mul.zusammenzaehlen");
    }
    const Ea = a % 10, Eb = b % 10;
    if (a > 10 && a < 100 && b > 10 && b < 100 && Ea && Eb) {
      push((a - Ea) * (b - Eb) + Ea * Eb, "Es fehlen Teile.", `${at}${calc} musst du jeden Teil von ${a} mit jedem Teil von ${b} malnehmen. Du hast nur Zehner mal Zehner und Einer mal Einer gerechnet. Besser: ${a} · ${b - Eb} + ${a} · ${Eb}.`, "mul.teile-alle");
      push(a * (b - Eb), "Ein Teil fehlt noch.", `${at}${calc}: Du hast nur ${a} · ${b - Eb} gerechnet. ${a} · ${Eb} gehört auch dazu.`, "mul.teil-fehlt");
    }
    if (a <= 10 && b <= 10 && a > 1 && b > 1) {
      push(v + a, "Prüfe das Einmaleins.", `${calc.trim()} ist eine Aufgabe aus dem Einmaleins. Du hast eine Nachbaraufgabe erwischt – rechne noch einmal genau, zum Beispiel über eine Aufgabe, die du sicher weißt.`, "mul.einmaleins");
      push(v - a, "Prüfe das Einmaleins.", `${calc.trim()} ist eine Aufgabe aus dem Einmaleins. Du hast eine Nachbaraufgabe erwischt – rechne noch einmal genau, zum Beispiel über eine Aufgabe, die du sicher weißt.`, "mul.einmaleins");
    }
    if (a > 1 && b > 1) push(a + b, "Hier wird malgenommen.", `${at}${calc} steht ein Malpunkt. Du hast addiert.`, "op.mal-plus");
  }
  if (op === ":" && !named) {
    if (a > b) push(a - b, "Hier wird geteilt.", `${at} steht ein Geteiltzeichen. Du hast subtrahiert.`, "op.geteilt-minus");
  } else if (op === ":") {
    const q = v;
    const s = String(q);
    if (q >= 10 && s.includes("0")) {
      const w = Number(s.replace("0", ""));
      push(w, "Achte auf die Null im Ergebnis.", `Mache die Probe: ${fmt(b)} · ${fmt(w)} = ${fmt(b * w)}, nicht ${fmt(a)}. Beim Teilen darf keine Stelle verloren gehen – auch eine Null zählt.`, "div.null-ergebnis");
    }
    if (a === b) push(0, "Eine Zahl geteilt durch sich selbst ist nicht 0.", `${at}${calc}: Wie oft passt ${fmt(b)} in ${fmt(a)}? Genau einmal. 0 kommt nur bei minus heraus.`, "div.durch-sich-selbst");
    if (a === b && a > 1) push(a, "Eine Zahl geteilt durch sich selbst ist nicht die Zahl.", `${at}${calc}: Wie oft passt ${fmt(b)} in ${fmt(a)}? Genau einmal. Die Zahl bleibt nur bei geteilt durch 1 gleich.`, "div.durch-sich-selbst");
    if (q >= 2) {
      push(q + 1, "Prüfe mit der Umkehraufgabe.", at === "Bei" ? `Rechne dein Ergebnis mal ${fmt(b)} – du kommst über ${fmt(a)}.` : `${at}${calc}: Prüfe mit der Umkehraufgabe – das Ergebnis mal ${fmt(b)} muss genau ${fmt(a)} ergeben.`, "div.quotient");
      push(q - 1, "Prüfe mit der Umkehraufgabe.", at === "Bei" ? `Rechne dein Ergebnis mal ${fmt(b)} – du kommst nicht bis ${fmt(a)}.` : `${at}${calc}: Prüfe mit der Umkehraufgabe – das Ergebnis mal ${fmt(b)} muss genau ${fmt(a)} ergeben.`, "div.quotient");
    }
    if (a > b) push(a - b, "Hier wird geteilt.", `${at}${calc} steht ein Geteiltzeichen. Du hast subtrahiert.`, "op.geteilt-minus");
  }
  return out;
}

const ORD = ["ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten"];

/** Elternknoten von node in e (oder null) */
function parentOf(e: Expr, node: Expr): Exclude<Expr, number> | null {
  if (typeof e === "number") return null;
  if (e.a === node || e.b === node) return e;
  return parentOf(e.a, node) ?? parentOf(e.b, node);
}

/**
 * Typische falsche Ergebnisse zu einem Ausdruck, jeweils mit Erklärung (ohne die Lösung zu nennen), nach Priorität
 * (bei gleichem Wert gewinnt der erste): Klammer übersehen (je Klammer; Minus vor der Klammer), stur von links nach
 * rechts, von rechts nach links, zu früh aufgehört (Zwischenergebnis), Rechenfehler in einem Schritt (Stelle für
 * Stelle), Rechenzeichen verwechselt, Einer vergessen. Keine erfundenen Füllfehler.
 */
export function exprMistakes(e: Expr, opts: { hide?: number[]; lastOnly?: boolean } = {}): Mistake[] {
  if (typeof e === "number") return [];
  // hide = Lösungen anderer Felder: Rechenschritte mit diesen Zahlen werden ohne Zahlen beschrieben
  const hidden = (n: number) => n >= 10 && ((opts.hide ?? []).includes(n) || n === evaluate(e));
  const v = evaluate(e);
  const out: Mistake[] = [];
  const add = (value: number, message: string, why: string, kind?: Kind, calcStep?: number) => {
    // Warum-Texte, die das Ergebnis nennen würden, gar nicht erst aufnehmen – dann bekommt eine andere Deutung desselben Werts eine Chance
    if (v >= 10 && (mentions(why, v) || mentions(message, v))) return;
    if (out.length < 7 && Number.isFinite(value) && Number.isInteger(value) && value >= 0 && value !== v && !out.some((m) => m.value === value)) out.push(({ ...mistake(value, message, why, kind), ...(calcStep !== undefined ? { calcStep } : {}) }) as Mistake);
  };
  const hasBr = bracketNodesTop(e).length > 0;
  const flat = tokens(e).map((item) => (typeof item === "number" ? fmt(item) : item)).join(" ");
  const wrongText = (mode: "ltr" | "nobrackets") => {
    const w = wrongChain(e, mode);
    return { value: w.value, text: [flat, ...w.text.split(" = ").slice(1)].join(" = ") };
  };
  const ltr = wrongText("ltr");
  const nb = wrongText("nobrackets");
  const steps = ruleSteps(e);
  const bracketText = (g: Exclude<Expr, number>, kind: "()" | "[]") => (kind === "[]" ? `[${show({ ...g, br: undefined })}]` : `(${show({ ...g, br: undefined })})`);
  // lastOnly (Kettenfelder): Das Feld enthält nur den letzten Schritt – Reihenfolge-Fehler des ganzen Ausdrucks passen hier nicht
  if (hasBr && !opts.lastOnly) {
    const gs = groups(e);
    const hasSquare = gs.some((g) => g.br === "[]");
    for (const g of gs) {
      const kind = groupKind(e, g) ?? "()";
      const parent = parentOf(e, g);
      const minusBefore = parent !== null && parent.b === g && (parent.op === "−" || parent.op === ":");
      const text = bracketText(g, kind);
      const inner = show({ ...g, br: undefined });
      if (minusBefore && parent!.op === "−")
        add(valueWithout(e, g), `Die ganze ${kind === "[]" ? "eckige " : ""}Klammer wird abgezogen.`, `Vor der Klammer ${text} steht minus. Ohne die Klammer ziehst du nur den ersten Teil ab. Rechne zuerst die ganze Klammer aus und ziehe dann ihr Ergebnis ab.`, "term.klammer-minus");
      else if (minusBefore)
        add(valueWithout(e, g), "Du teilst durch die ganze Klammer.", `Vor der Klammer ${text} steht geteilt. Ohne die Klammer teilst du nur durch den ersten Teil. Rechne zuerst die ganze Klammer aus.`, "term.klammer");
      else if (kind === "[]")
        add(valueWithout(e, g), "Die eckige Klammer gilt auch.", `Du hast die eckige Klammer ${text} übersehen. Alles in der eckigen Klammer wird zuerst fertig gerechnet – erst danach rechnest du mit dem Rest weiter.`, "term.klammer-eckig");
      else if (hasSquare)
        add(valueWithout(e, g), "Rechne zuerst die runde Klammer.", `Du hast die runde Klammer ${text} übersehen. Die innere, runde Klammer kommt immer zuerst dran – erst ${inner}, dann der Rest der eckigen Klammer.`, "term.klammer-rund");
      else
        add(valueWithout(e, g), "Rechne zuerst, was in der Klammer steht.", `Du hast die Klammer ${text} übersehen. Die Klammer sagt: Zuerst wird ${inner} gerechnet, und mit diesem Ergebnis rechnest du weiter.`, "term.klammer");
    }
    const first = innermostBracket(bracketNodesTop(e)[0]);
    const firstText = show({ ...first, br: undefined });
    add(nb.value, "Rechne zuerst die Klammern.", `Du hast die Klammern übersehen und so gerechnet: ${nb.text}. Die Klammern sagen aber: Zuerst wird ${firstText} gerechnet, und mit diesem Ergebnis rechnest du weiter.`, "term.klammer");
    add(ltr.value, "Klammer zuerst, dann Punkt vor Strich.", `Du hast alles stur von links nach rechts gerechnet: ${ltr.text}. Dabei gehen die Klammern verloren. Rechne zuerst ${firstText} aus und beachte danach Punkt vor Strich.`, "term.stur-links");
    add(ltrKeepBrackets(e), "Klammer richtig – aber denke an Punkt vor Strich.", "Du hast die Klammern beachtet, aber sonst immer von links nach rechts gerechnet. Auch innerhalb einer Klammer und nach der Klammer gilt: Punktrechnung (· und :) vor Strichrechnung (+ und −).", "term.klammer-punkt");
  } else if (!opts.lastOnly) {
    const firstPoint = steps.find((st) => prec(st.op) === 2) ?? steps[0];
    add(ltr.value, "Punktrechnung geht vor Strichrechnung.", `Du hast von links nach rechts gerechnet: ${ltr.text}. Aber · und : gehen vor + und −. Rechne deshalb zuerst ${fmt(firstPoint.a)} ${firstPoint.op} ${fmt(firstPoint.b)} und erst danach plus oder minus.`, "term.punkt-strich");
  }
  // von rechts nach links: (x o1 y) o2 z als x o1 (y o2 z) gerechnet – bei − und : ändert das den Wert
  const regroup = (node: Expr) => {
    if (typeof node === "number") return;
    const left = node.a;
    if (typeof left !== "number" && !left.br && prec(left.op) === prec(node.op) && (left.op === "−" || left.op === ":") && groupKind(e, left) === null) {
      const swapped: Expr = { op: left.op, a: left.a, b: { op: node.op, a: left.b, b: node.b } };
      const wrong = evaluate(replaceNode(e, node, swapped));
      const strichChain = prec(node.op) === 1;
      const named = `Du hast zuerst ${show({ op: node.op, a: left.b, b: node.b })} gerechnet. Ohne Klammer rechnest du bei ${strichChain ? "plus und minus" : "mal und geteilt"} von links nach rechts: Zuerst kommt ${show(left)} dran.`;
      add(wrong, "Rechne von links nach rechts.", v >= 10 && mentions(named, v) ? `Du hast hinten angefangen. Ohne Klammer rechnest du bei ${strichChain ? "plus und minus" : "mal und geteilt"} von links nach rechts: erst die vorderen beiden Zahlen, dann mit dem Ergebnis weiter.` : named, "term.links-rechts");
    }
    regroup(node.a);
    regroup(node.b);
  };
  if (!opts.lastOnly) regroup(e);
  // nur Strichrechnung, längere Kette: ganz von rechts nach links gerechnet
  const ops = opsOf(e);
  if (!hasBr && ops.length >= 3 && ops.every((o) => prec(o) === 1) && ops.slice(0, -1).includes("−")) {
    const list = tokens(e);
    let value = list[list.length - 1] as number;
    for (let i = list.length - 2; i > 0; i -= 2) value = apply(list[i] as Op, list[i - 1] as number, value);
    const lastTwo = `${fmt(list[list.length - 3] as number)} ${list[list.length - 2]} ${fmt(list[list.length - 1] as number)}`;
    add(value, "Rechne von links nach rechts.", `Du hast hinten angefangen und zuerst ${lastTwo} gerechnet. Bei plus und minus rechnest du aber immer von links nach rechts – sonst wird aus einem Minus plötzlich ein Plus.`, "term.links-rechts");
  }
  // Zwischenergebnis als Endergebnis
  if (steps.length >= 2) {
    const before = steps[steps.length - 2];
    let cur: Expr = e;
    for (let k = 0; k < steps.length - 1 && typeof cur !== "number"; k++) {
      const target = nextNode(cur);
      cur = replaceNode(cur, target, evaluate(target));
    }
    add(before.value, "Das ist erst ein Zwischenergebnis.", hidden(before.a) || hidden(before.b)
      ? "Du hast zu früh aufgehört: Das ist erst das Ergebnis des vorletzten Rechenschritts. Ein Rechenschritt fehlt noch."
      : mentions(`${fmt(before.a)} ${fmt(before.b)}`, v) ? `Das ist erst das Ergebnis des vorletzten Rechenschritts. Danach steht da noch ${show(cur)} – diese Rechnung fehlt noch.`
      : `Du hast bei ${fmt(before.a)} ${before.op} ${fmt(before.b)} = ${fmt(before.value)} aufgehört. Danach steht da aber noch ${show(cur)} – diese Rechnung fehlt noch.`, "term.zwischenergebnis", steps.length - 2);
  }
  // andere Zwischenergebnisse (z. B. nur die Punktrechnung gerechnet)
  if (!opts.lastOnly) steps.slice(0, -2).forEach((st, si) => {
    if (!hidden(st.value)) add(st.value, "Das ist erst ein Zwischenergebnis.", `${fmt(st.value)} ist erst das Ergebnis von ${fmt(st.a)} ${st.op} ${fmt(st.b)}. Danach kommen noch weitere Rechenschritte – rechne bis zum Schluss.`, "term.zwischenergebnis", si);
  });
  // Rechenfehler in einem Rechenschritt (letzter Schritt zuerst), Stelle für Stelle
  // lastOnly: Die früheren Schritte haben eigene Felder – deren Rechenfehler melden diese Felder (hier: Folgefehler)
  [...steps.keys()].reverse().filter((k) => !opts.lastOnly || k === steps.length - 1).forEach((k) => {
    const st = steps[k];
    const single = steps.length === 1;
    const last = k === steps.length - 1;
    const at = single ? "Bei" : last ? "Im letzten Schritt" : `Im ${ORD[k] ?? `${k + 1}.`} Schritt`;
    const pre = single ? "" : last ? "Im letzten Schritt: " : `Im ${ORD[k] ?? `${k + 1}.`} Schritt: `;
    for (const slip of calcSlips(st.a, st.op, st.b, at, !hidden(st.a) && !hidden(st.b), !hidden(st.a))) {
      // In gemischten Termen ist ein Fehler um 1 kein Zählfehler beim Weiterzählen, sondern ein knapp verrechneter Schritt
      const mixed = !single && (hasBr || steps.some((x) => prec(x.op) === 2));
      if (slip.kind === "zaehl.startzahl" && mixed)
        add(valueWithStep(e, k, slip.value), `${pre}Das Ergebnis ist nur um 1 daneben.`, `${at} ist das Ergebnis um 1 verrechnet. Rechne diesen Schritt noch einmal: Sicherer ist es, erst bis zur nächsten Zehnerzahl zu rechnen und dann den Rest.`, "gen.um-eins", k);
      else add(valueWithStep(e, k, slip.value), pre + slip.message, slip.why, slip.kind, k);
    }
  });
  const a = evaluate(e.a), b = evaluate(e.b);
  if (prec(e.op) === 1) add(lastStepSwapped(e), "Schau genau auf das Rechenzeichen.", `${steps.length === 1 ? "In der Aufgabe" : "Im letzten Schritt"} steht ${hidden(a) || hidden(b) ? "" : `${fmt(a)} ${e.op} ${fmt(b)} – also `}${opWord[e.op]}. Du hast aber ${opWord[e.op === "+" ? "−" : "+"]} gerechnet.`, "term.zeichen");
  // Flüchtigkeitsfehler in einem Strich-Schritt: Einer des zweiten Summanden/Subtrahenden vergessen; erstes Rechenzeichen verwechselt
  [...steps.keys()].reverse().filter((k) => !opts.lastOnly || k === steps.length - 1).forEach((k) => {
    const st = steps[k];
    if (prec(st.op) !== 1 || st.b < 10 || st.b % 10 === 0 || hidden(st.a) || hidden(st.b)) return;
    const big = st.b - (st.b % 10);
    const why = hidden(big)
      ? `Du hast nur den Zehnerteil des zweiten Zahlteils ${st.op === "+" ? "addiert" : "abgezogen"}. Auch die Einer gehören zur Rechnung.`
      : `Bei ${fmt(st.a)} ${st.op} ${fmt(st.b)} hast du nur ${fmt(big)} ${st.op === "+" ? "addiert" : "abgezogen"}. ${st.b % 10 === 1 ? `Auch der eine Einer von ${fmt(st.b)} gehört dazu.` : `Die ${st.b % 10} Einer von ${fmt(st.b)} gehören auch dazu.`}`;
    add(valueWithStep(e, k, st.op === "+" ? st.a + big : st.a - big), `Bei ${fmt(st.a)} ${st.op} ${fmt(st.b)} fehlen die Einer.`, why, "term.einer-fehlen", k);
  });
  if (steps.length >= 2 && prec(steps[0].op) === 1 && !opts.lastOnly) {
    const st = steps[0];
    add(valueWithStep(e, 0, apply(st.op === "+" ? "−" : "+", st.a, st.b)), "Schau genau auf das erste Rechenzeichen.", `Im ersten Schritt steht ${fmt(st.a)} ${st.op} ${fmt(st.b)} – also ${opWord[st.op]}. Du hast aber ${opWord[st.op === "+" ? "−" : "+"]} gerechnet.`, "term.zeichen");
  }
  return out;
}

/** Klammern werden beachtet, sonst aber immer von links nach rechts gerechnet (Punkt vor Strich vergessen). */
function ltrKeepBrackets(e: Expr): number {
  const seq = (node: Expr, parent?: { op: Op; right: boolean }): (number | Op)[] => {
    if (typeof node === "number") return [node];
    const inner = [...seq(node.a, { op: node.op, right: false }), node.op, ...seq(node.b, { op: node.op, right: true })];
    const grouped = node.br !== undefined || (parent !== undefined && needsParens(node, parent.op, parent.right));
    return grouped ? [evalLeftToRight(inner)] : inner;
  };
  const list = seq(e);
  return list.length === 1 ? (list[0] as number) : evalLeftToRight(list);
}

/** Wert des Ausdrucks, wenn der k-te Rechenschritt (Reihenfolge der Vorrangregeln) den Wert `value` liefert. */
export function valueWithStep(e: Expr, k: number, value: number): number {
  let cur = e;
  for (let i = 0; i < 20 && typeof cur !== "number"; i++) {
    const target = nextNode(cur);
    cur = replaceNode(cur, target, i === k ? value : evaluate(target));
  }
  return typeof cur === "number" ? cur : NaN;
}

// ---------------------------------------------------------------------------
// Rechenstrich (Zahlenstrahl mit Sprüngen) für den Lösungsweg

/** Zahlenstrahl mit Bogenpfeilen: von start aus nacheinander um moves springen (negativ = zurück). */
export function hopLine(start: number, moves: number[]): Content {
  const points = [start];
  for (const m of moves) points.push(points[points.length - 1] + m);
  const lo = Math.min(...points), hi = Math.max(...points);
  const span = Math.max(1, hi - lo);
  const labelEvery = span <= 12 ? 1 : span <= 90 ? 10 : span <= 900 ? 100 : 1000;
  const from = Math.floor(lo / labelEvery) * labelEvery;
  let to = Math.ceil(hi / labelEvery) * labelEvery;
  if (to === from) to = from + labelEvery;
  const width = to - from;
  const stepSize = [labelEvery / 10, labelEvery / 5, labelEvery / 2, labelEvery].find((s) => Number.isInteger(s) && s >= 1 && width / s <= 60) ?? labelEvery;
  const label = (m: number) => `${m >= 0 ? "+" : "−"}${fmt(Math.abs(m))}`;
  const arrows: { from: number; to: number; label: string }[] = [];
  // Kleine Sprünge (unter 6 % der Strichlänge) direkt hintereinander: Beschriftungen würden sich überlagern
  // („−2“ und „−1“ → „−12“) – dann ein gemeinsamer Bogen mit beiden Beschriftungen („−2, −1“).
  const tiny = (m: number) => Math.abs(m) / width < 0.06;
  for (let k = 0; k < moves.length; k++) {
    if (tiny(moves[k]) && k + 1 < moves.length && tiny(moves[k + 1]) && Math.sign(moves[k]) === Math.sign(moves[k + 1])) {
      arrows.push({ from: points[k], to: points[k + 2], label: `${label(moves[k])}, ${label(moves[k + 1])}` });
      k++;
      continue;
    }
    arrows.push({ from: points[k], to: points[k + 1], label: label(moves[k]) });
  }
  return { t: "numberline", line: { start: from, end: to, step: stepSize, labelEvery }, arrows };
}
