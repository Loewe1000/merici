// Grobe Änderungsübersicht zwischen zwei Vorlagen (für den KI-Chat: „was ändert dieser Vorschlag?“)

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const names = (list: string[]) => list.map((n) => `„${n}“`).join(", ");

const STEP_FIELDS: [string, string][] = [
  ["instruction", "Arbeitsauftrag"], ["content", "Inhalt/Lücken"], ["hint", "Tipp"], ["explanation", "Lösungsweg kurz"], ["worked", "ausführlicher Lösungsweg"], ["hintShow", "Bild zum Tipp"],
];

/** Liste kurzer deutscher Sätze; leer = keine Unterschiede */
export function describeChanges(before: unknown, after: unknown): string[] {
  if (!isObj(after)) return [];
  if (!isObj(before) || Object.keys(before).length === 0) return ["Neue Übung."];
  const out: string[] = [];
  if (before.title !== after.title) out.push(`Titel: „${String(after.title ?? "")}“.`);
  if (before.description !== after.description) out.push("Beschreibung geändert.");

  const va = isObj(before.vars) ? before.vars : {}, vb = isObj(after.vars) ? after.vars : {};
  const added = Object.keys(vb).filter((k) => !(k in va)), removed = Object.keys(va).filter((k) => !(k in vb));
  const changed = Object.keys(vb).filter((k) => k in va && !same(va[k], vb[k]));
  if (added.length) out.push(`Neue Variablen: ${names(added)}.`);
  if (removed.length) out.push(`Variablen entfernt: ${names(removed)}.`);
  if (changed.length) out.push(`Variablen geändert: ${names(changed)}.`);
  if (!same(before.where, after.where)) out.push("Bedingungen (where) geändert.");

  const la = isObj(before.levels) ? before.levels : {}, lb = isObj(after.levels) ? after.levels : {};
  if (Object.keys(la).length !== Object.keys(lb).length) out.push(`Stufen: ${Object.keys(la).length} → ${Object.keys(lb).length}.`);
  else if (!same(la, lb)) out.push("Stufen geändert.");

  const ta = isObj(before.task) ? before.task : {}, tb = isObj(after.task) ? after.task : {};
  if (!same(ta.intro, tb.intro)) out.push("Einleitung (intro) geändert.");
  const sa = Array.isArray(ta.steps) ? ta.steps : [], sb = Array.isArray(tb.steps) ? tb.steps : [];
  if (sa.length !== sb.length) out.push(`Schritte: ${sa.length} → ${sb.length}.`);
  for (let i = 0; i < Math.min(sa.length, sb.length); i++) {
    const a = isObj(sa[i]) ? sa[i] as Obj : {}, b = isObj(sb[i]) ? sb[i] as Obj : {};
    const fields = STEP_FIELDS.filter(([key]) => !same(a[key], b[key])).map(([, label]) => label);
    if (fields.length) out.push(`Schritt ${i + 1}: ${fields.join(", ")}.`);
  }
  if (!same(ta.steps, tb.steps) && out.length === 0) out.push("Schritte geändert.");
  const known = new Set(["title", "description", "vars", "where", "levels", "task"]);
  const other = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => !known.has(k) && !same(before[k], after[k]));
  if (other.length) out.push(`Weitere Felder: ${names(other)}.`);
  if (!same(before.levels, after.levels) && isObj(after.levels)) {
    const own = Object.entries(after.levels).filter(([k, v]) => isObj(v) && "task" in v && !same(isObj(la[k]) ? (la[k] as Obj).task : null, (v as Obj).task)).map(([k]) => k);
    if (own.length) out.push(`Eigene Aufgabe in Stufe ${own.join(", ")} geändert.`);
  }
  return out;
}
