// Fassade der Kennzahlen (Paket 10b, packages/kern/server/kennzahlen/quelle.ts): Rohwerte je Kind aus der lernstand.ts dieser App.
// Der Kern ruft nicht einzelne Funktionen auf, sondern diese in allen vier Apps gleich geformte Fassade. Die Schwellen und Regeln
// (sicher, Hausaufgaben, Wochenziel) bleiben in lernstand.ts; hier wird nur gesammelt und umgeformt (keine Neuberechnung).
// Kontexte (classCtx, kidCtx, listCtx) werden nur gelesen.
import { weekGoal } from "@schule/kern/server/weekgoal.ts";
import type { KennzahlenFassade, KindRoh, QuelleZeitraum } from "@schule/kern/server/kennzahlen/quelle.ts";
import { get } from "./db.ts";
import {
  addDays, chapterBlocks, classChapters, homeworkCounts, homeworkEntries, itemsOf, kidBlockStatus, kidChapterDefs, kidChapters, mondayOf, roundsOf, type Ctx,
} from "./lernstand.ts";

const tag = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("sv-SE") : null);

/** Werte eines Kindes in einem Kontext dieser App. Aufgaben zählen wie die Kindseite und `buildStudents` (Übungen der Kapitel des Kindes) */
export function kindRoh(ctx: Ctx, kidId: string, range: QuelleZeitraum): KindRoh {
  const lsRange = { from: range.from, to: range.to, preset: "frei" as const };
  const runden = roundsOf(ctx, kidId, lsRange);
  const rundenNachId = new Map(runden.map((r) => [r.id, r] as const));

  // Aufgaben: dieselbe Menge wie tasksIn in buildStudents („Alle Kapitel“), getrennt nach Zuweisung und freiem Üben
  let aufgabenZugewiesen = 0;
  let aufgabenFrei = 0;
  for (const block of kidChapterDefs(ctx, kidId).flatMap(chapterBlocks)) {
    for (const item of itemsOf(ctx, kidId, block.id, lsRange)) {
      if (rundenNachId.get(item.run)?.assignmentId) aufgabenZugewiesen++; else aufgabenFrei++;
    }
  }
  let ohneHilfe = 0;
  let richtig = 0;
  for (const round of runden) for (const byLevel of round.per.values()) for (const tally of byLevel.values()) { ohneHilfe += tally.first; richtig += tally.ok; }

  // Themen: dieselben Übungen und Stände wie die Spalten der Klassenliste („sicher“ x von y)
  const own = [...new Map(classChapters(ctx, lsRange).filter((c) => !c.freeOnly).flatMap(chapterBlocks).map((b) => [b.id, b] as const)).values()];
  const stand = own.map((b) => ({ title: b.title, status: kidBlockStatus(ctx, kidId, b.id, lsRange) }));
  const zaehle = (status: string) => stand.filter((s) => s.status === status).length;

  const kapitel = kidChapters(ctx, kidId, kidChapterDefs(ctx, kidId), lsRange).filter((c) => !c.freeOnly).map((c) => ({
    schluessel: c.key, titel: c.title, ...(c.grade !== undefined ? { jahrgang: c.grade } : {}),
    sicher: c.sure, gesamt: c.total, geuebt: c.practiced, stand: c.status,
  }));

  const eintraege = homeworkEntries(ctx, kidId, lsRange);
  const zaehler = homeworkCounts(ctx, kidId, lsRange);
  // die letzten 4 Wochen für den Hinweis A4, wie oben höchstens im Zeitraum; nur mit Ergebnis (heute fällige, noch offene laufen)
  const vor4Wochen = addDays(ctx.today, -27);
  const mitErgebnis = eintraege.filter((e) => e.due && e.due >= vor4Wochen && e.due <= ctx.today && e.state !== "laeuft");
  const naechste = eintraege.filter((e) => e.state === "laeuft" && e.due && e.due >= ctx.today).map((e) => e.due!).sort()[0] ?? null;

  const wocheAufgaben: Record<string, number> = {};
  for (const round of runden) { const woche = mondayOf(round.day); wocheAufgaben[woche] = (wocheAufgaben[woche] ?? 0) + round.tasks; }

  const ziel = weekGoal(ctx.db, kidId, ctx.now);
  const konto = get<{ has_logged_in: number; last_login_at: string | null }>(ctx.db, "SELECT has_logged_in, last_login_at FROM users WHERE id = ?", kidId);
  let lob = 0;
  try {
    lob = get<{ n: number }>(ctx.db, "SELECT COUNT(*) AS n FROM praise_cards WHERE student_id = ? AND created_at >= ? AND created_at < ?",
      kidId, new Date(range.from + "T00:00:00").toISOString(), new Date(range.to + "T23:59:59.999").toISOString())?.n ?? 0;
  } catch { /* Tabelle fehlt: kein Lob */ }

  return {
    runden: runden.length, aufgabenZugewiesen, aufgabenFrei, ohneHilfe, richtig,
    tage: [...new Set(runden.map((r) => r.day))].sort(),
    zugewieseneEinheiten: eintraege.length,
    themen: { geuebt: stand.filter((s) => s.status !== "offen").length, sicher: zaehle("sicher"), hilfe: zaehle("hilfe"), offen: zaehle("offen") },
    kapitel,
    staerken: stand.filter((s) => s.status === "sicher").slice(0, 3).map((s) => s.title),
    luecken: stand.filter((s) => s.status === "hilfe").slice(0, 3).map((s) => s.title),
    hausaufgaben: { faellig: zaehler.due, puenktlich: zaehler.onTime, spaet: zaehler.late, versaeumt: zaehler.missed, laufend: zaehler.running, naechsteFrist: naechste },
    hausaufgaben4Wochen: { faellig: mitErgebnis.length, versaeumt: mitErgebnis.filter((e) => e.state === "versaeumt").length },
    wocheAufgaben,
    wochenziel: { ziel: ziel.goal, erreicht: ziel.done, serie: ziel.streak },
    anmeldung: { nieAngemeldet: konto ? konto.has_logged_in !== 1 : true, letzteAnmeldung: tag(konto?.last_login_at) },
    lob: { gesendet: lob },
  };
}

export const fassade: KennzahlenFassade = { kindRoh: (ctx, kidId, range) => kindRoh(ctx as Ctx, kidId, range) };
