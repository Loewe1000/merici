// Ablauf einer asynchronen Auflösung vor dem Prüfen (registry.ts, ResolveJob), rein und ohne React: wann eine Antwort noch gilt.
import { type ResolveJob, type ResolveOutcome } from "../registry";

/**
 * gone  = Schritt gewechselt oder Ansicht geschlossen: nichts mehr tun (der neue Stand hat sich selbst gelöst)
 * stale = das Kind hat die Eingabe geändert, der Schritt ist nicht mehr offen oder der Auftrag ist gescheitert: Antwort verwerfen, Sperre lösen
 * hint  = nur ein Hinweis (kein Versuch)
 * done  = Eingaben mit Urteil: danach wie sonst prüfen
 */
export type Settled = { kind: "gone" } | { kind: "stale" } | { kind: "hint"; outcome: ResolveOutcome } | { kind: "done"; outcome: ResolveOutcome };

/** wartet auf den Auftrag und entscheidet, ob seine Antwort noch zur aktuellen Eingabe passt (snapshot = JSON der Eingaben beim Start) */
export async function settleResolve(job: Pick<ResolveJob, "run">, snapshot: string, isCurrent: () => boolean, now: () => { mode: string; inputs: unknown }): Promise<Settled> {
  let outcome: ResolveOutcome | null;
  try { outcome = await job.run(); } catch { outcome = null; }
  if (!isCurrent()) return { kind: "gone" };
  const run = now();
  if (!outcome || run.mode !== "edit" || JSON.stringify(run.inputs) !== snapshot) return { kind: "stale" };
  return outcome.hint !== undefined ? { kind: "hint", outcome } : { kind: "done", outcome };
}

/** Ergebnis eines Schritts, dessen Eingaben alle stimmen: „open“ (Urteil steht aus) zählt wie „im zweiten Versuch gelöst“, nie als Erstversuch */
export const okResult = (errors: number, open: boolean): "first" | "second" => (errors === 0 && !open ? "first" : "second");

/** hat ein Befund den Zustand „open“? (nur Physik-Freitext; die Typen von Mathe und Informatik kennen ihn nicht) */
export const isOpenVerdict = (verdict: { status: string }): boolean => verdict.status === "open";
