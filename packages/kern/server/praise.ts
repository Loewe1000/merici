// Loben-Karten: Die Lehrkraft schickt einem Kind ein Lob – mit den Anlässen aus „Loben“ (Übung sicher geworden oder
// deutlich besser, praiseOf in server/lernstand.ts) und optional einem kurzen Satz. Das Kind sieht die Karte beim nächsten
// Öffnen der App als ruhige Umschlag-Karte (kein Popup); erst das Antippen zählt als „geöffnet“ (opened_at), ein „Danke“
// (thanked_at) ist freiwillig. Kein Zähler, keine Sammlung, nichts Öffentliches.
// Rechte: Lehrkraft mit Bearbeiten-Zugriff auf die Klasse (owner/geteilt-bearbeiten, Admin); Kinder sehen nur ihre Karten.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { requireClassAccess } from "@app/server/access.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { all, get, newId, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { addDays, cachedClassCtx, chapterBlocks, classChapters, classCtx, diligenceDetail, FLEISS_ID, itemsOf, kidBlockStatus, praiseOf, praiseSince, startIso, type Ctx } from "@app/server/lernstand.ts";
import { praiseTemplates, praiseTemplateSet, savePraiseTemplates } from "@schule/kern/server/praise-templates.ts";
import { RULES, schoolDaysBetween } from "@schule/kern/server/lernstand-rules.ts";
import { cachedJsonAsync, classTag } from "@schule/kern/server/cache.ts";
import { classComputeOf, createClassCompute } from "@schule/kern/server/class-compute.ts";
import { weekGoal } from "@schule/kern/server/weekgoal.ts";
import { activityPraise } from "@schule/kern/server/activities.ts";
import type { PracticeSheet } from "@app/src/shared/api-types.ts";
import { composePraise, praiseFirstName, PRAISE_GROUND_IDS, PRAISE_QUIET_DAYS, PRAISE_MOTIFS, type PraiseCard, type PraiseInfo, type PraiseMotif, type PraiseOverviewRow, type PraiseQueue, type PraiseReason, type PraiseScope } from "@app/src/shared/praise.ts";

export const MAX_PRAISE_MESSAGE = 280;
/** je Lehrkraft und Kind höchstens so viele Karten am Tag (versehentliches Mehrfach-Senden) */
export const MAX_PRAISE_PER_DAY = 3;

interface CardRow { id: string; class_id: string; student_id: string; teacher_id: string | null; reasons_json: string; message: string | null; motif: string; created_at: string; seen_at: string | null; opened_at: string | null; thanked_at: string | null; teacher_name?: string | null }

const card = (r: CardRow): PraiseCard => ({
  id: r.id, from: r.teacher_name ?? null, reasons: parseReasons(r.reasons_json), message: r.message, motif: (PRAISE_MOTIFS as readonly string[]).includes(r.motif) ? r.motif as PraiseMotif : "sonne",
  createdAt: r.created_at, seen: !!r.opened_at, opened: !!r.opened_at, openedAt: r.opened_at, thanked: !!r.thanked_at, thankedAt: r.thanked_at,
});

function parseReasons(json: string): PraiseReason[] {
  try {
    const list = JSON.parse(json) as unknown;
    return Array.isArray(list) ? list.filter((r): r is PraiseReason => !!r && typeof r === "object" && typeof (r as PraiseReason).title === "string").slice(0, 6) : [];
  } catch { return []; }
}

/** Ein Anlass (Kind + Übung) wird nicht erneut vorgeschlagen, wenn in den letzten so vielen Tagen schon eine Karte damit ging */
export const PRAISE_REASON_QUIET_DAYS = 14;

/** je Kind: die Anlässe der Karten aus den letzten 14 Tagen (Karten ohne Anlass zählen nicht) */
function recentReasons(db: Db, classId: string, now: Date): Map<string, PraiseReason[]> {
  const since = new Date(now.getTime() - PRAISE_REASON_QUIET_DAYS * 86_400_000).toISOString();
  const out = new Map<string, PraiseReason[]>();
  for (const r of all<{ student_id: string; reasons_json: string }>(db, "SELECT student_id, reasons_json FROM praise_cards WHERE class_id = ? AND created_at >= ?", classId, since)) {
    out.set(r.student_id, [...(out.get(r.student_id) ?? []), ...parseReasons(r.reasons_json)]);
  }
  return out;
}

/** Alle Schlüssel, die ein Anlass einer Karte „belegt“: sein blockId, die zusammengefassten Übungen, bei altem „viel geübt“ beide Fleiß-Gründe */
const reasonKeys = (r: PraiseReason): string[] => [r.blockId, ...(r.ids ?? []), ...(r.blockId === FLEISS_ID ? [PRAISE_GROUND_IDS.tage, PRAISE_GROUND_IDS.aufgaben] : [])];

/** je Kind: Übungen (und Gründe wie „@tage“), für die in den letzten 14 Tagen schon eine Karte mit diesem Anlass ging */
export function recentlyPraised(db: Db, classId: string, now = new Date()): Map<string, Set<string>> {
  return new Map([...recentReasons(db, classId, now)].map(([id, list]) => [id, new Set(list.flatMap(reasonKeys))]));
}

/** Kinder mit Anlass auf der Startseite („Loben“ in „Jetzt wichtig“): schon gelobte Anlässe fallen heraus, Kinder ohne Rest ganz */
export function withoutPraised<T extends { studentId: string; blocks: string[] }>(db: Db, classId: string, names: readonly T[], now = new Date()): T[] {
  const done = recentReasons(db, classId, now);
  if (!done.size) return [...names];
  // die Texte der Kennzahl heißen „Titel (jetzt sicher)“ / „Titel (besser)“ – dieselben Titel stehen in den geschickten Karten
  const covers = (r: PraiseReason, label: string) => r.kind === "fleiss" || r.kind === "tage" || r.kind === "aufgaben"
    ? label.endsWith(" (viel geübt)")
    : (r.titles?.length ? r.titles : [r.title]).some((t) => label.startsWith(t + " ("));
  return names
    .map((n) => ({ ...n, blocks: n.blocks.filter((label) => !(done.get(n.studentId) ?? []).some((r) => covers(r, label))) }))
    .filter((n) => n.blocks.length > 0);
}

/** Anlass in Worten für Startseite und Kennzahl („Runden (jetzt sicher)“, „an 5 der letzten 7 Tage geübt (viel geübt)“) */
function reasonLabels(r: PraiseReason): string[] {
  const each = (suffix: string) => (r.titles ?? [r.title]).map((t) => `${t} (${suffix})`);
  if (r.kind === "sicher") return each("jetzt sicher");
  if (r.kind === "besser") return each("besser");
  if (r.kind === "dran") return each(SPECIAL_LABELS.dran);
  if (r.kind === "kapitelsicher") return (r.titles ?? [r.title]).map((t, i) => `${t} (${scopeLabel(r.scopes?.[i])})`);
  // Kurs-Kapitel (nur Informatik)
  if ((r.kind as string) === "kapitel") return each(SPECIAL_LABELS.kapitel);
  if (r.kind === "tage" || r.kind === "aufgaben") return [`${r.title} (viel geübt)`];
  return [`${r.title} (${r.kind === "trend" ? "Trend" : "Wochenziel"})`];
}
const SPECIAL_LABELS = { dran: "drangeblieben", kapitelsicher: "Kapitel sicher", abschnittsicher: "Unterkapitel sicher", verteiltsicher: "alle verteilten sicher", kapitel: "Kapitel geschafft" } as const;
const scopeLabel = (scope: PraiseScope | undefined) => scope === "abschnitt" ? SPECIAL_LABELS.abschnittsicher : scope === "verteilt" ? SPECIAL_LABELS.verteiltsicher : SPECIAL_LABELS.kapitelsicher;
const isSpecialLabel = (label: string) => Object.values(SPECIAL_LABELS).some((s) => label.endsWith(` (${s})`));

/**
 * Kinder zum Loben („Lob: 3 Schüler:innen“ in „Jetzt wichtig“, Kennzahl im Lernstand): genau die „Lob fälligen“ aus praiseDue.
 * blocks = Anlässe in Worten für den Tooltip.
 */
export function praiseCandidates(db: Db, ctx: Ctx, now = new Date()): { studentId: string; name: string; blocks: string[] }[] {
  return praiseDue(db, ctx, now).map((k) => ({ studentId: k.studentId, name: k.name, blocks: k.reasons.flatMap(reasonLabels) }));
}

/** je Kind: Zeitpunkt der letzten Karte in der Klasse (ISO) */
export function lastPraised(db: Db, classId: string): Map<string, string> {
  return new Map(all<{ student_id: string; last: string }>(db, "SELECT student_id, MAX(created_at) AS last FROM praise_cards WHERE class_id = ? GROUP BY student_id", classId).map((r) => [r.student_id, r.last]));
}

/** Kinder, die seit Montag dieser Woche eine Karte bekommen haben */
function praisedThisWeek(db: Db, classId: string, now: Date): Set<string> {
  return new Set(all<{ student_id: string }>(db, "SELECT DISTINCT student_id FROM praise_cards WHERE class_id = ? AND created_at >= ?", classId, mondayIso(now)).map((r) => r.student_id));
}

const quietSince = (now: Date) => new Date(now.getTime() - PRAISE_QUIET_DAYS * 86_400_000).toISOString();

/** Startseite (zwischengespeicherte Vorschläge): gerade geschicktes Lob sofort herausnehmen (Ruhezeit, außer besonderer Anlass) */
export function freshPraise<T extends { studentId: string; blocks: string[] }>(db: Db, classId: string, names: readonly T[], now = new Date()): T[] {
  const last = lastPraised(db, classId);
  const quiet = quietSince(now);
  return withoutPraised(db, classId, names, now).filter((n) => !((last.get(n.studentId) ?? "") >= quiet) || n.blocks.some(isSpecialLabel));
}

/*
 * Wie oft „Lob fällig“? Ausgewertet an den Mathe-Daten (9 Wochen, 224 aktive Kinder, Herbst 2026): mit „ab 1 Übung neu sicher“
 * waren in aktiven Klassen fast alle Kinder markiert, weil im Unterricht viele in einer Stunde mehrere Übungen sicher werden.
 * Deshalb: höhere Schwellen, Ruhezeit je Kind, höchstens ein Fünftel der Klasse je Woche. Besondere Anlässe (drangeblieben,
 * Kapitel sicher, Kurs-Kapitel geschafft) sind selten und gelten immer.
 */
/** „Übungen jetzt sicher“ erst ab so vielen neu sicheren Übungen */
export const PRAISE_SURE_MIN = 5;
/** Drangeblieben: erste Runde unter diesem Anteil ohne Lösungsweg … */
export const PRAISE_GRIT_FIRST_SHARE = 0.6;
/** … mindestens so viele Runden bis „sicher“ */
export const PRAISE_GRIT_ROUNDS = 4;
/** höchstens dieser Anteil der Klasse je Woche „Lob fällig“ (mindestens ein Kind; besondere Anlässe zählen nicht mit) */
export const PRAISE_WEEK_SHARE = 0.2;

/** besondere Anlässe: gelten auch in der Ruhezeit und über den Anteil hinaus */
export const isSpecialReason = (r: Pick<PraiseReason, "kind">) => r.kind === "dran" || r.kind === "kapitelsicher" || (r.kind as string) === "kapitel";

/** Stärke der gewöhnlichen Anlässe: wer zuerst „Lob fällig“ wird, wenn mehr Kinder einen Anlass haben, als Plätze frei sind */
const praiseStrength = (reasons: readonly PraiseReason[]) => reasons.reduce((n, r) =>
  n + (r.kind === "sicher" ? r.count ?? 1 : r.kind === "tage" ? r.days ?? 0 : r.kind === "aufgaben" ? Math.round((r.tasks ?? 0) / 25) : 3), 0);

export interface PraiseDueKid { studentId: string; name: string; reasons: PraiseReason[]; special: boolean; lastPraisedAt: string | null }

/**
 * „Lange nicht geübt“ (dieselbe Regel wie kennzahlen().followUp in server/lernstand.ts): nie angemeldet, noch nie geübt oder länger
 * als RULES.pauseSchoolDays Schultage keine Runde. Wer dort steht, steht nicht in „Lob passt“ (UI-Plan P4: niemand in beiden Listen).
 */
export function longAway(ctx: Ctx, kid: { id: string; hasLoggedIn?: boolean }): boolean {
  if (!kid.hasLoggedIn) return true;
  const last = ctx.data.get(kid.id)?.rounds.at(-1)?.day ?? null;
  return !last || schoolDaysBetween(last, ctx.today) > RULES.pauseSchoolDays;
}

/**
 * „Lob fällig“: EINE Regel für Startseite, Kennzahl, Kinderliste und Reihenfolge in „Lob schicken“.
 * Angemeldet, nicht „lange nicht geübt“ (longAway), ein Anlass, der in den letzten 14 Tagen noch nicht gelobt wurde, und
 * - ein besonderer Anlass (immer), oder
 * - keine Karte in den letzten 28 Tagen und unter den stärksten Anlässen der Klasse: höchstens ein Fünftel der Klasse je Woche,
 *   abzüglich der Kinder, die seit Montag schon eine Karte bekamen.
 */
export function praiseDue(db: Db, ctx: Ctx, now = new Date()): PraiseDueKid[] {
  const done = recentlyPraised(db, ctx.classId!, now);
  const last = lastPraised(db, ctx.classId!);
  const quiet = quietSince(now);
  const week = praisedThisWeek(db, ctx.classId!, now).size;
  const slots = Math.max(1, Math.round(PRAISE_WEEK_SHARE * ctx.students.length)) - week;
  const kids = ctx.students.filter((s) => s.hasLoggedIn && !longAway(ctx, s)).map((s) => ({ studentId: s.id, name: s.name, reasons: praiseGrounds(db, ctx, s.id, done.get(s.id)), lastPraisedAt: last.get(s.id) ?? null }));
  const special = kids.filter((k) => k.reasons.some(isSpecialReason)).map((k) => ({ ...k, special: true }));
  const normal = kids
    .filter((k) => k.reasons.length > 0 && !k.reasons.some(isSpecialReason) && !(k.lastPraisedAt && k.lastPraisedAt >= quiet))
    .sort((a, b) => praiseStrength(b.reasons) - praiseStrength(a.reasons) || a.name.localeCompare(b.name, "de"))
    .slice(0, Math.max(0, slots))
    .map((k) => ({ ...k, special: false }));
  return [...special, ...normal];
}

/** Schwellen der weiteren Gründe (die für Tage und Aufgaben stehen in lernstand-rules.ts: praiseDays = 5, praiseTasks = 100) */
export const PRAISE_TREND_WINDOW_DAYS = 14;
export const PRAISE_TREND_MIN_TASKS = 20;
export const PRAISE_TREND_POINTS = 15;
export const PRAISE_STREAK_WEEKS = 4;

const shiftDay = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Positiver Trend: Anteil der Aufgaben gleich beim ersten Versuch richtig – letzte 14 Tage gegen die 14 davor */
export function trendOf(ctx: Ctx, kidId: string): { before: number; now: number } | null {
  const rounds = ctx.data.get(kidId)?.rounds ?? [];
  const edge = shiftDay(ctx.today, -PRAISE_TREND_WINDOW_DAYS);
  const old = shiftDay(ctx.today, -2 * PRAISE_TREND_WINDOW_DAYS);
  const rate = (from: string, to: string) => {
    let tasks = 0, first = 0;
    for (const r of rounds) if (r.day > from && r.day <= to) for (const levels of r.per.values()) for (const v of levels.values()) { tasks += v.tasks; first += v.first; }
    return { tasks, share: tasks ? first / tasks : 0 };
  };
  const a = rate(old, edge), b = rate(edge, ctx.today);
  if (a.tasks < PRAISE_TREND_MIN_TASKS || b.tasks < PRAISE_TREND_MIN_TASKS) return null;
  return b.share - a.share >= PRAISE_TREND_POINTS / 100 ? { before: Math.round(a.share * 100), now: Math.round(b.share * 100) } : null;
}

/**
 * Drangeblieben: die erste Runde der Übung lief schwach (unter 60 % ohne Lösungsweg), bis „sicher“ brauchte es mindestens 4 Runden.
 * Aufgerufen nur für Übungen, die im Zeitfenster neu sicher wurden.
 */
export function gritOf(ctx: Ctx, kidId: string, blockId: string): boolean {
  const items = itemsOf(ctx, kidId, blockId, null);
  if (!items.length || new Set(items.map((i) => i.run)).size < PRAISE_GRIT_ROUNDS) return false;
  const first = items.filter((i) => i.run === items[0]!.run);
  return first.filter((i) => i.ok).length / first.length < PRAISE_GRIT_FIRST_SHARE;
}

const chapterCache = new WeakMap<Ctx, { key: string; title: string; ids: string[]; scope: PraiseScope }[]>();
/**
 * Kapitel mit mindestens 2 verteilten Übungen (für „Kapitel sicher“). scope sagt, was „sicher“ dann wirklich umfasst:
 * alles Übbare des Kapitels verteilt = kapitel, sonst ein ganz verteiltes Unterkapitel = abschnitt, sonst nur das Verteilte = verteilt.
 */
function sureChapterDefs(ctx: Ctx) {
  let list = chapterCache.get(ctx);
  if (!list) {
    const given = new Set(ctx.distributed);
    // knobeln und eaOnly gibt es nicht in jeder App; eaOnly wie visibleIn: im gA-Kurs ausgeblendet
    const niveau = (ctx as { niveau?: string | null }).niveau;
    const practicable = [...ctx.catalog.values()].filter((b) => { const x = b as { ready?: boolean; knobeln?: boolean; eaOnly?: boolean }; return x.ready !== false && !x.knobeln && !(x.eaOnly && niveau === "gA"); });
    list = classChapters(ctx, null)
      .map((ch) => {
        const ids = chapterBlocks(ch).map((b) => b.id).filter((id) => given.has(id));
        const inChapter = practicable.filter((b) => { const grade = (b as { grade?: number }).grade; return b.chapter === ch.number && (grade === undefined || ch.key === `${grade}-${b.chapter}`); });
        const sections = ch.sections.filter((s) => s.blocks.some((b) => given.has(b.id)));
        const only = sections.length === 1 ? sections[0]! : null;
        const wholeSection = !!only && inChapter.filter((b) => b.section === only.number).every((b) => given.has(b.id));
        const scope: PraiseScope = inChapter.every((b) => given.has(b.id)) ? "kapitel" : wholeSection ? "abschnitt" : "verteilt";
        return { key: ch.key, title: scope === "abschnitt" ? only!.title : ch.title, ids, scope };
      })
      .filter((ch) => ch.ids.length >= 2);
    chapterCache.set(ctx, list);
  }
  return list;
}

/** Kapitel sicher: alle verteilten Übungen eines Kapitels heute sicher, am Anfang des Zeitfensters noch nicht (Lernstand-Regel wie praiseOf) */
export function chaptersSure(ctx: Ctx, kidId: string): { id: string; title: string; scope: PraiseScope }[] {
  const tomorrow = startIso(addDays(ctx.today, 1));
  const since = startIso(praiseSince(ctx));
  const sure = (id: string, until: string) => kidBlockStatus(ctx, kidId, id, null, until) === "sicher";
  return sureChapterDefs(ctx)
    .filter((ch) => ch.ids.every((id) => sure(id, tomorrow)) && !ch.ids.every((id) => sure(id, since)))
    .map((ch) => ({ id: `${PRAISE_GROUND_IDS.kapitelsicher}:${ch.key}`, title: ch.title, scope: ch.scope }));
}

/** Titel des Anlasses „Kapitel sicher“: sagt, ob es das ganze Kapitel, ein Unterkapitel oder nur das Verteilte ist */
const chapterReasonTitle = (chapters: readonly { title: string; scope: PraiseScope }[]) => {
  const one = chapters.length === 1 ? chapters[0]! : null;
  if (one) return one.scope === "abschnitt" ? `Unterkapitel „${one.title}“ sicher` : one.scope === "verteilt" ? `Alle verteilten Übungen in „${one.title}“ sicher` : `Kapitel „${one.title}“ sicher`;
  return chapters.every((c) => c.scope === "kapitel") ? `${chapters.length} Kapitel sicher` : `${chapters.length} Themen sicher`;
};

const sammel = (kind: "sicher" | "dran", list: readonly { blockId: string; title: string }[]): PraiseReason => ({
  blockId: PRAISE_GROUND_IDS[kind], kind, count: list.length, ids: list.map((p) => p.blockId), titles: list.map((p) => p.title),
  title: kind === "sicher" ? `${list.length} ${list.length === 1 ? "Übung" : "Übungen"} jetzt sicher`
    : list.length === 1 ? `drangeblieben bei „${list[0]!.title}“, jetzt sicher` : `bei ${list.length} Übungen drangeblieben, jetzt sicher`,
});

/**
 * Gründe zum Loben für ein Kind, je Grund EIN Anlass: Kapitel sicher, drangeblieben (beide besonders), mindestens 5 neu sichere
 * Übungen zusammen, viele Tage, viele Aufgaben, positiver Trend, langer Wochenziel-Streak, Anlässe der Kurse.
 * „deutlich besser“ wird nicht mehr vorgeschlagen (zu häufig). `done` = Schlüssel, für die in den letzten 14 Tagen schon eine Karte ging.
 */
export function praiseGrounds(db: Db, ctx: Ctx, studentId: string, done?: ReadonlySet<string>): PraiseReason[] {
  const fresh = praiseOf(ctx, studentId).filter((p) => p.kind === "sicher" && !done?.has(p.blockId));
  const out: PraiseReason[] = [];
  const chapters = chaptersSure(ctx, studentId).filter((c) => !done?.has(c.id));
  if (chapters.length) {
    out.push({
      blockId: PRAISE_GROUND_IDS.kapitelsicher, kind: "kapitelsicher", count: chapters.length, ids: chapters.map((c) => c.id), titles: chapters.map((c) => c.title), scopes: chapters.map((c) => c.scope),
      title: chapterReasonTitle(chapters),
    });
  }
  const grit = fresh.filter((p) => gritOf(ctx, studentId, p.blockId));
  if (grit.length) out.push(sammel("dran", grit));
  const sure = fresh.filter((p) => !grit.includes(p));
  if (fresh.length >= PRAISE_SURE_MIN && sure.length) out.push(sammel("sicher", sure));
  const { days, tasks } = diligenceDetail(ctx, studentId);
  if (days >= RULES.praiseDays && !done?.has(PRAISE_GROUND_IDS.tage) && !done?.has(FLEISS_ID)) out.push({ blockId: PRAISE_GROUND_IDS.tage, kind: "tage", days, title: `an ${days} der letzten 7 Tage geübt` });
  if (tasks >= RULES.praiseTasks && !done?.has(PRAISE_GROUND_IDS.aufgaben) && !done?.has(FLEISS_ID)) out.push({ blockId: PRAISE_GROUND_IDS.aufgaben, kind: "aufgaben", tasks, title: `${tasks} Aufgaben in den letzten 7 Tagen geübt` });
  if (!done?.has(PRAISE_GROUND_IDS.trend)) {
    const t = trendOf(ctx, studentId);
    if (t) out.push({ blockId: PRAISE_GROUND_IDS.trend, kind: "trend", title: `mehr gleich richtig gelöst (${t.before} % → ${t.now} %)` });
  }
  if (!done?.has(PRAISE_GROUND_IDS.streak)) {
    const weeks = weekGoal(db, studentId, ctx.now).streak;
    if (weeks >= PRAISE_STREAK_WEEKS) out.push({ blockId: PRAISE_GROUND_IDS.streak, kind: "streak", weeks, title: `Wochenziel seit ${weeks} Wochen erreicht` });
  }
  out.push(...(activityPraise(db, studentId, ctx.now, done) as PraiseReason[]));
  return out;
}

/** Anlässe zum Loben für ein Kind (Gründe wie praiseGrounds), ohne schon gelobte der letzten 14 Tage */
export function praiseReasons(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string, studentId: string): PraiseReason[] {
  const ctx = cachedClassCtx(db, catalog, builtinSheets, classId);
  return praiseGrounds(db, ctx, studentId, recentlyPraised(db, classId).get(studentId));
}

/** zuletzt für dieses Kind benutzte Vorlagen dieser Lehrkraft (neueste zuerst, ohne Doppelte, höchstens 12) */
function recentTemplateIds(db: Db, teacherId: string, studentId: string): string[] {
  const rows = all<{ templates_json: string | null }>(db, "SELECT templates_json FROM praise_cards WHERE teacher_id = ? AND student_id = ? AND templates_json IS NOT NULL ORDER BY created_at DESC LIMIT 6", teacherId, studentId);
  return dedupe(rows.flatMap((r) => parseIds(r.templates_json))).slice(0, 12);
}
const parseIds = (json: string | null): string[] => { try { const v = JSON.parse(json ?? "[]") as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };
const dedupe = (list: string[]) => [...new Set(list)];

/** Informationen für „Lob schicken“ bei einem Kind: Anlässe, zuletzt Geschicktes, Vorlagen der Lehrkraft */
export function praiseInfo(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, classId: string, studentId: string): PraiseInfo {
  requireClassAccess(db, classId, user, "view");
  return {
    reasons: praiseReasons(db, catalog, builtinSheets, classId, studentId), sent: praiseSent(db, classId, studentId),
    templates: praiseTemplates(db, user.id), recentTemplateIds: recentTemplateIds(db, user.id, studentId),
  };
}

export function sendPraise(
  db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, classId: string, studentId: string,
  input: { blockIds?: unknown; message?: unknown; templateIds?: unknown; compose?: unknown },
): PraiseCard {
  requireClassAccess(db, classId, user, "edit");
  if (!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, studentId)) throw new HttpError(404, "Dieses Kind ist nicht in der Klasse.");
  let message = typeof input.message === "string" ? input.message.replace(/\s+/g, " ").trim() : "";
  if (message.length > MAX_PRAISE_MESSAGE) throw new HttpError(400, `Die Nachricht ist zu lang (höchstens ${MAX_PRAISE_MESSAGE} Zeichen).`);
  const all_ = praiseReasons(db, catalog, builtinSheets, classId, studentId);
  const wanted = Array.isArray(input.blockIds) ? new Set(input.blockIds.filter((id): id is string => typeof id === "string")) : null;
  // gewählt wird über den Grund („@sicher“) oder – wie früher – über eine Übung darin bzw. „@fleiss“
  const isWanted = (r: PraiseReason) => !!wanted && (wanted.has(r.blockId) || (r.ids ?? []).some((id) => wanted.has(id)) || (wanted.has(FLEISS_ID) && (r.kind === "tage" || r.kind === "aufgaben")));
  const reasons = (wanted ? all_.filter(isWanted) : all_).slice(0, 6);
  // Satz aus den Vorlagen der Lehrkraft (MCP lob_senden mit vorlage, sonst setzt ihn die Oberfläche selbst ein)
  let templateIds = Array.isArray(input.templateIds) ? dedupe(input.templateIds.filter((x): x is string => typeof x === "string" && x.length <= 80)).slice(0, 8) : [];
  if (!message && input.compose === true && reasons.length) {
    const kidName = get<{ name: string }>(db, "SELECT name FROM users WHERE id = ?", studentId)?.name ?? "";
    const made = composePraise({ reasons, templates: praiseTemplates(db, user.id), name: praiseFirstName(kidName), avoid: recentTemplateIds(db, user.id, studentId), shift: Math.floor(Math.random() * 1000) });
    message = made.text;
    templateIds = made.used;
  }
  if (!reasons.length && !message) throw new HttpError(400, "Schreib ein paar Worte. Es gibt gerade keinen Anlass aus „Loben“.");
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const today = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM praise_cards WHERE student_id = ? AND teacher_id = ? AND created_at >= ?", studentId, user.id, since)?.n ?? 0;
  if (today >= MAX_PRAISE_PER_DAY) throw new HttpError(429, `Diesem Kind hast du in den letzten 24 Stunden schon ${MAX_PRAISE_PER_DAY} Lob-Karten geschickt.`);
  const id = newId();
  const motif = PRAISE_MOTIFS[Math.floor(Math.random() * PRAISE_MOTIFS.length)];
  run(db, "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, message, motif, created_at, templates_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id, classId, studentId, user.id, JSON.stringify(reasons), message || null, motif, nowIso(), templateIds.length ? JSON.stringify(templateIds) : null);
  return withTeacher(db, 1, "WHERE p.id = ?", id)[0];
}

const withTeacher = (db: Db, limit: number, where: string, ...params: string[]) => all<CardRow>(
  db, `SELECT p.*, t.name AS teacher_name FROM praise_cards p LEFT JOIN users t ON t.id = p.teacher_id ${where} ORDER BY p.created_at DESC LIMIT ${limit}`, ...params,
).map(card);

/** Karten eines Kindes (neueste zuerst, Archiv: bis 200) */
export const praiseForStudent = (db: Db, studentId: string) => withTeacher(db, 200, "WHERE p.student_id = ?", studentId);

/** Karten an ein Kind in einer Klasse (Seite des Kindes, Lehrkraft) */
export const praiseSent = (db: Db, classId: string, studentId: string) => withTeacher(db, 20, "WHERE p.class_id = ? AND p.student_id = ?", classId, studentId);

const ownCard = (db: Db, user: UserRow, id: string) => {
  const row = get<{ student_id: string }>(db, "SELECT student_id FROM praise_cards WHERE id = ?", id);
  if (!row || row.student_id !== user.id) throw new HttpError(404, "Diese Karte gibt es nicht.");
};

/** Kind tippt die Karte an: „geöffnet“ (nur das eigene Kind; mehrfaches Öffnen ändert nichts) */
export function openPraise(db: Db, user: UserRow, id: string) {
  ownCard(db, user, id);
  run(db, "UPDATE praise_cards SET opened_at = COALESCE(opened_at, ?), seen_at = COALESCE(seen_at, ?) WHERE id = ?", nowIso(), nowIso(), id);
}

/** Freiwilliges „Danke“ (ein Tipp); zählt zugleich als geöffnet */
export function thankPraise(db: Db, user: UserRow, id: string) {
  ownCard(db, user, id);
  const now = nowIso();
  run(db, "UPDATE praise_cards SET thanked_at = COALESCE(thanked_at, ?), opened_at = COALESCE(opened_at, ?), seen_at = COALESCE(seen_at, ?) WHERE id = ?", now, now, now, id);
}

/** Übersicht der Klasse: alle Karten der letzten `days` Tage (neueste zuerst, höchstens 300) */
export function praiseOverview(db: Db, user: UserRow, classId: string, days = 90): PraiseOverviewRow[] {
  requireClassAccess(db, classId, user, "view");
  const since = new Date(Date.now() - Math.max(1, Math.min(days, 730)) * 86_400_000).toISOString();
  return all<CardRow & { student_name: string }>(
    db,
    `SELECT p.*, t.name AS teacher_name, s.name AS student_name FROM praise_cards p JOIN users s ON s.id = p.student_id LEFT JOIN users t ON t.id = p.teacher_id
     WHERE p.class_id = ? AND p.created_at >= ? ORDER BY p.created_at DESC LIMIT 300`,
    classId, since,
  ).map((r) => ({
    id: r.id, studentId: r.student_id, studentName: r.student_name, reasons: parseReasons(r.reasons_json), message: r.message,
    createdAt: r.created_at, openedAt: r.opened_at, thankedAt: r.thanked_at, from: r.teacher_name ?? null,
  }));
}

/** Karte zurückziehen (versehentlich geschickt): nur mit Bearbeiten-Zugriff auf die Klasse der Karte */
export function withdrawPraise(db: Db, user: UserRow, classId: string, id: string) {
  requireClassAccess(db, classId, user, "edit");
  const row = get<{ class_id: string }>(db, "SELECT class_id FROM praise_cards WHERE id = ?", id);
  if (!row || row.class_id !== classId) throw new HttpError(404, "Diese Karte gibt es nicht.");
  run(db, "DELETE FROM praise_cards WHERE id = ?", id);
}

const LONG_AGO_DAYS = 28;
const mondayIso = (now: Date) => {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString();
};

/**
 * Vorschläge ohne Druck: zuerst wer „Lob fällig“ ist (praiseDue), dann weitere mit Anlass, dann wer seit 4 Wochen keine Karte
 * hatte. Wer in der Ruhezeit schon eine Karte bekam, fällt heraus (außer mit besonderem Anlass).
 */
export function praiseQueue(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, classId: string, at?: Date): PraiseQueue {
  requireClassAccess(db, classId, user, "view");
  // ohne feste Zeit (Normalfall): Kontext aus dem Zwischenspeicher
  const now = at ?? new Date();
  const ctx = at ? classCtx(db, catalog, builtinSheets, classId, at) : cachedClassCtx(db, catalog, builtinSheets, classId);
  const last = lastPraised(db, classId);
  const monday = mondayIso(now);
  const quiet = quietSince(now);
  const done = recentlyPraised(db, classId, now);
  const due = new Map(praiseDue(db, ctx, now).map((k) => [k.studentId, k]));
  const recent = new Map<string, string[]>();
  for (const r of all<{ student_id: string; templates_json: string | null }>(db, "SELECT student_id, templates_json FROM praise_cards WHERE class_id = ? AND teacher_id = ? AND templates_json IS NOT NULL ORDER BY created_at DESC", classId, user.id)) {
    recent.set(r.student_id, [...(recent.get(r.student_id) ?? []), ...parseIds(r.templates_json)]);
  }
  const longAgoBefore = new Date(now.getTime() - LONG_AGO_DAYS * 86_400_000).toISOString();
  const weekEmpty = ![...last.values()].some((t) => t >= monday);
  const all_ = ctx.students.filter((s) => s.hasLoggedIn).map((s) => {
    const lastPraisedAt = last.get(s.id) ?? null;
    const d = due.get(s.id);
    return {
      studentId: s.id, name: s.name, reasons: d?.reasons ?? praiseGrounds(db, ctx, s.id, done.get(s.id)), due: !!d, special: !!d?.special,
      lastPraisedAt, longAgo: !lastPraisedAt || lastPraisedAt < longAgoBefore, recentTemplateIds: dedupe(recent.get(s.id) ?? []).slice(0, 12),
    };
  });
  const quietNow = (k: { lastPraisedAt: string | null }) => !!k.lastPraisedAt && k.lastPraisedAt >= quiet;
  const kids = all_
    .filter((k) => k.due || (!quietNow(k) && (k.reasons.length > 0 || k.longAgo)))
    .sort((a, b) => Number(b.special) - Number(a.special) || Number(b.due) - Number(a.due) || Number(b.reasons.length > 0) - Number(a.reasons.length > 0)
      || Number(b.longAgo) - Number(a.longAgo) || a.name.localeCompare(b.name, "de"));
  // Aufteilung der ganzen Klasse (Summe = Klasse): nicht angemeldet, kürzlich gelobt, Lob fällig, weitere mit Anlass, ohne Anlass
  const counts = { total: ctx.students.length, due: 0, withReason: 0, noReason: 0, praisedRecent: 0, notLoggedIn: ctx.students.length - all_.length };
  for (const k of all_) {
    if (k.due) counts.due++;
    else if (quietNow(k)) counts.praisedRecent++;
    else if (k.reasons.length) counts.withReason++;
    else counts.noReason++;
  }
  return { weekEmpty, kids, counts, templates: praiseTemplates(db, user.id) };
}

export function praiseRoutes({ db, catalog, builtinSheets }: { db: Db; catalog: BlockCatalog; builtinSheets: readonly PracticeSheet[] }) {
  const app = new Hono<AppEnv>();
  const compute = classComputeOf(db) ?? createClassCompute({ db, catalog, builtinSheets, useWorker: false });
  const me = (c: Context<AppEnv>) => { const u = c.get("user"); if (!u) throw new HttpError(401, "Bitte melde dich an."); return u; };
  const teacher = (c: Context<AppEnv>) => { const u = me(c); if (u.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte."); return u; };

  app.get("/me/praise", (c) => {
    const u = me(c);
    if (u.role !== "student") return c.json([] as PraiseCard[]);
    return c.json(praiseForStudent(db, u.id));
  });
  app.post("/me/praise/:pid/open", (c) => { openPraise(db, me(c), c.req.param("pid")); return c.json({ ok: true as const }); });
  app.post("/me/praise/:pid/seen", (c) => { openPraise(db, me(c), c.req.param("pid")); return c.json({ ok: true as const }); }); // Alias (früher)
  app.post("/me/praise/:pid/thanks", (c) => { thankPraise(db, me(c), c.req.param("pid")); return c.json({ ok: true as const }); });

  app.get("/classes/:id/praise", (c) => c.json(praiseOverview(db, teacher(c), c.req.param("id"), Number(c.req.query("days")) || 90)));
  app.get("/classes/:id/praise/queue", (c) => {
    const user = teacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    // je Lehrkraft (eigene Vorlagen) und Klasse; ungültig bei neuer Runde der Klasse und jeder anderen Änderung (cache.ts);
    // gerechnet im Worker (class-compute.ts)
    return cachedJsonAsync(c, db, [classTag(classId)], () => compute.run({ kind: "praiseQueue", classId, user }), user.id);
  });
  app.delete("/classes/:id/praise/:pid", (c) => { withdrawPraise(db, teacher(c), c.req.param("id"), c.req.param("pid")); return c.json({ ok: true as const }); });

  app.get("/classes/:id/students/:sid/praise", (c) => {
    return c.json(praiseInfo(db, catalog, builtinSheets, teacher(c), c.req.param("id"), c.req.param("sid")));
  });
  // Lob-Vorlagen der Lehrkraft (privat)
  app.get("/me/praise-templates", (c) => c.json(praiseTemplateSet(db, teacher(c).id)));
  app.put("/me/praise-templates", async (c) => {
    const u = teacher(c);
    return c.json(savePraiseTemplates(db, u.id, await readJson(c)));
  });
  app.post("/classes/:id/students/:sid/praise", async (c) => {
    const body = await readJson(c);
    return c.json(sendPraise(db, catalog, builtinSheets, teacher(c), c.req.param("id"), c.req.param("sid"), body), 201);
  });
  return app;
}
