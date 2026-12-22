// „Fehler und Runden“ für Kinder (Reiter in „Mein Fortschritt“): wiederkehrende Fehler mit Verlauf und eigenem Beispiel, was
// schon klappt, und die letzten Runden. Nur vorhandene Daten (results), keine neue Speicherung.
//
// Schutz: Jede Abfrage hängt an der angemeldeten Person (user_id = Sitzung), es gibt keine Kennung eines anderen Kindes in
// der Adresse. Tests der Lehrkraft stehen nicht in results und erscheinen hier nie; Probearbeiten nur mit dem Ergebnis
// (kidRun); pausierte Runden sind noch nicht in results.
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, type Db, type ResultRow, type UserRow } from "@app/server/db.ts";
import type { BlockCatalog, CatalogBlock } from "@app/server/blocks.ts";
import { cleanTag, itemsOf, kidBlockStatus, kidCtx, roundsOf, type Ctx, type Round } from "@app/server/lernstand.ts";
import { toRunDetail } from "@app/server/overview.ts";
import type { PracticeSheet, RunDetail } from "@app/src/shared/api-types.ts";
import type { Level } from "../src/content/exercise.ts";
import { MY_RULES, type MyMistake, type MyMistakeExample, type MyOutcome, type MyRound, type MyRounds, type MyStrength } from "../src/shared/my-rounds.ts";
import { OWN_TEST_ROUND_TITLE } from "../src/shared/own-tests.ts";
import { cachedKidJson } from "./cache.ts";
import { HttpError } from "./errors.ts";

/** Runden in der Liste; ältere bleiben auf der Übungsseite sichtbar */
const MAX_ROUNDS = 40;
const MAX_OPEN = 6;
const MAX_GONE = 4;
const RETENTION_MS = 365 * 86_400_000;
const FOUR_WEEKS_MS = 28 * 86_400_000;

export interface MyRoundsDeps {
  db: Db;
  catalog: BlockCatalog;
  builtinSheets: readonly PracticeSheet[];
  /** Darf das Kind die Übung üben (frei oder zugewiesen)? Fehlt: alles Fertige ist frei */
  mayPractice?: (userId: string, block: CatalogBlock) => boolean;
  /** Stichwort für Kinder; fehlt: wie in der Rückmeldung */
  tagOf?: (code: string, tag: string) => string;
  /** alte Kennung im Protokoll → heutige Kennung der Übung */
  canonical?: (blockId: string, code: string) => string;
}

const since = (now: Date) => new Date(now.getTime() - RETENTION_MS).toISOString();
const maxLevel = (round: Round, blockId: string) => Math.max(0, ...(round.per.get(blockId)?.keys() ?? [])) as Level | 0;

/** Stichwort als Überschrift: wie in der Rückmeldung, mit großem Anfangsbuchstaben */
const kidTag = (deps: Pick<MyRoundsDeps, "tagOf">) => (code: string, tag: string) => {
  const text = deps.tagOf?.(code, tag) ?? cleanTag(tag);
  return text.charAt(0).toLocaleUpperCase("de-DE") + text.slice(1);
};

/** Wiederkehrende Fehler eines Kindes: in mindestens zwei Runden derselben Übung (gemischte Runden lassen sich keiner Übung zuordnen) */
export function myMistakes(ctx: Ctx, kidId: string, deps: Pick<MyRoundsDeps, "mayPractice" | "tagOf">): MyMistake[] {
  const byBlock = new Map<string, Round[]>();
  for (const round of roundsOf(ctx, kidId, null)) {
    if (!round.blockId) continue;
    const list = byBlock.get(round.blockId);
    if (list) list.push(round); else byBlock.set(round.blockId, [round]);
  }
  const out: MyMistake[] = [];
  for (const [blockId, rounds] of byBlock) {
    const block = ctx.catalog.get(blockId);
    if (!block) continue;
    const codes = new Set(rounds.flatMap((round) => round.mistakes.map((m) => m.code)));
    let allowed: boolean | null = null;
    for (const code of codes) {
      const hitOf = (round: Round) => round.mistakes.find((m) => m.code === code);
      const hits = rounds.filter(hitOf);
      if (hits.length < MY_RULES.minRounds) continue;
      const lastHit = hits[hits.length - 1];
      const level = (maxLevel(lastHit, blockId) || 1) as Level;
      // Auf einer leichteren Stufe kann der Fehler oft gar nicht vorkommen: solche Runden beweisen nichts
      const fair = rounds.filter((round) => hitOf(round) || maxLevel(round, blockId) >= level);
      const after = fair.slice(fair.indexOf(lastHit) + 1);
      const proven = after.every((round) => round.mistakes.length < MY_RULES.roundCap);
      const gone = proven && after.length >= MY_RULES.cleanRounds && after.reduce((n, round) => n + round.tasks, 0) >= MY_RULES.cleanTasks;
      // Übung sitzt insgesamt und der Fehler fehlt schon eine Weile: kein Thema mehr. Anders als bei der Lehrkraft genügt „sicher“
      // allein nicht: Das Kind sucht hier seine häufigen Fehler, auch wenn es sie meist selbst verbessert.
      if (!gone && after.length >= MY_RULES.cleanRounds && kidBlockStatus(ctx, kidId, blockId, null) === "sicher") continue;
      const latest = hitOf(lastHit)!;
      allowed ??= block.ready && (deps.mayPractice?.(kidId, block) ?? true);
      out.push({
        blockId, code, title: block.title, level,
        tag: kidTag(deps)(code, latest.tag),
        rule: latest.rule ?? hits.map((round) => hitOf(round)!.rule).findLast(Boolean) ?? null,
        state: gone ? "weg" : "dran",
        recent: fair.slice(-MY_RULES.dots).map((round) => ({ at: round.at, hit: !!hitOf(round) })),
        clean: after.length, last: lastHit.at, practice: allowed,
      });
    }
  }
  const hitsIn = (m: MyMistake) => m.recent.filter((r) => r.hit).length;
  const recentFrom = new Date(ctx.now.getTime() - 2 * FOUR_WEEKS_MS).toISOString();
  const fresh = (m: MyMistake) => Number(m.last >= recentFrom);
  const open = out.filter((m) => m.state === "dran")
    .sort((a, b) => fresh(b) - fresh(a) || hitsIn(b) - hitsIn(a) || a.clean - b.clean || b.last.localeCompare(a.last));
  const gone = out.filter((m) => m.state === "weg").sort((a, b) => b.last.localeCompare(a.last));
  return [...open.slice(0, MAX_OPEN), ...gone.slice(0, MAX_GONE)];
}

/** „Das klappt schon“: Übung und Stufe, deren letzte Aufgaben fast alle sofort richtig waren; zuletzt geübte zuerst, je Übung eine */
export function myStrengths(ctx: Ctx, kidId: string): MyStrength[] {
  const found: (MyStrength & { at: string })[] = [];
  for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
    const block = ctx.catalog.get(blockId);
    if (!block) continue;
    const items = itemsOf(ctx, kidId, blockId, null);
    for (const level of [3, 2, 1] as const) {
      const last = items.filter((item) => item.level === level).slice(-MY_RULES.strengthWindow);
      const first = last.filter((item) => item.first).length;
      if (last.length < MY_RULES.strengthMin || first / last.length < MY_RULES.strengthShare) continue;
      found.push({ blockId, title: block.title, level, first, of: last.length, items: last.map((i) => (i.first ? "first" : i.ok ? "second" : "failed")), at: last[last.length - 1].at });
      break;
    }
  }
  return found.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3).map(({ at: _at, ...s }) => s);
}

const ROUND_SQL = "SELECT r.*, w.title AS ws_title FROM results r LEFT JOIN worksheets w ON w.id = r.worksheet_id WHERE r.user_id = ? AND r.created_at >= ?";
type Row = ResultRow & { ws_title: string | null };

function toMyRound(run: RunDetail, ownTitle: boolean, tagOf: (code: string, tag: string) => string): MyRound {
  // Probearbeit gibt es nur in manchen Fächern: Felder nur lesen, wenn sie da sind
  const probe = run as RunDetail & { probe?: true; correct?: number; total?: number };
  const items = run.items.filter((item) => !(item as { twin?: boolean }).twin);
  // gemischt = Aufgabenserie oder mehrere Übungen (eine Mischrunde aus nur einer Übung zählt wie im Lernstand als diese Übung)
  const blocks = new Set(items.map((item) => item.blockId ?? run.blockId));
  const mixed = run.kind === "worksheet" || blocks.size > 1;
  return {
    id: run.id, at: run.createdAt, title: mixed && !ownTitle ? "Gemischte Runde" : run.title, blockId: mixed ? null : ([...blocks][0] ?? run.blockId), mixed, homework: run.assignmentId !== null,
    items: items.map((item) => ({ outcome: item.outcome as MyOutcome, level: item.level as Level })),
    ...(probe.probe ? { probe: { correct: probe.correct ?? 0, total: probe.total ?? 0 } } : {}),
    tags: [...new Set((run.mistakes ?? []).map((m) => tagOf(m.code, m.tag)))].slice(0, 2),
  };
}

/** Runde für das Kind; von einer Probearbeit bleibt in jeder App nur das Ergebnis (keine Aufgaben, kein Protokoll, keine Fehler) */
function kidRun(row: Row, title: (id: string) => string | undefined): RunDetail {
  const run = toRunDetail(row, title);
  if (row.kind !== "block" || row.title !== OWN_TEST_ROUND_TITLE) return run;
  const { mistakes: _mistakes, ...rest } = run;
  return { ...rest, items: [], log: null, probe: true, correct: Number(row.correct), total: Number(row.total) } as RunDetail;
}

interface StepLike { checks?: { codes?: (string | null)[]; status?: string[] }[] }
/** Protokoll einer Aufgabe: Schritte flach (Mathe, Physik) oder in der Kern-Form unter `log` (Informatik, Musik) */
interface LogLike { steps?: StepLike[]; log?: { steps?: StepLike[] } }

/** jüngstes eigenes Beispiel zu einem Fehler aus den gespeicherten Protokollen (null: keines gespeichert) */
export function myExample(db: Db, kidId: string, blockId: string, code: string, now: Date, canonical: (blockId: string, code: string) => string = (_b, c) => c): MyMistakeExample | null {
  const rows = all<Row>(db, `${ROUND_SQL} AND r.block_id = ? AND r.log_json IS NOT NULL AND r.mistakes_json IS NOT NULL ORDER BY r.created_at DESC, r.id DESC LIMIT 30`, kidId, since(now), blockId);
  for (const row of rows) {
    const run = kidRun(row, () => undefined);
    if (!run.mistakes?.some((m) => canonical(blockId, m.code) === code)) continue;
    for (const entry of (run.log ?? []) as unknown as LogLike[]) {
      for (const [step, log] of (entry.steps ?? entry.log?.steps ?? []).entries()) {
        for (const [check, c] of (log?.checks ?? []).entries()) {
          const gap = (c.codes ?? []).findIndex((value, i) => value !== null && c.status?.[i] === "error" && canonical(blockId, value) === code);
          if (gap >= 0) return { runId: run.id, at: run.createdAt, entry, step, check, gap };
        }
      }
    }
  }
  return null;
}

export function buildMyRounds(ctx: Ctx, kidId: string, deps: MyRoundsDeps): MyRounds {
  const { db, catalog } = deps;
  const tagOf = kidTag(deps);
  const mistakes = myMistakes(ctx, kidId, deps);
  const focus = mistakes.find((m) => m.state === "dran");
  const from = since(ctx.now);
  // ohne Protokoll lesen (groß), die Einzelansicht holt es nach
  const rows = all<Row>(db, `${ROUND_SQL} ORDER BY r.created_at DESC, r.id DESC LIMIT ${MAX_ROUNDS}`.replace("SELECT r.*", "SELECT r.id, r.user_id, r.kind, r.block_id, r.worksheet_id, r.title, r.level, r.assignment_id, r.correct, r.total, r.score, r.created_at, r.items_json, r.mistakes_json"), kidId, from);
  const recent = new Date(ctx.now.getTime() - FOUR_WEEKS_MS).toISOString();
  let selfFixed = 0;
  let firstRight = 0;
  for (const list of ctx.data.get(kidId)?.items.values() ?? []) for (const item of list) {
    if (item.at < recent || !item.ok) continue;
    if (item.first) firstRight++; else selfFixed++;
  }
  return {
    strengths: myStrengths(ctx, kidId),
    firstRight,
    selfFixed,
    mistakes,
    example: focus ? myExample(db, kidId, focus.blockId, focus.code, ctx.now, deps.canonical) : null,
    rounds: rows.map((row) => toMyRound(kidRun(row, (id) => catalog.get(id)?.title), row.kind === "worksheet" || !!row.title, tagOf)),
    total: Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND created_at >= ?", kidId, from)?.n ?? 0),
  };
}

function student(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "student") throw new HttpError(403, "Diese Übersicht gibt es nur für Schüler:innen.");
  return user;
}

export function myRoundsRoutes(deps: MyRoundsDeps) {
  const { db, catalog, builtinSheets } = deps;
  const app = new Hono<AppEnv>();

  app.get("/me/rounds", (c) => {
    const user = student(c);
    return cachedKidJson(c, db, user.id, () => buildMyRounds(kidCtx(db, catalog, builtinSheets, { id: user.id, name: user.name }), user.id, deps));
  });

  // eine eigene Runde mit Aufgaben und Eingaben; fremde und unbekannte Runden sind nicht zu unterscheiden
  app.get("/me/rounds/:id", (c) => {
    const user = student(c);
    const id = c.req.param("id");
    const row = /^\d{1,15}$/.test(id) ? get<Row>(db, `${ROUND_SQL} AND r.id = ?`, user.id, since(new Date()), Number(id)) : undefined;
    if (!row) throw new HttpError(404, "Diese Runde gibt es nicht (mehr).");
    return c.json(kidRun(row, (block) => catalog.get(block)?.title));
  });

  app.get("/me/mistakes/:blockId/:code", (c) => {
    const user = student(c);
    return c.json({ example: myExample(db, user.id, c.req.param("blockId"), c.req.param("code"), new Date(), deps.canonical) });
  });

  return app;
}
