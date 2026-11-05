// Lob-Vorlagen je Lehrkraft (Tabelle praise_templates, privat): mehrere Sätze je Grund mit Platzhaltern wie {name}; beim Loben
// wird je Kind eine Vorlage des passenden Grundes eingesetzt (src/shared/praise.ts: composePraise). Ohne eigene Vorlagen zu einem
// Grund gelten die Startwerte. Leere Liste speichern = zurück auf die Startwerte.

import { all, newId, nowIso, run, transaction, type Db } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import {
  defaultPraiseTemplates, PRAISE_GROUND_KEYS, PRAISE_GROUNDS, PRAISE_TEMPLATE_MAX_LENGTH, PRAISE_TEMPLATES_PER_GROUND, unknownPlaceholders,
  type PraiseGround, type PraiseTemplate, type PraiseTemplateSet, type PraiseTemplates,
} from "@app/src/shared/praise.ts";

/** Vorlagen der Lehrkraft; Gründe ohne eigene Vorlagen bekommen die Startwerte (custom = false) */
export function praiseTemplateSet(db: Db, teacherId: string): PraiseTemplateSet {
  const templates = defaultPraiseTemplates();
  const custom = Object.fromEntries(PRAISE_GROUND_KEYS.map((k) => [k, false])) as Record<PraiseGround, boolean>;
  const rows = all<{ id: string; ground: string; text: string }>(db, "SELECT id, ground, text FROM praise_templates WHERE teacher_id = ? ORDER BY ground, sort, created_at", teacherId);
  const own = new Map<PraiseGround, PraiseTemplate[]>();
  for (const r of rows) {
    if (!(PRAISE_GROUND_KEYS as readonly string[]).includes(r.ground)) continue;
    const key = r.ground as PraiseGround;
    own.set(key, [...(own.get(key) ?? []), { id: r.id, text: r.text }]);
  }
  for (const [key, list] of own) { templates[key] = list; custom[key] = true; }
  return { templates, custom };
}

export const praiseTemplates = (db: Db, teacherId: string): PraiseTemplates => praiseTemplateSet(db, teacherId).templates;

/** Vorlagen eines Grundes speichern (ersetzt die Liste; vorhandene IDs bleiben, damit der Wechsel der Sätze nicht von vorn beginnt) */
export function savePraiseTemplates(db: Db, teacherId: string, input: unknown): PraiseTemplateSet {
  const body = (input && typeof input === "object" ? (input as { templates?: unknown }).templates : null);
  if (!body || typeof body !== "object") throw new HttpError(400, "Es fehlen die Vorlagen.");
  const plan: { ground: PraiseGround; list: { id?: string; text: string }[] }[] = [];
  for (const [ground, raw] of Object.entries(body as Record<string, unknown>)) {
    const info = PRAISE_GROUNDS.find((g) => g.key === ground);
    if (!info) throw new HttpError(400, `Unbekannter Grund: ${ground}.`);
    if (!Array.isArray(raw)) throw new HttpError(400, `Vorlagen für „${info.label}“ müssen eine Liste sein.`);
    const list: { id?: string; text: string }[] = [];
    for (const item of raw) {
      const entry = typeof item === "string" ? { text: item } : (item as { id?: unknown; text?: unknown } | null);
      const text = typeof entry?.text === "string" ? entry.text.replace(/\s+/g, " ").trim() : "";
      if (!text) continue;
      if (text.length > PRAISE_TEMPLATE_MAX_LENGTH) throw new HttpError(400, `Ein Satz für „${info.label}“ ist zu lang (höchstens ${PRAISE_TEMPLATE_MAX_LENGTH} Zeichen).`);
      const bad = unknownPlaceholders(text, info.placeholders);
      if (bad.length) throw new HttpError(400, `Für „${info.label}“ gibt es den Platzhalter {${bad[0]}} nicht (möglich: ${info.placeholders.map((p) => `{${p}}`).join(", ")}).`);
      list.push({ id: typeof (entry as { id?: unknown }).id === "string" ? (entry as { id: string }).id : undefined, text });
    }
    if (list.length > PRAISE_TEMPLATES_PER_GROUND) throw new HttpError(400, `Für „${info.label}“ gehen höchstens ${PRAISE_TEMPLATES_PER_GROUND} Sätze.`);
    plan.push({ ground: ground as PraiseGround, list });
  }
  const mine = new Map(all<{ id: string; ground: string }>(db, "SELECT id, ground FROM praise_templates WHERE teacher_id = ?", teacherId).map((r) => [r.id, r.ground]));
  transaction(db, () => {
    for (const { ground, list } of plan) {
      const keep = new Set<string>();
      list.forEach((item, sort) => {
        // vorhandene eigene ID im selben Grund bleibt, sonst neue (fremde IDs werden nie übernommen)
        if (item.id && mine.get(item.id) === ground && !keep.has(item.id)) {
          keep.add(item.id);
          run(db, "UPDATE praise_templates SET text = ?, sort = ? WHERE id = ? AND teacher_id = ?", item.text, sort, item.id, teacherId);
        } else {
          const id = newId();
          keep.add(id);
          run(db, "INSERT INTO praise_templates (id, teacher_id, ground, text, sort, created_at) VALUES (?, ?, ?, ?, ?, ?)", id, teacherId, ground, item.text, sort, nowIso());
        }
      });
      for (const [id, g] of mine) if (g === ground && !keep.has(id)) run(db, "DELETE FROM praise_templates WHERE id = ? AND teacher_id = ?", id, teacherId);
    }
  });
  return praiseTemplateSet(db, teacherId);
}
