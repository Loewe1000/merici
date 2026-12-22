// „Stärken und Fehler“ für Kinder (Reiter in „Mein Fortschritt“): „Runde für heute“, wiederkehrende Fehler mit Verlauf und
// eigenem Beispiel, was schon klappt, und die letzten Runden; dazu der eigene Stand je Übung für „Für die Arbeit“. Nur vorhandene Daten (results), keine neue Speicherung.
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
import { MY_RULES, TODAY_ROUND_TITLE, type MyMistake, type MyMistakeExample, type MyOutcome, type MyRound, type MyRounds, type MyStrength, type MyTopics, type TodayPart, type TodayRound } from "../src/shared/my-rounds.ts";
import { OWN_TEST_ROUND_TITLE } from "../src/shared/own-tests.ts";
import { cachedKidJson } from "./cache.ts";
import { localDate } from "./dashboard.ts";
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

interface StepLike { checks?: { codes?: (string | null)[]; status?: string[]; inputs?: unknown[] }[] }
/** Protokoll einer Aufgabe: Schritte flach (Mathe, Physik) oder in der Kern-Form unter `log` (Informatik, Musik) */
interface LogLike { task?: { blockId?: string }; steps?: StepLike[]; log?: { steps?: StepLike[] } }
const loggedSteps = (entry: LogLike): StepLike[] => entry.steps ?? entry.log?.steps ?? [];

/** eine Runde aus Sicht EINER Übung (gemischte Runden erscheinen bei jeder ihrer Übungen) */
interface View { at: string; tasks: number; level: Level | 0; mistakes: Round["mistakes"]; full: boolean; /** Fehler der Runde, die sich keiner Übung zuordnen lassen: die Runde sagt dazu nichts */ unclear: Set<string> }

/** schon gelesene Protokolle: Runden ändern sich nicht mehr, und die Protokolle sind groß. Nur Fehlerkennungen, je Datenbank, begrenzt */
const LOG_CACHE_MAX = 5000;
const logCache = new WeakMap<Db, Map<number, Map<string, Set<string>>>>();

/** Fehlerarten je Übung aus den Protokollen gemischter Runden */
function codesFromLogs(db: Db, kidId: string, ids: readonly number[], canonical: (blockId: string, code: string) => string) {
  const out = new Map<number, Map<string, Set<string>>>();
  const cache = logCache.get(db) ?? new Map<number, Map<string, Set<string>>>();
  logCache.set(db, cache);
  const missing = ids.filter((id) => { const hit = cache.get(id); if (hit) out.set(id, hit); return !hit; });
  if (!missing.length) return out;
  for (const row of all<{ id: number; log_json: string }>(db, `SELECT id, log_json FROM results WHERE user_id = ? AND log_json IS NOT NULL AND id IN (${missing.map(() => "?").join(",")})`, kidId, ...missing)) {
    let log: LogLike[];
    try { log = JSON.parse(row.log_json) as LogLike[]; } catch { continue; }
    if (!Array.isArray(log)) continue;
    const byBlock = new Map<string, Set<string>>();
    for (const entry of log) {
      const blockId = entry?.task?.blockId;
      if (!blockId) continue;
      const set = byBlock.get(blockId) ?? new Set<string>();
      for (const step of loggedSteps(entry)) for (const check of step?.checks ?? []) check.codes?.forEach((code, i) => { if (code && check.status?.[i] === "error") set.add(canonical(blockId, code)); });
      byBlock.set(blockId, set);
    }
    out.set(row.id, byBlock);
    if (cache.size >= LOG_CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(row.id, byBlock);
  }
  return out;
}

/**
 * Runden je Übung. Eine gemischte Runde zählt bei jeder ihrer Übungen: Wem ein Fehler gehört, sagt das Protokoll, sonst (Protokoll
 * abgelaufen) die übrigen Runden, wenn nur eine Übung der Runde diesen Fehler kennt; sonst sagt die Runde zu diesem Fehler nichts.
 * Probearbeiten bleiben außen vor: Für sie sind keine Fehler gespeichert, sie sähen immer fehlerfrei aus.
 */
function viewsOf(ctx: Ctx, kidId: string, canonical: (blockId: string, code: string) => string): Map<string, View[]> {
  const probes = new Set(all<{ id: number }>(ctx.db, "SELECT id FROM results WHERE user_id = ? AND kind = 'block' AND title = ?", kidId, OWN_TEST_ROUND_TITLE).map((row) => Number(row.id)));
  const rounds = roundsOf(ctx, kidId, null).filter((round) => !probes.has(Number(round.id)));
  const known = new Map<string, Set<string>>();
  for (const round of rounds) if (round.blockId) {
    const set = known.get(round.blockId) ?? new Set<string>();
    for (const m of round.mistakes) set.add(m.code);
    known.set(round.blockId, set);
  }
  const logs = codesFromLogs(ctx.db, kidId, rounds.filter((r) => !r.blockId && r.mistakes.length).map((r) => Number(r.id)), canonical);
  const out = new Map<string, View[]>();
  for (const round of rounds) {
    const owners = new Map<string, string[]>();
    if (!round.blockId) for (const m of round.mistakes) {
      const blocks = [...round.per.keys()];
      const logged = blocks.filter((id) => logs.get(Number(round.id))?.get(id)?.has(m.code));
      owners.set(m.code, logged.length ? logged : blocks.filter((id) => known.get(id)?.has(m.code)));
    }
    const sure = (code: string) => !!round.blockId || owners.get(code)!.length === 1 || !!logs.get(Number(round.id))?.get(owners.get(code)![0] ?? "")?.has(code);
    for (const [blockId, levels] of round.per) {
      const view: View = {
        at: round.at, level: maxLevel(round, blockId), full: round.mistakes.length >= MY_RULES.roundCap,
        tasks: round.blockId ? round.tasks : [...levels.values()].reduce((n, l) => n + l.tasks, 0),
        mistakes: round.blockId ? round.mistakes : round.mistakes.filter((m) => sure(m.code) && owners.get(m.code)!.includes(blockId)),
        unclear: new Set(round.blockId ? [] : round.mistakes.filter((m) => !sure(m.code)).map((m) => m.code)),
      };
      const list = out.get(blockId);
      if (list) list.push(view); else out.set(blockId, [view]);
    }
  }
  return out;
}

/** Wiederkehrende Fehler eines Kindes: in mindestens zwei Runden derselben Übung; all = auch einmalige, ohne Obergrenze („Für die Arbeit“) */
export function myMistakes(ctx: Ctx, kidId: string, deps: Pick<MyRoundsDeps, "mayPractice" | "tagOf" | "canonical">, options: { all?: boolean } = {}): MyMistake[] {
  const out: MyMistake[] = [];
  for (const [blockId, rounds] of viewsOf(ctx, kidId, deps.canonical ?? ((_b, code) => code))) {
    const block = ctx.catalog.get(blockId);
    if (!block) continue;
    const codes = new Set(rounds.flatMap((round) => round.mistakes.map((m) => m.code)));
    let allowed: boolean | null = null;
    for (const code of codes) {
      const hitOf = (round: View) => round.mistakes.find((m) => m.code === code);
      const hits = rounds.filter(hitOf);
      if (hits.length < (options.all ? 1 : MY_RULES.minRounds)) continue;
      const lastHit = hits[hits.length - 1];
      const level = (lastHit.level || 1) as Level;
      // Als „ohne den Fehler“ zählt nur, was etwas beweist: nicht leichter (dort kommt der Fehler oft gar nicht vor), genug Aufgaben
      // dieser Übung, keine volle Fehlerliste (weitere Fehler wären nicht gespeichert). So gilt für das Kind genau: zwei Runden → geschafft
      const fair = rounds.filter((round) => hitOf(round) || (round.level >= level && !round.unclear.has(code) && !round.full && round.tasks >= MY_RULES.cleanTasks));
      const after = fair.slice(fair.indexOf(lastHit) + 1);
      const gone = after.length >= MY_RULES.cleanRounds;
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
  return options.all ? [...open, ...gone] : [...open.slice(0, MAX_OPEN), ...gone.slice(0, MAX_GONE)];
}

/**
 * „Runde für heute“: zu höchstens zwei offenen Fehlern je drei Aufgaben (so viele zählen auf dem Weg zu „geschafft“), dazu
 * Auffrischen (sicher, länger nicht geübt) oder etwas Angefangenes. Nur Übungen, die das Kind üben darf.
 */
export function todayRound(ctx: Ctx, kidId: string, mistakes: readonly MyMistake[], deps: Pick<MyRoundsDeps, "mayPractice">, done: boolean): TodayRound | null {
  const parts: TodayPart[] = [];
  for (const m of mistakes) {
    if (parts.length === 2) break;
    if (m.state !== "dran" || !m.practice || parts.some((p) => p.blockId === m.blockId)) continue;
    parts.push({ blockId: m.blockId, title: m.title, level: m.level, count: MY_RULES.cleanTasks, why: "fehler" });
  }
  const until = new Date(ctx.now.getTime() - MY_RULES.refreshDays * 86_400_000).toISOString();
  const more: (TodayPart & { last: string })[] = [];
  for (const [blockId, items] of ctx.data.get(kidId)?.items ?? []) {
    const block = ctx.catalog.get(blockId);
    const last = items.at(-1);
    if (!block?.ready || !last || parts.some((p) => p.blockId === blockId)) continue;
    const sure = kidBlockStatus(ctx, kidId, blockId, null) === "sicher";
    if (sure && last.at > until) continue;
    if (!(deps.mayPractice?.(kidId, block) ?? true)) continue;
    more.push({ blockId, title: block.title, level: last.level, count: 2, why: sure ? "auffrischen" : "weiter", last: last.at });
  }
  // Auffrischen zuerst (am längsten her), dann Angefangenes (zuletzt geübt)
  more.sort((a, b) => a.why.localeCompare(b.why) || (a.why === "auffrischen" ? a.last.localeCompare(b.last) : b.last.localeCompare(a.last)));
  for (const { last: _last, ...part } of more.slice(0, 3 - parts.length)) parts.push(part);
  if (!parts.length) return null;
  if (parts.length === 1) parts[0].count = 5;
  return { parts, done };
}

/** „Das kannst du“: Übung und Stufe, deren letzte Aufgaben fast alle sofort richtig waren; zuletzt geübte zuerst, je Übung eine. busy = Übungen, an deren Fehlern das Kind gerade arbeitet (nicht zugleich „Das kannst du“) */
export function myStrengths(ctx: Ctx, kidId: string, busy: ReadonlySet<string> = new Set()): MyStrength[] {
  const found: (MyStrength & { at: string })[] = [];
  for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
    const block = ctx.catalog.get(blockId);
    if (!block || busy.has(blockId)) continue;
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

/** jüngstes eigenes Beispiel zu einem Fehler aus den gespeicherten Protokollen (null: keines gespeichert) */
export function myExample(db: Db, kidId: string, blockId: string, code: string, now: Date, canonical: (blockId: string, code: string) => string = (_b, c) => c): MyMistakeExample | null {
  // auch gemischte Runden und Serien, in denen die Übung vorkam (die Aufgabe selbst nennt ihre Übung)
  const rows = all<Row>(db, `${ROUND_SQL} AND (r.block_id = ? OR instr(r.items_json, ?) > 0) AND r.log_json IS NOT NULL AND r.mistakes_json IS NOT NULL ORDER BY r.created_at DESC, r.id DESC LIMIT 30`, kidId, since(now), blockId, JSON.stringify(blockId));
  for (const row of rows) {
    const run = kidRun(row, () => undefined);
    if (!run.mistakes?.some((m) => canonical(blockId, m.code) === code)) continue;
    for (const entry of (run.log ?? []) as unknown as LogLike[]) {
      if ((entry.task?.blockId ?? blockId) !== blockId) continue;
      for (const [step, log] of loggedSteps(entry).entries()) {
        for (const [check, c] of (log?.checks ?? []).entries()) {
          const gap = (c.codes ?? []).findIndex((value, i) => value !== null && c.status?.[i] === "error" && canonical(blockId, value) === code);
          if (gap >= 0) return { runId: run.id, at: run.createdAt, entry, step, check, gap };
        }
      }
    }
  }
  return null;
}

/** eigene Antwort als kurzer Text (nur eingetippte Zahlen und Wörter, keine Auswahl oder Zeichnung) */
function answerOf(example: MyMistakeExample | null): MyMistake["answer"] {
  if (!example) return undefined;
  const input = loggedSteps(example.entry as LogLike)[example.step]?.checks?.[example.check]?.inputs?.[example.gap] as { kind?: unknown; text?: unknown } | undefined;
  const text = input?.kind === "number" && typeof input.text === "string" ? input.text.trim() : "";
  return text && text.length <= 24 ? { text, at: example.at } : undefined;
}

export function buildMyRounds(ctx: Ctx, kidId: string, deps: MyRoundsDeps): MyRounds {
  const { db, catalog } = deps;
  const tagOf = kidTag(deps);
  const mistakes = myMistakes(ctx, kidId, deps);
  for (const m of mistakes.filter((item) => item.state === "dran").slice(0, 2)) {
    const answer = answerOf(myExample(db, kidId, m.blockId, m.code, ctx.now, deps.canonical));
    if (answer) m.answer = answer;
  }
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
  // „geschafft“: heute als gemischte Runde gespeichert, oder (nur eine Übung, normale Übungsseite) heute eine Runde dieser Übung
  const today = todayRound(ctx, kidId, mistakes, deps, false);
  const only = today?.parts.length === 1 ? today.parts[0] : null;
  return {
    strengths: myStrengths(ctx, kidId, new Set(mistakes.filter((m) => m.state === "dran").map((m) => m.blockId))),
    firstRight,
    selfFixed,
    mistakes,
    today: today && { ...today, done: rows.some((row) => localDate(new Date(row.created_at)) === ctx.today && (row.title === TODAY_ROUND_TITLE || (only && row.block_id === only.blockId && !row.title && row.total >= only.count))) },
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

  // eigener Stand je geübter Übung und eigene Fehler, für „Für die Arbeit“ (die Themen wählt das Kind im Browser)
  app.get("/me/topics", (c) => {
    const user = student(c);
    return cachedKidJson(c, db, user.id, () => {
      const ctx = kidCtx(db, catalog, builtinSheets, { id: user.id, name: user.name });
      const blocks: MyTopics["blocks"] = {};
      for (const [blockId, items] of ctx.data.get(user.id)?.items ?? []) {
        const last = items.at(-1);
        if (last && catalog.get(blockId)) blocks[blockId] = { status: kidBlockStatus(ctx, user.id, blockId, null), last: last.at, level: last.level };
      }
      return { blocks, mistakes: myMistakes(ctx, user.id, deps, { all: true }) } satisfies MyTopics;
    });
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
