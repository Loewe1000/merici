// Gefilterte Schülerliste im Lernstand („…/lernstand/kinder?zeigen=lange|loben“): wer steht drin, und Blättern auf der
// Seite eines Kindes nur innerhalb dieser Liste (Profil mit „?zeigen=…“). Dieselben Regeln wie die Liste selbst:
// „lange“ = Lange nicht geübt (kennzahlen().followUp), „loben“ = Lob fällig (praiseDue).
import type { Db } from "@app/server/db.ts";
import { kennzahlen, type Ctx } from "@app/server/lernstand.ts";
import { praiseDue } from "./praise.ts";

export type KidListShow = "lange" | "loben";

/** Abfragewert „zeigen“ prüfen; Unbekanntes = ganze Liste (null) */
export const parseKidListShow = (value: string | null | undefined): KidListShow | null => (value === "lange" || value === "loben" ? value : null);

/** Kinder der gefilterten Liste (Kennungen) */
export function kidListIds(db: Db, ctx: Ctx, show: KidListShow): Set<string> {
  if (show === "lange") return new Set(kennzahlen(ctx).followUp.map((f) => f.studentId));
  return new Set(praiseDue(db, ctx).map((k) => k.studentId));
}

type Kid = { id: string; name: string };
export interface KidSteps { prev: Kid | null; next: Kid | null; position: { index: number; total: number } }

/**
 * Blättern innerhalb der gefilterten Liste (Reihenfolge wie die Klasse). Steht das Kind nicht (mehr) in der Liste,
 * bleibt es beim Blättern durch alle (null = nichts ändern).
 */
export function stepsWithin(students: readonly Kid[], ids: ReadonlySet<string>, kidId: string): KidSteps | null {
  const list = students.filter((s) => ids.has(s.id));
  const index = list.findIndex((s) => s.id === kidId);
  if (index < 0) return null;
  const pick = (s: Kid | undefined) => (s ? { id: s.id, name: s.name } : null);
  return { prev: pick(list[index - 1]), next: pick(list[index + 1]), position: { index: index + 1, total: list.length } };
}
