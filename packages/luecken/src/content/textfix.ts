// Textkorrekturen für eingebaute Übungen: Admin und Moderation ersetzen feste Textstücke („Rädchen“ → „Stellen“) in
// Arbeitsaufträgen, Situationen, Tipps, Lösungswegen, Rückmeldungen und Optionen – ohne den Generator zu ändern und ohne
// Neubau. Die Regeln liegen in der Datenbank (server/textfix.ts) und kommen mit dem Werkstatt-Paket zur Laufzeit.
// Angewendet wird NACH dem Fingerabdruck (registry.ts buildTask): Aufgaben-Schlüssel und Statistik bleiben gleich.

import type { Level, Task } from "@app/src/content/types";

export interface TextFix {
  id: number;
  blockId: string;
  /** nur diese Stufe; fehlt = alle Stufen */
  level?: Level | null;
  /** gesuchtes Textstück (genau so, Groß-/Kleinschreibung zählt) */
  find: string;
  /** Ersatz (darf leer sein: Textstück streichen) */
  replace: string;
}

/**
 * Felder, die nie geändert werden: Antworten, Formeln und Bezeichner – eine Ersetzung dort könnte die Prüfung oder die
 * Darstellung zerstören. Texte in Formeln ($…$ in Fließtext) bleiben unberührt (siehe outsideMath).
 */
const NEVER = new Set(["answer", "accept", "gap", "t", "tex", "slots", "groups", "fn", "src", "keyAs", "kind", "mode", "id", "color", "fill", "hatch", "colors", "unit", "key", "blockId", "context", "seed", "templateVersion", "variants", "value", "option", "term", "equation", "interval"]);

let fixesByBlock = new Map<string, TextFix[]>();

/** Regeln setzen (Server beim Start und nach Änderungen, Browser mit dem Werkstatt-Paket) */
export function setTextFixes(fixes: readonly TextFix[]) {
  const next = new Map<string, TextFix[]>();
  for (const fix of fixes) {
    if (!fix || typeof fix.find !== "string" || !fix.find || typeof fix.replace !== "string" || typeof fix.blockId !== "string") continue;
    next.set(fix.blockId, [...(next.get(fix.blockId) ?? []), fix]);
  }
  fixesByBlock = next;
}

export const textFixesOf = (blockId: string): readonly TextFix[] => fixesByBlock.get(blockId) ?? [];

/** Ersetzen nur außerhalb von Formeln ($…$): Text vor, zwischen und nach Formeln */
function outsideMath(text: string, apply: (plain: string) => string): string {
  if (!text.includes("$")) return apply(text);
  return text.split(/(\$[^$]*\$)/).map((part) => (part.startsWith("$") && part.endsWith("$") && part.length > 1 ? part : apply(part))).join("");
}

/** Wie oft greifen die Regeln in dieser Aufgabe (für die Vorschau im Editor)? */
export function countTextFixHits(task: Pick<Task, "intro" | "steps" | "level">, fixes: readonly TextFix[]): number[] {
  const hits = fixes.map(() => 0);
  walkStrings(task, (text) => {
    fixes.forEach((fix, i) => {
      if (fix.level && fix.level !== task.level) return;
      outsideMath(text, (plain) => { hits[i] += plain.split(fix.find).length - 1; return plain; });
    });
    return text;
  });
  return hits;
}

/** Regeln auf eine fertige Aufgabe anwenden (verändert die Aufgabe; nur Anzeige-Texte) */
export function applyTextFixes<T extends Pick<Task, "intro" | "steps" | "level">>(task: T, fixes: readonly TextFix[]): T {
  const active = fixes.filter((fix) => !fix.level || fix.level === task.level);
  if (!active.length) return task;
  walkStrings(task, (text) => outsideMath(text, (plain) => active.reduce((acc, fix) => acc.split(fix.find).join(fix.replace), plain)));
  return task;
}

function walkStrings(task: Pick<Task, "intro" | "steps">, edit: (text: string) => string) {
  const visit = (value: unknown, depth: number): unknown => {
    if (depth > 20) return value;
    if (typeof value === "string") return edit(value);
    if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) value[i] = visit(value[i], depth + 1); return value; }
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      for (const [key, item] of Object.entries(obj)) if (!NEVER.has(key)) obj[key] = visit(item, depth + 1);
    }
    return value;
  };
  if (task.intro) visit(task.intro, 0);
  visit(task.steps, 0);
}

/** Aufgaben ohne die Korrekturen einer Übung erzeugen (Vorschau im Editor: Entwurf auf den Originaltext anwenden) */
export function withoutTextFixes<T>(blockId: string, make: () => T): T {
  const saved = fixesByBlock.get(blockId);
  if (!saved) return make();
  fixesByBlock.delete(blockId);
  try { return make(); } finally { fixesByBlock.set(blockId, saved); }
}
