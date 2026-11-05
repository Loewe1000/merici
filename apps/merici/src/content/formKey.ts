// Strukturschlüssel einer Aufgabe („Form“) für den Testmodus: gleiche Form = gleiche Schritte, Knoten- und Lückenarten,
// Optionenzahl und Anweisungen (Zahlen maskiert), aber andere Werte. Siehe docs/TEST-MODUS.md, Abschnitt „Gleiche Form“.
// Anders als task.key (Inhalts-Fingerabdruck, enthält die Zahlen) ändert sich der formKey nicht mit den Werten.
//
// Läuft im Browser und unter Node (Server): nur reine Funktionen, keine DOM- oder Node-Importe.
import { FICTIONAL_NAMES } from "@schule/kern/src/content/names";
import { comboKey, KEY_METHODS, parseComboKey } from "@schule/luecken/src/content/methods";
import { getBlockDef } from "./blocks/index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import type { Content, Level, Step, Task } from "./types";

// ---------------------------------------------------------------------------
// Maskieren von Texten (Zahlen, Namen, Funktionsbuchstaben)

let nameRe: RegExp | null = null;
let nameReSize = -1;
function names(): RegExp | null {
  if (nameReSize !== FICTIONAL_NAMES.size) {
    const list = [...FICTIONAL_NAMES.keys()].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    nameRe = list.length ? new RegExp(`(?<![\\p{L}])(${list.join("|")})s?(?![\\p{L}])`, "gu") : null;
    nameReSize = FICTIONAL_NAMES.size;
  }
  return nameRe;
}

/** Wörter mit Großbuchstaben, die zur Aufgabenform gehören (Aufgabenverben, Frage- und Funktionswörter); andere Großgeschriebene sind Sachwörter */
const TASK_WORDS = new Set(("Berechne Wie Welche Gib Bestimme Wähle Runde Ordne Setze Ergänze Welcher Schreibe Die Rechne Was Warum Löse Stelle Der Bilde Lies Ist In Welches Ein Trage Stimmt Kürze Für Mit Bei Prüfe Das Entscheide Eine Multipliziere Vergleiche Welchen Bringe Wo Zeichne Mache Hat Addiere Fülle Sind Zu Es Um Korrigiere Zähle Fasse Dividiere Auf Schätze An Alle Zerlege Klammere Achte Nach Liegt Wer Beschreibe Wann Aus Vervollständige Zwei Markiere Färbe Woran Ziehe Im Du Beantworte Finde Berichtige Wandle Miss Lege Beginne Teile Untersuche Wenn Forme Zieh Beurteile Zwischen Tippe Erweitere Vereinfache Nutze Bring Stell Kann Richtig Drei Beide Begründe Mach Gilt Er Passt Sie Führe Drücke Wende Nenne Spiegle Gegeben Wofür Ab Wohin Jedes Jede Gesucht Vier Überschlage Verschiebe Man Womit Gibt Von Nimm Stimmen Erzeuge Mehrere Überlege Verbessere Den Deine Jeder Beim Lass Konstruiere Grenze Deute Skizziere Leite Wird Formuliere Eliminiere Halbiere Sortiere Entsteht Einer Passen Lässt Sag Kontrolliere Setz Folgt Ersetze Simuliere Dein Deinem Deiner Dir Dich Sein Seine Ihre Ihr Und Oder Aber Dann Wenn Als Wie Nun Auch Nur Noch Immer Genau Zuerst Danach Zusammen Jetzt Beide").split(" "));

const ARTICLES = /(?<![\p{L}])(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|keinen|keinem|keiner)(?![\p{L}])/giu;
/** Rechenausdruck oder Gleichung aus Zahlen (#) und Variablen (V): mindestens ein Rechen- oder Vergleichszeichen */
const EXPRESSION = /[#VW(][#VW()²³ᵀ^|\s+\-−·*/=<>≤≥≠:]*[=<>+−·≤≥≠*/][#VW()²³ᵀ^|\s+\-−·*/=<>≤≥≠:]*[#VW)²³ᵀ]/g;
/** Satzanfänge, die eine Aufforderung einleiten (Aufgabenverben); Fragen erkennt man am Fragezeichen */
const IMPERATIVES = new Set(("Berechne Gib Bestimme Wähle Runde Ordne Setze Ergänze Schreibe Rechne Löse Stelle Bilde Lies Trage Kürze Prüfe Entscheide Multipliziere Vergleiche Bringe Zeichne Mache Addiere Fülle Korrigiere Zähle Fasse Dividiere Schätze Zerlege Klammere Achte Beschreibe Vervollständige Markiere Färbe Ziehe Beantworte Finde Berichtige Wandle Miss Lege Beginne Teile Untersuche Forme Zieh Beurteile Tippe Erweitere Vereinfache Nutze Bring Stell Begründe Mach Führe Drücke Wende Nenne Spiegle Überschlage Verschiebe Nimm Erzeuge Überlege Verbessere Lass Konstruiere Grenze Deute Skizziere Leite Formuliere Eliminiere Halbiere Sortiere Sag Kontrolliere Setz Ersetze Simuliere Subtrahiere Gegeben Gesucht").split(" "));

/** Text ohne Zahlen, Namen, Sachwörter, Variablen und Artikel (wie contentKey, aber gröber): Zahl → #, Name → N, Sachwort → W, Buchstabe → V, Rechnung → E, Artikel → A */
function maskSentence(value: string): string {
  const re = names();
  return value
    .replace(/„[^“]*“|"[^"]*"/g, "„W“")
    .replace(/\$[^$]*\$/g, () => "V")
    .replace(/\([^)]*\)/g, "()")
    .replace(/(?<![\p{L}\\])(?:\p{Lu}|IV|VI{0,3}|I{1,3}|IX|X{1,2})(?![\p{L}])/gu, "V")
    .replace(re ?? /(?!)/g, "N")
    .replace(/\p{Lu}[\p{L}-]*/gu, (word) => (TASK_WORDS.has(word) || word === "N" || word === "W" ? word : "W"))
    .replace(/\d+(?:[.,]\d+)*/g, "#")
    .replace(/[₀-₉₋₊]+/g, "")
    .replace(/(?<=#)\p{Ll}{1,3}(?![\p{L}])/gu, "V")
    .replace(/(?<![\p{L}\\])(?:\p{Ll}|ct|mm|cm|dm|km|mg|kg|ml|hl|min|ha|cl|dl|cent|Cent|Euro|€|°C|%)[²³]?(?![\p{L}])/gu, "V")
    .replace(EXPRESSION, "E")
    .replace(ARTICLES, "A")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Anweisung als Form: Fragen (mit „?“) und Aufforderungen (Aufgabenverb am Satzanfang) zählen mit gemaskiertem Wortlaut,
 * Sachtext davor (Situation, Zahlenangaben) nur als „…“ – der wechselt bei vielen Übungen von Aufgabe zu Aufgabe.
 */
function mask(value: string): string {
  const out: string[] = [];
  for (const sentence of value.split(/(?<=[.?!:])\s+/)) {
    const first = sentence.match(/^[„"(]*(\p{L}+)/u)?.[1] ?? "";
    const task = sentence.includes("?") || IMPERATIVES.has(first) || /^W/.test(first);
    const text = task ? maskSentence(sentence).split(" ").slice(0, 5).join(" ") : "…";
    if (text !== "…" || out[out.length - 1] !== "…") out.push(text);
  }
  return out.join(" ");
}

// ---------------------------------------------------------------------------
// Struktur eines Inhalts: Folge von Marken für Knoten und Lücken (Zahlenwerte, Texte, Tabellengrößen zählen nicht)

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => !!value && typeof value === "object" && !Array.isArray(value);

/** Darstellung und Fehlerhinweise: keine Form (wie INVISIBLE in registry.ts) */
const SKIP = new Set(["mistakes", "worked", "why", "keyAs", "detour", "blankMistake", "ifEmpty", "verfahren", "entry", "strike", "cmd", "work", "width", "figs", "cards", "rightCards", "alt", "hint", "explanation"]);

/** Wahrheitswerte einer Lücke, die die Aufgabe schwerer oder anders machen (Komma, Minus, Runden …) */
const GAP_FLAGS = ["decimal", "signed", "free", "blank", "optional", "accept", "money", "paste", "powers", "roots", "trig", "pi", "exp", "ln", "exact", "fraction", "upToConstant", "union", "reals", "round"] as const;

/**
 * Lösungsart einer Auswahl: Gibt es neben gleichartigen Optionen („Zeile 1“, „Zeile 2“ …) eine Sonderoption („Alles richtig“,
 * „keine“, „unendlich viele“ …), verrät die richtige Antwort, welcher Lösungsweg nötig ist – das gehört in die Form. Reine
 * Ja/Nein-Fragen (2 Optionen) und Auswahl unter Gleichartigem (<, >, = · Wörter · Figuren) bleiben frei.
 */
const SPECIAL = /(?:^|\s)(?:kein|keine|keinen|keinem|keiner|keins|nichts|weder|ohne|alle|alles|beide|beiden)(?:\s|$)|unendlich|unmöglich|nicht berechenbar|gar nicht/i;
function answerClass(options: readonly unknown[], answers: readonly number[]): string {
  if (options.length < 3) return "";
  const masked = options.map((option) => String(option).replace(/\d+(?:[.,]\d+)*/g, "#").replace(/\s+/g, " ").trim());
  const count = (text: string) => masked.filter((other) => other === text).length;
  const special = masked.some((text) => SPECIAL.test(text));
  const family = masked.some((text) => count(text) >= 2) && masked.some((text) => count(text) === 1);
  if (!special && !family) return "";
  return answers.map((i) => (SPECIAL.test(masked[i] ?? "") ? masked[i] : count(masked[i] ?? "") >= 2 ? "F" : "x")).sort().join(",");
}

/** Marke einer Lücke; null = keine Antwortlücke (Notizfeld, Feld bleibt leer) */
function gapMark(gap: Obj): string | null {
  if (gap.free === true || gap.blank === true) return null;
  const kind = String(gap.gap);
  let out = kind;
  if (kind === "select" && Array.isArray(gap.options)) {
    out += gap.options.length;
    const cls = answerClass(gap.options, [Number(gap.answer)]);
    if (cls) out += `=${cls}`;
  }
  if (typeof gap.form === "string") out += `:${gap.form}`;
  if (typeof gap.round === "number") out += `r${gap.round}`;
  for (const flag of GAP_FLAGS) if (flag !== "round" && gap[flag] === true) out += `.${flag}`;
  if (isObj(gap.sum)) out += ".sum";
  return out;
}

const CHOICE_NODES = new Set(["choice", "sort", "match"]);

function walk(value: unknown, out: string[]): void {
  if (Array.isArray(value)) { for (const item of value) walk(item, out); return; }
  if (!isObj(value)) return;
  if (typeof value.gap === "string") { const mark = gapMark(value); if (mark) out.push(mark); return; }
  if (typeof value.t === "string") {
    let mark = `<${value.t}`;
    if (CHOICE_NODES.has(value.t)) {
      if (Array.isArray(value.options)) {
        mark += ` o${Math.min(value.options.length, 5)}a${Math.min(Array.isArray(value.answer) ? value.answer.length : 1, 2)}`;
        const cls = answerClass(value.options, Array.isArray(value.answer) ? (value.answer as number[]) : []);
        if (cls) mark += `=${cls}`;
      }
      if (Array.isArray(value.items)) mark += ` i${value.items.length}`;
      if (Array.isArray(value.left)) mark += ` l${value.left.length}`;
      if (value.multiple) mark += " m";
    }
    out.push(mark);
  }
  for (const [key, item] of Object.entries(value)) if (!SKIP.has(key)) walk(item, out);
}

/** Anzahl gleicher Marken (Tabellenzellen, Ziffernfelder) nur grob: 1 · 2 · 3–5 · mehr */
function bucket(count: number): string {
  return count === 1 ? "" : count === 2 ? "*2" : count <= 5 ? "*5" : "*9";
}

/** Marken eines Inhalts als Menge (Reihenfolge und genaue Anzahl spielen keine Rolle), Fließtext-Knoten zählen nicht (ihre Lücken schon) */
function contentMarks(content: readonly Content[] | undefined): string {
  const marks: string[] = [];
  walk(content ?? [], marks);
  const counts = new Map<string, number>();
  for (const mark of marks) if (mark !== "<text") counts.set(mark, (counts.get(mark) ?? 0) + 1);
  return [...counts].map(([mark, count]) => mark + bucket(count)).sort().join(" ");
}

/** Schritte und Einleitung der Schlüssel-Fassung (Verfahrenswahl: die Form hängt nicht von der Wahl des Kindes ab) */
function keyVariant(task: Task): { intro?: Content[]; steps: Step[] } {
  if (task.alt) {
    for (const key of Object.keys(task.alt)) {
      const combo = parseComboKey(key) as Record<string, string>;
      const ops = Object.keys(combo);
      if (comboKey(KEY_METHODS, ops as never) === key) return task.alt[key];
    }
  }
  return task;
}

/** Strukturschlüssel einer Aufgabe (unabhängig von den Zahlen). */
/** Auswahlfelder (Lücke oder Antwortkarte) eines Schritts in Lesereihenfolge: richtige Optionsnummern */
function choiceAnswers(content: readonly Content[]): number[][] {
  const out: number[][] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!isObj(value)) return;
    if (value.gap === "select") { out.push([Number(value.answer)]); return; }
    if (value.t === "choice" && Array.isArray(value.answer)) out.push(value.answer as number[]);
    for (const [key, item] of Object.entries(value)) if (!SKIP.has(key)) visit(item);
  };
  visit(content);
  return out;
}

/** Strukturschlüssel einer Aufgabe (unabhängig von den Zahlen). */
export function formKey(task: Task): string {
  const variant = keyVariant(task);
  const steps = variant.steps.map((step) => {
    let showIf = "";
    if (step.showIf) {
      // bedingter Schritt: ob er erscheint, hängt von der richtigen Antwort davor ab (z. B. „Fehler in Zeile 2“ oder „kein Fehler“)
      const given = choiceAnswers(variant.steps[step.showIf.step]?.content ?? [])[step.showIf.gap ?? 0] ?? [];
      const shown = given.length > 0 && given.some((index) => step.showIf!.equals.includes(index));
      showIf = `?${step.showIf.step}.${step.showIf.gap ?? 0}${shown ? "+" : "-"}`;
    }
    return `${mask(step.keyInstruction ?? step.instruction)}${showIf}|${contentMarks(step.content)}`;
  });
  return `${variant.steps.length}#${contentMarks(variant.intro)}#${steps.join("##")}`;
}

// ---------------------------------------------------------------------------
// Neue Aufgabe gleicher Form

function search(blockId: string, level: Level, reference: Task, seed: number, tries: number): { same: Task | null; other: Task | null } {
  const def = getBlockDef(blockId);
  if (!def) return { same: null, other: null };
  const rng = createRng(seed);
  const want = formKey(reference);
  const avoid = new Set([reference.key]);
  let same: Task | null = null;
  for (let i = 0; i < tries; i++) {
    let task: Task;
    try { task = generateTask(def, level, rng, avoid); } catch { continue; }
    if (formKey(task) !== want) continue;
    if (task.key !== reference.key) return { same, other: task };
    same ??= task;
  }
  return { same, other: null };
}

/**
 * Neue Aufgabe desselben Blocks und derselben Stufe mit derselben Form wie `reference`, aber anderen Werten.
 * Zieht mit `seed` bis zu `tries` Mal; null, wenn keine passende Aufgabe gefunden wurde (dann stellt der Aufrufer die Vorlage).
 * Vermeidet eine Aufgabe mit genau den Werten der Vorlage (task.key), solange möglich.
 */
export function generateLike(blockId: string, level: Level, reference: Task, seed: number, tries = 200): Task | null {
  const found = search(blockId, level, reference, seed, tries);
  return found.other ?? found.same;
}

/** Lässt sich die Aufgabe variieren? (für den Hinweis „Diese Aufgabe bekommen alle gleich“ im Editor bzw. Test-Dialog) */
export function canVary(blockId: string, level: Level, reference: Task): boolean {
  return search(blockId, level, reference, 20260101, 50).other !== null;
}
