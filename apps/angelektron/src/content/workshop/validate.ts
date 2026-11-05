// Prüflauf einer Werkstatt-Vorlage: dieselben Prüfungen wie der Selbsttest der eingebauten Übungen (taskcheck.ts im strengen
// Modus, lint.selftest.ts) für viele Zufallswerte je Stufe, dazu Aufbau (bekannte Felder, schema.ts), verratene Lösungen,
// Fehlerhinweise auf die richtige Antwort und Vielfalt. Läuft auf dem Server (Knopf „Testen“, Einreichen, Freigeben, MCP,
// KI-Chat) – mit Rechen-Budget je Aufgabe (template.ts) und Zeitgrenze für den ganzen Lauf.

import { OBJECT_NAMES } from "@schule/luecken/src/content/objects";
import { SCENE_IDS } from "../physik/scenes";
import { renderMath } from "@schule/luecken/src/content/math";
import { createTaskChecker } from "../taskcheck";
import { lintTask } from "@schule/luecken/src/content/lint.selftest";
import { generateTask } from "../blocks/registry";
import { checkGap, collectGaps, formatInput, parseNumber, sortMatches, type AnyGap } from "../check";
import { createRng } from "../rng";
import type { Level, SketchContent, Task } from "../types";
import { sketchProblems } from "@schule/luecken/src/content/sketch";
import { FIELD_SHAPES, GAP_KEYS, MISTAKE_KEYS_BY_KIND, NAMED_KEYS, NODE_KEYS, REQUIRED_KEYS } from "./schema";
import { taskLimitProblems } from "./limits";
import { FICTIONAL_NAMES } from "@schule/kern/src/content/names";
import { textNum as textNumber, TIMED_OUT, RESERVED_NAMES, evaluate } from "@schule/luecken/src/content/workshop/expr";
import { formulaProblem, topLevelArgs, convertFormula, typstWords, NOT_IN_REAL_TYPST } from "@schule/luecken/src/content/workshop/notation";
import { choiceProblem, closestKey, describePath, instantiate, lastDrawEnv, lastStepOrigins, normalizeTemplate, setDrawTrace, setIfTrace, setProblemSink, shapeErrors, templateBlockDef, templateLevels, type DrawTrace, type IfTrace, type StepProblem, type WorkshopTemplate } from "@schule/luecken/src/content/workshop/template";

export interface TemplateIssue {
  level: "error" | "warning";
  /** Stufe und Zufallsstart, z. B. „Stufe 2, Beispiel 7“ (leer = ganze Vorlage) */
  where: string;
  message: string;
}

export interface TemplateReport {
  ok: boolean;
  issues: TemplateIssue[];
  /** je Stufe: Anzahl verschiedener Aufgaben unter `tried` Versuchen (distinct === tried: mindestens so viele) */
  variety: { level: Level; distinct: number; tried: number }[];
  /** je Stufe ein Beispiel (für Vorschau und KI-Chat) */
  samples: { level: Level; task: Task }[];
}

const MAX_ERRORS = 200;
const seedOf = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; };
const MAX_WARNINGS = 60;
/** unter so vielen verschiedenen Aufgaben je Stufe ist die Vorlage nicht freigabefähig (Fehler), darunter bis 20 nur Hinweis */
export const MIN_VARIETY = 5;
/**
 * Notbremse für den ganzen Prüflauf (Wandzeit). Maßgeblich für „zu aufwendig“ ist die Rechenschritt-Zahl je Aufgabe
 * (expr.ts) – die Meldung hängt so nicht von der Rechnerlast ab. Der Kindprozess des Servers (workshop-test-runner.ts,
 * TEST_TIMEOUT_MS) muss länger warten als diese Grenze.
 */
export const TEST_DEADLINE_MS = 25_000;

/**
 * Auszug für Meldungen: schneidet nie mitten in einer Klammer, einem Text in Anführungszeichen oder einem Wort ab
 * (nur nach einem Leerzeichen oder einer geschlossenen Klammer).
 */
export function excerpt(text: string, max = 50): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const cutAt = (from: number, to: number): number => {
    let depth = 0, quoted = false, best = -1;
    for (let i = 0; i < Math.min(t.length, to); i++) {
      const ch = t[i];
      if (ch === "\"") quoted = !quoted;
      else if (!quoted) { if ("([{".includes(ch)) depth++; else if (")]}".includes(ch)) depth = Math.max(0, depth - 1); }
      if (quoted || depth !== 0) continue;
      const end = ch === " " ? i : ")]}\"".includes(ch) ? i + 1 : -1;
      if (end > 0 && end >= from) { if (end <= max) best = end; else if (best < 0) return end; }
    }
    return best;
  };
  let cut = cutAt(Math.floor(max / 3), max * 2);
  if (cut < 0 || cut >= t.length) cut = cut >= t.length ? t.length : max;
  return cut >= t.length ? t : `${t.slice(0, cut).trimEnd()} …`;
}

/** Schreibweise, in der die Autor:in ihre Formeln sieht (Typst-Vorlage: Meldungen zeigen ihren Originaltext, nicht die Rückwandlung aus TeX) */
let displayNotation: "tex" | "typst" = "tex";
/** Typst-Vorlage: Formeln des Originals (mit Platzhaltern), in TeX umgewandelt als Muster – findet zu einer eingesetzten TeX-Formel den Originaltext */
let typstOriginals: { re: RegExp; source: string }[] = [];
const squash = (text: string) => text.replace(/[\s\u00a0]+/g, "");
function indexTypstOriginals(raw: unknown) {
  typstOriginals = [];
  const seen = new Set<string>();
  try {
    eachFormula(raw, (f) => {
      if (seen.has(f) || seen.size >= 400) return;
      seen.add(f);
      let tex: string;
      try { tex = convertFormula(f, "tex"); } catch { return; }
      const parts = squash(tex).split(/\{\{[^{}]*\}\}/);
      typstOriginals.push({ re: new RegExp(`^${parts.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s\\S]*?")}$`), source: f.trim() });
    });
  } catch { typstOriginals = []; }
}
function shownFormula(formula: string): string {
  if (displayNotation !== "typst") return formula;
  const flat = squash(formula);
  const original = typstOriginals.find((o) => o.re.test(flat));
  if (original) return original.source;
  try { return convertFormula(formula, "typst").replace(/\bdot\.op\b/g, "dot"); } catch { return formula; }
}
/** Text (mit $…$) bzw. ganze Formel für die Anzeige in der Schreibweise der Vorlage */
function shownText(value: string, formula: boolean): string {
  if (displayNotation !== "typst") return value;
  return formula ? shownFormula(value) : value.replace(/\$([^$\n]+)\$/g, (_m, f: string) => `$${shownFormula(f)}$`);
}

const IMAGE_SRC = /^\/api\/workshop\/images\/[A-Za-z0-9_-]+$/;
const MISTAKE_KEYS = new Set([...NAMED_KEYS.Mistake, ...NAMED_KEYS.MistakeDetail, "option", "term", "equation", "interval", "order", "left", "right", "remark", "message"]);

/** Ähnlichster bekannter Feldname (Tippfehler „untt“ → „unit“) */
const closest = closestKey;

const GAP_NAMES: Record<string, string> = { number: "Zahlenfeld", select: "Auswahl", term: "Termfeld", equation: "Gleichungsfeld", interval: "Intervallfeld" };

/** Vorgabetexte neuer Schritte im Editor (src/ui/workshop/visual) */
const DEFAULT_TEXTS = new Set(["Überlege, womit du anfängst.", "So kommst du auf die Lösung.", "Rechne aus.", "Neuer Schritt"]);
// „kind“: ältere eingebaute Übungen kennzeichnen Fehlerarten so (wird von der App ignoriert)
const DETAIL_KEYS = [...NAMED_KEYS.MistakeDetail, "message", "kind"];
// feste Wertelisten (Aufzählungen aus types.ts), die der Prüflauf kennt
const ENUMS: Record<string, Record<string, readonly string[]>> = {
  "t:eqchain": { input: ["choose", "op", "line"] },
  "gap:term": { form: ["expanded", "combined", "factored", "binomial", "binomial-square", "vertex", "linear-factors", "no-division"] },
  "gap:equation": { form: ["solved", "model", "normal"] },
  "gap:interval": { form: ["interval", "without"] },
};

/**
 * Vorzeichen-Fallen nach dem Einsetzen von Zufallszahlen: „+ −2“ / „3 − −2“ (Doppelvorzeichen) und „−3^2“ (negative Basis ohne
 * Klammer, das gelesen wird als −(3²)). Gilt für Formeln und Texte, ASCII-Minus und echtes Minus.
 */
const DOUBLE_SIGN = /(?:[+−-]|·|×|÷|\*|±|\\cdot|\\times|\\div|\\pm|\bdot|(?<=[\d)}\]]\s+):)\s*[−-]\s*\d/;
const NEGATIVE_BASE = /(?<![\p{L}\p{N})}\]\.,]\s*)[−-]\s*\d[\d{},.\\ ]*?\s*\^(?!\s*\{?\s*\\(?:circ|prime))/u;
export function signIssues(value: string, where: string, warn: (where: string, message: string) => void, formula = false) {
  if (DOUBLE_SIGN.test(value)) warn(where, `Doppeltes Vorzeichen in „${excerpt(shownText(value, formula), 60)}“ – für Zufallszahlen mit Vorzeichen signed(…) oder poly(…) verwenden, bzw. die negative Zahl in Klammern setzen`);
  if (NEGATIVE_BASE.test(value)) warn(where, `Negative Zahl direkt vor einer Hochzahl in „${excerpt(shownText(value, formula), 60)}“ – das wird als −(Zahl²) gelesen. Klammer setzen: ({{a}})^2 bzw. \\left({{a}}\\right)^2`);
}

/** Preise: Geldbeträge mit 0 oder 2 Nachkommastellen („2,50 €“, nicht „2,5 €“) */
export function priceIssues(value: string, where: string, warn: (where: string, message: string) => void) {
  const text = value.replace(/\{,\}/g, ",").replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, "$1").replace(/\\euro\b/g, "€").replace(/\\[,;: ]|~/g, " ");
  const N = "(?<![\\d,])\\d+(?:[ \u202f\u00a0]\\d{3})*(?:,\\d+)?";
  // nur Euro-Beträge: Cent darf eine Nachkommastelle haben (28,5 ct, 1,2 Cent); „2,5 €/kg“ ist ein Preis je Einheit (kein Betrag)
  // „2,5 €-Münzen“, „2,5 Euro-Stück“ sind Zusammensetzungen, keine Beträge
  const found = [...text.matchAll(new RegExp(`(${N})\\s*(€|Euro\\b|EUR\\b)(?!\\s*/|-\\p{L})`, "gu")), ...text.matchAll(new RegExp(`(€)\\s*(${N})(?!\\s*/)`, "gu"))];
  for (const m of found) {
    const number = m[1] === "€" ? m[2] : m[1];
    const decimals = number.split(",")[1]?.length ?? 0;
    if (decimals !== 0 && decimals !== 2) { warn(where, `Geldbetrag „${m[0].trim().slice(0, 30)}“ hat ${decimals} Nachkommastelle${decimals === 1 ? "" : "n"} – Preise mit 2 Stellen schreiben (0,50 €). Kommt der Betrag aus einem Platzhalter, in der Vorlage {{fix(p, 2)}} statt {{p}} verwenden`); return; }
  }
}

/** Formeln in einem Text: Felder tex/math sind ganz Formel, sonst die Teile zwischen $…$ */
const formulasOf = (value: string, key: string) => (key === "tex" || key === "math" ? [value] : [...value.matchAll(/\$([^$\n]+)\$/g)].map((m) => m[1]));

/**
 * Alle Prüfungen an einem sichtbaren Text (Vorzeichen, Preise, Wörter in Formeln) an EINER Stelle: für Arbeitsauftrag, Tipp,
 * Kurze Lösung, Lösungsweg, Fehlerhinweise, Gesamtlösung und alle Texte in den Darstellungen. `key` "tex"/"math" = ganzer Text
 * ist eine Formel, sonst zählen die Teile zwischen $…$. Maschinenfelder (fn, answer, Ausdrücke) kommen nie hierher.
 */
function textChecks(value: string, key: string, where: string, fail: (where: string, message: string) => void, warn: (where: string, message: string) => void) {
  signIssues(value, where, warn, key === "tex" || key === "math");
  priceIssues(value, where, warn);
  formulaTextIssues(value, key, fail, warn, where);
}
/** Felder mit Rechen- oder Programmtext (Funktionsterme, Antworten, Startgleichungen …): kein Fließtext, daher ohne Text-Prüfungen */
const MACHINE_KEYS = new Set(["fn", "g", "answer", "accept", "start", "term", "equation", "interval", "expr", "form", "src", "color", "kind", "order", "coef", "domain"]);
/** Zusätzliche Prüfungen an TeX-Formeln: eigene Befehle, leeres cases, Wörter ohne \text */
function formulaTextIssues(value: string, key: string, fail: (where: string, message: string) => void, warn: (where: string, message: string) => void, where: string) {
  for (const f of formulasOf(value, key)) {
    if (!f.trim() && key !== "tex" && key !== "math") { warn(where, "Zwischen zwei $ steht keine Formel ($ $) – Formel eintragen oder die Dollarzeichen entfernen"); continue; }
    if (/\\(?:newcommand|renewcommand|providecommand|def|gdef|edef|xdef|let|DeclareMathOperator|newenvironment)\b/.test(f)) { fail(where, `Eigene Befehle (\\newcommand, \\def, \\let) gibt es nicht – schreibe die Formel aus: „${excerpt(f)}“`); continue; }
    if (/\\begin\{cases\}\s*(?:\\end\{cases\})/.test(f)) warn(where, "Eine Fallunterscheidung (cases) ist leer – Zeilen eintragen oder entfernen");
    // Befehlsnamen (\textcolor, \textsf …) sind nie Wörter; bei Befehlen mit Text-Angabe zählt auch die erste Klammer nicht dazu
    const plain = f
      // Typst-Aufrufe (frac(1, 2)) meldet schon der Fehler „Typst-Schreibweise“ – nicht zusätzlich als Wort
      .replace(TYPST_ANY_CALL, "(")
      .replace(/\\(?:text[A-Za-z]*|math[a-z]+|operatorname|mbox|class|data|color|mk|cmd|err|lbl|begin|end|href|url)(?![A-Za-z])\s*(?:\{[^{}]*\})?/g, " ")
      .replace(/\\[A-Za-z]+/g, " ").replace(/\\./g, " ");
    const word = /(?<![A-Za-z])(?=[A-Za-z]*[a-z])[A-Za-z]{4,}(?![A-Za-z])/.exec(plain);
    if (word) warn(where, `Wörter in Formeln gehören in ${displayNotation === "typst" ? "Anführungszeichen" : "\\text{…}"}: „${word[0]}“ wird sonst als Produkt einzelner Buchstaben gesetzt (in „${excerpt(shownFormula(f))}“)`);
    // Hochzahl/Index mit mehreren Zeichen ohne Klammer: x^13 wird x¹3, x^-3 setzt nur das Minus hoch
    // Text/Name in \text{…} hinter ^ oder _ ist selbst die Hochzahl (A^\text{T}): als ein Zeichen X gleicher Länge stehen lassen
    const bare = f.replace(/\\(?:text|textrm|textbf|textit|mathrm|operatorname|mbox)\s*\{[^{}]*\}/g, (m, at: number) => (/[\^_]\s*$/.test(f.slice(0, at)) ? "X".repeat(m.length) : " ".repeat(m.length)));
    const script = /[\^_]\s*(?:[−\-+]\s*[\d\p{L}]|\d(?:\d|\{,\}))/u.exec(bare);
    if (script && displayNotation !== "typst") {
      const at = script.index, shownPart = f.slice(Math.max(0, at - 2), at + script[0].length + 3).trim();
      const core = /^([\^_])\s*([−\-+]?\s*\d+(?:\{,\}\d+)?|[−\-+]\s*\p{L}\d*)/u.exec(bare.slice(at));
      warn(where, `Hochzahl braucht Klammern: in „${excerpt(shownPart, 30)}“ gehört nur das erste Zeichen zur Hochzahl bzw. zum Index${core ? ` – schreibe ${core[1]}{${core[2].replace(/\s+/g, "")}}` : ""}. Bei Platzhaltern in der Vorlage ^{{{n}}} (drei Klammern) statt ^{{n}}.`);
    }
  }
}

/** Felder, die zum Zahlenfeld gehören und gern an der falschen Stelle stehen (typischer Fehler, andere Feldart): ein gezielter Rat statt „meintest du …?“ */
const NUMBER_ONLY_NOTES: Record<string, string> = { signed: "Haken „Minus erlaubt“", unit: "Einheit", money: "Haken „Geldbetrag“", tolerance: "erlaubte Abweichung", decimals: "Nachkommastellen" };
function misplacedAdvice(key: string, what: string): string | null {
  if (!Object.hasOwn(NUMBER_ONLY_NOTES, key) || what === GAP_NAMES.number || !(GAP_KEYS.number ?? []).includes(key)) return null;
  const target = what.startsWith("Typischer Fehler") ? "in den typischen Fehler" : `an ${what}`;
  return ` – „${key}“ (${NUMBER_ONLY_NOTES[key]}) gehört an das Zahlenfeld selbst, nicht ${target}`;
}

/** Pflichtfelder mit dem Begriff, den der Editor zeigt: „Die Richtung (direction) fehlt“ statt „Pflichtfeld „direction“ fehlt“ */
const FIELD_TERMS: Record<string, string> = {
  answer: "Die richtige Antwort", at: "Die Lage", from: "Der Ausgangspunkt", center: "Der Mittelpunkt", r: "Der Radius", kind: "Die Art der Kurve", label: "Die Beschriftung",
  tolerance: "Die erlaubte Abweichung", options: "Die Optionen*", cells: "Die Zellen*", fn: "Die Funktion", max: "Der Größtwert", min: "Der Kleinstwert", start: "Die Startgleichung",
  step: "Die Schrittweite", left: "Die linken Einträge*", right: "Die rechten Einträge*", axisStep: "Die Achsen-Einteilung", labels: "Die Beschriftungen*", orientation: "Die Ausrichtung",
  values: "Die Werte*", axis: "Die Achse", h: "Die Stunden*", m: "Die Minuten*", rows: "Die Zeilen*", rules: "Die Regeln*", xMax: "Der größte x-Wert", yMax: "Der größte y-Wert", input: "Die Eingabeart",
  height: "Die Höhe", width: "Die Breite", items: "Die Karten*", colHeads: "Die Spaltenköpfe*", rowHeads: "Die Zeilenköpfe*", cols: "Die Spalten*", edges: "Die Klassengrenzen*", yStep: "Die Schrittweite der y-Achse",
  alt: "Die Bildbeschreibung", src: "Das Bild", lengthCm: "Die Länge in cm", scaleLabel: "Die Beschriftung des Maßstabs", to: "Das Ziel", tex: "Die Formel", line: "Der Zahlenstrahl",
  back: "Die Rückseite", fields: "Die Felder*", ops: "Die Rechenschritte*", v: "Der Startwert", columns: "Die Spalten*", direction: "Die Richtung", parts: "Der Text (Textteile)", children: "Die Äste*", sectors: "Die Sektoren*",
};
function missingField(what: string, field: string): string {
  const term = FIELD_TERMS[field];
  if (!term) return `${what}: das Feld „${field}“ fehlt`;
  return `${what}: ${term.replace(/\*$/, "")} (${field}) ${term.endsWith("*") ? "fehlen" : "fehlt"}`;
}

/** Zahl aus einer Karte (Sortieren): ganze/Dezimalzahl, Bruch a/b bzw. \\frac, Prozent, mit echtem oder ASCII-Minus; sonst null */
const UNICODE_FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅕": 0.2, "⅖": 0.4, "⅗": 0.6, "⅘": 0.8, "⅙": 1 / 6, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
function cardNumber(raw: string): { value: number; percent: boolean } | null {
  const t = raw.replace(/\$/g, "").replace(/\{,\}/g, ",").replace(/\\[,;!:]|\\ |~/g, "").replace(/[\s\u00a0\u202f\u2009]/g, "").replace(/[−–]/g, "-");
  const percent = /%$/.test(t) || /\\%$/.test(t);
  const body = t.replace(/\\?%$/, "");
  const num = (text: string) => parseNumber(text);
  let value: number | null = null;
  const frac = /^(-?)\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}$/.exec(body) ?? /^(-?)([\d,.]+)\/([\d,.]+)$/.exec(body);
  if (frac) { const a = num(frac[2]), b = num(frac[3]); value = a !== null && b !== null && b !== 0 ? (frac[1] ? -1 : 1) * (a / b) : null; }
  else if (UNICODE_FRACTIONS[body.replace(/^-/, "")] !== undefined) value = (body.startsWith("-") ? -1 : 1) * UNICODE_FRACTIONS[body.replace(/^-/, "")];
  else value = num(body);
  return value === null ? null : { value, percent };
}

/**
 * Richtungsangabe beim Sortieren: "asc"/"desc" nur bei REINEN Richtungsangaben („aufsteigend“, „vom kleinsten zum größten“,
 * „größte zuerst“ …); alles mit weiteren Wörtern („nach dem Betrag“, „nach der Quersumme“) ist nicht eindeutig → null.
 */
const DIRECTION_FILLER = /^(?:von|vom|dem|der|den|die|das|zum|zur|zu|bis|nach|in|mit|an|am|und|zuerst|zuletzt|beginnend|beginne|ordne|sortiere|reihenfolge|werte?|zahlen?|brüche?|bruch|ersten?|letzten?|ordnung|geordnet|beginnen)$/;
function directionOf(direction: string, explicitOnly = false): "asc" | "desc" | null {
  const all = direction.toLowerCase().replace(/[.,;:!?()„“"'–-]/g, " ").split(/\s+/).filter(Boolean);
  // „der Größe nach“, „nach Größe“, „größenmäßig“: „Größe“ ist hier Füllwort (kein „größte zuerst“); ohne weitere Angabe gilt aufsteigend
  const SIZE = /^größe(?:n|nmäßig|nordnung)?$|^größenmäßig$/;
  const words = all.filter((w) => !SIZE.test(w));
  const sizeOnly = words.length < all.length;
  const small = /^(?:klein|niedrig)/, big = /^(?:groß|größ|hoch|höchst)/, up = /^(?:aufsteig|wachsend|steigend)/, down = /^(?:absteig|fallend)/;
  if (!all.length || !words.every((w) => DIRECTION_FILLER.test(w) || small.test(w) || big.test(w) || up.test(w) || down.test(w))) return null;
  const hasUp = words.some((w) => up.test(w) && !down.test(w)), hasDown = words.some((w) => down.test(w));
  let dir: "asc" | "desc" | null = null;
  if (hasUp !== hasDown) dir = hasUp ? "asc" : "desc";
  else if (!hasUp) {
    const a = words.findIndex((w) => small.test(w)), b = words.findIndex((w) => big.test(w));
    if (a >= 0 && (b < 0 || a < b)) dir = "asc"; else if (b >= 0) dir = "desc";
  }
  if (!dir && sizeOnly) { if (explicitOnly) return null; dir = "asc"; } // „der Größe nach“ allein heißt nicht eindeutig aufsteigend
  if (dir && words.includes("zuletzt")) dir = dir === "asc" ? "desc" : "asc";
  return dir;
}

/** Dieselbe Einheit (cm = cm, m² = m^2, € = Euro)? */
function sameUnit(a: string, b: string): boolean {
  const norm = (u: string) => u.replace(/[\s\u00a0\u202f.]/g, "").replace(/\^?\{?2\}?$|²$/, "²").replace(/\^?\{?3\}?$|³$/, "³").replace(/^(euro|eur)$/i, "€").toLowerCase();
  return !!a.trim() && !!b.trim() && norm(a) === norm(b);
}

/** Karten (Auswahl, Zuordnen, Sortieren): Text, nicht leer, nicht doppelt (auch nicht nur durch Leerzeichen verschieden) */
/** Name der richtigen Antwort je Darstellung (für Meldungen) */
const ansName = (what: string) => (what === "Sortieren" ? "Die Reihenfolge" : what === "Zuordnen" ? "Die Zuordnung" : "Die richtige Antwort");

function cardProblems(list: unknown[], noun: (i: number) => string): string | null {
  for (const [i, c] of list.entries()) {
    if (typeof c !== "string") return `${noun(i)} muss Text sein – Karten sind Text; Zahlen als Text: {{fmt(x)}} oder $each mit "{{x}}"`;
    if (!c.trim()) return `${noun(i)} ist leer – jede Karte braucht einen Text`;
  }
  const norm = (list as string[]).map((c) => c.replace(/\s+/g, " ").trim());
  const twice = norm.findIndex((c, i) => norm.indexOf(c) !== i);
  return twice >= 0 ? `zwei Karten sind gleich („${norm[twice].slice(0, 30)}“) – dann lässt sich nicht unterscheiden, welche gemeint ist` : null;
}

const SHAPE_NAMES = { array: "eine Liste", string: "ein Text", number: "eine Zahl", boolean: "wahr/falsch", object: "ein Objekt" } as const;
/** Meldung, wenn ein Feld nicht die erwartete Grundform hat (null = passt oder fehlt); dieselbe Meldung statisch und am erzeugten Knoten */
function shapeProblem(shape: "array" | "string" | "number" | "boolean" | "object", field: string, v: unknown, what: string): string | null {
  if (v === undefined) return null;
  const actual = Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
  if (actual === "string" && shape === "number" && /^\s*[−-]?\d+(?:[.,]\d+)?\s*$/.test(v as string)) return `${what}: „${field}“ steht als Text („${String(v).trim()}“) – schreibe die Zahl ohne Anführungszeichen (${String(v).trim()}) oder als Platzhalter {{…}}`;
  if (actual !== shape) return `${what}: „${field}“ muss ${SHAPE_NAMES[shape]} sein, nicht ${actual === "array" ? "eine Liste" : actual === "string" ? `„${String(v).slice(0, 30)}“` : JSON.stringify(v)?.slice(0, 30)}`;
  return null;
}

/** Zahl aus einer Zelle/Beschriftung (Inline-Liste): Text wie „12“, „0,3“, „1/3“ oder ein Bruch-Teil; mit Lücke, Prozent oder sonstigem Text null */
function inlineNumber(cell: unknown): number | null {
  if (!Array.isArray(cell) || !cell.length) return null;
  if (cell.length === 1 && cell[0] && typeof cell[0] === "object" && "frac" in cell[0]) {
    const f = (cell[0] as { frac: { whole?: unknown; num?: unknown; den?: unknown } }).frac;
    if (f && typeof f.num === "number" && typeof f.den === "number" && f.den !== 0 && (f.whole === undefined || typeof f.whole === "number")) return (f.whole ?? 0) + f.num / f.den;
    return null;
  }
  if (!cell.every((x) => typeof x === "string")) return null;
  const text = (cell as string[]).join("");
  if (/%/.test(text)) return null;
  return cardNumber(text)?.value ?? null;
}
const isBlankInline = (cell: unknown) => Array.isArray(cell) && cell.every((x) => typeof x === "string" && !x.replace(/[\s\u00a0$]/g, ""));

/**
 * Aufbau einer erzeugten Aufgabe: Pflichtfelder, bekannte Knoten- und Feldnamen, Textteile, Bilder, Lücken nur in Schritten.
 * Liefert true, wenn der Aufbau so kaputt ist, dass die weiteren Prüfungen nur Folgefehler melden würden.
 */
export function structureIssues(task: Task, fail: (where: string, message: string) => void, warn: (where: string, message: string) => void = () => undefined, info?: { steps: Set<number>; other: boolean }): boolean {
  let broken = false;
  let stepNow = -1;
  const hard = (where: string, message: string) => { broken = true; if (info) { if (stepNow >= 0) info.steps.add(stepNow); else info.other = true; } fail(where, message); };
  const unknownKeys = (obj: Record<string, unknown>, known: readonly string[], what: string, where: string) => {
    for (const key of Object.keys(obj)) {
      if (known.includes(key)) continue;
      const hint = closest(key, known);
      fail(where, `${what}: unbekanntes Feld „${key}“${misplacedAdvice(key, what) ?? (hint ? ` – meintest du „${hint}“?` : "")}`);
    }
  };
  const checkShapes = (obj: Record<string, unknown>, kind: string, what: string) => {
    for (const [field, shape] of Object.entries(FIELD_SHAPES[kind] ?? {})) {
      const problem = shapeProblem(shape, field, obj[field], what);
      if (problem) hard(whereNow, problem);
    }
  };
  const checkEnums = (obj: Record<string, unknown>, kind: string, what: string) => {
    for (const [field, allowed] of Object.entries(ENUMS[kind] ?? {})) if (obj[field] !== undefined && !allowed.includes(obj[field] as string)) hard(whereNow, `${what}: ${field} muss ${allowed.map((a) => `„${a}“`).join(", ")} sein, nicht „${String(obj[field])}“`);
  };
  let whereNow = "";
  let instructionNow = "";
  /** noGaps: Bereich ohne Felder (Situation, Tipp-Bild, Lösungsweg-Bild) – Name für die Meldung */
  const visit = (value: unknown, where: string, noGaps: string | null, parentKey: string) => {
    whereNow = where;
    if (Array.isArray(value)) {
      value.forEach((item, i) => {
        // Textteile (parts, Tabellenzellen): Text, {bold}, Lücke, {frac}, {pow}
        if ((parentKey === "parts" || parentKey === "cell") && item && typeof item === "object" && !Array.isArray(item)) {
          const o = item as Record<string, unknown>;
          if (!("gap" in o) && !("bold" in o) && !("frac" in o) && !("pow" in o)) hard(where, `Textteil ${i + 1} ist weder Text noch Feld (Text in Anführungszeichen schreiben, ein Feld als Objekt mit "gap")`);
        }
        if ((parentKey === "content" || parentKey === "intro") && (item === null || typeof item !== "object" || Array.isArray(item))) hard(where, `${parentKey === "content" ? "Der Inhalt des Schritts (content)" : "Die Situation (intro)"}: Eintrag ${i + 1} ist ${typeof item === "string" ? `der Text „${item.slice(0, 30)}“` : "keine Darstellung"} – Einträge sind Darstellungen, z. B. {"t": "text", "parts": ["…"]}`);
        if (parentKey === "row" && !Array.isArray(item)) hard(where, `Tabelle: Zelle ${i + 1} muss eine Liste sein, z. B. ["Text"] oder [{"gap": …}]`);
        if ((parentKey === "cell" || parentKey === "parts") && Array.isArray(item)) hard(where, `Textteil ${i + 1} ist eine Liste in der Liste – eine Klammerebene zu viel`);
        // Feld mit Einheit, direkt dahinter dieselbe Einheit als Text: doppelt
        if (parentKey === "parts" && item && typeof item === "object" && !Array.isArray(item) && typeof (item as { unit?: unknown }).unit === "string" && typeof value[i + 1] === "string") {
          const unit = (item as { unit: string }).unit, next = value[i + 1] as string;
          const lead = /^\s*(?:\$\s*\\?[,;: ]?\s*\\(?:text|mathrm)\{\s*([^{}]+?)\s*\}\s*\$|([^\s$.,;:!?()]+))/.exec(next);
          if (lead && sameUnit(unit, lead[1] ?? lead[2])) warn(where, `Einheit doppelt: das Feld hat die Einheit „${unit}“ und im Text steht direkt dahinter noch „${(lead[1] ?? lead[2])}“ – nur eines von beiden`);
        }
        visit(item, where, noGaps, parentKey === "rows" ? "row" : parentKey === "row" || parentKey === "head" ? "cell" : parentKey);
      });
      return;
    }
    if (typeof value === "string") {
      // \class nur mit App-Klassen (mm-…), \data nur für Felder/Markierungen – wie beim Setzen der Formeln (math.ts trust)
      if (/\\class\{(?!mm-[a-z0-9-]+\})/.test(value) || /\\data\{(?!(slot|mk)=)/.test(value)) fail(where, "\\class und \\data sind in Werkstatt-Formeln nur für die App-eigenen Markierungen erlaubt");
      if (!MACHINE_KEYS.has(parentKey)) textChecks(value, parentKey, where, fail, warn);
      return;
    }
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    if (typeof obj.t === "string") {
      const known = NODE_KEYS[obj.t];
      if (!known) { hard(where, `Unbekannte Darstellung „${obj.t}“${closest(obj.t, Object.keys(NODE_KEYS)) ? ` – meintest du „${closest(obj.t, Object.keys(NODE_KEYS))}“?` : ""}`); return; }
      unknownKeys(obj, [...known, "keyAs"], `Darstellung „${obj.t}“`, where);
      for (const field of REQUIRED_KEYS[`t:${obj.t}`] ?? []) if (obj[field] === undefined) hard(where, missingField(`Darstellung „${obj.t}“`, field));
      checkEnums(obj, `t:${obj.t}`, `Darstellung „${obj.t}“`);
      checkShapes(obj, `t:${obj.t}`, `Darstellung „${obj.t}“`);
      if (obj.t === "choice" && Array.isArray(obj.options) && obj.options.length < 2) hard(where, "Ankreuzen braucht mindestens zwei Optionen");
      if (obj.t === "match" && (!Array.isArray(obj.left) || !obj.left.length || !Array.isArray(obj.right) || !obj.right.length)) hard(where, "Zuordnen braucht links und rechts mindestens einen Eintrag");
      if (obj.t === "image" && (typeof obj.src !== "string" || !IMAGE_SRC.test(obj.src))) fail(where, "Bild: src muss ein Werkstatt-Bild sein (/api/workshop/images/…) – Bild über „Bild wählen“ einfügen");
      // fehlendes alt meldet schon das Pflichtfeld; hier nur zu kurze oder unpassende Beschreibungen
      if (obj.t === "image" && obj.alt !== undefined && (typeof obj.alt !== "string" || obj.alt.trim().length < 3)) fail(where, "Bild: Bildbeschreibung (alt) fehlt oder ist zu kurz");
      if (obj.t === "image" && obj.align !== undefined && !["left", "center", "right"].includes(obj.align as string)) fail(where, "Bild: align muss \"left\", \"center\" oder \"right\" sein");
      if (obj.t === "image" && obj.frame !== undefined && typeof obj.frame !== "boolean") fail(where, "Bild: frame muss true oder false sein");
      // Antworten: ganze Zahlen im gültigen Bereich, ohne Doppelungen – sonst ist die Aufgabe für Kinder unlösbar
      const indexes = (value: unknown, length: number, what: string, unique: boolean) => {
        const list = Array.isArray(value) ? value : null;
        if (!list) { hard(where, `${what}: ${ansName(what)} muss eine Liste von Nummern sein (ab 0), z. B. [0, 2] (answer)`); return; }
        if (list.some((n) => typeof n !== "number" || !Number.isInteger(n) || n < 0 || n >= length)) hard(where, `${what}: ${ansName(what)} nennt eine Nummer, die es nicht gibt (erlaubt 0 bis ${length - 1}): ${JSON.stringify(list)} (answer)`);
        else if (unique && new Set(list).size !== list.length) hard(where, `${what}: ${ansName(what)} nennt eine Nummer doppelt: ${JSON.stringify(list)} (answer)`);
      };
      if (obj.t === "choice" && Array.isArray(obj.options)) {
        if (Array.isArray(obj.answer) && obj.answer.length === 0) hard(where, "Ankreuzen: Markiere mindestens eine Option als richtig (die Liste der richtigen Antworten ist leer)");
        else indexes(obj.answer, obj.options.length, "Ankreuzen", true);
      }
      if (obj.t === "match" && Array.isArray(obj.right)) { indexes(obj.answer, obj.right.length, "Zuordnen", false); if (Array.isArray(obj.answer) && Array.isArray(obj.left) && obj.answer.length !== obj.left.length) hard(where, `Zuordnen: Die Zuordnung braucht für jedes der ${obj.left.length} linken Elemente eine Nummer (answer)`); }
      if (obj.t === "sort" && Array.isArray(obj.items)) indexes(obj.answer, obj.items.length, "Sortieren", true);
      if (obj.t === "choice" && Array.isArray(obj.options)) {
        const bad = cardProblems(obj.options, (i) => `Option ${i + 1}`);
        if (bad) hard(where, `Ankreuzen: ${bad}`);
      }
      if (obj.t === "match") {
        for (const [side, name] of [["left", "linke Karte"], ["right", "rechte Karte"]] as const) {
          const list = obj[side];
          const bad = Array.isArray(list) ? cardProblems(list, (i) => `${name[0].toUpperCase()}${name.slice(1)} ${i + 1}`) : null;
          if (bad) hard(where, `Zuordnen: ${bad.replace("zwei Karten", `zwei ${name.replace("Karte", "Karten")}`)}`);
        }
      }
      if (obj.t === "sort" && Array.isArray(obj.items)) {
        const bad = cardProblems(obj.items, (i) => `Karte ${i + 1}`);
        if (bad) hard(where, `Sortieren: ${bad}`);
      }
      if (obj.t === "sort" && Array.isArray(obj.items) && Array.isArray(obj.groups)) {
        const seen = new Set<number>();
        for (const [g, group] of (obj.groups as unknown[]).entries()) {
          const list = Array.isArray(group) ? group : null;
          if (!list || list.length < 2 || list.some((n) => typeof n !== "number" || !Number.isInteger(n) || n < 0 || n >= (obj.items as unknown[]).length) || list.some((n) => seen.has(n as number)) || new Set(list).size !== list.length) { hard(where, `Sortieren: gleichrangige Gruppen (groups), Gruppe ${g + 1}: mindestens zwei verschiedene Nummern von 0 bis ${(obj.items as unknown[]).length - 1}, keine in mehreren Gruppen`); break; }
          list.forEach((n) => seen.add(n as number));
        }
      }
      if (obj.t === "sort" && obj.direction !== undefined && (typeof obj.direction !== "string" || !obj.direction.trim())) hard(where, "Sortieren: Die Richtung (direction, z. B. \"vom kleinsten zum größten Wert\") fehlt");
      if (obj.t === "sort" && Array.isArray(obj.items) && Array.isArray(obj.answer) && typeof obj.direction === "string") {
        // Zahlen mit reiner Richtungsangabe („aufsteigend“, „vom kleinsten zum größten“): die Musterreihenfolge muss dazu passen.
        // Bei weiteren Wörtern („nach dem Betrag“) oder unlesbaren Karten bleibt die Prüfung stumm.
        const dir = directionOf(obj.direction);
        const cards = obj.items.map((item) => (typeof item === "string" ? cardNumber(item) : null));
        if (dir && cards.every((c) => c !== null) && new Set(cards.map((c) => c!.percent)).size === 1 && obj.answer.every((a) => typeof a === "number" && cards[a] !== undefined)) {
          const seq = (obj.answer as number[]).map((a) => cards[a]!.value);
          if (seq.some((v, i) => i > 0 && (dir === "asc" ? v < seq[i - 1] - 1e-12 : v > seq[i - 1] + 1e-12))) warn(where, `Sortieren: Die Richtung „${obj.direction}“ passt vermutlich nicht zur Reihenfolge (Musterreihenfolge: ${seq.map(textNumber).join(", ")}) – bitte prüfen`);
        }
      }
      if (obj.t === "sort" && Array.isArray(obj.items) && Array.isArray(obj.answer) && instructionNow) {
        // Auftragstext nur bei reiner Richtungsangabe („Ordne von groß nach klein.“): Widerspruch zu direction bzw. zur Musterreihenfolge
        const inst = directionOf(instructionNow.replace(/\$[^$]*\$/g, " "), true);
        const dirD = typeof obj.direction === "string" ? directionOf(obj.direction) : null;
        const cards = obj.items.map((item) => (typeof item === "string" ? cardNumber(item) : null));
        let seqDir: "asc" | "desc" | null = null;
        if (cards.every((c) => c !== null) && new Set(cards.map((c) => c!.percent)).size === 1 && obj.answer.every((a) => typeof a === "number" && cards[a] !== undefined)) {
          const seq = (obj.answer as number[]).map((a) => cards[a]!.value);
          const up = seq.every((v, i) => i === 0 || v >= seq[i - 1] - 1e-12), down = seq.every((v, i) => i === 0 || v <= seq[i - 1] + 1e-12);
          if (up !== down) seqDir = up ? "asc" : "desc";
        }
        if (inst && dirD && inst !== dirD) warn(where, `Sortieren: Der Arbeitsauftrag („${excerpt(instructionNow, 60)}“) und die Richtung („${String(obj.direction)}“) nennen entgegengesetzte Richtungen – bitte angleichen`);
        else if (inst && seqDir && inst !== seqDir && !(dirD && dirD !== seqDir)) warn(where, `Sortieren: Der Arbeitsauftrag („${excerpt(instructionNow, 60)}“) nennt die Richtung ${inst === "asc" ? "aufsteigend" : "absteigend"}, die Musterreihenfolge ist aber ${seqDir === "asc" ? "aufsteigend" : "absteigend"} – bitte prüfen`);
      }
      if (obj.t === "eqchain" && typeof obj.start !== "string") hard(where, "Umformungskette: Die Startgleichung (start, als Text, z. B. \"3x + 4 = 19\") fehlt");
      if (obj.t === "eqchain" && typeof obj.start === "string" && /\d\.\d/.test(obj.start)) fail(where, `Umformungskette: Kommazahlen in der Startgleichung mit Komma schreiben („${obj.start}“)`);
      if (obj.t === "math" && typeof obj.tex === "string" && !obj.tex.replace(/[\p{Z}\p{C}\s]/gu, "")) hard(where, "Formel ist leer – es steht keine Formel in der Darstellung (tex); Darstellung entfernen oder die Formel eintragen");
      if ((obj.t === "text" && !Array.isArray(obj.parts)) || (obj.t === "math" && typeof obj.tex !== "string") || (obj.t === "table" && !Array.isArray(obj.rows))) hard(where, `Darstellung „${obj.t}“: ${obj.t === "text" ? "der Text (parts, eine Liste)" : obj.t === "math" ? "die Formel (tex, als Text)" : "die Zeilen (rows, eine Liste)"} fehlt`);
      if (obj.t === "math" && typeof obj.tex === "string" && Array.isArray(obj.slots)) {
        for (const m of obj.tex.matchAll(/\\slot\{(\d+)\}\s*(?:\\[,;: ]|~)?\s*(?:\\(?:text|mathrm)\{\s*([^{}]+?)\s*\}|(€|\\euro\b|EUR\b))/g)) {
          const slot = (obj.slots as Record<string, unknown>[])[Number(m[1])];
          const after = m[2] ?? m[3].replace("\\euro", "€");
          if (slot && typeof slot.unit === "string" && sameUnit(slot.unit, after)) warn(where, `Einheit doppelt: das Feld hat die Einheit „${slot.unit}“ und die Formel setzt „${after}“ direkt dahinter – nur eines von beiden`);
        }
      }
      // Vierfeldertafel: Zeilen- und Spaltensummen (nur wo alle beteiligten Zellen feste Zahlen sind), leere Zeilen/Köpfe
      if (obj.t === "fourfold" && Array.isArray(obj.cells) && obj.cells.every((r) => Array.isArray(r))) {
        const grid = obj.cells as unknown[][];
        const rowsN = grid.length, colsN = Math.max(0, ...grid.map((r) => r.length));
        const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
        const val = (r: number, c: number) => inlineNumber(grid[r]?.[c]);
        if (rowsN >= 2 && colsN >= 2) {
          for (let r = 0; r < rowsN; r++) {
            const parts = Array.from({ length: colsN - 1 }, (_, c) => val(r, c)), sum = val(r, colsN - 1);
            if (sum !== null && parts.every((x) => x !== null) && !near(parts.reduce((a, b) => a! + b!, 0)!, sum)) warn(where, `Vierfeldertafel: Die Summe in Zeile ${r + 1} stimmt nicht (${parts.map((x) => textNumber(x!)).join(" + ")} ergibt ${textNumber(parts.reduce((a, b) => a! + b!, 0)!)}, steht aber ${textNumber(sum)})`);
          }
          for (let c = 0; c < colsN; c++) {
            const parts = Array.from({ length: rowsN - 1 }, (_, r) => val(r, c)), sum = val(rowsN - 1, c);
            if (sum !== null && parts.every((x) => x !== null) && !near(parts.reduce((a, b) => a! + b!, 0)!, sum)) warn(where, `Vierfeldertafel: Die Summe in Spalte ${c + 1} stimmt nicht (${parts.map((x) => textNumber(x!)).join(" + ")} ergibt ${textNumber(parts.reduce((a, b) => a! + b!, 0)!)}, steht aber ${textNumber(sum)})`);
          }
        }
        grid.forEach((row, r) => { if (row.length && row.every(isBlankInline)) warn(where, `Vierfeldertafel: Zeile ${r + 1} ist leer – alle Zellen ohne Inhalt`); });
        for (let c = 0; c < colsN; c++) if (grid.length && grid.every((row) => isBlankInline(row[c]))) warn(where, `Vierfeldertafel: Spalte ${c + 1} ist leer – alle Zellen ohne Inhalt`);
        for (const [field, name] of [["colHeads", "Spaltenkopf"], ["rowHeads", "Zeilenkopf"]] as const) {
          const list = obj[field];
          if (Array.isArray(list)) list.forEach((h, i) => { if (typeof h === "string" && !h.replace(/[\s\u00a0$]/g, "")) warn(where, `Vierfeldertafel: Der ${name} ${i + 1} (${field}) ist leer`); });
        }
      }
      if (obj.t === "table" && Array.isArray(obj.rows)) {
        // Tabelle ohne Kopf (head) ist erlaubt (bewusst); leere Kopfzellen: die erste (Eckfeld) darf leer sein
        if (Array.isArray(obj.head)) (obj.head as unknown[]).forEach((h, i) => { if (i > 0 && isBlankInline(h)) warn(where, `Tabelle: Die Kopfzelle ${i + 1} ist leer`); });
        (obj.rows as unknown[]).forEach((row, r) => { if (Array.isArray(row) && row.length && row.every(isBlankInline)) warn(where, `Tabelle: Zeile ${r + 1} ist leer – alle Zellen ohne Inhalt`); });
      }
      // Baumdiagramm: Äste eines Knotens mit Wahrscheinlichkeiten müssen zusammen 1 ergeben (nur wenn alle Werte Zahlen/Brüche ≤ 1)
      if (obj.t === "tree" && Array.isArray(obj.children)) {
        const level = (kids: unknown[], depth: number) => {
          if (depth > 6 || !kids.length || kids.some((k) => !k || typeof k !== "object" || Array.isArray(k))) return;
          const list = kids as { p?: unknown; more?: unknown; children?: unknown }[];
          if (!list.some((k) => k.more)) {
            const ps = list.map((k) => (k.p === undefined ? null : inlineNumber(k.p)));
            if (list.length >= 2 && ps.every((x) => x !== null && x >= 0 && x <= 1)) {
              const sum = ps.reduce((a, b) => a! + b!, 0)!;
              if (Math.abs(sum - 1) > 0.01 + 1e-9) warn(where, `Baumdiagramm: Die Wahrscheinlichkeiten an den Ästen eines Knotens ergeben zusammen ${textNumber(Math.round(sum * 1e6) / 1e6)}, nicht 1`);
            }
          }
          for (const k of list) if (Array.isArray(k.children)) level(k.children, depth + 1);
        };
        level(obj.children, 0);
      }
      // Säulen höher als die Achse; Punkte außerhalb des Koordinatensystems; Kreise mit Radius ≤ 0 (z. B. aus Platzhaltern)
      if (obj.t === "bars" && Array.isArray(obj.values) && typeof obj.max === "number") obj.values.forEach((v, i) => { const max = obj.max as number; if (typeof v === "number" && v > max) fail(where, `Säulen: Der Wert ${textNumber(v)} (Säule ${i + 1}) ist größer als der Größtwert der Achse (max ${textNumber(max)}) – die Säule ragt aus dem Diagramm`); });
      if (obj.t === "coord" && typeof obj.xMax === "number" && typeof obj.yMax === "number") {
        const xMin = typeof obj.xMin === "number" ? obj.xMin : 0, yMin = typeof obj.yMin === "number" ? obj.yMin : 0;
        const outside = (at: unknown) => Array.isArray(at) && at.length === 2 && typeof at[0] === "number" && typeof at[1] === "number" && (at[0] < xMin - 1e-9 || at[0] > (obj.xMax as number) + 1e-9 || at[1] < yMin - 1e-9 || at[1] > (obj.yMax as number) + 1e-9);
        const shown = (at: unknown) => `(${(at as number[]).map(textNumber).join(" | ")})`;
        if (Array.isArray(obj.points)) (obj.points as { at?: unknown }[]).forEach((pt, i) => { if (pt && outside(pt.at)) warn(where, `Koordinatensystem: Punkt ${i + 1} ${shown(pt.at)} liegt außerhalb des Bereichs (x ${textNumber(xMin)} bis ${textNumber(obj.xMax as number)}, y ${textNumber(yMin)} bis ${textNumber(obj.yMax as number)}) und wird nicht gezeichnet`); });
        for (const [field, name] of [["polygons", "Vieleck"], ["lines", "Linienzug"]] as const) {
          const list = obj[field];
          if (Array.isArray(list)) (list as { points?: unknown }[]).forEach((item, i) => { if (item && Array.isArray(item.points) && item.points.some(outside)) warn(where, `Koordinatensystem: ${name} ${i + 1} reicht über den Bereich hinaus (x ${textNumber(xMin)} bis ${textNumber(obj.xMax as number)}, y ${textNumber(yMin)} bis ${textNumber(obj.yMax as number)})`); });
        }
        if (Array.isArray(obj.circles)) (obj.circles as { r?: unknown }[]).forEach((c, i) => { if (c && typeof c.r === "number" && !(c.r > 0)) fail(where, `Koordinatensystem, Kreis ${i + 1}: Der Radius (r) muss größer als 0 sein, nicht ${textNumber(c.r)}`); });
      }
      if (obj.t === "figure" && Array.isArray(obj.items)) (obj.items as { k?: unknown; r?: unknown }[]).forEach((el, i) => { if (el && (el.k === "circle" || el.k === "arc") && typeof el.r === "number" && !(el.r > 0)) fail(where, `Figur-Element ${i + 1} (${String(el.k)}): Der Radius (r) muss größer als 0 sein, nicht ${textNumber(el.r)}`); });
      if (obj.t === "fourfold") {
        for (const field of ["colHeads", "rowHeads"] as const) {
          const list = obj[field];
          if (Array.isArray(list)) list.forEach((item, i) => { if (typeof item !== "string") hard(where, `Vierfeldertafel: ${field === "colHeads" ? "Spaltenkopf" : "Zeilenkopf"} ${i + 1} (${field}) muss Text sein, nicht ${JSON.stringify(item)?.slice(0, 30)}`); });
        }
        if (Array.isArray(obj.cells)) {
          obj.cells.forEach((row, r) => {
            if (!Array.isArray(row)) { hard(where, `Vierfeldertafel: Zeile ${r + 1} der Zellen (cells) muss eine Liste von Zellen sein, nicht ${JSON.stringify(row)?.slice(0, 30)}`); return; }
            row.forEach((cell, c) => { if (!Array.isArray(cell)) hard(where, `Vierfeldertafel: Zelle ${c + 1} in Zeile ${r + 1} (cells) muss eine Liste von Textteilen sein, z. B. ["12"] oder [{"gap": …}], nicht ${JSON.stringify(cell)?.slice(0, 30)}`); });
          });
        }
      }
      if (obj.t === "table" && Array.isArray(obj.head) && Array.isArray(obj.rows)) {
        const cols = (obj.head as unknown[]).length;
        for (const [r, row] of (obj.rows as unknown[]).entries()) if (Array.isArray(row) && cols && row.length !== cols) warn(where, `Tabelle: Zeile ${r + 1} hat ${row.length} Zellen, der Kopf ${cols}`);
      }
    }
    if (typeof obj.gap === "string") {
      if (noGaps) hard(where, `${noGaps} darf kein Feld enthalten – Felder gehören in den Inhalt eines Schritts`);
      for (const field of REQUIRED_KEYS[`gap:${obj.gap}`] ?? []) if (obj[field] === undefined) hard(where, missingField(GAP_NAMES[obj.gap] ?? `Feld „${obj.gap}“`, field));
      checkEnums(obj, `gap:${obj.gap}`, GAP_NAMES[obj.gap] ?? `Feld „${obj.gap}“`);
      checkShapes(obj, `gap:${obj.gap}`, GAP_NAMES[obj.gap] ?? `Feld „${obj.gap}“`);
      if (obj.gap === "select" && Array.isArray(obj.options) && (obj.options.length < 2 || obj.options.some((o) => typeof o !== "string" || !o.trim()))) hard(whereNow, "Auswahl braucht mindestens zwei Optionen, jede als Text");
      if (obj.gap === "select" && Array.isArray(obj.options) && new Set(obj.options.map(String)).size < obj.options.length) hard(where, "Auswahl: zwei Optionen sind gleich");
      // fehlende Antwort: nur diese eine klare Meldung (die übrigen Prüfungen würden Folgefehler melden)
      if (obj.gap === "number" && obj.round !== undefined && (typeof obj.round !== "number" || !Number.isInteger(obj.round) || obj.round < 0 || obj.round > 10)) hard(where, `Zahlenfeld: „Runden auf … Nachkommastellen“ (round) muss eine ganze Zahl von 0 bis 10 sein, nicht ${JSON.stringify(obj.round)}`);
      // fehlendes oder falsch geschriebenes answer meldet schon das Pflichtfeld bzw. die Formprüfung; hier nur, was bleibt
      if (obj.gap === "number" && !obj.blank && !obj.free && typeof obj.answer === "number" && !Number.isFinite(obj.answer)) hard(where, "Zahlenfeld: Antwort fehlt");
      if ((obj.gap === "term" || obj.gap === "equation" || obj.gap === "interval") && typeof obj.answer === "string" && !obj.answer.trim()) hard(where, `${GAP_NAMES[obj.gap]}: Antwort fehlt`);
      if (obj.gap === "number" && typeof obj.answer === "number" && !obj.blank && !obj.free && obj.round === undefined && obj.tolerance === undefined && obj.relTolerance === undefined && obj.accept === undefined) {
        // Regel: höchstens 6 GÜLTIGE Nachkommastellen (führende Nullen hinter dem Komma zählen nicht): 0,000045 ist in Ordnung,
        // 0,333333333333 nicht – dann Runden nötig
        const frac = textNumber(obj.answer).split(",")[1] ?? "";
        const significant = frac.replace(/^0+/, "").length;
        if (obj.answer !== 0 && Math.abs(obj.answer) < 1e-6) hard(where, `Zahlenfeld: Die Antwort ${textNumber(obj.answer)} ist kleiner als 0,000001 – so kleine Zahlen tippt kein Kind richtig ein (und die Musterlösung ließe sich nicht eintragen). Rechne in eine passende Einheit um oder setze „Runden auf“ (round).`);
        else if (significant > 6) hard(where, `Zahlenfeld: Die Antwort ${textNumber(obj.answer)} hat ${significant} gültige Nachkommastellen (erlaubt sind höchstens 6, führende Nullen zählen nicht) – so tippt das kein Kind. Runde in der Vorlage (round(…, 2)) oder setze „Runden auf“ (round) bzw. eine erlaubte Abweichung.`);
      }
      if (obj.gap === "select" && Array.isArray(obj.options) && (typeof obj.answer !== "number" || !Number.isInteger(obj.answer) || obj.answer < 0 || obj.answer >= obj.options.length)) hard(where, `Auswahl: Die richtige Antwort muss die Nummer einer Option sein (0 bis ${obj.options.length - 1}), nicht ${JSON.stringify(obj.answer)} (answer)`);
      const known = GAP_KEYS[obj.gap];
      if (!known) hard(where, `Unbekannte Feldart „${obj.gap}“`);
      else unknownKeys(obj, known, GAP_NAMES[obj.gap] ?? `Feld „${obj.gap}“`, where);
    }
    if (Array.isArray(obj.mistakes)) {
      const own = MISTAKE_KEYS_BY_KIND[typeof obj.gap === "string" ? `gap:${obj.gap}` : `t:${String(obj.t)}`];
      for (const [i, m] of (obj.mistakes as Record<string, unknown>[]).entries()) {
        if (!m || typeof m !== "object") continue;
        unknownKeys(m, own ? [...own, ...DETAIL_KEYS] : [...MISTAKE_KEYS], `Typischer Fehler ${i + 1}`, where);
        if (typeof m.message !== "string" || !m.message.trim()) fail(where, `Typischer Fehler ${i + 1}: Rückmeldung (message) fehlt`);
        for (const field of ["message", "why", "next", "remark"]) if (typeof m[field] === "string") textChecks(m[field] as string, field, where, fail, warn);
        if (obj.gap === "number" && typeof m.value !== "number") fail(where, `Typischer Fehler ${i + 1}: Fehlerwert (value) fehlt oder ist keine Zahl`);
        if (obj.gap === "number" && typeof m.value === "number" && m.value < 0 && !obj.signed) warn(where, `Typischer Fehler ${i + 1}: Der Fehlerwert ${textNumber(m.value)} ist negativ, das Zahlenfeld erlaubt aber kein Minus – Haken „Minus erlaubt“ am Zahlenfeld setzen ("signed": true), sonst kann das Kind den Wert nicht eintippen`);
        if ((obj.gap === "select" || obj.t === "choice") && typeof m.option !== "number") fail(where, `Typischer Fehler ${i + 1}: Die falsche Option (option, Nummer ab 0) fehlt`);
        if (obj.t === "match" && typeof m.left === "number" && typeof m.right === "number" && Array.isArray(obj.answer) && obj.answer[m.left] === m.right) hard(where, `Zuordnen: Typischer Fehler ${i + 1} nennt die richtige Paarung (links ${m.left} → rechts ${m.right}) – ein Fehlerhinweis braucht eine falsche`);
        if (obj.t === "sort" && Array.isArray(m.order) && Array.isArray(obj.items)) {
          const order = m.order as unknown[], n = obj.items.length;
          if (order.length !== n || order.some((x) => typeof x !== "number" || !Number.isInteger(x) || x < 0 || x >= n) || new Set(order).size !== n) { hard(where, `Sortieren: Typischer Fehler ${i + 1}: Die Reihenfolge (order) muss jede Nummer von 0 bis ${n - 1} genau einmal enthalten (eine ganze Reihenfolge, ${n} Nummern), nicht ${JSON.stringify(m.order)}`); continue; }
        }
        if (obj.t === "sort" && Array.isArray(m.order) && Array.isArray(obj.items) && Array.isArray(obj.answer)) {
          try { if (sortMatches(obj as never, m.order as number[])) hard(where, `Sortieren: Typischer Fehler ${i + 1} nennt die richtige Reihenfolge – ein Fehlerhinweis braucht eine falsche`); } catch { /* unlesbar: meldet die Formprüfung */ }
        }
        if (obj.gap === "select" && typeof m.option === "number" && m.option === obj.answer) hard(where, `Typischer Fehler ${i + 1} zeigt auf die richtige Option „${String((obj.options as unknown[])?.[m.option] ?? "")}“ – wähle eine falsche Option`);
      }
      // gleicher Fehlerwert = alle Felder außer den Texten gleich (Zuordnen: left/right, Sortieren: order/groups …)
      const values = (obj.mistakes as Record<string, unknown>[]).map((m) => { if (!m || typeof m !== "object") return "null"; const { message: _m, why: _w, next: _n, remark: _r, kind: _k, ...rest } = m; return JSON.stringify(rest); });
      const dup = values.findIndex((v, i) => values.indexOf(v) !== i);
      if (dup >= 0) {
        const first = values.indexOf(values[dup]);
        const rest = (obj.mistakes as Record<string, unknown>[])[dup];
        const field = Object.entries(rest && typeof rest === "object" ? rest : {}).filter(([k]) => !["message", "why", "next", "remark", "kind"].includes(k)).map(([k, v]) => `${k}: ${JSON.stringify(v)?.slice(0, 30)}`).join(", ");
        warn(where, `Zwei typische Fehler (${first + 1} und ${dup + 1}) haben denselben Fehlerwert${field ? ` (${field})` : ""} – nur der erste kommt je zum Zug`);
      }
    }
    for (const [key, item] of Object.entries(obj)) {
      if (key === "mistakes") continue;
      // nur Tabellen haben Zellen aus Textteilen; rows anderer Darstellungen (Stellenwerttafel, Kreuzzahl) sind anders aufgebaut
      const table = obj.t === "table";
      visit(item, where, noGaps, key === "parts" ? "parts" : key === "rows" || key === "head" ? (table ? key : `${key}:other`) : key);
    }
  };
  unknownKeys(task as unknown as Record<string, unknown>, [...NAMED_KEYS.Task], "Aufgabe", "");
  if (task.intro !== undefined && !Array.isArray(task.intro)) hard("Situation", "Die Situation (intro) muss eine Liste von Darstellungen sein");
  else visit(task.intro ?? [], "Situation", "Die Situation (intro)", "intro");
  task.steps.forEach((step, s) => {
    const where = `Schritt ${s + 1}`;
    stepNow = s;
    if (!step || typeof step !== "object") { hard(where, "Ein Schritt muss ein Objekt sein"); return; }
    unknownKeys(step as unknown as Record<string, unknown>, NAMED_KEYS.Step, where, where);
    for (const [field, name] of [["instruction", "Arbeitsauftrag"], ["hint", "Tipp"], ["explanation", "Kurze Lösung"]] as const) if (typeof step[field] !== "string") hard(where, `${name} (${field}) fehlt`);
    // Vorgabetexte des Editors, die versehentlich stehen geblieben sind
    for (const [field, name] of [["instruction", "Arbeitsauftrag"], ["hint", "Tipp"], ["explanation", "Kurze Lösung"]] as const) if (typeof step[field] === "string" && DEFAULT_TEXTS.has(step[field].trim())) warn(where, `${name} ist noch der Vorgabetext „${step[field].trim()}“ – bitte passend schreiben`);
    if (!Array.isArray(step.content)) { hard(where, "Der Inhalt des Schritts (content, eine Liste von Darstellungen) fehlt"); return; }
    for (const field of ["instruction", "hint", "explanation"] as const) if (typeof step[field] === "string") textChecks(step[field], field, where, fail, warn);
    instructionNow = typeof step.instruction === "string" ? step.instruction : "";
    visit(step.content, where, null, "content");
    instructionNow = "";
    if (step.worked !== undefined && !Array.isArray(step.worked)) hard(where, "Der Lösungsweg (worked) muss eine Liste von Zeilen sein");
    for (const [i, line] of (Array.isArray(step.worked) ? step.worked : []).entries()) {
      if (!line || typeof line !== "object") { hard(where, `Lösungsweg-Zeile ${i + 1} muss ein Objekt sein`); continue; }
      unknownKeys(line as unknown as Record<string, unknown>, NAMED_KEYS.WorkedLine, `Lösungsweg-Zeile ${i + 1}`, where);
      if (typeof line.text !== "string") { hard(where, `Lösungsweg-Zeile ${i + 1}: Der Text (text) fehlt`); continue; }
      for (const field of ["title", "text", "calc", "math"] as const) {
        const v = (line as unknown as Record<string, unknown>)[field];
        for (const one of Array.isArray(v) ? v : [v]) if (typeof one === "string") textChecks(one, field, where, fail, warn);
      }
      if (typeof line.title !== "string" || !line.title.trim()) warn(where, `Lösungsweg-Zeile ${i + 1} hat keinen Titel (title) – er steht in der Spalte „Was ich mache“`);
      visit(line.show ?? [], where, `Das Bild der Lösungsweg-Zeile ${i + 1}`, "show");
    }
    visit(step.hintShow ?? [], where, "Das Tipp-Bild (hintShow)", "hintShow");
    if (step.fullWay !== undefined) {
      const fw = step.fullWay as unknown;
      if (!fw || typeof fw !== "object" || Array.isArray(fw)) hard(where, "fullWay (Gesamtlösung) muss ein Objekt sein: { \"math\": \"Formel\", \"steps\": Anzahl der Schritte }");
      else {
        const f = fw as Record<string, unknown>;
        unknownKeys(f, ["math", "steps", "title"], "Gesamtlösung (fullWay)", where);
        if (typeof f.math !== "string" || !f.math.trim()) hard(where, "Gesamtlösung (fullWay): Die Formel (math, als Text) fehlt");
        if (typeof f.steps !== "number" || !Number.isInteger(f.steps) || f.steps < 1 || s + f.steps > task.steps.length) hard(where, `Gesamtlösung (fullWay): Die Zahl der Schritte (steps) muss eine ganze Zahl von 1 bis ${task.steps.length - s} sein (dieser und die folgenden Schritte), nicht ${JSON.stringify(f.steps)}`);
        if (f.title !== undefined && typeof f.title !== "string") hard(where, "Gesamtlösung (fullWay): Der Titel (title) muss Text sein");
        for (const field of ["math", "title"] as const) if (typeof f[field] === "string") textChecks(f[field] as string, field, where, fail, warn);
      }
    }
  });
  return broken;
}

/**
 * Eindeutige Typst-Funktionsaufrufe – in TeX würden sie als Buchstaben gesetzt („frac(1, 2)“, „hat(x)“): nur diese sind ein
 * harter Fehler. Alles andere (Symbolwörter, mehrdeutige Namen wie abs/bar/op) ist nur eine Warnung.
 */
/** alle Typst-Aufrufe der beiden Listen (global) */
const TYPST_ANY_CALL = /(?<![\\\p{L}])(?:frac|sqrt|root|binom|vec|mat|cases|arrow|hat|overline|underline|tilde|lr|cancel|abs|norm|bar|floor|ceil|upright|bold|italic|op|attach|limits)\(/gu;
const TYPST_CALL = /(?<![\\\p{L}])(frac|sqrt|root|binom|vec|mat|cases|arrow|hat|overline|underline|tilde|lr|cancel)\(/u;
const TYPST_SOFT_CALL = /(?<![\\\p{L}])(abs|norm|bar|floor|ceil|upright|bold|italic|op|attach|limits)\(/u;
/** Typst-Symbolnamen ohne Backslash (dot, oo, RR, alpha …) und Typst-Grenzen mit Klammer (sum_(k=1), lim_(x -> 0)) */
const TYPST_WORD = /(?<![\\\p{L}])(dot|times|div|oo|infinity|RR|NN|ZZ|QQ|CC|alpha|beta|gamma|delta|epsilon|lambda|mu|pi|sigma|phi|omega|theta|approx|eq\.not|in|subset|union|sect|forall|exists|arrow\.r|degree)(?![\p{L}(])|(?<![\\\p{L}])(sum|prod|lim|integral)_\(/u;
/** typische Typst-Operatoren und Schreibweisen: in TeX lesbar, aber meist ungewollt */
const TYPST_SOFT = /<=|>=|!=|->|=>|[_^]\(|"[^"]*"/;

/**
 * TeX-Vorlage mit Typst-Schreibweise in Formeln. Platzhalter {{…}} und Text in \text{…}/\mathrm{…} zählen nicht
 * ({{frac(a, b)}} ist eine Hilfsfunktion der Vorlage, keine Typst-Formel).
 */
function typstInTex(raw: unknown): { hard: { f: string; at: string }[]; soft: { f: string; at: string }[] } {
  const hard: { f: string; at: string }[] = [];
  const soft: { f: string; at: string }[] = [];
  if ((raw as { notation?: unknown }).notation === "typst") return { hard, soft };
  const strip = (formula: string) => formula
    .replace(/\{\{[\s\S]*?\}\}/g, " 0 ")
    .replace(/\\(?:text|textrm|textbf|textit|mathrm|mathbf|mathit|mathsf|mathtt|operatorname|mbox|class|data|color|textcolor|mk|cmd|err|lbl)\s*\{[^{}]*\}/g, " ")
    // Indizes und Exponenten in TeX-Klammern sind Beschriftungen (U_{in}, v_{pi}, P_{div}), keine Typst-Symbole
    .replace(/[_^]\s*\{[^{}]*\}/g, " ");
  const walk = (value: unknown, key: string, path: string) => {
    if (typeof value === "string") {
      const formulas = key === "tex" || key === "math" ? [value] : [...value.matchAll(/\$([^$\n]+)\$/g)].map((m) => m[1]);
      for (const f of formulas) {
        const plain = strip(f);
        if (TYPST_CALL.test(plain)) { if (hard.length < 5) hard.push({ f, at: describePath(path) }); }
        else if ((TYPST_WORD.test(plain) || TYPST_SOFT_CALL.test(plain) || TYPST_SOFT.test(plain)) && soft.length < 5) soft.push({ f, at: describePath(path) });
      }
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(v, key, `${path}[${i}]`));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (k !== "vars" && k !== "where") walk(v, k, path ? `${path}.${k}` : k);
  };
  walk((raw as { task?: unknown }).task, "", "task");
  walk((raw as { levels?: unknown }).levels, "", "levels");
  return { hard, soft };
}

/** Typst: P_A(B) wird als P mit Index A(B) gelesen (nicht als P_A mal (B)) */
function typstSubscriptCalls(raw: unknown): { f: string; at: string }[] {
  const found: { f: string; at: string }[] = [];
  if ((raw as { notation?: unknown }).notation !== "typst") return found;
  eachFormula(raw, (f, at) => { const m = /(?<![\p{L}\d])[\p{L}]+_(?!\d+\()[\p{L}\d]+\(/u.exec(f.replace(/\{\{[^{}]*\}\}/g, " 0 ").replace(/"[^"]*"/g, '""')); if (m && found.length < 3) found.push({ f: m[0] + "…)", at }); });
  return found;
}

/** TeX-Namen ohne Backslash, die es in Typst nicht gibt (echtes Typst meldet „unknown variable“) → Typst-Schreibweise */
const TEX_WORDS_IN_TYPST: Record<string, string> = {
  leq: "<=", geq: ">=", neq: "!=", le: "<=", ge: ">=", ne: "!=", cdot: "dot", pm: "plus.minus", mp: "minus.plus", infty: "oo", to: "->", rightarrow: "->", leftarrow: "<-", Rightarrow: "=>",
  Leftrightarrow: "<=>", cup: "union", cap: "sect", ldots: "dots", cdots: "dots.c", choose: "binom(n, k)", setminus: "without", subseteq: "subset.eq", supseteq: "supset.eq", land: "and", lor: "or", lnot: "not",
  varepsilon: "epsilon.alt", vartheta: "theta.alt", varphi: "phi.alt", sim: "tilde.op",
};
const TEX_WORD = new RegExp(`(?<![\\p{L}\\\\._])(${Object.keys(TEX_WORDS_IN_TYPST).join("|")})(?![\\p{L}(.])`, "gu");

/** Alle Formeln einer Vorlage (task, levels – ohne vars/where) */
function eachFormula(raw: unknown, visit: (formula: string, at: string) => void) {
  const walk = (value: unknown, key: string, path: string) => {
    if (typeof value === "string") { for (const f of formulasOf(value, key)) visit(f, describePath(path)); }
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, key, `${path}[${i}]`));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (k !== "vars" && k !== "where") walk(v, k, path ? `${path}.${k}` : k);
  };
  walk((raw as { task?: unknown }).task, "", "task");
  walk((raw as { levels?: unknown }).levels, "", "levels");
}

/**
 * Typst-Vorlage: Schreibweisen, die die App setzt, echtes Typst aber anders liest oder ablehnt – nur Warnungen: TeX-Namen
 * (leq, cdot, infty …), mehrere Angaben bei abs/norm/floor/ceil/overline, einzelne Klammern, doppelte Operatoren (1 + * 2).
 */
function typstFormulaWarnings(raw: unknown): { at: string; message: string }[] {
  if ((raw as { notation?: unknown }).notation !== "typst") return [];
  const out = new Map<string, { at: string; message: string }>();
  let place = "";
  const note = (kind: string, message: string) => { if (!out.has(kind)) out.set(kind, { at: place, message }); };
  eachFormula(raw, (f, at) => {
    place = at;
    const plain = f.replace(/\{\{[^{}]*\}\}/g, " 0 ").replace(/"[^"]*"/g, '""');
    const words = [...new Set([...plain.matchAll(TEX_WORD)].map((m) => m[1]))];
    if (words.length) note("words", `In „${excerpt(f)}“ ${words.length === 1 ? "steht eine TeX-Schreibweise" : "stehen TeX-Schreibweisen"} ohne Backslash: ${words.slice(0, 4).map((w) => `„${w}“`).join(", ")}. In Typst heißt das ${words.slice(0, 4).map((w) => TEX_WORDS_IN_TYPST[w]).join(", ")} – ${words.length === 1 ? "diesen Namen" : "diese Namen"} kennt Typst nicht und meldet einen Fehler.`);
    for (const m of plain.matchAll(/(?<![\p{L}.])(abs|norm|floor|ceil|overline|underline|cancel)\(/gu)) {
      let depth = 1, j = m.index! + m[0].length;
      for (; j < plain.length && depth > 0; j++) { if (plain[j] === "(") depth++; else if (plain[j] === ")") depth--; }
      if (depth === 0 && topLevelArgs(plain.slice(m.index! + m[0].length, j - 1)).filter((a) => a.trim()).length > 1) { note("args", `In „${excerpt(f)}“ bekommt ${m[1]}(…) mehrere Angaben – in Typst nimmt ${m[1]} genau eine (Komma trennt Angaben; Kommazahlen mit Punkt schreiben: ${m[1]}(1.5)).`); break; }
    }
    if (/(?<![\p{L}.])mid(?![\p{L}\d.(])/u.test(plain)) note("mid", `In „${excerpt(f)}“ steht mid ohne Klammer – echtes Typst druckt dann das Wort „mid“. Die App setzt es als Trennstrich; in Typst schreibt man mid(|), z. B. { x mid(|) x > 0 }.`);
    if (/(?<![\p{L}.])bar\(/u.test(plain)) note("bar", `In „${excerpt(f)}“ ist bar(…) in echtem Typst ein Betrag |x| (nicht der Strich über x) – die App setzt es genauso. Für den Strich über x: overline(x).`);
    for (const word of typstWords(f)) if (NOT_IN_REAL_TYPST[word]) { note(`real:${word}`, word === "circ" ? `In „${excerpt(f)}“ heißt das Gradzeichen in Typst degree (echtes Typst kennt „circ“ nicht) – die App setzt beides.` : `„${word}“ in „${excerpt(f)}“ setzt die App, echtes Typst kennt den Namen aber nicht (dort: ${NOT_IN_REAL_TYPST[word]}) – nur ein Hinweis, falls du die Formel auch in einem Typst-Dokument brauchst.`); break; }
    // einzelne Klammern: ( ) [ ] ohne Gegenstück (Typst setzt sie als Zeichen); halboffene Intervalle (0, 1] sind in Ordnung
    const stack: string[] = [];
    let unmatched = false;
    for (const ch of plain.replace(/"[^"]*"/g, "")) {
      if (ch === "(" || ch === "[") stack.push(ch);
      else if (ch === ")" || ch === "]") { if (stack.length) stack.pop(); else unmatched = true; }
    }
    if (unmatched || stack.length) note("brackets", `In „${excerpt(f)}“ fehlt eine Klammer: eine ( [ ) ] hat kein Gegenstück (Typst setzt sie trotzdem als einzelnes Zeichen) – Absicht?`);
    if (/[\/^_]\s*[)\]}|,;=]/.test(plain)) note("dangling", `In „${excerpt(f)}“ fehlt nach / ^ oder _ etwas (Nenner, Hochzahl, Index) – Typst nimmt dann das nächste Zeichen.`);
    if (/[+*=]\s*[*\/]|(?<![*\/])\/\s*\*/.test(plain)) note("operators", `In „${excerpt(f)}“ stehen zwei Rechenzeichen hintereinander (z. B. + *) – vermutlich fehlt dazwischen eine Zahl.`);
  });
  return [...out.values()];
}

/** Typst-Vorlage: Formeltext in Variablen (Text in Anführungszeichen mit TeX-/Typst-Formelschreibweise), der in $…$ eingesetzt wird – die App wandelt ihn nicht um */
function typstVarFormulaWarnings(raw: unknown): { at: string; message: string }[] {
  const t = raw as { notation?: unknown; vars?: Record<string, unknown>; levels?: Record<string, { vars?: Record<string, unknown> } | undefined> };
  if (t.notation !== "typst") return [];
  const defs: [string, string][] = [];
  for (const vars of [t.vars, ...Object.values(t.levels ?? {}).map((l) => l?.vars)]) if (vars && typeof vars === "object") for (const [name, expr] of Object.entries(vars)) if (typeof expr === "string") defs.push([name, expr]);
  const suspicious = (expr: string) => [...expr.matchAll(/"([^"]*)"|'([^']*)'/g)].some((m) => /\\[A-Za-z]+|[A-Za-z0-9)]\s*[\^_]|\b(?:frac|sqrt|vec|mat|cases|root)\(/.test(m[1] ?? m[2] ?? ""));
  const names = [...new Set(defs.filter(([, expr]) => suspicious(expr)).map(([name]) => name))];
  const out: { at: string; message: string }[] = [];
  eachFormula(raw, (f, at) => {
    for (const name of names) {
      if (out.some((o) => o.message.includes(`„${name}“`))) continue;
      if (new RegExp(`\\{\\{[^{}]*(?<![\\p{L}\\p{N}_.])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])[^{}]*\\}\\}`, "u").test(f)) out.push({ at, message: `Die Variable „${name}“ enthält Formeltext und steht in einer Formel ($…$): Formeltext in Variablen wird nicht umgewandelt – schreibe ihn in TeX (Vorlage auf TeX stellen) oder setze die Formel im Text und lass nur Zahlen in der Variablen.` });
    }
  });
  return out;
}

const VERDICT_TEXT: Record<string, string> = {
  empty: "bleibt leer (die Musterlösung lässt sich nicht eintragen – Antwort fehlt oder passt nicht zur Feldart)",
  error: "wird als falsch gewertet",
  remark: "bekommt nur einen Hinweis statt „richtig“",
};

/**
 * Meldungen der gemeinsamen Prüfung (taskcheck.ts, lint.selftest.ts) in verständliche Form bringen. null = unterdrücken (steht
 * schon genauer in leakIssues).
 */
export function friendly(message: string, notation: "tex" | "typst" = "tex"): string | null {
  if (message === "Fehlerhinweis für die richtige Antwort" || /^Fehlerwert .* gilt als richtig$/.test(message)) return null;
  // dieselbe Ursache meldet leakIssues genauer („Typischer Fehler 1 … gilt als richtig – wegen der erlaubten Abweichung“)
  if (/^(?:[^:]*: )?Fehlerhinweis -?[\d.,e+-]+ liegt in der Toleranz$/.test(message)) return null;
  if (message === "Einfachauswahl mit mehreren Antworten") return "Ankreuzen: Keine oder mehrere Optionen sind als richtig markiert, „mehrere Antworten“ ist aber nicht eingeschaltet – bei mehreren richtigen Antworten \"multiple\": true setzen, sonst genau eine Option als richtig markieren";
  const verdicts = /^((?:[A-Za-zäöüÄÖÜ]+: )?)Musterlösung wird nicht als richtig erkannt(?::| \()\s*(\[[\s\S]*\])\)?$/.exec(message);
  if (verdicts) {
    try {
      const list = JSON.parse(verdicts[2]) as { status: string; message?: string; note?: string }[];
      const parts = list.flatMap((v, i) => (v.status === "ok" ? [] : [`Feld ${i + 1} von ${list.length} ${VERDICT_TEXT[v.status] ?? `hat den Status „${v.status}“`}${v.message ? ` („${v.message}“)` : ""}`]));
      if (parts.length) return `${verdicts[1]}Die Musterlösung wird nicht als richtig erkannt: ${parts.join("; ")}`;
    } catch { /* Rohtext bleibt */ }
  }
  const comma = /^(.*?)Kommazahl (-?\d+\.\d+) ohne decimal:true$/.exec(message);
  if (comma) return `${comma[1]}Die Antwort ${comma[2].replace(".", ",").replace(/^-/, "−")} ist eine Kommazahl – den Haken „Kommazahl erlaubt“ am Zahlenfeld setzen ("decimal": true; bei Geld „Geldbetrag“, "money": true)`;
  const negative = /^(.*?)negative Antwort (\S+) ohne signed:true \(keine Minus-Taste\)$/.exec(message);
  if (negative) return `${negative[1]}Die Antwort ${negative[2].replace(/^-/, "−")} ist negativ, das Zahlenfeld erlaubt aber kein Minus – den Haken „Minus erlaubt“ am Zahlenfeld setzen ("signed": true).`;
  const formula = /^Formel lässt sich nicht setzen \(([\s\S]*)\): ([\s\S]*)$/.exec(message);
  if (formula) {
    // Typst-Vorlage: die Formel kommt als umgewandeltes TeX an – Typst-Namen zeigen, keine TeX-Befehle (\vec, \slot, \sqrt)
    const typstName = (text: string) => text.replace(/\\operatorname\{([^{}]*)\}/g, 'op("$1")').replace(/\\slot\{(\d+)\}/g, "slot($1)").replace(/\\vec\b/g, "arrow").replace(/\\left\b|\\right\b/g, "lr").replace(/\\([A-Za-z]+)/g, "$1");
    let shown = excerpt(formula[2], 80);
    if (notation === "typst") { try { shown = excerpt(convertFormula(formula[2], "typst"), 80); } catch { shown = excerpt(typstName(formula[2]), 80); } }
    const problem = formulaProblem(formula[1]);
    return `Formel lässt sich nicht setzen: ${notation === "typst" ? typstName(problem) : problem}. Formel: ${shown}`;
  }
  return plainRaw(message);
}

/** Englischer oder interner Rohtext (Bibliotheken, JavaScript) → deutscher Standardsatz; verständliche Meldungen bleiben */
const RAW_TEXT = /Cannot read|Cannot access|Cannot set|Unmatched|Unexpected token|Unexpected end|Expected [\x27"a-zA-Z&\\]|Got function|Unsupported|is not a function|is not defined|is not iterable|undefined|\bNaN\b|typst_token|\[object /;
export function plainRaw(message: string): string {
  return RAW_TEXT.test(message) ? "Die Formel oder der Aufbau ist unvollständig oder falsch geschrieben – fehlt nach ^ oder _ etwas, oder eine Klammer?" : message;
}

/** Das Wort „e“ in Ausdrücken (vars, where, Platzhalter): ist die Eulersche Zahl, keine Variable – Hinweis */
function eAsVariable(raw: unknown): string | null {
  const t = raw as { vars?: Record<string, unknown>; levels?: Record<string, { vars?: Record<string, unknown> } | undefined> };
  const defined = new Set([...Object.keys(t.vars ?? {}), ...Object.values(t.levels ?? {}).flatMap((l) => Object.keys(l?.vars ?? {}))]);
  if (defined.has("e")) return null;
  const E = /(?<![\p{L}\p{N}_.])e(?![\p{L}\p{N}_(])/u;
  let found: string | null = null;
  const check = (expr: unknown) => {
    if (found || typeof expr !== "string") return;
    const bare = expr.replace(/"[^"]*"|'[^']*'/g, '""');
    if (E.test(bare)) found = expr;
  };
  const walk = (value: unknown, key: string) => {
    if (typeof value === "string") {
      if (key === "$if" || key === "$each" || key === "where") check(value);
      for (const m of value.matchAll(/\{\{([^{}]+)\}\}/g)) check(m[1]);
    } else if (Array.isArray(value)) value.forEach((v) => walk(v, key));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, k);
  };
  for (const defs of [t.vars, ...Object.values(t.levels ?? {}).map((l) => l?.vars)]) for (const v of Object.values(defs ?? {})) check(typeof v === "number" ? String(v) : v);
  walk(raw, "");
  return found;
}

/** Ankreuzen/Sortieren/Zuordnen in der Vorlage ohne $shuffle (Hinweis) */
function unshuffled(raw: unknown): string[] {
  const found = new Set<string>();
  const names: Record<string, string> = { choice: "Ankreuzen", sort: "Sortieren", match: "Zuordnen" };
  const walk = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      if (typeof obj.t === "string" && names[obj.t] && obj.$shuffle !== true && !(obj.t === "choice" && Array.isArray(obj.cards)) && !(obj.t === "match" && obj.layout === "nested")) found.add(names[obj.t]);
      Object.values(obj).forEach(walk);
    }
  };
  walk((raw as { task?: unknown }).task);
  walk((raw as { levels?: unknown }).levels);
  return [...found];
}

/** Variablen, die nirgends vorkommen (weder in anderen Variablen, Bedingungen, $if/$each noch in {{…}}-Platzhaltern) */
function unusedVars(raw: unknown): string[] {
  const t = raw as { vars?: Record<string, unknown>; where?: unknown; levels?: Record<string, { vars?: Record<string, unknown>; where?: unknown; task?: unknown } | undefined> };
  const defs: [string, string][] = [];
  const add = (vars: Record<string, unknown> | undefined) => { for (const [name, src] of Object.entries(vars && typeof vars === "object" ? vars : {})) if (!name.startsWith("//")) defs.push([name, String(src)]); };
  add(t.vars);
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") add(spec.vars);
  const exprs: string[] = [];
  const addWhere = (list: unknown) => { if (Array.isArray(list)) for (const c of list) if (typeof c === "string") exprs.push(c); };
  addWhere(t.where);
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") addWhere(spec.where);
  const walk = (value: unknown, key: string) => {
    if (typeof value === "string") {
      if (key === "$if" || key === "$each") exprs.push(value);
      for (const m of value.matchAll(/\{\{([^{}]+)\}\}/g)) exprs.push(m[1]);
    } else if (Array.isArray(value)) value.forEach((v) => walk(v, key));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!k.startsWith("//")) walk(v, k);
  };
  walk((raw as { task?: unknown }).task, "");
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") walk(spec.task, "");
  const unquoted = (e: string) => e.replace(/"[^"]*"|'[^']*'/g, '""');
  const mentions = (name: string, e: string) => new RegExp(`(?<![\\p{L}\\p{N}_.])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])`, "u").test(unquoted(e));
  // benutzt = in Bedingungen/Platzhaltern oder in der Definition einer benutzten Variable
  const used = new Set<string>();
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name] of defs) {
      if (used.has(name)) continue;
      if (exprs.some((e) => mentions(name, e)) || defs.some(([other, src]) => other !== name && used.has(other) && mentions(name, src))) { used.add(name); changed = true; }
    }
  }
  const out: string[] = [];
  for (const [name] of defs) if (!name.startsWith("_") && name !== "i" && !used.has(name) && !out.includes(name)) out.push(name);
  return out;
}

/**
 * Variablen, die nur in einem Teil der Stufen vorkommen, obwohl die Stufen eigene Aufgaben haben (typisch nach „Aus eingebauter
 * Übung“: eine Änderung in Stufe 1 gilt nicht für Stufe 2 und 3). Liefert Hinweise wie „kommt in Stufe 2 und 3 nicht vor“.
 */
function levelOnlyVars(raw: unknown): { name: string; missing: string[] }[] {
  const t = raw as { vars?: Record<string, unknown>; task?: unknown; levels?: Record<string, { vars?: Record<string, unknown>; task?: unknown } | undefined> };
  const levels = Object.entries(t.levels ?? {}).filter(([k, spec]) => ["1", "2", "3"].includes(k) && spec && typeof spec === "object");
  if (levels.length < 2 || !levels.some(([, spec]) => spec!.task)) return [];
  const textOf = (value: unknown) => JSON.stringify(value ?? "");
  const mentions = (name: string, text: string) => new RegExp(`\\{\\{[^{}]*(?<![\\p{L}\\p{N}_.])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])[^{}]*\\}\\}`, "u").test(text);
  const names = new Set([...Object.keys(t.vars ?? {}), ...levels.flatMap(([, spec]) => Object.keys(spec!.vars ?? {}))].filter((n) => !n.startsWith("//") && !n.startsWith("_")));
  const out: { name: string; missing: string[] }[] = [];
  for (const name of names) {
    const usedIn = levels.filter(([, spec]) => mentions(name, textOf(spec!.task ?? t.task)) || Object.entries(spec!.vars ?? {}).some(([other, src]) => other !== name && typeof src === "string" && new RegExp(`(?<![\\p{L}\\p{N}_.])${name}(?![\\p{L}\\p{N}_])`, "u").test(src)));
    // nur Stufen, für die die Variable gilt: gemeinsame für alle, eigene nur für ihre Stufe
    const scope = levels.filter(([, spec]) => (t.vars && name in t.vars) || (spec!.vars && name in spec!.vars));
    const missing = scope.filter((l) => !usedIn.includes(l));
    if (usedIn.length > 0 && missing.length > 0) out.push({ name, missing: missing.map(([k]) => k) });
  }
  return out;
}

/** Platzhalter ({{…}}) oder $if/$each-Knoten: der Wert entsteht erst beim Einsetzen und lässt sich statisch nicht prüfen */
const dynamic = (v: unknown) => (typeof v === "string" && v.includes("{{")) || (!!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).some((k) => k.startsWith("$")));
/** true, wenn die letzte statische Prüfung (staticIssues) einen Aufbau fand, an dem die weiteren Prüfungen abstürzen würden */
let staticStructural = false;
const FIGURE_POINTS: Record<string, string[]> = { segment: ["from", "to"], circle: ["center"], arc: ["center"], angle: ["at", "a", "b"], point: ["at"], "right-angle": ["at", "a", "b"], text: ["at"], cuboid: ["at"], solid: ["at"] };
const FIGURE_KINDS = [...Object.keys(FIGURE_POINTS), "polygon", "cubes", "net"];
const shown = (v: unknown) => (typeof v === "string" ? `„${v.slice(0, 30)}“` : JSON.stringify(v)?.slice(0, 30));

/**
 * Aufbau der Unterobjekte einer Darstellung (Figur-Elemente, Punkte des Koordinatensystems, Äste, Tabellenzeilen, Zahlenstrahl,
 * Boxplot-Achse, Säulen) mit Editor-Begriffen – nur fest geschriebene Teile; Platzhalter und $if/$each werden übersprungen.
 */
function nestedIssues(obj: Record<string, unknown>, where: string, add: (where: string, message: string) => void, mark: () => void) {
  const bad = (message: string) => { add(where, message); mark(); };
  const point = (owner: string, name: string, v: unknown, required = true) => {
    if (v === undefined) { if (required) bad(`${owner}: der Punkt „${name}“ fehlt`); return; }
    if (dynamic(v)) return;
    if (!Array.isArray(v) || v.length !== 2) bad(`${owner}: „${name}“ muss ein Punkt [x, y] sein, nicht ${shown(v)}`);
  };
  const list = (owner: string, name: string, v: unknown): unknown[] | null => {
    if (v === undefined || dynamic(v)) return null;
    if (!Array.isArray(v)) { bad(`${owner}: „${name}“ muss eine Liste sein, nicht ${shown(v)}`); return null; }
    return v;
  };
  const items = (owner: string, name: string, v: unknown, each: (el: Record<string, unknown>, n: number, o: string) => void) => {
    const l = list(owner, name, v);
    l?.forEach((el, i) => {
      if (dynamic(el)) return;
      const o = `${owner}, Eintrag ${i + 1} (${name})`;
      if (!el || typeof el !== "object" || Array.isArray(el)) { bad(`${o} muss ein Objekt sein, nicht ${shown(el)}`); return; }
      each(el as Record<string, unknown>, i, o);
    });
  };
  const radius = (o: string, v: unknown) => {
    if (typeof v === "number" && !(v > 0)) bad(`${o}: Der Radius (r) muss größer als 0 sein, nicht ${textNumber(v)}`);
    else if (v !== undefined && !dynamic(v) && typeof v !== "number") bad(`${o}: „r“ muss eine Zahl sein, nicht ${shown(v)}`);
  };
  switch (obj.t) {
    case "figure":
      items("Figur", "items", obj.items, (el, i) => {
        const k = el.k;
        if (dynamic(k)) return;
        if (typeof k !== "string") { bad(`Figur-Element ${i + 1}: die Art (k) fehlt, z. B. "segment", "circle", "point"`); return; }
        if (!FIGURE_KINDS.includes(k)) { const hint = closest(k, FIGURE_KINDS); bad(`Figur-Element ${i + 1}: unbekanntes Figur-Element „${k}“${hint ? ` (meintest du „${hint}“?)` : ` (erlaubt: ${FIGURE_KINDS.join(", ")})`}`); return; }
        const who = `Figur-Element ${i + 1} (${k})`;
        for (const name of FIGURE_POINTS[k] ?? []) point(who, name, el[name]);
        if (k === "circle" || k === "arc") { if (el.r === undefined) bad(`${who}: der Radius (r) fehlt`); else radius(who, el.r); }
        if (k === "polygon") {
          if (el.points === undefined) bad(`${who}: die Eckpunkte (points) fehlen`);
          list(who, "points", el.points)?.forEach((p, n) => point(who, `points[${n + 1}]`, p));
        }
      });
      break;
    case "sketch":
      // Platzhalter ({{…}}, $if/$each): erst nach dem Einsetzen prüfbar
      if (!/\{\{|"\$(?:if|each)"/.test(JSON.stringify(obj))) for (const message of sketchProblems(obj as unknown as SketchContent)) bad(message);
      break;
    case "object":
      if (!dynamic(obj.name) && !(OBJECT_NAMES as readonly unknown[]).includes(obj.name)) { const hint = typeof obj.name === "string" ? closest(obj.name, OBJECT_NAMES) : null; bad(`Gegenstandsbild: unbekannter Gegenstand „${shown(obj.name)}“${hint ? ` (meintest du „${hint}“?)` : ` (erlaubt: ${OBJECT_NAMES.join(", ")})`}`); }
      break;
    case "coord":
      items("Koordinatensystem", "points", obj.points, (el, i) => point(`Koordinatensystem, Punkt ${i + 1}`, "at", el.at));
      items("Koordinatensystem", "polygons", obj.polygons, (el, i) => { const l = list(`Koordinatensystem, Vieleck ${i + 1}`, "points", el.points); if (el.points === undefined) bad(`Koordinatensystem, Vieleck ${i + 1}: die Eckpunkte (points) fehlen`); l?.forEach((p, n) => point(`Koordinatensystem, Vieleck ${i + 1}`, `points[${n + 1}]`, p)); });
      items("Koordinatensystem", "lines", obj.lines, (el, i) => { const l = list(`Koordinatensystem, Linienzug ${i + 1}`, "points", el.points); if (el.points === undefined) bad(`Koordinatensystem, Linienzug ${i + 1}: die Punkte (points) fehlen`); l?.forEach((p, n) => point(`Koordinatensystem, Linienzug ${i + 1}`, `points[${n + 1}]`, p)); });
      items("Koordinatensystem", "circles", obj.circles, (el, i) => { point(`Koordinatensystem, Kreis ${i + 1}`, "center", el.center); if (el.r === undefined) bad(`Koordinatensystem, Kreis ${i + 1}: der Radius (r) fehlt`); else radius(`Koordinatensystem, Kreis ${i + 1}`, el.r); });
      break;
    case "tree": {
      const branch = (v: unknown, owner: string, depth: number) => {
        items(owner, "children", v, (el, i) => {
          const who = `Baumdiagramm, Ast ${i + 1}${depth ? ` (Stufe ${depth + 1})` : ""}`;
          if (el.label === undefined) bad(`${who}: das Ergebnis am Knoten (label) fehlt`);
          else list(who, "label", el.label);
          if (el.p !== undefined) list(who, "p", el.p);
          if (el.end !== undefined) list(who, "end", el.end);
          if (el.children !== undefined && depth < 6) branch(el.children, who, depth + 1);
        });
      };
      branch(obj.children, "Baumdiagramm", 0);
      break;
    }
    case "table": {
      const cells = (row: unknown, r: number, what: string) => {
        if (dynamic(row)) return;
        if (!Array.isArray(row)) { bad(`Tabelle: ${what} ${r + 1} muss eine Liste von Zellen sein, nicht ${shown(row)}`); return; }
        row.forEach((cell, c) => { if (!dynamic(cell) && !Array.isArray(cell)) bad(`Tabelle: Zelle ${c + 1} muss eine Liste sein, z. B. ["Text"] oder [{"gap": …}]`); });
      };
      list("Tabelle", "rows", obj.rows)?.forEach((row, r) => cells(row, r, "Zeile"));
      if (Array.isArray(obj.head)) cells(obj.head, 0, "Kopfzeile");
      break;
    }
    case "numberline":
      if (obj.line && typeof obj.line === "object" && !Array.isArray(obj.line) && !dynamic(obj.line)) {
        const line = obj.line as Record<string, unknown>;
        for (const [name, label] of [["start", "Anfang"], ["end", "Ende"], ["step", "Schrittweite"], ["labelEvery", "Beschriftung alle …"]] as const) {
          if (line[name] === undefined) bad(`Zahlenstrahl: ${label} (line.${name}) fehlt`);
          else if (!dynamic(line[name]) && typeof line[name] !== "number") bad(`Zahlenstrahl: line.${name} muss eine Zahl sein, nicht ${shown(line[name])}`);
        }
      }
      break;
    case "chance": {
      const KINDS = ["urn", "die", "coin", "cards", "outcomes", "slots"];
      if (obj.devices === undefined) bad("Zufallsgeräte: die Liste der Geräte (devices) fehlt");
      items("Zufallsgeräte", "devices", obj.devices, (el, i) => {
        const who = `Zufallsgerät ${i + 1}`;
        if (dynamic(el.k)) return;
        if (typeof el.k !== "string" || !KINDS.includes(el.k)) { bad(`${who}: die Art (k) muss eine von ${KINDS.join(", ")} sein, nicht ${shown(el.k)}`); return; }
        if (el.k === "urn") { if (el.balls === undefined) bad(`${who} (urn): die Kugeln (balls) fehlen`); items(who, "balls", el.balls, (b, _n, o) => { if (typeof b.n !== "number" && !dynamic(b.n)) bad(`${o}: die Anzahl (n) fehlt`); if (b.color === undefined) bad(`${o}: die Farbe (color) fehlt`); }); }
        if (el.k === "outcomes") { list(who, "rows", el.rows); list(who, "cols", el.cols); if (el.rows === undefined || el.cols === undefined) bad(`${who} (outcomes): rows und cols (Beschriftungen) fehlen`); }
        if (el.k === "slots" && typeof el.n !== "number" && !dynamic(el.n)) bad(`${who} (slots): die Anzahl der Plätze (n) fehlt`);
      });
      break;
    }
    case "dist":
      if (obj.series === undefined) bad("Verteilung: die Reihen (series) fehlen");
      items("Verteilung", "series", obj.series, (el, _i, o) => {
        if (el.binom === undefined && el.values === undefined) bad(`${o}: binom {n, p} oder values (Wahrscheinlichkeiten) fehlt`);
        if (el.binom && typeof el.binom === "object" && !dynamic(el.binom)) { const b = el.binom as Record<string, unknown>; if (typeof b.n !== "number" && !dynamic(b.n)) bad(`${o}: binom.n fehlt`); if (typeof b.p !== "number" && !dynamic(b.p)) bad(`${o}: binom.p fehlt`); }
      });
      break;
    case "konten":
      if (!dynamic(obj.scale) && ![8, 10, 15].includes(obj.scale as number)) bad(`Energiekonten: scale muss 8, 10 oder 15 sein, nicht ${shown(obj.scale)}`);
      if (obj.stellen === undefined) bad("Energiekonten: die Stellen (stellen) fehlen");
      items("Energiekonten", "stellen", obj.stellen, (el, i) => {
        const draw = el.draw as Record<string, unknown> | undefined;
        if (draw && !dynamic(draw) && Array.isArray(draw.accounts) && Array.isArray(draw.answer) && draw.accounts.length !== draw.answer.length) bad(`Energiekonten, Stelle ${i + 1}: draw.accounts und draw.answer brauchen gleich viele Einträge`);
      });
      break;
    case "kaestchen":
      if (obj.draw === undefined && obj.n === undefined && obj.cells === undefined) bad("Kästchenstreifen: n, cells oder draw (mit n) fehlt");
      break;
    case "bewegung":
      if (!dynamic(obj.scene) && !(SCENE_IDS as readonly unknown[]).includes(obj.scene)) bad(`Bewegungsszene: unbekannte Szene ${shown(obj.scene)} (erlaubt: ${SCENE_IDS.join(", ")})`);
      break;
    case "arrowdiag":
      for (const name of ["left", "right", "arrows"]) if (obj[name] === undefined) bad(`Pfeildiagramm: „${name}“ fehlt`);
      list("Pfeildiagramm", "left", obj.left); list("Pfeildiagramm", "right", obj.right);
      list("Pfeildiagramm", "arrows", obj.arrows)?.forEach((a, n) => { if (!dynamic(a) && (!Array.isArray(a) || a.length !== 2)) bad(`Pfeildiagramm: Pfeil ${n + 1} muss ein Paar [links, rechts] (Indizes) sein, nicht ${shown(a)}`); });
      break;
    case "flow": {
      const chain = list("Energieflussdiagramm", "chain", obj.chain);
      if (obj.chain === undefined) bad("Energieflussdiagramm: die Kette (chain) fehlt");
      else if (chain && !chain.some(dynamic) && (chain.length < 3 || chain.length % 2 === 0)) bad("Energieflussdiagramm: die Kette beginnt und endet mit einem Pfeil (Pfeil, Kästchen, Pfeil …), also eine ungerade Zahl von Gliedern, mindestens 3");
      break;
    }
    case "boxplot":
      if (obj.axis && typeof obj.axis === "object" && !Array.isArray(obj.axis) && !dynamic(obj.axis)) {
        const axis = obj.axis as Record<string, unknown>;
        for (const [name, label] of [["min", "kleinster Wert"], ["max", "größter Wert"], ["step", "Schrittweite"]] as const) {
          if (axis[name] === undefined) bad(`Boxplot: ${label} der Achse (axis.${name}) fehlt`);
          else if (!dynamic(axis[name]) && typeof axis[name] !== "number") bad(`Boxplot: axis.${name} muss eine Zahl sein, nicht ${shown(axis[name])}`);
        }
      }
      break;
    case "bars": {
      const labels = list("Säulen", "labels", obj.labels), values = list("Säulen", "values", obj.values);
      if (labels && values && !labels.some(dynamic) && !values.some(dynamic) && labels.length !== values.length) bad(`Säulen: ${labels.length} Beschriftungen (labels), aber ${values.length} Werte (values) – es braucht gleich viele`);
      break;
    }
  }
}


/** Felder, die eine Liste von Objekten sein müssen (jeder Eintrag ein Objekt, nicht null/Zahl/Liste) */
const OBJECT_LISTS = ["children", "graphs", "labelGaps", "hlines", "vlines", "slopes", "draw", "mistakes", "worked", "polygons", "circles", "lines", "steps"];
/** Felder, die Text sein müssen */
const STRING_FIELDS = ["fn", "instruction", "hint", "explanation", "tex", "src", "alt", "caption", "math"];
/** Felder, die eine Liste sein müssen */
const ARRAY_FIELDS = ["slots", "children", "parts", "items", "hintShow", "worked", "calc"];

/**
 * Grundform der fest geschriebenen Aufgabe (ohne Zufallswerte prüfbar): Pflicht-Textfelder, Listen, null in Listen.
 * Solche Vorlagen lassen sich nie zeichnen – das Speichern lehnt sie ab, der Editor weist im JSON-Reiter darauf hin.
 * Inhaltliche Mängel (fehlende Antworten usw.) gehören nicht hierher.
 */
export function formErrors(raw: unknown): string[] {
  const out: string[] = [];
  const add = (where: string, message: string) => { if (out.length < 12) { const m = where ? `${where}: ${message}` : message; if (!out.includes(m)) out.push(m); } };
  const lit = (v: unknown) => !dynamic(v);
  const what = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "eine Liste" : typeof v === "string" ? `„${v.slice(0, 20)}“` : JSON.stringify(v)?.slice(0, 20));
  // Listen, in denen ein leerer Eintrag (null) nie sinnvoll ist (Tabellenzellen dürfen leer sein)
  const NO_NULL = new Set(["steps", "content", "intro", "hintShow", "nextShow", "show", "slots", "worked", "children", "parts", "label", "p", "end", "mistakes", "graphs", "labelGaps", "hlines", "vlines", "slopes", "draw", "polygons", "circles", "lines", "items", "calc"]);
  const walk = (value: unknown, where: string, depth: number, key = "") => {
    if (depth > 40) return;
    if (Array.isArray(value)) {
      value.forEach((item) => { if (item === null) { if (NO_NULL.has(key)) add(where, "ein Eintrag der Liste ist leer (null) – entfernen"); } else walk(item, where, depth + 1, key); });
      return;
    }
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    if ("$each" in obj && lit(obj.do) && obj.do !== undefined && typeof obj.do !== "object" && typeof obj.do !== "string") add(where, `Bei einer Wiederholung ($each) muss „do“ ein Objekt, eine Liste oder Text sein, nicht ${what(obj.do)}`);
    if (obj.t === "figure" && Array.isArray(obj.items)) obj.items.forEach((el) => { const k = (el as { k?: unknown } | null)?.k; if (lit(k) && k !== undefined && typeof k !== "string") add(where, `die Art eines Figur-Elements (k) muss Text sein, nicht ${what(k)}`); else if (lit(k) && typeof k === "string" && !FIGURE_KINDS.includes(k)) { const hint = closest(k, FIGURE_KINDS); add(where, `unbekanntes Figur-Element „${k}“${hint ? ` (meintest du „${hint}“?)` : ` (erlaubt: ${FIGURE_KINDS.join(", ")})`}`); }; });
    if (obj.t === "tree") {
      const branches = (list: unknown, d: number) => { if (Array.isArray(list) && d < 8) list.forEach((b) => { if (b && typeof b === "object" && !Array.isArray(b)) { const br = b as Record<string, unknown>; if (lit(br.label) && br.label !== undefined && !Array.isArray(br.label)) add(where, `Baumdiagramm: „label“ eines Asts muss eine Liste von Textteilen sein, z. B. ["Rot"], nicht ${what(br.label)}`); branches(br.children, d + 1); } }); };
      branches(obj.children, 0);
      if (lit(obj.pick) && obj.pick && typeof obj.pick === "object" && (obj.pick as { answer?: unknown }).answer === undefined) add(where, "Baumdiagramm: „pick“ braucht eine Liste richtiger Pfade (answer)");
    }
    if (obj.gap === "curve" && lit(obj.kind) && obj.kind !== undefined && !["line", "parabola", "exp", "sin", "poly"].includes(String(obj.kind))) add(where, `Kurvenfeld: „kind“ „${String(obj.kind)}“ gibt es nicht`);
    for (const [key, v] of Object.entries(obj)) {
      if (key.startsWith("//")) continue;
      if (key.startsWith("$")) { walk(v, where, depth + 1, key); continue; }
      if (key === "frac" && lit(v) && v && typeof v === "object" && !Array.isArray(v) && (!("num" in v) || !("den" in v))) add(where, "„frac“ braucht „num“ und „den“ (Zähler und Nenner)");
      if (v === undefined) continue;
      if (v === null) { add(where, `„${key}“ ist leer (null) – ausfüllen oder entfernen`); continue; }
      if (lit(v)) {
        if (STRING_FIELDS.includes(key) && typeof v !== "string") add(where, `„${key}“ muss Text sein, nicht ${what(v)}`);
        else if ((ARRAY_FIELDS.includes(key) || ((key === "p" || key === "end") && "label" in obj)) && !Array.isArray(v)) add(where, `„${key}“ muss eine Liste sein, nicht ${what(v)}`);
        else if (((key === "gap" && !("equals" in obj) && !("at" in obj)) || key === "before" || ((key === "label" || key === "text") && typeof obj.k === "string")) && typeof v !== "string") add(where, `„${key}“ muss Text sein, nicht ${what(v)}`);
        else if (key === "label" && typeof v !== "string" && !Array.isArray(v)) add(where, `„label“ muss Text oder eine Liste von Textteilen sein, nicht ${what(v)}`);
        else if (key === "frac" && typeof v !== "boolean" && (typeof v !== "object" || Array.isArray(v))) add(where, `„frac“ muss ein Bruch ({"num": …, "den": …}) sein, nicht ${what(v)}`);
        if (Array.isArray(v) && (OBJECT_LISTS.includes(key) || (key === "items" && obj.t === "figure"))) v.forEach((el) => { if (el !== null && lit(el) && (typeof el !== "object" || Array.isArray(el))) add(where, `in „${key}“ muss jeder Eintrag ein Objekt sein, nicht ${what(el)}`); });
        if (Array.isArray(v) && (key === "parts" || key === "label" || ((key === "p" || key === "end") && "label" in obj))) v.forEach((el) => { if (el !== null && lit(el) && typeof el !== "string" && (typeof el !== "object" || Array.isArray(el))) add(where, `in „${key}“ muss jeder Teil Text oder ein Objekt sein, nicht ${what(el)}`); });
      }
      walk(v, where, depth + 1, key);
    }
  };
  const t = raw as { task?: unknown; levels?: Record<string, { task?: unknown } | undefined> };
  const task = (task: unknown, prefix: string) => {
    if (task === undefined) return;
    if (!task || typeof task !== "object" || Array.isArray(task)) { add(prefix.replace(/, $/, ""), "Die Aufgabe (task) muss ein Objekt mit intro und steps sein"); return; }
    const tk = task as { intro?: unknown; steps?: unknown };
    if (tk.intro !== undefined && lit(tk.intro) && !Array.isArray(tk.intro)) add(`${prefix}Situation`, `Die Situation (intro) muss eine Liste von Darstellungen sein, nicht ${what(tk.intro)}`);
    walk(tk.intro, `${prefix}Situation`, 0, "intro");
    if (tk.steps !== undefined && lit(tk.steps) && !Array.isArray(tk.steps)) add(prefix.replace(/, $/, ""), `Die Schritte (steps) müssen eine Liste sein, nicht ${what(tk.steps)}`);
    if (Array.isArray(tk.steps)) tk.steps.forEach((step, i) => {
      const w = `${prefix}Schritt ${i + 1}`;
      if (step === null || (lit(step) && (typeof step !== "object" || Array.isArray(step)))) { add(w, `Der Schritt muss ein Objekt mit instruction und content sein, nicht ${what(step)}`); return; }
      const st = step as Record<string, unknown>;
      if (st.content !== undefined && lit(st.content) && !Array.isArray(st.content)) add(w, `„content“ muss eine Liste von Darstellungen sein, nicht ${what(st.content)}`);
      walk(step, w, 0);
    });
  };
  task(t.task, "");
  for (const [l, spec] of Object.entries(t.levels ?? {})) if (spec && typeof spec === "object") task(spec.task, `Stufe ${l}, `);
  return out;
}

/**
 * Statische Prüfung vor dem Probelauf (ohne Zufallswerte bestimmbar): unbekannte Darstellungen und Felder, Pflichtfelder,
 * Antwort-Nummern bei fest geschriebenen Optionen, leere richtige Antworten, Formeln ohne Platzhalter. Liefert [Ort, Meldung] –
 * so stehen alle diese Fehler gleich vollständig in der Liste, und der Probelauf wiederholt sie nicht.
 */
function staticIssues(raw: unknown, notation: "tex" | "typst"): [string, string][] {
  const out: [string, string][] = [];
  let structural = false;
  staticStructural = false;
  const seen = new Set<string>();
  const add = (where: string, message: string) => { const k = where + "|" + message; if (!seen.has(k)) { seen.add(k); out.push([where, message]); } };
  const literal = (v: unknown): v is string => typeof v === "string" && !v.includes("{{");
  const walk = (value: unknown, where: string) => {
    if (Array.isArray(value)) { value.forEach((v) => walk(v, where)); return; }
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    const keysOf = (known: readonly string[], what: string) => {
      for (const key of Object.keys(obj)) {
        if (known.includes(key) || key.startsWith("$") || key.startsWith("//")) continue;
        const hint = closest(key, known);
        add(where, `${what}: unbekanntes Feld „${key}“${misplacedAdvice(key, what) ?? (hint ? ` – meintest du „${hint}“?` : "")}`);
      }
    };
    if (literal(obj.t)) {
      const known = NODE_KEYS[obj.t];
      if (!known) add(where, `Unbekannte Darstellung „${obj.t}“${closest(obj.t, Object.keys(NODE_KEYS)) ? ` – meintest du „${closest(obj.t, Object.keys(NODE_KEYS))}“?` : ""}`);
      else {
        keysOf([...known, "keyAs"], `Darstellung „${obj.t}“`);
        for (const field of REQUIRED_KEYS[`t:${obj.t}`] ?? []) if (obj[field] === undefined) add(where, missingField(`Darstellung „${obj.t}“`, field));
      }
    }
    if (literal(obj.gap)) {
      const known = GAP_KEYS[obj.gap];
      const what = GAP_NAMES[obj.gap] ?? `Feld „${obj.gap}“`;
      if (!known) add(where, `Unbekannte Feldart „${obj.gap}“`);
      else {
        keysOf(known, what);
        for (const field of REQUIRED_KEYS[`gap:${obj.gap}`] ?? []) if (obj[field] === undefined) add(where, missingField(what, field));
      }
      if ((obj.gap === "term" || obj.gap === "equation" || obj.gap === "interval") && typeof obj.answer === "string" && !obj.answer.trim()) add(where, `${what}: Antwort fehlt`);
    }
    // Grundform der Felder und Aufbau der Unterobjekte (Figur-Elemente, Äste, Tabellenzeilen …) – so steht ein falscher Aufbau
    // vor dem Probelauf in der Liste, und kein Absturz der Prüfung ist die erste Rückmeldung
    const shapesOf = (kind: string, what: string) => {
      for (const [field, shape] of Object.entries(FIELD_SHAPES[kind] ?? {})) {
        if (dynamic(obj[field])) continue;
        const problem = shapeProblem(shape, field, obj[field], what);
        if (problem) { add(where, problem); structural = true; }
      }
    };
    if (literal(obj.t) && NODE_KEYS[obj.t]) { shapesOf(`t:${obj.t}`, `Darstellung „${obj.t}“`); nestedIssues(obj, where, add, () => { structural = true; }); }
    if (literal(obj.gap) && GAP_KEYS[obj.gap]) shapesOf(`gap:${obj.gap}`, GAP_NAMES[obj.gap] ?? `Feld „${obj.gap}“`);
    // Ankreuzen, Auswahl, Sortieren, Zuordnen mit fest geschriebenen Optionen: Antwort-Nummern prüfen
    const kind = obj.gap === "select" ? "select" : obj.t === "choice" || obj.t === "sort" || obj.t === "match" ? obj.t : null;
    if (kind) {
      const list = obj[kind === "sort" ? "items" : kind === "match" ? "right" : "options"];
      const fixed = Array.isArray(list) && list.every((x) => typeof x === "string");
      const answer = obj.answer;
      const answerFixed = kind === "select" ? typeof answer === "number" : Array.isArray(answer) && answer.every((a) => typeof a === "number");
      if (kind === "choice" && Array.isArray(answer) && answer.length === 0) add(where, "Ankreuzen: Markiere mindestens eine Option als richtig (die Liste der richtigen Antworten ist leer)");
      else if (fixed && answerFixed) {
        const bad = choiceProblem({ [kind === "sort" ? "items" : kind === "match" ? "right" : "options"]: list, answer, ...(kind === "select" ? { gap: "select" } : { t: kind }) });
        if (bad) add(where, bad);
      }
    }
    for (const [k, v] of Object.entries(obj)) if (!k.startsWith("$") && !k.startsWith("//")) walk(v, where);
  };
  const t = raw as { task?: unknown; levels?: Record<string, { task?: unknown } | undefined> };
  const walkTask = (task: unknown, prefix: string) => {
    const tk = task as { intro?: unknown; steps?: unknown } | undefined;
    if (!tk || typeof tk !== "object") return;
    walk(tk.intro, `${prefix}Situation`);
    if (Array.isArray(tk.steps)) tk.steps.forEach((step, i) => walk(step, `${prefix}Schritt ${i + 1}`));
  };
  walkTask(t.task, "");
  for (const [l, spec] of Object.entries(t.levels ?? {})) if (spec && typeof spec === "object" && spec.task) walkTask(spec.task, `Stufe ${l}, `);
  // Formeln ohne Platzhalter müssen sich setzen lassen (Typst: erst nach TeX umwandeln)
  const done = new Set<string>();
  eachFormula(raw, (f, at) => {
    // Längengrenze auch für TeX (Typst meldet sie beim Umwandeln): sehr lange Formeln machen Prüflauf und Editor langsam
    if (notation !== "typst" && f.length > 2000) { add(at, `Die Formel ist zu lang (${f.length.toLocaleString("de-DE")} Zeichen, höchstens 2.000) – auf mehrere Formeln verteilen. Formel: ${excerpt(f, 60)}`); return; }
    if (f.includes("{{") || done.has(f) || done.size > 200) return;
    done.add(f);
    let tex = f, problem: string | null = null;
    if (notation === "typst") { try { tex = convertFormula(f, "tex"); } catch (e) { problem = (e as Error).message; } }
    if (problem === null) {
      try { renderMath(tex.replace(/\\slot\{\d+\}/g, "1"), { throwOnError: true }); } catch (e) { problem = `Formel lässt sich nicht setzen: ${formulaProblem((e as Error).message)}. Formel: ${excerpt(f, 80)}`; }
    }
    if (problem !== null) add(at, problem);
  });
  staticStructural = structural;
  return out;
}

/**
 * Statische Prüfung vor dem Probelauf: Namen in Ausdrücken (vars, where, $if, $each, {{…}}), die es nicht gibt. So stehen alle
 * Tippfehler gleich in der Liste, nicht nur der erste Laufzeitfehler. Liefert [Ort, Meldung].
 */
function unknownNames(raw: unknown): [string, string, string][] {
  const t = raw as { vars?: Record<string, unknown>; where?: unknown; levels?: Record<string, { vars?: Record<string, unknown>; where?: unknown; task?: unknown } | undefined>; task?: unknown };
  const known = new Set<string>(RESERVED_NAMES);
  const addVars = (v: Record<string, unknown> | undefined) => { for (const n of Object.keys(v && typeof v === "object" ? v : {})) known.add(n); };
  addVars(t.vars);
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") addVars(spec.vars);
  // Namen aus $each ... as: "x" gelten überall (großzügig)
  const collectAs = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(collectAs);
    else if (value && typeof value === "object") { const o = value as Record<string, unknown>; if (typeof o.as === "string" && "$each" in o) known.add(o.as); known.add("it"); Object.values(o).forEach(collectAs); }
  };
  collectAs(t.task);
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") collectAs(spec.task);
  const out: [string, string, string][] = [], seen = new Set<string>();
  const check = (expr: string, where: string, context?: string) => {
    const bare = expr.replace(/"[^"]*"|'[^']*'/g, '""');
    for (const m of bare.matchAll(/(?<![\p{L}\p{N}_.])\p{L}[\p{L}\p{N}_]*/gu)) {
      if (known.has(m[0]) || seen.has(m[0])) continue;
      seen.add(m[0]);
      const isCall = bare[m.index! + m[0].length] === "(";
      // steht nur der Name im Platzhalter ({{zz}}), zeigt die Meldung den Satz darum statt des Namens noch einmal
      const shown = context && expr.trim() === m[0] ? excerpt(context, 60) : excerpt(expr, 60);
      out.push([where, `Unbekannte${isCall ? " Funktion" : " Variable"} „${m[0]}“ in „${shown}“ (${where})`, m[0]]);
    }
  };
  const walkVars = (v: Record<string, unknown> | undefined, where: string) => { for (const [n, src] of Object.entries(v && typeof v === "object" ? v : {})) if (!n.startsWith("//")) check(String(src), `${where} ${n}`); };
  walkVars(t.vars, "vars");
  const checkWhere = (list: unknown, where: string) => { if (Array.isArray(list)) list.forEach((c, i) => { if (typeof c === "string" && c.trim()) check(c, `${where}[${i + 1}]`); }); };
  checkWhere(t.where, "where");
  const walk = (value: unknown, key: string, path: string) => {
    if (typeof value === "string") {
      if (key === "$if" || key === "$each") check(value, describePath(path) || "Aufgabe");
      for (const m of value.matchAll(/\{\{([^{}]+)\}\}/g)) check(m[1], describePath(path) || "Aufgabe", value);
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(v, key, `${path}[${i}]`));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!k.startsWith("//")) walk(v, k, path ? `${path}.${k}` : k);
  };
  walk(t.task, "", "task");
  for (const [l, spec] of Object.entries(t.levels ?? {})) if (spec && typeof spec === "object") { walkVars(spec.vars, `Stufe ${l} vars`); checkWhere(spec.where, `Stufe ${l} where`); walk(spec.task, "", `levels.${l}.task`); }
  return out;
}

/** Alle Variablendefinitionen [Name, Ausdruck, Stufe oder ""] (gemeinsame und je Stufe) */
function varDefs(raw: unknown): [string, string, string][] {
  const t = raw as { vars?: Record<string, unknown>; levels?: Record<string, { vars?: Record<string, unknown> } | undefined> };
  const out: [string, string, string][] = [];
  const add = (vars: Record<string, unknown> | undefined, level: string) => { for (const [name, src] of Object.entries(vars && typeof vars === "object" ? vars : {})) if (!name.startsWith("//")) out.push([name, String(src), level]); };
  add(t.vars, "");
  for (const [l, spec] of Object.entries(t.levels ?? {})) if (spec && typeof spec === "object") add(spec.vars, l);
  return out;
}
const unquote = (e: string) => e.replace(/"[^"]*"|'[^']*'/g, '""');
const escapeRe = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentionsName = (name: string, e: string) => new RegExp(`(?<![\\p{L}\\p{N}_.])${escapeRe(name)}(?![\\p{L}\\p{N}_])`, "u").test(unquote(e));

/** Statische Hinweise zu Variablen: Selbstbezug, Hochzahlzeichen (a²) in Namen, durch 0 teilen bei Bereichen, die 0 enthalten */
function variableNotes(raw: unknown): { error: boolean; message: string; name?: string }[] {
  const out: { error: boolean; message: string; name?: string }[] = [];
  const t = raw as { where?: unknown; task?: unknown; levels?: Record<string, { where?: unknown; task?: unknown } | undefined> };
  const defs = varDefs(raw);
  const SUP = /[⁰¹²³⁴⁵⁶⁷⁸⁹]/;
  for (const [name, src, level] of defs) {
    const at = level ? ` (Stufe ${level})` : "";
    if (mentionsName(name, src)) out.push({ error: true, name, message: `Variable „${name}“${at} bezieht sich auf sich selbst („${excerpt(src, 40)}“) – eine Variable kann nur frühere Variablen benutzen; gib dem neuen Wert einen anderen Namen.` });
    if (SUP.test(name)) out.push({ error: false, message: `Variablenname „${name}“: Hochzahlzeichen (², ³) im Namen – Potenzen schreibt man im Ausdruck mit ^, z. B. a^2. Nenne die Variable a und schreibe {{a^2}}.` });
    else if (SUP.test(unquote(src))) out.push({ error: false, message: `In „${excerpt(src, 40)}“ steht ein Hochzahlzeichen (², ³) – Potenzen schreibt man mit ^, z. B. a^2.` });
  }
  // Teiler: Variable aus randint(lo, hi) mit lo ≤ 0 ≤ hi, die als Divisor vorkommt und nicht abgesichert ist
  const taskExprs: string[] = [];
  const conds: string[] = [];
  const addList = (list: unknown) => { if (Array.isArray(list)) for (const c of list) if (typeof c === "string") conds.push(c); };
  addList(t.where);
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") addList(spec.where);
  const walk = (value: unknown, key: string) => {
    if (typeof value === "string") {
      if (key === "$if") conds.push(value); // eine Fallunterscheidung kann die 0 auffangen
      for (const m of value.matchAll(/\{\{([^{}]+)\}\}/g)) taskExprs.push(m[1]);
    } else if (Array.isArray(value)) value.forEach((v) => walk(v, key));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!k.startsWith("//")) walk(v, k);
  };
  walk(t.task, "");
  for (const spec of Object.values(t.levels ?? {})) if (spec && typeof spec === "object") walk(spec.task, "");
  const defExprs = defs.map(([, src]) => src);
  // Schutz im Ausdruck selbst: a == 0 ? 0 : 12/a, a != 0 && 12/a > 2, a == 0 || 12/a > 2, a > 0 ? … (Vergleich der Variable mit einer Zahl und „?“ im selben Ausdruck)
  const guarded = (name: string, e: string) => {
    const x = unquote(e), n = escapeRe(name);
    return /\?|&&|\|\||\b(?:und|oder)\b/.test(x) && new RegExp(`(?<![\\p{L}\\p{N}_.])${n}(?![\\p{L}\\p{N}_(])\\s*(?:==|!=|≠|<>|<=|>=|<|>|≤|≥)|(?:==|!=|≠|<>|<=|>=|<|>|≤|≥)\\s*${n}(?![\\p{L}\\p{N}_(])`, "u").test(x);
  };
  // Stufen: eine Stufen-Variable überschreibt die gemeinsame; gewarnt wird nur, wenn in einer Stufe, in der die Variable gilt, die 0 möglich ist
  const levelKeys = Object.keys(t.levels ?? {});
  const scopes = levelKeys.length ? levelKeys : [""];
  const rangeOf = (name: string, level: string) => {
    const own = defs.find(([n, , l]) => n === name && l === level && level !== "");
    const def = own ?? defs.find(([n, , l]) => n === name && l === "");
    if (!def) return null;
    const range = /^\s*randint\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)\s*$/.exec(def[1]);
    return range && Number(range[1]) <= 0 && Number(range[2]) >= 0 ? def[1] : null;
  };
  const seen = new Set<string>();
  for (const [name] of defs) {
    if (seen.has(name)) continue;
    const zeroLevels = scopes.filter((l) => rangeOf(name, l) !== null);
    if (!zeroLevels.length) continue;
    const n = escapeRe(name);
    const divisor = new RegExp(`(?:/|÷|\\bmod\\s*\\(?[^,)]*,)\\s*${n}(?![\\p{L}\\p{N}_(])`, "u");
    // eine Bedingung (where / $if) fängt die 0 nur in der Aufgabe auf; in der Definition einer anderen Variable wird vorher gezogen
    const inDef = defExprs.some((e) => divisor.test(unquote(e)) && !guarded(name, e));
    const inTask = taskExprs.some((e) => divisor.test(unquote(e)) && !guarded(name, e));
    if (!inDef && !(inTask && !conds.some((c) => mentionsName(name, c) && /!=|≠|<>|[<>]|\bnot\b/.test(c)))) continue;
    seen.add(name);
    const src = rangeOf(name, zeroLevels[0])!;
    const only = zeroLevels.length < scopes.length && levelKeys.length ? `, nur in Stufe ${zeroLevels.join(", ")}` : "";
    out.push({ error: false, message: `Durch „${name}“ wird geteilt, aber „${name}“ kann 0 sein (${src.trim()}${only}) – in seltenen Zufallslagen gibt das einen Fehler. Ändere den Bereich (z. B. randint(1, 5)) oder sichere die Rechnung ab (${name} == 0 ? … : …). Eine Bedingung (where) schützt nicht, wenn eine andere Variable durch „${name}“ teilt – sie wird erst nach dem Ziehen aller Variablen geprüft.` });
  }
  return out;
}

/**
 * Platzhalter {{signed(…)}} direkt hinter einem Buchstaben, einer Zahl oder Klammer (ohne Rechenzeichen davor): ergibt signed(…) 0, steht dort
 * nur „0“ („x 0“ statt „x“). Liefert Ausdruck und umgebenden Text; der Probelauf wertet die Ausdrücke aus.
 */
function signedAfterTerm(raw: unknown): { expr: string; text: string; lead: string }[] {
  const out: { expr: string; text: string; lead: string }[] = [], seen = new Set<string>();
  const walk = (value: unknown, key: string) => {
    if (typeof value === "string") {
      for (const m of value.matchAll(/\{\{\s*(signed\([^{}]*\))\s*\}\}/g)) {
        const before = value.slice(0, m.index);
        // nur in Formeln ($…$ bzw. Felder tex/math): im Fließtext ist „Die Temperatur 0 Grad“ in Ordnung
        const inFormula = key === "tex" || key === "math" || (before.replace(/\{\{[^{}]*\}\}/g, "").replace(/\\\$/g, "").split("$").length - 1) % 2 === 1;
        if (inFormula && /[\p{L}\p{N})\]]\s*$/u.test(before) && !seen.has(m[1])) { seen.add(m[1]); out.push({ expr: m[1], text: value, lead: before.slice(before.lastIndexOf("}}") + 2).slice(-6) }); }
      }
    } else if (Array.isArray(value)) value.forEach((v) => walk(v, key));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!k.startsWith("//") && k !== "vars" && k !== "where") walk(v, k);
  };
  walk((raw as { task?: unknown }).task, "");
  walk((raw as { levels?: unknown }).levels, "");
  return out;
}

/** $each ohne „as“, dessen Inhalt weder it noch i benutzt: vermutlich fehlt der Name des Elements */
function eachWithoutAs(raw: unknown): string[] {
  const out: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (value && typeof value === "object") {
      const o = value as Record<string, unknown>;
      if ("$each" in o && o.as === undefined) {
        const body = JSON.stringify(o.do ?? null);
        const parts = [...body.matchAll(/\{\{([^{}]+)\}\}/g)].map((m) => unquote(m[1])).concat(typeof o.$if === "string" ? [o.$if] : []);
        if (!parts.some((e) => /(?<![\p{L}\p{N}_.])(?:it|i)(?![\p{L}\p{N}_])/u.test(e))) out.push(describePath(path) || "Wiederholung");
      }
      for (const [k, v] of Object.entries(o)) if (!k.startsWith("//")) walk(v, path ? `${path}.${k}` : k);
    }
  };
  walk((raw as { task?: unknown }).task, "task");
  for (const [l, spec] of Object.entries((raw as { levels?: Record<string, { task?: unknown } | undefined> }).levels ?? {})) if (spec && typeof spec === "object") walk(spec.task, `levels.${l}.task`);
  return out;
}

/** „$“ innerhalb eines Platzhalters {{…}}: die Formel-Grenzen stimmen dann nie – Formeln gehören außerhalb. Liefert [Ort, Auszug] */
function dollarInPlaceholder(raw: unknown): [string, string][] {
  const out: [string, string][] = [], seen = new Set<string>();
  const walk = (value: unknown, path: string) => {
    if (typeof value === "string") {
      for (const m of value.matchAll(/\{\{((?:(?!\}\})[\s\S])*)\}\}/g)) if (m[1].includes("$") && !seen.has(m[0])) { seen.add(m[0]); out.push([describePath(path) || "Aufgabe", m[0]]); }
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!k.startsWith("//") && !k.startsWith("$") && k !== "vars" && k !== "where") walk(v, path ? `${path}.${k}` : k);
  };
  walk((raw as { task?: unknown }).task, "task");
  for (const [l, spec] of Object.entries((raw as { levels?: Record<string, { task?: unknown } | undefined> }).levels ?? {})) if (spec && typeof spec === "object") walk(spec.task, `levels.${l}.task`);
  return out;
}

/** Namen aus der Namensliste, die fest in der Vorlage stehen (dann greift die Namenssperre nicht) – Hinweis */
function literalNames(raw: unknown): string[] {
  const found = new Set<string>();
  const walk = (value: unknown) => {
    if (typeof value === "string") {
      const text = value.replace(/\{\{[^{}]*\}\}/g, " ");
      for (const word of text.match(/\p{Lu}\p{Ll}+/gu) ?? []) if (FICTIONAL_NAMES.has(word)) found.add(word);
    } else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (k !== "vars" && k !== "where") walk(v);
  };
  walk((raw as { task?: unknown }).task);
  walk((raw as { levels?: unknown }).levels);
  return [...found];
}

/** Steht die Zahl als eigenes Wort im Text (nicht Teil einer längeren Zahl)? */
function mentions(text: string, value: number): boolean {
  const plain = text.replace(/-/g, "−");
  const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // auch Cent-/Nachkomma-Nullen: 160 ↔ „160,00“ (fix(c, 2)), 3,5 ↔ „3,50“
  const forms = new Set<string>([textNumber(value)]);
  for (let k = 1; k <= 3; k++) {
    if (Number(value.toFixed(k)) !== value) continue;
    const [whole, frac = ""] = textNumber(Number(Math.abs(value).toFixed(k))).split(",");
    forms.add((value < 0 ? "−" : "") + whole.replace(/^−/, "") + "," + (frac + "0".repeat(k)).slice(0, k));
  }
  return [...forms].flatMap((shown) => [shown, shown.replace(/[ \u202f\u00a0]/g, "")]).some((v) => new RegExp(`(?<![\\d,]|[\\d)\\]]\\s*[^\\s\\d:]{0,4}\\s*:\\s*|[/÷]\\s*)${esc(v)}(?!\\d|,\\d)`).test(plain));
}

/**
 * Tipp und Fehlerrückmeldungen dürfen die Lösung nicht nennen (`hint`: nur Hinweis – die Zahl kann zufällig auch als Teiler o. Ä.
 * vorkommen); Fehlerhinweise dürfen die richtige Antwort nicht treffen (`fail`).
 */
/** Lücken in Tabellen und Vierfeldertafeln eines Schritts → „Tabelle, Zeile 2, Spalte 3“ (Zählung wie im Editor: Kopf = Zeile 0 entfällt) */
function tableSpots(step: unknown): Map<object, string> {
  const out = new Map<object, string>();
  const cellsOf = (rows: unknown, name: string, offset: number) => {
    if (!Array.isArray(rows)) return;
    rows.forEach((row, r) => { if (Array.isArray(row)) row.forEach((cell, c) => { if (Array.isArray(cell)) for (const inline of cell) if (inline && typeof inline === "object" && "gap" in inline) out.set(inline, `${name}, Zeile ${r + 1 + offset}, Spalte ${c + 1}`); }); });
  };
  const walk = (value: unknown, depth: number) => {
    if (depth > 8 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach((v) => walk(v, depth + 1)); return; }
    const n = value as Record<string, unknown>;
    if (n.t === "table") { cellsOf(n.rows, "Tabelle", 0); cellsOf(n.head ? [n.head] : [], "Tabelle", -1); }
    else if (n.t === "fourfold") cellsOf(n.cells, "Vierfeldertafel", 0);
    else for (const v of Object.values(n)) walk(v, depth + 1);
  };
  walk(step, 0);
  return out;
}

/** Sichtbare Texte eines Inhalts (Textteile, Formeln, Beschriftungen, Zellen) ohne Felder, Antworten und Auswahloptionen */
function visibleTexts(value: unknown, out: string[] = [], depth = 0): string[] {
  if (depth > 12 || out.length > 400) return out;
  if (typeof value === "string") { out.push(value); return out; }
  if (Array.isArray(value)) { for (const v of value) visibleTexts(v, out, depth + 1); return out; }
  if (!value || typeof value !== "object" || "gap" in value) return out;
  // Baum und Vierfeldertafel: die gegebenen Wahrscheinlichkeiten/Anzahlen stimmen oft zufällig mit gesuchten Werten überein
  // (p = 0,5 am Gegenast) – dort warnte der Hinweis in jeder Probeaufgabe, ohne dass etwas verraten wird
  const kind = (value as { t?: unknown }).t;
  if (kind === "tree" || kind === "fourfold") return out;
  const SKIP = new Set(["answer", "mistakes", "options", "items", "right", "left", "hint", "explanation", "worked", "hintShow", "message", "next", "why", "accept", "alt", "src", "color", "t", "unit"]);
  for (const [k, v] of Object.entries(value)) if (!SKIP.has(k) && !k.startsWith("$")) visibleTexts(v, out, depth + 1);
  return out;
}

export function leakIssues(task: Task, failOuter: (where: string, message: string) => void, hintOuter: (where: string, message: string) => void = failOuter, skip: ReadonlySet<number> = new Set()) {
  task.steps.forEach((step, s) => {
    if (skip.has(s)) return;
    const where = `Schritt ${s + 1}`;
    const spots = tableSpots(step);
    for (const gap of collectGaps(step) as AnyGap[]) {
      // Felder in Tabellen/Vierfeldertafeln (auch aus $each-Zeilen): Zeile und Spalte nennen
      const spot = spots.get(gap as object);
      const fail = (w: string, m: string) => failOuter(w, spot ? `${m} (${spot})` : m);
      const hint = (w: string, m: string) => hintOuter(w, spot ? `${m} (${spot})` : m);
      if (!("gap" in gap)) {
        // Ankreuzen (Einfachauswahl): Fehlerhinweis auf eine richtige Option
        const node = gap as unknown as { t?: string; answer?: number[]; multiple?: boolean; mistakes?: { option: number }[] };
        if (node.t === "choice" && !node.multiple) for (const m of node.mistakes ?? []) if (node.answer?.includes(m.option)) fail(where, "Ankreuzen: ein Fehlerhinweis gehört zur richtigen Option");
        continue;
      }
      // Aufgabentext (Darstellungen des Schritts und Situation): auch dort darf die Lösung nicht stehen
      const shownText = visibleTexts(step.content).join(" "), introText = visibleTexts(task.intro).join(" ");
      const texts: [string, string][] = [["Tipp", step.hint], ["Arbeitsauftrag", step.instruction], ["Aufgabentext", shownText], ["Situation", introText]];
      // Text-Lösungen (Option einer Auswahl, Term, Gleichung) im Tipp
      const said = (answer: string) => answer.trim().length >= 3 && step.hint.replace(/\s+/g, "").includes(answer.replace(/\s+/g, ""));
      const saidShown = (answer: string) => answer.trim().length >= 3 && [shownText, introText].some((text) => text.replace(/\s+/g, "").includes(answer.replace(/\s+/g, "")));
      if (gap.gap === "select" && said(gap.options[gap.answer] ?? "")) hint(where, `Tipp nennt vielleicht die richtige Option „${gap.options[gap.answer]}“`);
      if ((gap.gap === "term" || gap.gap === "equation") && said(gap.answer)) hint(where, `Tipp nennt vielleicht die Lösung „${gap.answer}“`);
      if ((gap.gap === "term" || gap.gap === "equation") && saidShown(gap.answer)) hint(where, `Der Aufgabentext nennt vielleicht die Lösung „${gap.answer}“`);
      if (gap.gap === "number" && !gap.blank && !gap.free) {
        // Fehlerhinweis auf die richtige Antwort: mit Nummer des Hinweises (statt der allgemeinen Meldung des Selbsttests)
        for (const [i, m] of (gap.mistakes ?? []).entries()) {
          if (typeof m.value !== "number") continue;
          if (Math.abs(m.value - gap.answer) < 1e-9) fail(where, `Zahlenfeld: Typischer Fehler ${i + 1} hat den Fehlerwert ${textNumber(m.value)} – das ist die richtige Antwort`);
          else { try { if (checkGap(gap, { kind: "number", text: formatInput(m.value) }).status === "ok") fail(where, `Zahlenfeld: Typischer Fehler ${i + 1} (Fehlerwert ${textNumber(m.value)}) gilt als richtig – wegen der erlaubten Abweichung oder Rundung; wähle einen anderen Wert`); } catch { /* unlesbar */ } }
        }
      }
      if (gap.gap === "number" && !gap.blank && !gap.free && (Math.abs(gap.answer) >= 10 || !Number.isInteger(gap.answer))) {
        for (const m of gap.mistakes ?? []) for (const [name, text] of [["Rückmeldung", m.message], ["So kommst du weiter", m.next], ["Was ist passiert", m.why]] as [string, string | undefined][]) if (text) texts.push([`Typischer Fehler (${name})`, text]);
        for (const [name, text] of texts) if (text && mentions(text, gap.answer)) hint(where, `${name} nennt vielleicht die Lösung ${textNumber(gap.answer)} – prüfen (kann auch Zufall sein)`);
      }
      // Fehlerhinweise, die als richtig gelten (Zahl prüft lint.selftest.ts schon)
      if (gap.gap === "select") for (const m of gap.mistakes ?? []) if (m.option === gap.answer) fail(where, `Auswahl: Fehlerhinweis „${m.message}“ gehört zur richtigen Option`);
      const probe = (kind: "term" | "equation" | "interval", text: string | undefined, message: string) => {
        if (!text) return;
        try { if (checkGap(gap, { kind, text } as never).status === "ok") fail(where, `${GAP_NAMES[gap.gap] ?? gap.gap}: Fehlerhinweis „${message}“ gilt als richtige Antwort`); } catch { /* unlesbar – meldet die Formprüfung */ }
      };
      if (gap.gap === "term") for (const m of gap.mistakes ?? []) probe("term", m.term, m.message);
      if (gap.gap === "equation") for (const m of gap.mistakes ?? []) probe("equation", m.equation, m.message);
      if (gap.gap === "interval") for (const m of gap.mistakes ?? []) probe("interval", m.interval, m.message);
    }
  });
}

/**
 * Grund eines Absturzes der Prüfung in Worten: JavaScript-Meldungen („x.map is not a function“, „Cannot read properties of
 * undefined (reading 'length')“) nennen das Feld, das den falschen Typ hat – für Autor:innen übersetzt.
 */
export function abortReason(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const LIST_METHODS = /^(?:forEach|map|filter|some|every|find|findIndex|flatMap|reduce|slice|join|includes|indexOf|concat|push|length|entries|keys|values)$/;
  // interne Namen (forEach, parts …) durch Editor-Begriffe ersetzen
  const term = (name: string) => { const t = FIELD_TERMS[name]; return t ? `„${t.replace(/\*$/, "")} (${name})“` : `„${name}“`; };
  const reading = /Cannot read propert(?:y|ies) of (?:undefined|null) \(reading '([^']+)'\)/.exec(message);
  if (reading) {
    if (/^\d+$/.test(reading[1]) || LIST_METHODS.test(reading[1])) return "eine Liste ist leer oder fehlt an einer Stelle der Aufgabe (oder ein Eintrag darin hat den falschen Aufbau) – prüfe die Felder, die in den Meldungen davor genannt sind";
    return `das Feld ${term(reading[1])} wird gebraucht, fehlt aber an einer Stelle der Aufgabe (oder ein umgebendes Feld ist leer bzw. hat den falschen Aufbau) – prüfe die Felder, die in den Meldungen davor genannt sind`;
  }
  const notFn = /(?:\.|^)([A-Za-z_$][\w$]*) is not a function/.exec(message);
  if (notFn) return LIST_METHODS.test(notFn[1]) ? "ein Feld, das eine Liste sein muss (z. B. die Zeilen oder Zellen einer Tabelle, die Textteile), ist keine Liste – erwarteter Typ steht in der Feldbeschreibung" : `ein Feld ${term(notFn[1])} ist keine Liste bzw. kein Text, wie es die Darstellung verlangt (erwarteter Typ steht in der Feldbeschreibung)`;
  const iterable = /([A-Za-z_$][\w$.]*) is not iterable/.exec(message);
  if (iterable) return `ein Feld ${term(iterable[1].split(".").pop()!)} muss eine Liste sein`;
  return plainRaw(message).replace(/^Die Formel oder der Aufbau/, "Ein Feld hat den falschen Aufbau oder die Formel");
}

export function testTemplate(raw: unknown, { id = "werkstatt-test", seeds = 40, varietyTries = 120, deadlineMs = TEST_DEADLINE_MS }: { id?: string; seeds?: number; varietyTries?: number; deadlineMs?: number } = {}): TemplateReport {
  const errors: TemplateIssue[] = [];
  const warnings: TemplateIssue[] = [];
  // Gleichartige Meldungen (gleicher Typ, gleiche Stufe und gleicher Schritt) nur einmal, mit „(in N Proben)“ –
  // Zahlen, Zitate im Text und Beispielnummern zählen nicht. Hat die Vorlage nur eine gemeinsame Aufgabe, zählt auch die Stufe nicht.
  const groups = new Map<string, { issue: TemplateIssue; probes: Set<string>; scope: string; example?: { level: number; seed: number } }>();
  const attempted = new Map<number, number>(); // Stufe → versuchte Probeaufgaben
  const sharedTask = !Object.values((raw as { levels?: Record<string, { task?: unknown } | undefined> }).levels ?? {}).some((l) => l?.task);
  // Ortsnummern (Typischer Fehler 2, Option 3 …) unterscheiden Stellen; alle anderen Zahlen und Zitate nicht
  const NUMBER = /(?<!(?:Fehler|Option|Karte|Zeile|Feld|Darstellung|Textteil|Schritt|Stufe|Eintrag|Bedingung|Gruppe|Platz) )−?\d+([.,]\d+)?/g;
  const push = (issue: TemplateIssue) => {
    const step = /Schritt \d+/.exec(issue.where)?.[0] ?? "";
    const level = /Stufe (\d+)/.exec(issue.where)?.[1] ?? "";
    const probe = /Beispiel (\d+)/.exec(issue.where)?.[1];
    const stufe = sharedTask && step ? "" : level ? `Stufe ${level}` : "";
    // Zitate zählen nicht – außer bei „Unbekannte Variable „x““: zwei Tippfehler sind zwei Meldungen
    const named = /^(?:.*: )?Unbekannte (?:Variable|Funktion) „/.test(issue.message);
    const key = issue.level + stufe + step + (named ? issue.message : issue.message.replace(/\((Tabelle|Vierfeldertafel), Zeile \d+, Spalte \d+\)/g, "($1)").replace(/Beispiel \d+/g, "").replace(/„[^“]*“/g, "„…“").replace(NUMBER, "#"));
    const known = groups.get(key);
    if (known) { if (probe) known.probes.add(`${level}:${probe}`); return; }
    if (issue.level === "error" ? errors.length >= MAX_ERRORS : warnings.length >= MAX_WARNINGS) return;
    const entry = { issue: { ...issue }, probes: new Set<string>(probe ? [`${level}:${probe}`] : []), scope: stufe ? level : "", ...(probe && level ? { example: { level: Number(level), seed: Number(probe) } } : {}) };
    groups.set(key, entry);
    (issue.level === "error" ? errors : warnings).push(entry.issue);
  };
  const shape = [...shapeErrors(raw), ...formErrors(raw)];
  if (shape.length) return { ok: false, issues: shape.map((message) => ({ level: "error", where: "", message })), variety: [], samples: [] };
  const template = normalizeTemplate(raw as WorkshopTemplate);
  const def = templateBlockDef(id, template);
  const split = (where: string) => {
    const m = /^(Stufe \d+, Beispiel \d+)(?: Schritt (\d+))?$/.exec(where);
    // „Stufe 2, Schritt 1 (Beispiel 7)“ – das erste Beispiel, in dem es auftrat
    const m2 = m ? /^(Stufe \d+), Beispiel (\d+)$/.exec(m[1]) : null;
    return m && m2 ? `${m2[1]}${m[2] ? `, Schritt ${m[2]}` : ""} (Beispiel ${m2[2]})` : where;
  };
  const notation = (raw as { notation?: unknown }).notation === "typst" ? "typst" : "tex";
  // schon statisch gemeldet (vor dem Probelauf): Laufzeitfehler mit derselben Ursache fallen weg – aber nur dieselbe Ursache
  // (dieselben Namen, derselbe Schritt): andere Fehler an anderer Stelle bleiben sichtbar
  const staticNames = new Set<string>();
  const staticCore: { level: string; step: string; core: string }[] = [], staticFormulas = new Set<string>();
  const followUps: { level: string; step: string; re: RegExp }[] = [];
  const core = (m: string) => { const i = m.indexOf(": "); return i > 0 && m.slice(0, i).includes("›") ? m.slice(i + 2) : m; };
  const stepOf = (where: string) => ({ level: /Stufe (\d+)/.exec(where)?.[1] ?? "", step: /Schritt (\d+)/.exec(where)?.[1] ?? "" });
  let dollarFound = false; // „$“ im Platzhalter gemeldet: die Folgefehler (Platzhalter nicht ersetzt, ungerade $, Notation) entfallen
  let structural = false; // statisch ein Aufbaufehler gefunden: der Absturz der Prüfung danach ist nur Folge
  const fail = (where: string, message: string) => {
    const unknownName = /^(?:.*: )?Unbekannte (?:Variable|Funktion) „([^“]+)“/.exec(message)?.[1];
    if (unknownName !== undefined && staticNames.has(unknownName)) return; // steht schon vollständig in der Liste oben
    const shown = friendly(message, notation);
    if (structural && shown !== null && /^(?:Prüfung abgebrochen|Die Prüfung der Fehlerhinweise ist abgebrochen|Der Aufbau der Aufgabe stimmt nicht)/.test(shown)) return;
    if (dollarFound && shown !== null && /^Platzhalter nicht ersetzt|ungerade Zahl von \$|steht TeX \(z\. B\.|steht Typst-Schreibweise|Formel lässt sich nicht setzen/.test(shown)) return;
    const at = stepOf(where);
    const sameSpot = (f: { level: string; step: string }) => (!f.step || f.step === at.step) && (!f.level || f.level === at.level);
    if (shown !== null && (staticCore.some((f) => f.core === core(shown) && sameSpot(f)) || followUps.some((f) => f.re.test(shown) && at.step === f.step && (!f.level || f.level === at.level)) || (shown.startsWith("Formel lässt sich nicht setzen: ") && staticFormulas.has(shown.split(". Formel: ")[0])))) return;
    if (shown !== null) push({ level: "error", where: split(where), message: shown });
  };
  const warn = (raw: string) => {
    // Zahlen in deutscher Schreibweise (3,5 statt 3.5, echtes Minus)
    const text = raw.replace(/(nicht glattes Ergebnis \()(-?)(\d+)\.(\d+)\)/, (_m, pre: string, minus: string, whole: string, frac: string) => `${pre}${minus ? "−" : ""}${whole},${frac})`);
    // Hinweise aus dem Selbsttest tragen ihren Ort vorn („Stufe 1, Beispiel 3 Schritt 1: …“)
    const m = /^(Stufe \d+, Beispiel \d+(?: Schritt \d+)?): (.*)$/.exec(text);
    push({ level: "warning", where: m ? split(m[1]) : "", message: m ? m[2] : text });
  };
  displayNotation = notation;
  if (notation === "typst") indexTypstOriginals(raw); else typstOriginals = [];
  let remap = (text: string) => text; // Schrittnummern zurückrechnen, wenn kaputte Schritte weggelassen wurden
  const { checkTaskCore } = createTaskChecker((at, message) => fail(remap(at), message), (message) => warn(remap(message)), { strict: true });
  const typst = typstInTex(raw);
  for (const { f, at } of typst.hard) push({ level: "error", where: at, message: `In „${excerpt(f, 60)}“ steht Typst-Schreibweise (frac(…), sqrt(…), hat(…) …), die Vorlage ist aber auf TeX eingestellt. Schreibe TeX (\\frac{…}{…}, \\sqrt{…}, \\hat{…}) oder schalte oben auf Typst um.` });
  for (const { f, at } of typst.soft) push({ level: "warning", where: at, message: `In „${excerpt(f, 60)}“ steht vermutlich Typst-Schreibweise (dot, RR, alpha, in, <=, !=, ->, x^(2), "Text"). In TeX: \\cdot, \\mathbb{R}, \\alpha, \\in, \\le, \\neq, \\to, x^{2}, \\text{Text}. Oder oben auf Typst umschalten.` });
  for (const { f, at } of typstSubscriptCalls(raw)) push({ level: "warning", where: at, message: `In „${f}“ wird der Index mit der folgenden Klammer zusammengezogen (P_A(B) ist P mit Index A(B)). Schreibe P_A (B) mit Leerzeichen oder P_(A)(B).` });
  const rt = raw as { vars?: Record<string, unknown>; levels?: Record<string, { vars?: Record<string, unknown> } | undefined> };
  if ([rt.vars, ...Object.values(rt.levels ?? {}).map((l) => l?.vars)].some((v) => v && Object.hasOwn(v, "i")) && JSON.stringify(raw).includes('"$each"')) push({ level: "warning", where: "", message: "Die Variable „i“ wird in Wiederholungen ($each) von der Nummer i überdeckt (außer mit as: \"i\"). Nenne sie anders." });
  const dollars = dollarInPlaceholder(raw);
  dollarFound = dollars.length > 0;
  const fixed = staticIssues(raw, notation).filter(([, message]) => !(dollarFound && /steht TeX \(z\. B\.|steht Typst-Schreibweise|Formel lässt sich nicht setzen|ungerade Zahl von \$/.test(message)));
  structural = staticStructural;
  for (const [where, message] of fixed) {
    staticCore.push({ ...stepOf(where), core: core(message) });
    if (message.startsWith("Formel lässt sich nicht setzen: ")) staticFormulas.add(message.split(". Formel: ")[0]);
    if (/answer|Antwort|Markiere/.test(message)) followUps.push({ ...stepOf(where), re: /Einfachauswahl mit mehreren|Antwort ungültig|Musterlösung|answer\) fehlt|answer fehlt|Antwort fehlt|^Ankreuzen: answer|Pflichtfeld „answer“/ });
    push({ level: "error", where, message });
  }
  const locationOf = (w: string) => (/vars/.test(w) ? "Variablen" : /where/.test(w) ? "Bedingungen" : /^Schritt \d+/.exec(w)?.[0] ?? "");
  for (const [w, message, name] of unknownNames(raw)) { staticNames.add(name); push({ level: "error", where: locationOf(w), message: /[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(name) ? `${message} – Hochzahlen schreibt man mit ^, z. B. a^2` : message }); }
  const errorVars = new Set<string>(); // Variablen mit eigenem Fehler: die Ziehungswarnung dazu wäre doppelt
  for (const note of variableNotes(raw)) { if (note.name) { staticNames.add(note.name); if (note.error) errorVars.add(note.name); } push({ level: note.error ? "error" : "warning", where: "Variablen", message: note.message }); }
  for (const at of eachWithoutAs(raw)) push({ level: "warning", where: at, message: "Wiederholung ($each) ohne Namen (as): das Element heißt dann „it“, hier wird es aber nicht benutzt. Mit as einen Namen vergeben, z. B. as: \"k\", und im Inhalt {{k}} schreiben." });
  for (const name of unusedVars(raw)) push({ level: "warning", where: "Variablen", message: `Variable „${name}“ wird nirgends verwendet – entfernen oder mit {{${name}}} einsetzen.` });
  for (const { name, missing } of levelOnlyVars(raw)) push({ level: "warning", where: "Variablen", message: `Variable „${name}“ kommt in Stufe ${missing.join(" und ")} nicht vor – diese Stufe${missing.length > 1 ? "n haben" : " hat"} eine eigene Aufgabe; Änderungen in einer Stufe gelten nicht für die anderen.` });
  const eUse = eAsVariable(raw);
  if (eUse) push({ level: "warning", where: "", message: `„e“ in „${excerpt(eUse, 60)}“ ist die Eulersche Zahl (2,718…) und keine Variable. Wenn du eine eigene Größe meinst, definiere sie unter den Variablen (vars) mit einem anderen Namen.` });
  for (const [at, text] of dollars) push({ level: "error", where: at, message: `Im Platzhalter steht ein $ („${excerpt(text, 60)}“) – Formeln gehören außerhalb von {{…}}. Lass im Platzhalter nur Text stehen (z. B. ' sowie ') und setze die Formel mit $…$ dahinter, ggf. in einem eigenen Textteil mit $if.` });
  for (const kind of unshuffled(raw)) push({ level: "warning", where: "", message: `${kind}: Der Haken „bei jeder Aufgabe mischen“ ist aus ("$shuffle": true) – die richtige Lösung steht dann immer an derselben Stelle.` });
  for (const name of literalNames(raw)) push({ level: "warning", where: "", message: `Der Name „${name}“ steht fest im Text – mit {{name("f")}} bzw. name("m") wählen, sonst greift die Namenssperre nicht.` });
  for (const { at, message } of [...typstFormulaWarnings(raw), ...typstVarFormulaWarnings(raw)]) push({ level: "warning", where: at, message });
  for (const level of templateLevels(template)) {
    const label = template.levels[String(level) as "1"]?.label;
    if (typeof label !== "string" || !label.trim()) push({ level: "warning", where: `Stufe ${level}`, message: `Die Beschreibung der Stufe (label) fehlt – eine kurze Beschreibung der Stufe (z. B. „Zahlen bis 100“) hilft Lehrkräften bei der Auswahl.` });
  }
  const levelNumbers = templateLevels(template);
  if (levelNumbers.length && levelNumbers.some((l, i) => l !== i + 1)) push({ level: "error", where: "", message: `Stufen müssen lückenlos ab 1 sein (vorhanden: ${levelNumbers.join(", ")}) – Stufe 1 anlegen bzw. die fehlende Stufe ergänzen.` });
  const variety: TemplateReport["variety"] = [];
  const samples: TemplateReport["samples"] = [];
  const started = Date.now();
  const late = () => Date.now() - started > deadlineMs;
  let aborted = false;
  // welche $if-Zweige kommen in den Proben vor?
  const trace: IfTrace = new Map();
  setIfTrace(trace);
  const problems: StepProblem[] = [];
  setProblemSink(problems);
  const signedSpots = signedAfterTerm(raw), signedWarned = new Set<string>();
  let deadLevels = 0; // Stufen, in denen keine einzige Aufgabe entstand: $if-Zweige dieser Stufe wurden nie ausgewertet
  const draws: DrawTrace = { calls: 0, failures: new Map() };
  setDrawTrace(draws);
  try {
  for (const level of templateLevels(template)) {
    let generated = 0;
    for (let seed = 1; seed <= seeds && !aborted; seed++) {
      if (late()) { aborted = true; break; }
      attempted.set(level, (attempted.get(level) ?? 0) + 1);
      const where = `Stufe ${level}, Beispiel ${seed}`;
      let task: Task;
      try {
        task = generateTask(def, level, createRng(seed * 7919 + level));
      } catch (error) {
        if ((error as Error).message === TIMED_OUT) { aborted = true; break; } // Notbremse der Wandzeit: ganzer Lauf abgebrochen
        // Aufbaufehler eines Schritts (vorher gesammelt): sie sind die Ursache, der Absturz beim Fertigstellen nur Folge
        if (problems.length) { for (const problem of problems) fail(problem.step >= 0 ? `${where} Schritt ${problem.step + 1}` : where, problem.message); continue; }
        fail(where, (error as Error).message);
        if ((error as { costly?: boolean }).costly) break; // weitere Beispiele wären ebenso zu aufwendig
        continue;
      }
      // unzumutbare Maße (Millionen Markierungen, Schrittweite 0 …): nicht prüfen, nicht als Beispiel zeigen – die Vorschau würde hängen
      const limits = taskLimitProblems(task);
      if (limits.length) {
        const origins0 = lastStepOrigins();
        for (const { step, message } of limits) fail(step < 0 ? `${where} Situation` : `${where} Schritt ${(origins0.length === task.steps.length ? origins0[step] ?? step : step) + 1}`, message);
        continue;
      }
      generated++;
      if (signedSpots.length) {
        const env = lastDrawEnv();
        if (env) for (const spot of signedSpots) {
          if (signedWarned.has(spot.expr)) continue;
          try { if (evaluate(spot.expr, env, createRng(1)) === "0" && JSON.stringify(task).replace(/\s+/g, "").includes(JSON.stringify(spot.lead + "0").slice(1, -1).replace(/\s+/g, ""))) { signedWarned.add(spot.expr); push({ level: "warning", where, message: `„{{${spot.expr}}}“ ergibt bei ${[...env].filter(([n, v]) => typeof v === "number" && !n.startsWith("_") && n !== "level").slice(0, 3).map(([n, v]) => `${n} = ${textNumber(v as number)}`).join(", ") || "manchen Werten"} nur „0“ – im Text steht dann z. B. „${excerpt(spot.text.replace(/\{\{[^{}]*\}\}/g, "0"), 30)}“. Ersetze es durch polytex([1, …]) oder blende den Teil mit einer Bedingung aus (z. B. c != 0).` }); } } catch { /* anderer Fehler: meldet der Probelauf */ }
        }
      }
      if (samples.every((s) => s.level !== level)) samples.push({ level, task });
      // Schritt der Vorlage (Nummer wie im Editor) zu jedem erzeugten Schritt: fällt einer per $if weg, verschiebt sich sonst die Zählung
      const origins = lastStepOrigins();
      const ed = (n: number) => (origins.length === task.steps.length ? origins[n - 1] ?? n - 1 : n - 1) + 1;
      const editorSteps = (text: string) => text.replace(/Schritt (\d+)/g, (_m, n: string) => `Schritt ${ed(Number(n))}`);
      const leftover = JSON.stringify(task).match(/\{\{[^}]*\}\}?/);
      // ungeschlossen ({{a ohne }}): nur das Stück bis zum Ende des Texts zeigen (nicht den JSON-Rest dahinter), Ursache nennen
      const open = leftover && !leftover[0].endsWith("}}") ? /^\{\{(?:[^"\\]|\\.)*/.exec(leftover[0])?.[0].slice(0, 40) : undefined;
      if (open !== undefined) fail(where, `Platzhalter ohne Ende: „${open}“ – es fehlt das schließende }}`);
      else if (leftover) fail(where, `Platzhalter nicht ersetzt: ${leftover[0]}${/\{\{[^}]*[{][^}]*\}\}|\{\{[^{]*[}]/.test(leftover[0]) || /[{}]/.test(leftover[0].slice(2, -2)) ? " – Ursache: geschweifte Klammern { } innerhalb von {{…}} (auch in Text in Anführungszeichen) lassen sich nicht schreiben; den Text mit den Klammern in den Satz schreiben oder anders formulieren" : ""}`);
      // Jeder Schritt wird für sich geprüft: ein kaputter Schritt verdeckt nie die Fehler der anderen
      const info = { steps: new Set<number>(), other: false };
      // Aufbaufehler einzelner Schritte (Auswahl ohne passende Antwort …): gemeldet, der Schritt gilt als kaputt
      for (const problem of problems) {
        if (problem.step >= 0) { fail(`${where} Schritt ${problem.step + 1}`, problem.message); origins.forEach((o, s) => { if (o === problem.step) info.steps.add(s); }); }
        else { fail(where, problem.message); info.other = true; }
      }
      const reported = new Set(info.steps);
      try {
        structureIssues(task, (at, message) => { const n = /Schritt (\d+)/.exec(at)?.[1]; if (n && reported.has(Number(n) - 1)) return; fail(at ? `${where} ${editorSteps(at)}` : where, message); }, (at, message) => push({ level: "warning", where: split(`${where} ${editorSteps(at)}`), message }), info);
      } catch (error) {
        fail(where, `Der Aufbau der Aufgabe stimmt nicht: ${abortReason(error)}`);
        info.other = true;
      }
      for (let s = 0; s < task.steps.length; s++) {
        if (info.steps.has(s)) continue;
        try {
          leakIssues({ ...task, steps: [task.steps[s]] }, (at, message) => fail(`${where} ${at.replace(/Schritt 1/, `Schritt ${ed(s + 1)}`)}`, message), (at, message) => push({ level: "warning", where: split(`${where} ${at.replace(/Schritt 1/, `Schritt ${ed(s + 1)}`)}`), message }));
        } catch (error) {
          fail(`${where} Schritt ${ed(s + 1)}`, `Die Prüfung der Fehlerhinweise ist abgebrochen: ${abortReason(error)}`);
        }
      }
      if (info.other) continue; // Situation kaputt: weitere Prüfungen würden nur Folgefehler melden
      // die übrigen Prüfungen ohne die kaputten Schritte; Schrittnummern in den Meldungen zurückrechnen
      const keep = task.steps.map((_, s) => s).filter((s) => !info.steps.has(s));
      if (!keep.length) continue;
      const reduced = keep.length === task.steps.length ? task : { ...task, steps: keep.map((s) => task.steps[s]) };
      const back = (text: string) => text.replace(/Schritt (\d+)/g, (_m, n: string) => `Schritt ${ed(keep[Number(n) - 1] + 1)}`);
      remap = back;
      try {
        checkTaskCore(where, reduced);
        lintTask(id, where, reduced, (_block, message) => warn(remap(`${where}: ${message}`)), (at, message) => fail(remap(at), message), (lv) => def.tools?.[lv] ?? "none");
      } catch (error) {
        fail(where, `Prüfung abgebrochen: ${abortReason(error)}`);
      } finally { remap = (text) => text; }
    }
    if (aborted) break;
    if (generated === 0) { deadLevels++; continue; } // keine Aufgabe erzeugt: die Fehlermeldung oben reicht, Vielfalt wäre irreführend
    // Vielfalt: verschiedene Aufgaben (Fingerabdrücke) mit eigenen Zufallsstarts (andere als die 40 Beispiele, findet auch
    // seltene Ausfälle) – fest je Vorlage, damit Testen, Einreichen und Freigeben dasselbe Ergebnis liefern
    const rng = createRng(seedOf(JSON.stringify(raw)) + level);
    const keys = new Set<string>();
    let tried = 0;
    for (; tried < varietyTries; tried++) {
      if (late()) { aborted = true; break; }
      try { keys.add(generateTask(def, level, rng, keys).key); } catch (error) {
        if ((error as Error).message === TIMED_OUT) { aborted = true; break; }
        if (problems.length) break; // Aufbaufehler eines Schritts: oben schon gemeldet, der Absturz danach ist nur Folge
        fail(`Stufe ${level}`, `Bei manchen Zufallswerten scheitert die Vorlage: ${(error as Error).message}`);
        break;
      }
    }
    if (aborted) break;
    variety.push({ level, distinct: keys.size, tried });
    if (keys.size < MIN_VARIETY) push({ level: "error", where: `Stufe ${level}`, message: `Nur ${keys.size} verschiedene Aufgabe${keys.size === 1 ? "" : "n"} – Kinder bekämen immer wieder dieselbe. Baue Zufallswerte ein (mindestens ${MIN_VARIETY}, besser 20 und mehr).` });
    else if (keys.size < 20) push({ level: "warning", where: `Stufe ${level}`, message: `Nur ${keys.size} verschiedene Aufgaben – für eine Übungsrunde knapp.` });
  }
  if (!aborted && draws.calls < 60) {
    // wenige Proben (seeds klein): weitere Ziehungen nur zum Zählen, damit auch seltene Ausfälle als Quote sichtbar werden
    const extra = createRng(seedOf(JSON.stringify(raw)) + 4242), levels = templateLevels(template);
    for (let n = 0; draws.calls < 60 && levels.length && n < 200 && !late(); n++) { try { instantiate(template, levels[n % levels.length] as Level, extra); } catch { /* zählt als Ziehungsfehler */ } }
  }
  } finally { setIfTrace(null); setProblemSink(null); setDrawTrace(null); displayNotation = "tex"; }
  // Fehler beim Ziehen/Einsetzen, die die App still mit neuen Zufallswerten wiederholt (bis zu 10 Mal); alle Ziehungen inkl. Wiederholungen zählen
  if (!aborted && draws.calls >= 5) {
    for (const { name, message, count } of draws.failures.values()) {
      if (count / draws.calls < 0.05 || count >= draws.calls * 0.95) continue; // immer scheiternde Stellen meldet schon ein Fehler
      const variable = /^Variable „([^“]+)“$/.exec(name)?.[1];
      if (variable && errorVars.has(variable)) continue; // dafür gibt es schon einen Fehler
      push({ level: "warning", where: "", message: `In ${Math.round((count / draws.calls) * 100)} % der Ziehungen scheitert ${name}: ${message.replace(/[.\s]+$/, "")} – die App wiederholt sie mit neuen Zufallswerten. Besser den Bereich ändern (z. B. randint(1, 5)) oder die Rechnung mit „Bedingung ? Wert : Wert“ absichern.` });
    }
  }
  if (aborted) push({ level: "error", where: "", message: TIMED_OUT });
  else {
    for (const { path, condition, yes, no } of trace.values()) {
      const total = yes + no;
      if (total < 20 || (yes > 0 && no > 0)) continue;
      if (deadLevels > 0 && (yes === 0 || /\blevel\b/.test(condition))) continue; // Folge der Stufe ohne Aufgaben (steht schon als Fehler da)
      // Schutzbedingungen an typischen Fehlern („nur wenn c != 0“) sind gewollt, auch wenn sie nie greifen
      // (Vergleich mit != ist die übliche Schutzbedingung: „nur wenn c != 0“); andere immer wahre Bedingungen am Fehlerhinweis melden wie bei Schritten
      if (no === 0 && /mistakes\[/.test(path) && /!=|≠|<>/.test(condition)) continue;
      const at = describePath(path) || "Ein Teil der Aufgabe";
      push({ level: "warning", where: "", message: yes === 0 ? `${at} (nur wenn ${excerpt(condition, 60)}) kam in ${total} Proben nie vor – die Bedingung ist vermutlich nie erfüllt.` : `${at} (nur wenn ${excerpt(condition, 60)}) war in ${total} Proben immer erfüllt – die Bedingung ist überflüssig.` });
    }
  }
  displayNotation = "tex";
  for (const { issue, probes, scope, example } of groups.values()) {
    const total = scope ? attempted.get(Number(scope)) ?? probes.size : [...attempted.values()].reduce((a, b) => a + b, 0);
    // Formfehler der Vorlage (unbekanntes Feld, fehlendes Pflichtfeld) gelten immer – der Zähler gehört nur zu Befunden, die von den Zufallswerten abhängen
    const formOnly = probes.size >= total && /unbekanntes Feld|Unbekannte Darstellung|(?:^|: )(?:Das|Die|Der) [^:]*\([a-zA-Z]+\) fehl|das Feld „[^“]+“ fehlt/.test(issue.message);
    if (probes.size > 0 && total > 0 && !formOnly) issue.message += ` (in ${probes.size} von ${total} Probeaufgaben)`;
    // nur bei manchen Zufallswerten: Beispielwerte nennen und auf die Bedingungen verweisen
    if (probes.size > 0 && probes.size < total && example && /ist die richtige Antwort|gilt als richtig|gilt als richtige Antwort/.test(issue.message)) {
      let values = "";
      try {
        // dieselben Zufallswerte wie in der Probe: erst der Zufallsstart der Aufgabe (generateTask), dann Ziehen (mit Wiederholungen wie in der App)
        const tpl = normalizeTemplate(raw as WorkshopTemplate);
        const first = createRng(example.seed * 7919 + example.level);
        const rng = createRng(Math.floor(first() * 4294967296));
        let env: ReturnType<typeof lastDrawEnv> = null;
        for (let attempt = 0; attempt <= 10 && !env; attempt++) { try { instantiate(tpl, example.level as Level, rng); env = lastDrawEnv(); } catch { /* neu ziehen */ } }
        const shown = [...(env ?? [])].filter(([name, v]) => typeof v === "number" && name !== "level" && !name.startsWith("_")).slice(0, 4).map(([name, v]) => `${name} = ${textNumber(v as number)}`);
        if (shown.length) values = ` (z. B. ${shown.join(", ")})`;
      } catch { /* ohne Beispielwerte */ }
      issue.message += `. Das kommt nur bei manchen Zufallswerten vor${values} – schließe sie unter „Bedingungen“ (where) aus.`;
    }
  }
  return { ok: errors.length === 0, issues: [...errors, ...warnings], variety, samples };
}
