// Kleine Helfer des visuellen Vorlagen-Editors: unveränderliches Ändern von JSON, Platzhalter {{…}} finden und prüfen.
import { createContext, useContext, useRef } from "react";
import { FUNCTION_HELP, evaluate, syntaxError, textNum, type Env, type Value } from "../../../content/workshop/expr";
import { fill } from "../../../content/workshop/template";

export type Tier = "simple" | "medium" | "expert";
export type Obj = Record<string, unknown>;

export const isObj = (value: unknown): value is Obj => !!value && typeof value === "object" && !Array.isArray(value);
export const isStr = (value: unknown): value is string => typeof value === "string";

/** Umgebung des Editors: Stufe des Benutzers, Beispielwerte, Variablen, die an der Stelle gelten */
export interface Ed {
  tier: Tier;
  level: 1 | 2 | 3;
  env: Env | null;
  /** Namen, die in {{…}} benutzt werden dürfen (Variablen, level, Namen aus Wiederholungen) */
  names: string[];
  /** Situation (intro): keine Felder einfügen */
  noGaps?: boolean;
  /** Schreibweise der Formeln in der Vorlage (Standard TeX) */
  notation?: "tex" | "typst";
  /** wechselt in die Stufe „Mittel“ */
  onMedium?: () => void;
}
export const EdContext = createContext<Ed>({ tier: "simple", level: 1, env: null, names: ["level"] });
export const useEd = () => useContext(EdContext);
export const canStructure = (tier: Tier) => tier !== "simple";
export const isExpert = (tier: Tier) => tier === "expert";

const RNG = () => 0.5;

/** Eigenschaft setzen; leere Werte (undefined, "", false) entfernen den Schlüssel. Unbekannte Felder bleiben erhalten. */
export function withKey<T extends Obj>(obj: T, key: string, value: unknown): T {
  const next: Obj = { ...obj };
  if (value === undefined || value === "" || value === false) delete next[key];
  else next[key] = value;
  return next as T;
}

export function moveInRecord(rec: Record<string, string>, key: string, by: -1 | 1): Record<string, string> {
  const entries = Object.entries(rec);
  const at = entries.findIndex(([name]) => name === key);
  const to = at + by;
  if (at < 0 || to < 0 || to >= entries.length) return rec;
  [entries[at], entries[to]] = [entries[to], entries[at]];
  return Object.fromEntries(entries);
}

/** Abbildung alter → neuer Index (null = Eintrag entfernt), für Antworten, die auf Listenpositionen zeigen */
export type IndexMap = (index: number) => number | null;
export const mapMove = (from: number, to: number): IndexMap => (k) => (k === from ? to : from < to && k > from && k <= to ? k - 1 : from > to && k >= to && k < from ? k + 1 : k);
export const mapRemove = (at: number): IndexMap => (k) => (k === at ? null : k > at ? k - 1 : k);
export const mapDuplicate = (at: number): IndexMap => (k) => (k > at ? k + 1 : k);

// ---------------------------------------------------------------------------
// Platzhalter

export interface Placeholder { start: number; end: number; src: string }
export function placeholders(text: string): Placeholder[] {
  const out: Placeholder[] = [];
  for (const m of text.matchAll(/\{\{([^{}]+)\}\}/g)) out.push({ start: m.index!, end: m.index! + m[0].length, src: m[1] });
  return out;
}
/** Reihenfolge und Inhalt aller Platzhalter – gleich bleibt, solange nur der Text drumherum geändert wird */
export const placeholderSignature = (text: string) => placeholders(text).map((p) => p.src).join("\u0001");

export const showValue = (value: Value): string =>
  typeof value === "number" ? textNum(value) : typeof value === "boolean" ? (value ? "wahr" : "falsch") : Array.isArray(value) ? "[" + value.map(showValue).join("; ") + "]" : value;

/** Wert eines Ausdrucks mit den Beispielwerten (oder Fehlertext) */
export function sampleOf(src: string, env: Env | null): { ok: true; value: Value } | { ok: false; error: string } {
  const syntax = syntaxError(src);
  if (syntax) return { ok: false, error: syntax };
  if (!env) return { ok: false, error: "kein Beispiel verfügbar" };
  try { return { ok: true, value: evaluate(src, env, RNG) }; } catch (error) { return { ok: false, error: (error as Error).message }; }
}

/** Problem eines Ausdrucks: Schreibfehler oder unbekannte Variable (andere Laufzeitfehler gehören zum Beispielwert, nicht zum Ausdruck) */
export function exprProblem(src: string, env: Env | null, names?: string[]): string | null {
  const syntax = syntaxError(src);
  if (syntax) return syntax;
  const known = new Set(names ?? []);
  if (env) for (const key of env.keys()) known.add(key);
  if (!known.size) return null;
  for (const m of src.replace(/"[^"]*"|'[^']*'|„[^“]*“/g, "").matchAll(/(?<![\p{L}\p{N}_.])([\p{L}_][\p{L}\p{N}_]*)(?![\p{L}\p{N}_]|\s*\()/gu)) {
    const word = m[1];
    if (["pi", "und", "oder", "nicht", "true", "false"].includes(word) || known.has(word)) continue;
    return `Unbekannte Variable „${word}“`;
  }
  return null;
}

/** Problem in einem Text mit Platzhaltern (erstes gefundenes) */
export function textProblem(text: string, env: Env | null, names: string[]): string | null {
  for (const p of placeholders(text)) {
    const problem = exprProblem(p.src, env, names);
    if (problem) return `{{${p.src}}}: ${problem}`;
  }
  return null;
}

/** Text mit Beispielwerten gefüllt (für Vorschauen); bei Fehlern null */
export function filledText(text: string, env: Env | null): string | null {
  if (!env) return null;
  try { const out = fill(text, env, RNG); return typeof out === "string" ? out : showValue(out as Value); } catch { return null; }
}

/** Zahl aus Eingabe: "12" / "1,5" → Zahl, sonst Text (Ausdruck mit Platzhaltern) */
export function parseValue(text: string): string | number {
  const t = text.trim().replace(/−/g, "-");
  if (/^-?\d+([.,]\d+)?$/.test(t)) return Number(t.replace(",", "."));
  return text;
}
export const valueText = (value: unknown): string => (typeof value === "number" ? String(value).replace(".", ",") : value === undefined || value === null ? "" : String(value));

export const NAME_RE = /^[\p{L}_][\p{L}\p{N}_]*$/u;
/** Namen, die nicht als Variable taugen (vorgegeben oder Rechenwörter) */
/** Anzeigename eines Platzhalters für Menüs und Vorschläge („level“ ist die Stufe 1–3 und für Kinder kein Wort aus der Vorlage) */
export const nameLabel = (name: string): string => (name === "level" ? "Stufe" : name);

const RESERVED = new Set(["level", "i", "pi", "e", "true", "false", "und", "oder", "nicht", ...Object.keys(FUNCTION_HELP)]);

/** Meldung, warum ein Variablenname nicht geht (null = in Ordnung); `taken` = schon vergebene Namen */
export function varNameProblem(name: string, taken: string[]): string | null {
  if (!name) return "Der Name darf nicht leer sein.";
  if (!NAME_RE.test(name)) return "Nur Buchstaben, Ziffern und _ erlaubt, der Name darf nicht mit einer Ziffer beginnen.";
  if (RESERVED.has(name)) return `„${name}“ ist schon vorgegeben (level, i, pi, e und die Rechenfunktionen).`;
  if (taken.includes(name)) return `Den Namen „${name}“ gibt es schon.`;
  return null;
}

const TOKEN_RE = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(?<![\p{L}\p{N}_.])([\p{L}_][\p{L}\p{N}_]*)/gu;
/** Variable in einem Ausdruck als ganzes Wort umbenennen (Zeichenketten und Funktionsaufrufe bleiben) */
export function renameInExpr(src: string, from: string, to: string): string {
  return src.replace(TOKEN_RE, (match: string, str: string | undefined, word: string | undefined, offset: number, whole: string) =>
    str || word !== from || /^\s*\(/.test(whole.slice(offset + match.length)) ? match : to);
}
const PLACEHOLDER_RE = /\{\{([^{}]+)\}\}/g;
const renameInText = (text: string, from: string, to: string) => text.replace(PLACEHOLDER_RE, (_, src: string) => `{{${renameInExpr(src, from, to)}}}`);

/** Alle Wiederholungsnamen („as“) einer Vorlage – als Variablenname wären sie verwechselbar */
export function loopNames(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => loopNames(v, out));
  else if (isObj(value)) { if (isStr(value.as) && "$each" in value) out.add(value.as); Object.values(value).forEach((v) => loopNames(v, out)); }
  return out;
}

/** Variable in der ganzen Vorlage umbenennen: Definition, Bedingungen, Stufen und alle Verweise ({{…}}, $if, $each) */
export function renameVariable<T extends object>(template: T, from: string, to: string): T {
  const expr = (s: unknown) => (isStr(s) ? renameInExpr(s, from, to) : s);
  const walk = (value: unknown, key?: string): unknown => {
    if (isStr(value)) return key === "$if" || key === "$each" ? renameInExpr(value, from, to) : renameInText(value, from, to);
    if (Array.isArray(value)) return value.map((v) => walk(v));
    if (isObj(value)) {
      // eine Wiederholung mit gleichem Elementnamen verdeckt die Variable
      const shadow = "$each" in value && value.as === from;
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k.startsWith("//") || (shadow && k === "do") ? v : walk(v, k)]));
    }
    return value;
  };
  const vars = (rec: unknown) => (isObj(rec) ? Object.fromEntries(Object.entries(rec).map(([k, v]) => [k === from ? to : k, expr(v)])) : rec);
  const next = { ...template } as Obj;
  if (next.vars) next.vars = vars(next.vars);
  if (Array.isArray(next.where)) next.where = next.where.map(expr);
  if (next.task) next.task = walk(next.task);
  if (isObj(next.levels)) {
    next.levels = Object.fromEntries(Object.entries(next.levels).map(([k, spec]) => {
      if (!isObj(spec)) return [k, spec];
      const out: Obj = { ...spec };
      if (out.vars) out.vars = vars(out.vars);
      if (Array.isArray(out.where)) out.where = out.where.map(expr);
      if (out.task) out.task = walk(out.task);
      return [k, out];
    }));
  }
  return next as T;
}

/** Beispielwerte stabil halten: solange sich nur das Objekt, nicht der Inhalt ändert, bleibt dieselbe Umgebung (spart Neuzeichnen) */
export function useStableEnv(env: Env | null): Env | null {
  const ref = useRef<{ sig: string; env: Env | null }>({ sig: "\u0000", env: null });
  const sig = env ? [...env].map(([k, v]) => `${k}=${showValue(v)}`).join("\u0001") : "";
  if (ref.current.sig !== sig || (ref.current.env === null) !== (env === null)) ref.current = { sig, env };
  return ref.current.env;
}

/** Namen und Beispielwerte, die in einer Wiederholung ($each) zusätzlich gelten */
export function eachScope(ed: Ed, listExpr: string, as: string): Ed {
  const names = [...ed.names, as || "it", "i"];
  let env = ed.env;
  if (env) {
    env = new Map(env);
    try {
      const list = evaluate(listExpr, env, RNG);
      env.set(as || "it", Array.isArray(list) && list.length ? list[0] : 0);
    } catch { env.set(as || "it", 0); }
    env.set("i", 0);
  }
  return { ...ed, names, env };
}
