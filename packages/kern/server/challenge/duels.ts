// Klasse gegen Klasse (intern „duel“): Eine Lehrkraft lädt 1 bis 3 andere Klassen zu einem Wettbewerb ein; Klassen anderer
// Lehrkräfte müssen zustimmen. „practice“ = wer übt mehr (Punkte der Team-Challenges je Kind), „mastery“ = wer ist zuerst sicher
// (Anteil sicherer Übungen eines Themas, Mittel über die Kinder). Sichtbar sind nur Klassenwerte, nie Kinder.
// Ablauf und Regeln: packages/kern/docs/CHALLENGES.md, Typen und Endpunkte: src/shared/duel-types.ts. Punkte und „sicher“ bestimmt das Fach
// der App (subject.ts, Weiche @app/server/challenge.app.ts).

import { Hono, type Context } from "hono";
import { DEFAULT_CHALLENGE_SETTINGS, DEFAULT_GOAL_PER_KID, type ChallengeSecret, type KidBlockCount, type KidChallengeState, type KidCountStatus, type ScoreUnit, type TogetherStanding } from "../../src/shared/challenge-types.ts";
import { togetherOf, TOGETHER_SLACKS } from "../../src/shared/together.ts";
import type {
  Duel, DuelClass, DuelClassOption, DuelKind, DuelSettings, DuelStanding, DuelState, StudentDuelView,
} from "../../src/shared/duel-types.ts";
import { teacherShortName } from "../../src/shared/names.ts";
import { HttpError, readJson } from "../errors.ts";
import { berlinDay } from "../weekgoal.ts";
import { cached, cachedJson, classTag, invalidate, KID_MAX, userTag } from "../cache.ts";
import { practicingNow } from "../live.ts";
import { all, get, newId, nowIso, run, transaction, type ClassRow, type Db, type UserRow } from "@app/server/db.ts";
import { ACCESSIBLE_CLASSES_SQL, classAccess, effectiveGrade, requireAssignAccess, requireClassAccess } from "@app/server/access.ts";

/** Für eine Klasse zustimmen darf nur ihre eigene Lehrkraft (Owner oder mit Bearbeiten-Freigabe), nicht das Admin-Recht: Admins sehen alle Klassen, entscheiden aber nicht für fremde Klassen mit */
const decidesFor = (access: ReturnType<typeof classAccess>["access"]): boolean => access === "owner" || access === "shared-edit";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { AppEnv } from "@app/server/api.ts";
import { challengeSubject } from "@app/server/challenge.app.ts";
import { berlinHour, collectRounds, countPoints, noMastery, type CountRule } from "./subject.ts";
import { blockCounts, gainedToday, kidCountStatus } from "./count-status.ts";
import { registerCatalog } from "./catalog-registry.ts";
import { spreadOf, type CountedGain, type Spread } from "./spread.ts";
import { itemsOfTopics, resolveTopics, sureOfTopics, topicsLabel, topicsOf, withTopicFields } from "./topics.ts";

const NOT_FOUND = "Dieses Duell gibt es nicht (mehr).";
const MAX_DAYS = 60;
/** „Nur Kinder, die mitmachen“ teilt seit dem 15.12.2026 je Tag durch die Kinder dieses Tages; vorher beendete Duelle rechnen wie damals */
const ACTIVE_PER_DAY_SINCE = "2026-12-15T00:00:00.000Z";
/** Höchstens so viele Klassen insgesamt in einem Duell (eigene plus 3 weitere) */
const MAX_CLASSES = 4;
const DAY = 24 * 60 * 60 * 1000;
/** So viele Tage nach dem Ende sehen die Kinder das Ergebnis noch */
const RESULT_DAYS = 7;
const DEFAULT_GOAL_PERCENT = 80;
/** Geheime Phase: Auflösung am nächsten Morgen um diese Stunde, wenn nichts anderes eingestellt ist */
const DEFAULT_REVEAL_HOUR = 8;
/** Höchstmenge je Kind und Tag bei neuen „Wer übt mehr“ (Punkte bzw. Aufgaben); ältere Duelle ohne Feld bleiben unbegrenzt */
const DEFAULT_CAP_POINTS = 30;
const DEFAULT_CAP_TASKS = 12;
/** „Alle zusammen“: Standard-Spielraum (Prozent); Standard-Gesamtziel: gut die Hälfte der Tage (7 → 4, 6 → 4, 5 → 3) */
const DEFAULT_TOGETHER_SLACK = 25;
const defaultTogetherDays = (days: number) => Math.max(1, Math.min(days, Math.floor(days / 2) + 1));

interface DuelRow {
  id: string;
  kind: DuelKind;
  title: string;
  settings_json: string;
  state: DuelState;
  starts_on: string;
  ends_on: string;
  created_by: string | null;
  created_at: string;
  ended_at: string | null;
  winner_json: string | null;
  /** festgeschriebene Tage und Endstand (JSON, siehe Frozen); fehlt bei Duellen aus der Zeit davor */
  frozen_json?: string | null;
  /** zuletzt geändert: `{ by: Nutzer-ID, at }` */
  edited_json?: string | null;
}
/** Nur „nur aktive Kinder“: Punkte der Klasse an einem Tag und die Kinder, die an dem Tag etwas gezählt bekamen */
interface ActDay { p: number; a: string[] }
/**
 * Festgeschrieben: `days` = Zuwachs je Klasse und Tag bei „Wer übt mehr“ (Punkte des Tages durch Kinder des Tages), `final` = Endstand
 * „zuerst sicher“, `act` = je Tag und Klasse Punkte und mitmachende Kinder bei „nur aktive Kinder“ (statt `days`)
 */
interface Frozen { days?: Record<string, Record<string, number>>; final?: Record<string, number>; act?: Record<string, Record<string, ActDay>> }
interface DuelClassRow {
  duel_id: string; class_id: string; invited_at: string; accepted_at: string | null; accepted_by: string | null; declined_at: string | null;
  /** beim Start festgehaltene Kinder der Klasse (JSON-Liste); fehlt bei Duellen aus der Zeit davor */
  kids_json?: string | null;
  /** nur „zuerst sicher“: beim Start je Kind die schon sicheren Übungen des Themas (JSON {Kind: [Übungen]}) */
  baseline_json?: string | null;
  /** nur Klassen, die erst nach dem Start dazukamen (Bearbeiten, addClassIds): Zeitpunkt des Hinzufügens; sonst leer */
  added_at?: string | null;
}

const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / DAY);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const oneDecimal = (n: number) => Math.round(n * 10) / 10;
/** „Klasse 7c“ → „7c“ */
const displayName = (name: string) => name.replace(/^Klasse\s*(?=\d)/i, "").trim() || name;   // „Klasse5a“ (IServ) und „Klasse 5a“ → „5a“

const settingsOf = (row: DuelRow): DuelSettings => {
  const s = JSON.parse(row.settings_json) as DuelSettings;
  return { ...s, ...(s.practice ? { practice: withTopicFields(s.practice) } : {}), ...(s.together ? { together: withTopicFields(s.together) } : {}), ...(s.mastery ? { mastery: withTopicFields(s.mastery) } : {}) };
};
/**
 * Art eines Duells. Die Tabelle duels erlaubt nur 'practice' und 'mastery' (CHECK, keine Migration): „Alle zusammen“ (together) liegt dort
 * als kind 'practice' mit settings_json.together. Nach außen (Duel.kind) gilt „together“; geschrieben wird über dbKind.
 */
const kindOf = (row: DuelRow): DuelKind => (row.kind === "practice" && (JSON.parse(row.settings_json) as DuelSettings).together ? "together" : row.kind);
const dbKind = (kind: DuelKind): "practice" | "mastery" => (kind === "mastery" ? "mastery" : "practice");
/** Zählregeln des Duells: practice bzw. together (beide zählen Punkte oder Aufgaben je Kind nach denselben Regeln) */
const countSettings = (settings: DuelSettings) => settings.practice ?? settings.together;
const defaultTitle = (kind: DuelKind, settings: DuelSettings) => (kind === "practice" ? "Wer übt mehr?" : kind === "together" ? "Alle zusammen" : `Wer ist zuerst sicher? ${topicsLabel(settings.mastery!.topics!)}`.slice(0, 120));
const classRows = (db: Db, duelId: string) => all<DuelClassRow>(db, "SELECT * FROM duel_classes WHERE duel_id = ? ORDER BY invited_at, rowid", duelId);
const kidIds = (db: Db, classId: string) => all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((r) => r.user_id);

/** Kind einer Klasse mit dem Tag, ab dem es zählt */
interface DuelKid { id: string; since: string }

/**
 * Kinder, die für eine Klasse zählen: die AKTUELLEN Mitglieder (wer die Klasse verlässt, fällt sofort ganz heraus), je ab dem Tag
 * ihres Beitritts (memberships.created_at), frühestens ab dem Beginn des Duells. Ältere Duelle haben beim Start eine Kinderliste
 * festgehalten (kids_json): deren Kinder zählen weiter ab dem Beginn.
 */
const classKids = (db: Db, row: DuelRow, dc: DuelClassRow): DuelKid[] => {
  let legacy: Set<string> | null = null;
  if (dc.kids_json) { try { const list = JSON.parse(dc.kids_json); if (Array.isArray(list)) legacy = new Set(list as string[]); } catch { /* ohne */ } }
  return all<{ user_id: string; created_at: string }>(db, "SELECT user_id, created_at FROM memberships WHERE class_id = ? AND role = 'student'", dc.class_id)
    .map((m) => ({ id: m.user_id, since: legacy?.has(m.user_id) ? row.starts_on : [berlinDay(m.created_at), row.starts_on].sort().pop()! }));
};
const frozenOf = (row: DuelRow): Frozen => {
  if (!row.frozen_json) return {};
  try { return JSON.parse(row.frozen_json) as Frozen; } catch { return {}; }
};
const saveFrozen = (db: Db, row: DuelRow, change: Frozen) => {
  const old = frozenOf(row);
  // Tage je Datum UND je Klasse zusammenführen: eine später ergänzte Klasse ändert die festgeschriebenen Werte der anderen nicht
  const days: Record<string, Record<string, number>> = { ...old.days };
  for (const [date, perClass] of Object.entries(change.days ?? {})) days[date] = { ...days[date], ...perClass };
  const act: Record<string, Record<string, ActDay>> = { ...old.act };
  for (const [date, perClass] of Object.entries(change.act ?? {})) act[date] = { ...act[date], ...perClass };
  run(db, "UPDATE duels SET frozen_json = ? WHERE id = ?", JSON.stringify({ ...old, ...change, ...(change.days ? { days } : {}), ...(change.act ? { act } : {}) }), row.id);
};
const baselineOf = (dc: DuelClassRow): Record<string, string[]> => {
  if (!dc.baseline_json) return {};
  try { return JSON.parse(dc.baseline_json) as Record<string, string[]>; } catch { return {}; }
};

const duelRow = (db: Db, id: string): DuelRow => {
  const row = get<DuelRow>(db, "SELECT * FROM duels WHERE id = ?", id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return row;
};

/** Nachträglich hinzugefügte Klasse, die noch nicht zugestimmt hat: erscheint nur als „eingeladen“, zählt nicht mit */
const isPendingLate = (c: DuelClassRow) => !!c.added_at && c.accepted_at === null && c.declined_at === null;

/** Klassen, die im Duell mitzählen (abgelehnte nicht, nachträglich hinzugefügte erst nach der Zustimmung; bei einem abgelehnten Duell alle) */
const activeClasses = (db: Db, row: DuelRow) => classRows(db, row.id).filter((c) => row.state === "declined" || (c.declined_at === null && !isPendingLate(c)));

/**
 * Startzeitpunkt = Zeitpunkt der letzten Zustimmung der Klassen, mit denen das Duell gestartet ist (sonst null). Gestartet wird ab zwei
 * Zustimmungen; wer dann noch nicht geantwortet hatte, gilt als nachträglich hinzugefügt und verschiebt den Start nicht.
 * „Wer übt mehr“ und „Alle zusammen“ zählen trotzdem ab dem Beginn des Duells (auch vor der letzten Zustimmung).
 */
function startedAt(db: Db, row: DuelRow): string | null {
  if (row.state !== "running" && row.state !== "ended") return null;
  const accepted = activeClasses(db, row).filter((c) => !c.added_at).map((c) => c.accepted_at);
  if (!accepted.length || accepted.some((a) => a === null)) return null;
  return (accepted as string[]).sort().pop()!;
}

function toDuel(db: Db, row: DuelRow): Duel {
  const toClass = (dc: DuelClassRow): DuelClass => {
    const cls = get<ClassRow & { owner_name: string | null }>(db, "SELECT c.*, u.name AS owner_name FROM classes c LEFT JOIN users u ON u.id = c.owner_id WHERE c.id = ?", dc.class_id);
    const teacher = cls?.owner_name ? teacherShortName(cls.owner_name) : "";
    return {
      classId: dc.class_id, name: displayName(cls?.name ?? "?"), teacher, acceptedAt: dc.accepted_at,
      kids: classKids(db, row, dc).length,
    };
  };
  const classes: DuelClass[] = activeClasses(db, row).map(toClass);
  // nachträglich eingeladene Klassen, die noch nicht zugestimmt haben (nur bei laufendem Duell)
  const invited = row.state === "running" ? classRows(db, row.id).filter(isPendingLate).map(toClass) : [];
  let edited: Duel["edited"];
  if (row.edited_json) {
    try {
      const { by, at } = JSON.parse(row.edited_json) as { by: string; at: string };
      const name = get<{ name: string }>(db, "SELECT name FROM users WHERE id = ?", by)?.name;
      edited = { by: name ? teacherShortName(name) : "", at };
    } catch { /* ohne Hinweis */ }
  }
  return {
    id: row.id, kind: kindOf(row), title: row.title, settings: settingsOf(row), state: row.state, startsOn: row.starts_on, endsOn: row.ends_on,
    createdBy: row.created_by ?? "", classes, ...(invited.length ? { invited } : {}), createdAt: row.created_at, ...(edited ? { edited } : {}),
  };
}

// ---------------------------------------------------------------------------
// Geheime Phase (nur „Wer übt mehr“, nur am letzten Abend; packages/kern/docs/CHALLENGES.md, „Klasse gegen Klasse“)

/** Beginn eines Berlin-Tages als ISO-Zeitpunkt (auch bei Sommer- und Winterzeit) */
function berlinDayStart(day: string): string {
  for (const offset of ["+01:00", "+02:00"]) {
    const date = new Date(`${day}T00:00:00${offset}`);
    if (berlinDay(date) === day && berlinDay(new Date(date.getTime() - 1)) !== day) return date.toISOString();
  }
  return `${day}T00:00:00.000Z`;
}

/** Zeitpunkt (ISO) einer vollen Stunde Ortszeit an einem Berlin-Tag; 24 = Beginn des nächsten Tages */
function berlinTime(day: string, hour: number): string {
  if (hour >= 24) return berlinDayStart(addDays(day, 1));
  const hh = String(hour).padStart(2, "0");
  for (const offset of ["+01:00", "+02:00"]) {
    const date = new Date(`${day}T${hh}:00:00${offset}`);
    if (berlinDay(date) === day && berlinHour(date) === hour) return date.toISOString();
  }
  return new Date(`${day}T${hh}:00:00+01:00`).toISOString();   // ausgefallene Stunde (Umstellung): die Stunde nach Winterzeit
}

/** Aufdecken durch die einladende Lehrkraft: ein Schlüssel je Duell in der Tabelle meta (keine eigene Spalte, keine neue Schema-Version) */
const revealKey = (duelId: string) => `duel_reveal:${duelId}`;
const isRevealed = (db: Db, duelId: string) => !!get(db, "SELECT 1 AS x FROM meta WHERE key = ?", revealKey(duelId));

/**
 * Ist das Ergebnis für die Kinder gerade verdeckt? Nur „Wer übt mehr“ mit secretFromHour: Die Phase läuft am letzten Tag (endsOn) von
 * secretFromHour bis zum nächsten Morgen um revealHour (Ortszeit), außer die Lehrkraft hat vorher aufgelöst. Sie gilt auch, wenn das
 * Duell mit dem Ende des Zeitfensters schon beendet wurde. Wurde es vor Beginn der Phase von Hand beendet, gibt es keine. null = nichts verdeckt.
 */
function hiddenOf(db: Db, row: DuelRow, settings: DuelSettings, now: Date): ChallengeSecret | null {
  const practice = settings.practice;
  if (row.kind !== "practice" || practice?.secretFromHour === undefined) return null;
  if (row.state !== "running" && row.state !== "ended") return null;
  if (startedAt(db, row) === null) return null;
  const since = berlinTime(row.ends_on, practice.secretFromHour);
  const revealAt = berlinTime(addDays(row.ends_on, 1), practice.revealHour ?? DEFAULT_REVEAL_HOUR);
  if (row.state === "ended" && row.ended_at && Date.parse(row.ended_at) < Date.parse(since)) return null;
  if (now.getTime() < Date.parse(since) || now.getTime() >= Date.parse(revealAt)) return null;
  if (isRevealed(db, row.id)) return null;
  return { day: row.ends_on, since, revealAt };
}

/** Kennung der Phase für Zwischenspeicher-Schlüssel: ändert sich, wenn eine Phase beginnt oder aufgelöst wird (Aufdecken entwertet über die Klassen-Tags) */
const phaseToken = (db: Db, rows: readonly DuelRow[], now: Date): string => rows.map((row) => hiddenOf(db, row, settingsOf(row), now)?.since ?? "").join(",");

/** Auflösen durch die einladende Lehrkraft: gilt für die Kinder sofort. Ohne verdeckte Phase passiert nichts. Gibt den Stand der Lehrkraft zurück. */
export function revealDuel(db: Db, catalog: BlockCatalog, duelId: string, now = new Date()): DuelStanding {
  const row = duelRow(db, duelId);
  if (hiddenOf(db, row, settingsOf(row), now)) {
    run(db, "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", revealKey(row.id), now.toISOString());
    invalidate(db, ...classRows(db, row.id).map((dc) => classTag(dc.class_id)));
  }
  return standingOf(db, catalog, duelRow(db, duelId), now);
}

// ---------------------------------------------------------------------------
// Stand

/**
 * „Wer übt mehr“: Wert einer Klasse = Summe über die Tage von (Punkte der Klasse an dem Tag durch die Kinder der Klasse an dem Tag);
 * Kinder eines Tages sind die aktuellen Mitglieder mit Beitritt bis zu diesem Tag, ihre Punkte zählen ab ihrem Beitrittstag. Der Verlauf
 * (days) ist dieselbe Summe bis zum jeweiligen Tag. Abgeschlossene Tage (vor heute, bei beendetem Duell alle) werden festgeschrieben.
 * Mit activeOnly ist der Nenner je Tag die Zahl der Kinder, die an diesem Tag mindestens eine zählende Aufgabe gelöst haben (mindestens 1);
 * der Wert ist wie sonst die Summe dieser Tageswerte und sinkt nie. Festgeschrieben werden je Tag die Punkte und diese Kinder (Frozen.act).
 * Duelle, die vor dem 15.12.2026 beendet wurden, behalten die alte Rechnung (alle Punkte bis dahin durch die bis dahin aktiven Kinder),
 * damit ihr gespeicherter Sieger zum Stand passt.
 * Geheime Phase (`cut`, nur für Kinder): nur Runden vor dem Beginn der Phase zählen, festgeschriebene Werte ab dem verdeckten Tag werden
 * weder gelesen noch geschrieben, der Sieger bleibt leer.
 */
function practiceStanding(
  db: Db, catalog: BlockCatalog, row: DuelRow, now: Date, bestEffort = false, persist = true, cut: { at: number; day: string } | null = null,
): Pick<DuelStanding, "values" | "days" | "winner" | "dayWins" | "together"> & { active?: Record<string, number>; raw?: Record<string, number> } {
  const classes = activeClasses(db, row);
  const values: Record<string, number> = Object.fromEntries(classes.map((c) => [c.class_id, 0]));
  const start = startedAt(db, row);
  const settings = settingsOf(row);
  const tg = settings.together;
  /** „Alle zusammen“ zählt wie „Wer übt mehr“, nur ohne Teilen durch die Kinder: festgeschrieben werden die rohen Punkte je Klasse und Tag */
  const practice = settings.practice ?? tg;
  const activeOnly = !!settings.practice?.activeOnly;
  const dayWinsOn = !!settings.practice?.dayWins;
  const active: Record<string, number> = {};
  /** activeOnly: Punkte der Klasse insgesamt (Anzeige „… Punkte gemeinsam geübt“) */
  const raw: Record<string, number> = {};
  /** activeOnly, alte Rechnung (vor dem 15.12.2026 beendet): Nenner = alle bis dahin aktiven Kinder, der Wert konnte sinken */
  const legacyActive = activeOnly && row.state === "ended" && (row.ended_at ?? "") < ACTIVE_PER_DAY_SINCE;
  const rule = { ...DEFAULT_CHALLENGE_SETTINGS, ...countRuleOf(practice), startsOn: row.starts_on, endsOn: row.ends_on };
  const keys = practice && topicsOf(practice).length ? new Set(itemsOfTopics(catalog, topicsOf(practice))) : null;
  const keep = keys ? (key: string) => keys.has(key) : undefined;
  const today = berlinDay(now);
  /** Tag abgeschlossen: vor heute, oder heute nach dem Ende des Zeitfensters (danach zählt an diesem Tag nichts mehr) */
  const dayOver = (date: string) => date < today || (date === today && berlinHour(now) >= rule.toHour);
  const lastDay = [row.ends_on, row.state === "ended" && row.ended_at ? berlinDay(row.ended_at) : today].sort()[0]!;
  const dayList: string[] = [];
  for (let d = row.starts_on; d <= lastDay && dayList.length <= MAX_DAYS; d = addDays(d, 1)) dayList.push(d);
  const days = dayList.map((date) => ({ date, values: Object.fromEntries(classes.map((c) => [c.class_id, 0])) as Record<string, number> } as NonNullable<DuelStanding["days"]>[number]));
  /** Wert je Klasse und Tag allein (nicht aufsummiert): Grundlage der Tageswertung; bei „Alle zusammen“ die rohen Punkte */
  const perDay: Record<string, number[]> = Object.fromEntries(classes.map((c) => [c.class_id, dayList.map(() => 0)]));
  /** nur mit activeOnly: Kinder je Klasse und Tag, die an diesem Tag Punkte geholt haben (Anzeige „heute … Kinder“) */
  const dayKids: Record<string, number[]> = Object.fromEntries(classes.map((c) => [c.class_id, dayList.map(() => 0)]));
  /** verdeckter Tag (nur Kindersicht): Festgeschriebenes gilt hier nicht, es wird auch nichts geschrieben */
  const covered = (date: string) => !!cut && date >= cut.day;
  if (start) {
    const stored = frozenOf(row);
    const fresh: Record<string, Record<string, number>> = {};
    const freshAct: Record<string, Record<string, ActDay>> = {};
    const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;   // ab dem Beginn, auch vor der letzten Zustimmung
    const upper = `${addDays(row.ends_on, 2)}T00:00:00.000Z`;
    for (const dc of classes) {
      const open = dayList.filter((date) => covered(date) || (activeOnly ? stored.act?.[date]?.[dc.class_id] === undefined : stored.days?.[date]?.[dc.class_id] === undefined));
      const computed = new Map<string, number>();
      const computedAct = new Map<string, ActDay>();
      if (open.length) {
        const kids = classKids(db, row, dc);
        const since = new Map(kids.map((k) => [k.id, k.since]));
        const rounds = collectRounds(challengeSubject.pointSources, db, kids.map((k) => k.id), lower, upper)
          .filter((r) => berlinDay(r.at) >= since.get(r.userId)! && (!cut || Date.parse(r.at) < cut.at));
        const points = new Map<string, number>();
        const who = new Map<string, Set<string>>();
        for (const p of countPoints(rounds, { ...rule, ...(keep ? { keep } : {}) })) {
          points.set(p.day, (points.get(p.day) ?? 0) + p.points);
          if (p.points > 0) (who.get(p.day) ?? who.set(p.day, new Set()).get(p.day)!).add(p.round.userId);
        }
        for (const date of open) {
          const closed = (date < today || row.state === "ended") && !covered(date);
          if (activeOnly) {
            const entry: ActDay = { p: points.get(date) ?? 0, a: [...(who.get(date) ?? [])] };
            computedAct.set(date, entry);
            if (closed) (freshAct[date] ??= {})[dc.class_id] = entry;
          } else {
            const n = kids.filter((k) => k.since <= date).length;
            const gain = tg ? points.get(date) ?? 0 : n ? (points.get(date) ?? 0) / n : 0;
            computed.set(date, gain);
            if (closed) (fresh[date] ??= {})[dc.class_id] = gain;
          }
        }
      }
      let sum = 0;
      let score = 0;
      const seen = new Set<string>();
      for (const [index, date] of dayList.entries()) {
        if (activeOnly) {
          const entry = (covered(date) ? undefined : stored.act?.[date]?.[dc.class_id]) ?? computedAct.get(date);
          sum += entry?.p ?? 0;
          for (const id of entry?.a ?? []) seen.add(id);
          // Tageswert: Punkte des Tages durch die Kinder, die an diesem Tag geübt haben (alte Rechnung: durch die bis dahin aktiven)
          const dayValue = (entry?.p ?? 0) / Math.max(1, legacyActive ? seen.size : entry?.a.length ?? 0);
          score += dayValue;
          days[index]!.values[dc.class_id] = oneDecimal(legacyActive ? sum / Math.max(1, seen.size) : score);
          perDay[dc.class_id]![index] = dayValue;
          dayKids[dc.class_id]![index] = entry?.a.length ?? 0;
        } else {
          const gain = (covered(date) ? undefined : stored.days?.[date]?.[dc.class_id]) ?? computed.get(date) ?? 0;
          sum += gain;
          perDay[dc.class_id]![index] = gain;
          days[index]!.values[dc.class_id] = oneDecimal(sum);
        }
      }
      values[dc.class_id] = activeOnly ? oneDecimal(legacyActive ? sum / Math.max(1, seen.size) : score) : oneDecimal(sum);
      if (activeOnly) { active[dc.class_id] = seen.size; raw[dc.class_id] = Math.round(sum); }
    }
    // Festschreiben. Nur beim Anzeigen (bestEffort) verhindert ein Fehler die Anzeige nicht; vor einem Austritt oder einer Änderung
    // bricht er die Änderung ab, damit die abgeschlossenen Tage so bleiben, wie sie waren
    const change: Frozen = {};
    if (Object.keys(fresh).length) change.days = fresh;
    if (Object.keys(freshAct).length) change.act = freshAct;
    if (persist && Object.keys(change).length) {
      if (!bestEffort) saveFrozen(db, row, change);
      else {
        try { saveFrozen(db, row, change); }
        catch (error) { console.error(`[duels] Festschreiben fehlgeschlagen (Duell ${row.id}):`, error); }
      }
    }
  }
  // Tageswert je Klasse allein (Anzeige „Heute dazu“): wie in der Tageswertung, nicht als Differenz der Gesamtwerte
  for (const [index, day] of days.entries()) {
    day.gains = Object.fromEntries(classes.map((c) => [c.class_id, oneDecimal(perDay[c.class_id]![index]!)]));
    if (activeOnly) day.kids = Object.fromEntries(classes.map((c) => [c.class_id, dayKids[c.class_id]![index]!]));
  }
  // „Alle zusammen“: gemeinsamer Stand aus den rohen Punkten je Klasse und Tag (shared/together.ts, Klassen als Einheiten); kein Sieger, kein Verlauf
  if (tg) {
    const kidsOf = Object.fromEntries(classes.map((dc) => [dc.class_id, classKids(db, row, dc).length]));
    const raw: Record<string, Record<string, number>> = {};
    for (const [index, date] of dayList.entries()) raw[date] = Object.fromEntries(classes.map((c) => [c.class_id, perDay[c.class_id]![index]!]));
    const rangeDays: string[] = [];
    for (let d = row.starts_on; d <= row.ends_on && rangeDays.length <= MAX_DAYS; d = addDays(d, 1)) rangeDays.push(d);
    const together = togetherOf({
      units: classes.map((c) => ({ id: c.class_id, kids: kidsOf[c.class_id] ?? 0 })), goalPerKid: tg.goalPerKid, slack: tg.slack,
      daysNeeded: tg.days, dates: rangeDays, raw, today: lastDay,
    });
    for (const c of classes) values[c.class_id] = oneDecimal(together.days.reduce((sum, d) => sum + (d.contrib[c.class_id] ?? 0), 0));
    return { values, winner: null, together };
  }
  // Tageswertung: je abgeschlossenem Tag gewinnt die Klasse mit dem höchsten Wert an diesem Tag (Gleichstand an der Spitze oder alle 0: keiner).
  // Der heutige Tag ist bis zum Ende des Zeitfensters offen (winner null), bei beendetem Duell sind alle Tage abgeschlossen; verdeckte Tage haben keinen Sieger
  let dayWins: Record<string, number> | undefined;
  if (dayWinsOn) {
    dayWins = Object.fromEntries(classes.map((c) => [c.class_id, 0]));
    for (const [index, day] of days.entries()) {
      const closed = !covered(day.date) && (dayOver(day.date) || row.state === "ended");
      day.winner = closed ? dayWinner(Object.fromEntries(classes.map((c) => [c.class_id, perDay[c.class_id]![index]!]))) : null;
      if (day.winner) dayWins[day.winner] = (dayWins[day.winner] ?? 0) + 1;
    }
  }
  // Sieger nach dem Ende: der festgehaltene (siehe finishDuel), sonst der höchste Wert bzw. die meisten Tagessiege (Gleichstand keiner); in der geheimen Phase keiner
  let winner: DuelStanding["winner"] = null;
  if (row.state === "ended" && !cut) winner = row.winner_json !== null ? (JSON.parse(row.winner_json) as DuelStanding["winner"]) : practiceWinner(values, dayWins);
  return { values, days, winner, ...(dayWins ? { dayWins } : {}), ...(activeOnly ? { active, raw } : {}) };
}

/** Zählregeln aus den Einstellungen von practice bzw. together (ohne die Felder, die nur „Alle zusammen“ braucht) */
function countRuleOf(s: object | undefined): Record<string, unknown> {
  if (!s) return {};
  const { slack: _slack, days: _days, goalPerKid: _goal, dayWins: _dayWins, ...rest } = s as Record<string, unknown>;
  return rest;
}

/**
 * Verteilung der Punkte je Klasse (MCP challenge_stand, nur Lehrkraft; „Wer übt mehr“ und „Alle zusammen“): je Tag rohe Punkte und Zahl
 * der Kinder mit Punkten, wie breit verteilt. Ohne Kinder, Pseudonyme oder Einzelpunkte (spread.ts); nach der heutigen Regel gerechnet,
 * nicht geteilt durch die Kinder. Vor dem Start und bei „zuerst sicher“: null.
 */
export function duelSpread(db: Db, catalog: BlockCatalog, duelId: string, now = new Date()): Spread | null {
  const row = duelRow(db, duelId);
  const settings = settingsOf(row);
  const practice = settings.practice ?? settings.together;
  const start = startedAt(db, row);
  if (!practice || !start) return null;
  const rule = { ...DEFAULT_CHALLENGE_SETTINGS, ...countRuleOf(practice), startsOn: row.starts_on, endsOn: row.ends_on };
  const keys = topicsOf(practice).length ? new Set(itemsOfTopics(catalog, topicsOf(practice))) : null;
  const last = [row.ends_on, row.state === "ended" && row.ended_at ? berlinDay(row.ended_at) : berlinDay(now)].sort()[0]!;
  const dayList: string[] = [];
  for (let d = row.starts_on; d <= last && dayList.length < MAX_DAYS; d = addDays(d, 1)) dayList.push(d);
  const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;   // ab dem Beginn, auch vor der letzten Zustimmung
  const upper = `${addDays(row.ends_on, 2)}T00:00:00.000Z`;
  const units: { id: string; kids: number }[] = [];
  const gains: CountedGain[] = [];
  for (const dc of activeClasses(db, row)) {
    const kids = classKids(db, row, dc);
    const since = new Map(kids.map((k) => [k.id, k.since]));
    units.push({ id: dc.class_id, kids: kids.length });
    const rounds = collectRounds(challengeSubject.pointSources, db, kids.map((k) => k.id), lower, upper).filter((r) => berlinDay(r.at) >= since.get(r.userId)!);
    for (const p of countPoints(rounds, { ...rule, ...(keys ? { keep: (key: string) => keys.has(key) } : {}) })) gains.push({ unit: dc.class_id, userId: p.round.userId, day: p.day, points: p.points });
  }
  return spreadOf(units, gains, dayList);
}

/** Tagessieger: die Klasse mit dem höchsten Wert des Tages; Gleichstand an der Spitze oder alle 0 = keiner (Vergleich ohne Rundungsrauschen) */
function dayWinner(values: Record<string, number>): string | null {
  const ranked = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const top = ranked[0];
  return top && top[1] > 1e-9 && top[1] - (ranked[1]?.[1] ?? -1) > 1e-9 ? top[0] : null;
}

/** Persönlicher Zählstand eines Kindes bei „Wer übt mehr“ (nur laufend; nur aktuelle Mitglieder, ab ihrem Beitrittstag) */
function duelCountStatus(db: Db, catalog: BlockCatalog, row: DuelRow, classId: string, userId: string, now: Date): KidCountStatus | undefined {
  const practice = countSettings(settingsOf(row));
  const start = startedAt(db, row);
  const dc = activeClasses(db, row).find((c) => c.class_id === classId);
  const kid = dc ? classKids(db, row, dc).find((k) => k.id === userId) : undefined;
  if (row.kind !== "practice" || row.state !== "running" || !practice || !start || !dc || !kid) return undefined;
  const rule = { ...DEFAULT_CHALLENGE_SETTINGS, ...countRuleOf(practice), startsOn: row.starts_on, endsOn: row.ends_on };
  const topics = topicsOf(practice);
  const keys = topics.length ? new Set(itemsOfTopics(catalog, topics)) : null;
  const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;   // ab dem Beginn, auch vor der letzten Zustimmung
  const rounds = collectRounds(challengeSubject.pointSources, db, [userId], lower, `${addDays(row.ends_on, 2)}T00:00:00.000Z`).filter((r) => berlinDay(r.at) >= kid.since);
  const label = practice.topicsLabel ?? practice.topic?.label;
  return kidCountStatus(rounds, { ...rule, ...(keys ? { keep: (key: string) => keys.has(key) } : {}) }, berlinDay(now), label ? `Es zählen nur Übungen aus ${label}.` : undefined);
}

/** Player: laufende „Wer übt mehr“ einer Klasse des Kindes und je gefragter Übung, ob sie gerade zählt (wie duelCountStatus) */
export function kidDuelBlockCounts(db: Db, catalog: BlockCatalog, classId: string, userId: string, blockIds: readonly string[], now: Date): KidBlockCount[] {
  settleDuelsForReading(db, catalog, now);
  const rows = all<DuelRow>(
    db,
    `SELECT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id
      WHERE dc.class_id = ? AND dc.accepted_at IS NOT NULL AND dc.declined_at IS NULL AND d.state = 'running' AND d.kind = 'practice' ORDER BY d.created_at DESC`,
    classId,
  );
  return rows.flatMap((row): KidBlockCount[] => {
    const practice = countSettings(settingsOf(row));
    const start = startedAt(db, row);
    const dc = activeClasses(db, row).find((c) => c.class_id === classId);
    const kid = dc ? classKids(db, row, dc).find((k) => k.id === userId) : undefined;
    if (!practice || !start || !kid) return [];
    const rule: CountRule = { ...DEFAULT_CHALLENGE_SETTINGS, ...countRuleOf(practice), startsOn: row.starts_on, endsOn: row.ends_on };
    const topics = topicsOf(practice);
    const keys = topics.length ? new Set(itemsOfTopics(catalog, topics)) : null;
    if (keys) rule.keep = (key: string) => keys.has(key);
    const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;   // ab dem Beginn, auch vor der letzten Zustimmung
    const rounds = collectRounds(challengeSubject.pointSources, db, [userId], lower, `${addDays(row.ends_on, 2)}T00:00:00.000Z`).filter((r) => berlinDay(r.at) >= kid.since);
    const today = berlinDay(now);
    const status = kidCountStatus(rounds, rule, today);
    return [{
      kind: "duel", id: row.id, title: row.title, unit: status.unit,
      rule: { fromHour: rule.fromHour, toHour: rule.toHour, startsOn: row.starts_on, endsOn: row.ends_on },
      dayCapReached: status.dayCapReached, blocks: blockCounts(rounds, rule, today, blockIds),
      ...(rule.weightSteps && status.unit !== "tasks" ? { weightSteps: true } : {}), gainedToday: gainedToday(rounds, rule, today), team: { name: get<{ name: string }>(db, "SELECT name FROM classes WHERE id = ?", classId)?.name ?? "", color: Math.max(0, activeClasses(db, row).findIndex((c) => c.class_id === classId)) % 4 },
    }];
  });
}

/** „übt gerade“: welche Übungen zählen fürs Thema des Duells? null = ohne Thema alle (wie bei den Punkten) */
function practicingFilter(catalog: BlockCatalog, settings: DuelSettings): ((key: string) => boolean) | null {
  const topics = countSettings(settings) ? topicsOf(countSettings(settings)) : settings.mastery ? topicsOf(settings.mastery) : [];
  if (!topics.length) return null;
  const keys = new Set(itemsOfTopics(catalog, topics));
  return (key) => keys.has(key);
}

/** Seite der Schüler:in: laufende „Wer übt mehr“ der Klasse mit dem Zustand des Kindes (keine Mengen); bei „zuerst sicher“ gibt es keine Grenzen zu erklären */
export function kidDuelStates(db: Db, catalog: BlockCatalog, classId: string, studentId: string, now: Date): KidChallengeState[] {
  const rows = all<DuelRow>(
    db,
    `SELECT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id
      WHERE dc.class_id = ? AND dc.accepted_at IS NOT NULL AND dc.declined_at IS NULL AND d.state = 'running' AND d.kind = 'practice' ORDER BY d.created_at DESC`,
    classId,
  );
  return rows.flatMap((row): KidChallengeState[] => {
    const count = duelCountStatus(db, catalog, row, classId, studentId, now);
    const practice = countSettings(settingsOf(row));
    if (!count || !practice) return [];
    const rule = { ...DEFAULT_CHALLENGE_SETTINGS, ...countRuleOf(practice) };
    return [{ kind: "duel", id: row.id, title: row.title, rule: { fromHour: rule.fromHour, toHour: rule.toHour, startsOn: row.starts_on, endsOn: row.ends_on }, dayCapReached: count.dayCapReached, fullBlocks: count.fullBlocks, ...(count.topicText ? { topicText: count.topicText } : {}) }];
  });
}

/**
 * Sieger bei „Wer übt mehr“: höchster Wert über 0, bei Gleichstand keiner. Mit Tageswertung (dayWins): meiste Tagessiege, bei Gleichstand
 * der Tagessiege der höhere Gesamtwert, bei Gleichstand auch dort keiner (geteilt).
 */
function practiceWinner(values: Record<string, number>, dayWins?: Record<string, number>): DuelStanding["winner"] {
  if (!dayWins) {
    const ranked = Object.entries(values).sort((a, b) => b[1] - a[1]);
    return ranked.length && ranked[0]![1] > 0 && ranked[0]![1] > (ranked[1]?.[1] ?? -1) ? { classId: ranked[0]![0], at: null } : null;
  }
  const ranked = Object.keys(values).map((id) => ({ id, wins: dayWins[id] ?? 0, value: values[id] ?? 0 })).sort((a, b) => b.wins - a.wins || b.value - a.value);
  const [top, second] = ranked;
  if (!top || (top.wins <= 0 && top.value <= 0)) return null;
  const beats = !second || top.wins > second.wins || (top.wins === second.wins && top.value > second.value);
  return beats ? { classId: top.id, at: null } : null;
}

/**
 * Prozent sicher je Klasse, nur Zuwachs seit dem Start: Je Kind zählen die Übungen des Themas, die beim Start noch nicht sicher
 * waren (Stand beim Start festgehalten, baseline_json). Der Wert eines Kindes ist der Anteil dieser Übungen, die inzwischen
 * sicher sind („sicher“ nach der Regel des Fachs, Lernstand). Kinder, bei denen beim Start schon alles sicher war, haben nichts
 * mehr zu gewinnen und zählen nicht mit. Der Wert der Klasse ist der Mittelwert über die übrigen aktuellen Mitglieder. Wer nach dem
 * Start dazukommt, bekommt beim ersten Abruf seinen Ausgangsstand (baseline) festgehalten: nur sein Zuwachs danach zählt.
 * Ältere Duelle ohne festgehaltenen Stand werten wie bisher alle Übungen.
 */
function masteryValues(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date, persist = true): Record<string, number> {
  const classes = activeClasses(db, row);
  const mastery = settingsOf(row).mastery;
  const subject = challengeSubject.mastery;
  const values: Record<string, number> = {};
  for (const dc of classes) {
    const kids = classKids(db, row, dc).map((k) => k.id);
    if (!mastery || !subject || !kids.length || row.state === "invited" || row.state === "declined") { values[dc.class_id] = 0; continue; }
    const topics = topicsOf(mastery);
    const fehlen = subject.fehlen?.(db, dc.class_id);
    const items = itemsOfTopics(catalog, topics).filter((item) => !fehlen?.has(item));
    if (!items.length) { values[dc.class_id] = 0; continue; }
    const sure = sureOfTopics(db, catalog, topics, kids, now);
    const base = baselineOf(dc);
    if (dc.baseline_json && row.state === "running") {
      const added = kids.filter((id) => !(id in base));
      if (added.length) {
        // auch ohne Schreiben (Vorschau) wie beim ersten Abruf rechnen; die Baseline wird nur bei persist gespeichert
        for (const id of added) base[id] = [...(sure.get(id) ?? [])];
        if (persist) run(db, "UPDATE duel_classes SET baseline_json = ? WHERE duel_id = ? AND class_id = ?", JSON.stringify(base), row.id, dc.class_id);
      }
    }
    const shares: number[] = [];
    for (const id of kids) {
      const had = new Set(base[id] ?? []);
      const open = items.filter((item) => !had.has(item));
      if (!open.length) continue;
      shares.push(open.filter((item) => sure.get(id)?.has(item)).length / open.length);
    }
    values[dc.class_id] = shares.length ? Math.round((100 * shares.reduce((a, b) => a + b, 0)) / shares.length) : 0;
  }
  return values;
}

/** Zeitpunkt der letzten Runde (Punktequellen) der Kinder einer Klasse seit dem Start in den Übungen des Themas; null = keine */
function lastTopicRound(db: Db, catalog: BlockCatalog, row: DuelRow, dc: DuelClassRow): string | null {
  const mastery = settingsOf(row).mastery;
  const start = startedAt(db, row);
  if (!mastery || !start) return null;
  const keys = new Set(itemsOfTopics(catalog, topicsOf(mastery)));
  const rounds = collectRounds(challengeSubject.pointSources, db, classKids(db, row, dc).map((k) => k.id), start, "9999-12-31T00:00:00.000Z").filter((r) => r.units.some((u) => keys.has(u.key)));
  return rounds.length ? rounds[rounds.length - 1]!.at : null;
}

/**
 * mastery: Sieger = erste Klasse, die das Ziel erreicht. Der Zeitpunkt ist der Zeitpunkt der Runde, mit der die Klasse es erreicht
 * hat, wenn `at` bekannt ist (die Route zum Speichern einer Runde ruft `duelsAfterRound` mit deren Zeitpunkt auf). Wird der
 * Gewinn erst beim Abruf bemerkt (z. B. durch gelöste Kurs-Level), gilt ersatzweise die letzte Runde der Klasse im Thema.
 * Bei mehreren Klassen entscheidet der frühere Zeitpunkt, nicht der höhere Wert. Der Sieger wird gespeichert (duels.winner_json).
 */
function crown(db: Db, catalog: BlockCatalog, row: DuelRow, values: Record<string, number>, now: Date, at?: string, bestEffort = false, persist = true): DuelStanding["winner"] {
  if (row.winner_json) return JSON.parse(row.winner_json) as NonNullable<DuelStanding["winner"]>;
  const goal = settingsOf(row).mastery?.goalPercent ?? DEFAULT_GOAL_PERCENT;
  if (row.state !== "running") return null;
  const dcs = activeClasses(db, row);
  const reached = Object.entries(values)
    .filter(([, v]) => v >= goal)
    .map(([classId, v]) => ({ classId, v, at: at ?? lastTopicRound(db, catalog, row, dcs.find((c) => c.class_id === classId)!) ?? now.toISOString() }))
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : b.v - a.v));
  if (!reached.length) return null;
  const winner = { classId: reached[0]!.classId, at: reached[0]!.at };
  // Vorschau (persist = false): nur der berechnete Sieger, nichts wird gespeichert
  if (!persist) return winner;
  // Beim Anzeigen (bestEffort) darf das Speichern scheitern (z. B. Datenbank kurz belegt): dann gilt der berechnete Sieger, gespeichert
  // wird beim nächsten Abruf
  try { run(db, "UPDATE duels SET winner_json = ? WHERE id = ? AND winner_json IS NULL", JSON.stringify(winner), row.id); }
  catch (error) {
    if (!bestEffort) throw error;
    console.error(`[duels] Sieger speichern fehlgeschlagen (Duell ${row.id}):`, error);
    return winner;
  }
  const stored = get<{ winner_json: string }>(db, "SELECT winner_json FROM duels WHERE id = ?", row.id)!.winner_json;
  return JSON.parse(stored);
}

/** „Alle zusammen“ für Kinder: ganze Zahlen (Beiträge und Summen gerundet, Maximum abgerundet, damit „noch X beitragen“ nie zu viel verspricht; wie bei den Team-Challenges) */
function togetherForKids(t: TogetherStanding): TogetherStanding {
  const whole = (map: Record<string, number>) => Object.fromEntries(Object.entries(map).map(([id, n]) => [id, Math.round(n)]));
  return {
    ...t, total: Math.round(t.total), caps: Object.fromEntries(Object.entries(t.caps).map(([id, n]) => [id, Math.floor(n)])),
    days: t.days.map((d) => ({ ...d, contrib: whole(d.contrib), total: Math.round(d.total) })),
  };
}

/**
 * Stand zum Anzeigen: das Festschreiben abgeschlossener Tage darf hier scheitern (bestEffort), die Anzeige kommt trotzdem.
 * forKids: Geheime Phase (nur „Wer übt mehr“): Kinder sehen bis `secret.since` eingefrorene Werte und keinen Sieger, die Lehrkraft
 * bekommt vollständige Werte; `secret` steht in beiden Fällen im Ergebnis, solange die Phase läuft.
 */
function standingOf(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date, persist = true, forKids = false): DuelStanding {
  const duel = toDuel(db, row);
  if (row.kind === "practice") {
    const secret = hiddenOf(db, row, settingsOf(row), now);
    const cut = forKids && secret ? { at: Date.parse(secret.since), day: secret.day } : null;
    const { active, raw, ...result } = practiceStanding(db, catalog, row, now, true, persist, cut);
    if (forKids && result.together) result.together = togetherForKids(result.together);
    const shown = active ? { ...duel, classes: duel.classes.map((entry) => ({ ...entry, active: active[entry.classId] ?? 0, ...(raw ? { points: raw[entry.classId] ?? 0 } : {}) })) } : duel;
    return { duel: shown, ...result, ...(secret ? { secret } : {}) };
  }
  const final = row.state === "ended" ? frozenOf(row).final : undefined;
  const values = final ?? masteryValues(db, catalog, row, now, persist);
  const stored = row.winner_json ? (JSON.parse(row.winner_json) as NonNullable<DuelStanding["winner"]>) : null;
  return { duel, values, winner: stored ?? crown(db, catalog, row, values, now, undefined, true, persist) };
}

/**
 * Duell beenden und den Sieger festschreiben (beide Arten): danach ändert keine Neuberechnung den Sieger mehr.
 * practice: höchster Wert (bei Gleichstand keiner, dann steht "null" in winner_json); mastery: der gespeicherte bzw. jetzt erreichte.
 */
function finishDuel(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): void {
  if (row.state === "running" || row.state === "invited") {
    if (row.kind === "mastery" && row.state === "running") {
      const values = masteryValues(db, catalog, row, now);
      crown(db, catalog, row, values, now);
      saveFrozen(db, row, { final: values });   // Endstand festschreiben: Austritte danach ändern ihn nicht mehr
    } else if (row.kind === "practice" && row.state === "running") {
      // Werte so rechnen, als wäre das Duell schon beendet (schreibt alle Tage fest), und den Sieger festhalten
      const done = practiceStanding(db, catalog, { ...row, state: "ended", ended_at: now.toISOString() }, now);
      // „Alle zusammen“ hat keinen Sieger (stored "null"): das Ergebnis ist geschafft oder nicht geschafft
      if (row.winner_json === null) run(db, "UPDATE duels SET winner_json = ? WHERE id = ? AND winner_json IS NULL", JSON.stringify(kindOf(row) === "together" ? null : practiceWinner(done.values, done.dayWins)), row.id);
    }
  }
  run(db, "UPDATE duels SET state = 'ended', ended_at = ? WHERE id = ? AND state IN ('invited', 'running')", now.toISOString(), row.id);
}

/** Stand eines Duells für die E-Mail zum Ende (Klassen, Werte, Sieger); null, wenn es das Duell nicht gibt */
export function duelStanding(db: Db, catalog: BlockCatalog, id: string, now = new Date()): DuelStanding | null {
  const row = get<DuelRow>(db, "SELECT * FROM duels WHERE id = ?", id);
  return row ? standingOf(db, catalog, row, now) : null;
}

/**
 * Duelle nach dem letzten Tag beenden (lazy); der Sieger wird dabei festgeschrieben. Zählende Duelle (Wer übt mehr, Alle zusammen)
 * enden schon am letzten Tag mit dem Ende des Zeitfensters, weil danach nichts mehr zählt; „Wer ist zuerst sicher“ um Mitternacht.
 */
/**
 * Mindestens zwei Klassen zugestimmt → läuft; weniger als zwei Klassen übrig → abgelehnt. Klassen, die beim Start noch nicht geantwortet
 * haben, gelten danach wie nachträglich hinzugefügte (added_at): sie stehen als „eingeladen“ daneben und zählen nach ihrer Zustimmung
 * rückwirkend ab dem Beginn mit (bei „zuerst sicher“ ab ihrer Zustimmung)
 */
function advanceDuel(db: Db, catalog: BlockCatalog, id: string, now: Date): void {
  const row = duelRow(db, id);
  if (row.state !== "invited") return;
  const rest = classRows(db, id).filter((c) => c.declined_at === null);
  if (rest.length < 2) run(db, "UPDATE duels SET state = 'declined' WHERE id = ? AND state = 'invited'", id);
  else if (rest.filter((c) => c.accepted_at !== null).length >= 2) {
    run(db, "UPDATE duel_classes SET added_at = ? WHERE duel_id = ? AND accepted_at IS NULL AND declined_at IS NULL AND added_at IS NULL", now.toISOString(), id);
    run(db, "UPDATE duels SET state = 'running' WHERE id = ? AND state = 'invited'", id);
    // Start: Kinderliste je Klasse und (bei „zuerst sicher“) den Stand der Themen-Übungen je Kind festhalten
    freezeDuel(db, catalog, duelRow(db, id), now);
  }
}

export function settleDuels(db: Db, catalog: BlockCatalog, now: Date): void {
  // wartende Duelle, die schon zwei Zusagen haben (vor der Regel „Start ab zwei Zusagen“ angelegt): jetzt starten
  const ready = all<{ id: string }>(db, `SELECT d.id FROM duels d WHERE d.state = 'invited'
    AND (SELECT COUNT(*) FROM duel_classes dc WHERE dc.duel_id = d.id AND dc.accepted_at IS NOT NULL AND dc.declined_at IS NULL) >= 2`);
  for (const { id } of ready) advanceDuel(db, catalog, id, now);
  const today = berlinDay(now);
  const hour = berlinHour(now);
  const due = all<DuelRow>(db, "SELECT * FROM duels WHERE state IN ('invited', 'running') AND ends_on <= ?", today)
    .filter((row) => row.ends_on < today || windowClosed(row, hour));
  for (const row of due) finishDuel(db, catalog, row, now);
}

/** Ist das Zeitfenster eines zählenden Duells heute schon vorbei? (mastery: kein Zeitfenster) */
function windowClosed(row: DuelRow, hour: number): boolean {
  const settings = settingsOf(row);
  const counting = settings.practice ?? settings.together;
  if (row.kind !== "practice" || !counting) return false;
  return hour >= { ...DEFAULT_CHALLENGE_SETTINGS, ...countRuleOf(counting) }.toHour;
}

/**
 * Wie settleDuels, aber für reine Lesezugriffe (Startseite, my-duels, Liste der Lehrkraft): scheitert das Beenden eines Duells
 * (z. B. Datenbank kurz belegt), wird der Fehler protokolliert und mit den gelesenen Zeilen weitergerechnet. Die Anzeige kommt trotzdem.
 */
export function settleDuelsForReading(db: Db, catalog: BlockCatalog, now: Date): void {
  try { settleDuels(db, catalog, now); }
  catch (error) { console.error("[duels] Aufräumen beim Lesen fehlgeschlagen:", error); }
}

/**
 * Nach dem Speichern einer Runde (POST /api/results): laufende „zuerst sicher“-Duelle der Klassen des Kindes prüfen. Hat eine
 * Klasse das Ziel erreicht, steht der Sieger mit dem Zeitpunkt dieser Runde fest.
 */
export function duelsAfterRound(db: Db, catalog: BlockCatalog, userId: string, at: string): void {
  const rows = all<DuelRow>(
    db,
    `SELECT DISTINCT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id JOIN memberships m ON m.class_id = dc.class_id AND m.user_id = ?
      WHERE d.kind = 'mastery' AND d.state = 'running' AND d.winner_json IS NULL AND dc.declined_at IS NULL AND dc.accepted_at IS NOT NULL`,
    userId,
  );
  for (const row of rows) {
    const now = new Date();
    crown(db, catalog, row, masteryValues(db, catalog, row, now), now, at);
  }
}

/** Abgeschlossene Tage aller laufenden und beendeten „Wer übt mehr“ einer Klasse festschreiben (vor einem Austritt, vor einer Änderung) */
export function freezeDuels(db: Db, catalog: BlockCatalog, classId: string, now: Date): void {
  const rows = all<DuelRow>(
    db,
    `SELECT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id
      WHERE dc.class_id = ? AND dc.declined_at IS NULL AND dc.accepted_at IS NOT NULL AND d.kind = 'practice' AND d.state IN ('running', 'ended')`,
    classId,
  );
  for (const row of rows) practiceStanding(db, catalog, row, now);
}

// Stand der Themen-Übungen je Kind festhalten, wenn das Duell läuft (alle Klassen haben zugestimmt); die Kinder zählen
// immer die aktuellen Mitglieder (classKids), kids_json schreiben nur noch ältere Duelle
function freezeDuel(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): void {
  for (const dc of classRows(db, row.id).filter((c) => c.declined_at === null)) freezeBaseline(db, catalog, row, dc, now);
}

/** Ausgangsstand einer Klasse festhalten (nur „zuerst sicher“): beim Start, bei einer nachträglich hinzugefügten Klasse zum Zeitpunkt ihrer Zustimmung */
function freezeBaseline(db: Db, catalog: BlockCatalog, row: DuelRow, dc: DuelClassRow, now: Date): void {
  const subject = challengeSubject.mastery;
  const mastery = settingsOf(row).mastery;
  const kids = kidIds(db, dc.class_id);
  let baseline: string | null = null;
  if (mastery && subject) {
    const sure = sureOfTopics(db, catalog, topicsOf(mastery), kids, now);
    baseline = JSON.stringify(Object.fromEntries(kids.map((id) => [id, [...(sure.get(id) ?? [])]])));
  }
  run(db, "UPDATE duel_classes SET baseline_json = ? WHERE duel_id = ? AND class_id = ?", baseline, row.id, dc.class_id);
}

// ---------------------------------------------------------------------------
// Eingaben

/**
 * Einstellungen prüfen. Neue „Wer übt mehr“ bekommen ohne Angabe die Höchstmenge je Kind und Tag (30 Punkte bzw. 12 Aufgaben);
 * `capPerKidDay: null` heißt ausdrücklich unbegrenzt, `defaultCap: false` (älteres Duell ohne Feld beim Bearbeiten) lässt es unbegrenzt.
 * `weightSteps` („Mehr Schritte, mehr Punkte“, nur gespeichert und geprüft) ist bei neuen Duellen an; `defaultWeight: false` (älteres Duell ohne
 * Feld beim Bearbeiten) lässt es aus. „Alle zusammen“ (together): Zählregeln wie practice plus Tagesziel je Kind, Spielraum (0 oder 25, Standard 25)
 * und Gesamtziel als Tagesziel an x von `days` Tagen (Standard gut die Hälfte); Tageswertung, geheime Phase und „nur aktive Kinder“ gibt es dort nicht.
 */
function parseSettings(catalog: BlockCatalog, kind: DuelKind, raw: unknown, options: { defaultCap?: boolean; defaultWeight?: boolean; /** Zahl der Tage des Duells (nur „Alle zusammen“: Gesamtziel x von y Tagen) */ days?: number } = {}): DuelSettings {
  if (raw !== undefined && raw !== null && (typeof raw !== "object" || Array.isArray(raw))) throw new HttpError(400, "Die Einstellungen sind ungültig.");
  const input = (raw ?? {}) as DuelSettings;
  const weightSteps = (value: unknown): boolean | undefined => {
    if (value === undefined || value === null) return options.defaultWeight === false ? undefined : true;
    if (typeof value !== "boolean") throw new HttpError(400, "Mehr Schritte, mehr Punkte: ja oder nein.");
    return value;
  };
  if (kind === "together") {
    const t = (input.together ?? {}) as Record<string, unknown>;
    const mixed = (input.practice ?? {}) as Record<string, unknown>;
    const forbidden = ["dayWins", "secretFromHour", "revealHour", "activeOnly"];
    if (forbidden.some((key) => (t[key] !== undefined && t[key] !== null && t[key] !== false) || (mixed[key] !== undefined && mixed[key] !== null && mixed[key] !== false))) {
      throw new HttpError(400, "Bei „Alle zusammen“ gibt es keine Tageswertung, keine geheime Phase und keine Beschränkung auf aktive Kinder.");
    }
    const days = Math.max(1, options.days ?? 7);
    if (t.unit !== undefined && t.unit !== "points" && t.unit !== "tasks") throw new HttpError(400, "Zählart: Punkte oder Aufgaben.");
    const unit: ScoreUnit = t.unit === "tasks" ? "tasks" : "points";
    const together: NonNullable<DuelSettings["together"]> = {
      fromHour: DEFAULT_CHALLENGE_SETTINGS.fromHour, toHour: DEFAULT_CHALLENGE_SETTINGS.toHour, capPerBlock: DEFAULT_CHALLENGE_SETTINGS.capPerBlock,
      goalPerKid: DEFAULT_GOAL_PER_KID[unit], slack: DEFAULT_TOGETHER_SLACK, days: defaultTogetherDays(days),
    };
    if (t.unit !== undefined) together.unit = unit;
    const topics = resolveTopics(catalog, t);
    if (topics.length) together.topics = topics;
    if (t.fromHour !== undefined) { if (!isInt(t.fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr."); together.fromHour = t.fromHour; }
    if (t.toHour !== undefined) { if (!isInt(t.toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr."); together.toHour = t.toHour; }
    if (t.capPerBlock !== undefined) { if (!isInt(t.capPerBlock, 1, 100)) throw new HttpError(400, "Deckel je Übung: 1 bis 100 Aufgaben."); together.capPerBlock = t.capPerBlock; }
    if (together.fromHour >= together.toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
    if (t.goalPerKid !== undefined) { if (!isInt(t.goalPerKid, 1, 1000)) throw new HttpError(400, "Tagesziel je Kind: 1 bis 1000."); together.goalPerKid = t.goalPerKid; }
    if (t.capPerKidDay === undefined) { if (options.defaultCap !== false) together.capPerKidDay = unit === "tasks" ? DEFAULT_CAP_TASKS : DEFAULT_CAP_POINTS; }
    else if (t.capPerKidDay !== null) { if (!isInt(t.capPerKidDay, 1, 10_000)) throw new HttpError(400, "Höchstmenge je Kind und Tag: 1 bis 10000."); together.capPerKidDay = t.capPerKidDay; }
    if (t.slack !== undefined) {
      if (typeof t.slack !== "number" || !(TOGETHER_SLACKS as readonly number[]).includes(t.slack)) throw new HttpError(400, "Ausgleich: 0 Prozent („Kein Ausgleich“) oder 25 Prozent („Ausgleich erlaubt“).");
      together.slack = t.slack;
    }
    if (t.days !== undefined && t.days !== null) {
      if (!isInt(t.days, 1, days)) throw new HttpError(400, `Gesamtziel: Tagesziel an 1 bis ${days} Tagen.`);
      together.days = t.days;
    }
    const weight = unit === "tasks" && (t.weightSteps === undefined || t.weightSteps === null) ? undefined : weightSteps(t.weightSteps);
    if (weight !== undefined) together.weightSteps = weight;
    return { together };
  }
  if (kind === "practice") {
    const p = (input.practice ?? {}) as Partial<Omit<NonNullable<DuelSettings["practice"]>, "capPerKidDay" | "secretFromHour" | "revealHour">> & { capPerKidDay?: number | null; secretFromHour?: number | null; revealHour?: number | null };
    const practice: NonNullable<DuelSettings["practice"]> = { fromHour: DEFAULT_CHALLENGE_SETTINGS.fromHour, toHour: DEFAULT_CHALLENGE_SETTINGS.toHour, capPerBlock: DEFAULT_CHALLENGE_SETTINGS.capPerBlock };
    if (p.unit !== undefined) { if (p.unit !== "points" && p.unit !== "tasks") throw new HttpError(400, "Zählart: Punkte oder Aufgaben."); practice.unit = p.unit as ScoreUnit; }
    const topics = resolveTopics(catalog, p);
    if (topics.length) practice.topics = topics;
    if (p.fromHour !== undefined) { if (!isInt(p.fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr."); practice.fromHour = p.fromHour; }
    if (p.toHour !== undefined) { if (!isInt(p.toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr."); practice.toHour = p.toHour; }
    if (p.capPerBlock !== undefined) { if (!isInt(p.capPerBlock, 1, 100)) throw new HttpError(400, "Deckel je Übung: 1 bis 100 Aufgaben."); practice.capPerBlock = p.capPerBlock; }
    if (practice.fromHour >= practice.toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
    if (p.capPerKidDay === undefined) { if (options.defaultCap !== false) practice.capPerKidDay = practice.unit === "tasks" ? DEFAULT_CAP_TASKS : DEFAULT_CAP_POINTS; }
    else if (p.capPerKidDay !== null) { if (!isInt(p.capPerKidDay, 1, 10_000)) throw new HttpError(400, "Höchstmenge je Kind und Tag: 1 bis 10000."); practice.capPerKidDay = p.capPerKidDay; }
    if (p.secretFromHour !== undefined && p.secretFromHour !== null) {
      if (!isInt(p.secretFromHour, practice.fromHour + 1, practice.toHour)) throw new HttpError(400, `Geheime Phase: Beginn zwischen ${practice.fromHour + 1} und ${practice.toHour} Uhr (nach dem Beginn des Zeitfensters, höchstens bis zu dessen Ende).`);
      practice.secretFromHour = p.secretFromHour;
      if (p.revealHour !== undefined && p.revealHour !== null) {
        if (!isInt(p.revealHour, 0, 12)) throw new HttpError(400, "Auflösung der geheimen Phase: zwischen 0 und 12 Uhr.");
        practice.revealHour = p.revealHour;
      }
    }
    if (p.activeOnly !== undefined && p.activeOnly !== null) {
      if (typeof p.activeOnly !== "boolean") throw new HttpError(400, "Nur aktive Kinder zählen: ja oder nein.");
      if (p.activeOnly) practice.activeOnly = true;
    }
    if (p.dayWins !== undefined && p.dayWins !== null) {
      if (typeof p.dayWins !== "boolean") throw new HttpError(400, "Tageswertung: ja oder nein.");
      if (p.dayWins) practice.dayWins = true;
    }
    const weight = practice.unit === "tasks" && (p.weightSteps === undefined || p.weightSteps === null) ? undefined : weightSteps(p.weightSteps);
    if (weight !== undefined) practice.weightSteps = weight;
    return { practice };
  }
  const subject = challengeSubject.mastery;
  if (!subject) noMastery();
  const m = input.mastery as Partial<NonNullable<DuelSettings["mastery"]>> | undefined;
  const topics = resolveTopics(catalog, m ?? {});
  if (!topics.length) subject!.resolveTopic(catalog, {}); // wirft „Das Thema fehlt“
  const goalPercent = m?.goalPercent ?? DEFAULT_GOAL_PERCENT;
  if (!isInt(goalPercent, 1, 100)) throw new HttpError(400, "Ziel: 1 bis 100 Prozent.");
  return { mastery: { topic: topics[0]!, topics, goalPercent } };
}

// ---------------------------------------------------------------------------

/** demo: Demo-Klassen einladbar (nur im Demo-Modus; sonst bleiben Demo-Klassen außen vor) */
interface DuelDeps { db: Db; catalog: BlockCatalog; demo?: boolean }

/**
 * Duelle eines Kindes (GET /my-duels und Startseite, GET /home-cards): laufende und bis 7 Tage nach Ende. Aus dem Zwischenspeicher
 * (cache.ts); der Stand hängt an den Runden aller beteiligten Klassen.
 */
export function studentDuels(db: Db, catalog: BlockCatalog, user: UserRow, demo = false, now = new Date()): StudentDuelView[] {
  settleDuelsForReading(db, catalog, now);
  const today = berlinDay(now);
  const mine = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student'", user.id).map((r) => r.class_id);
  if (!mine.length) return [];
  const marks = mine.map(() => "?").join(", ");
  const rows = all<DuelRow & { class_id: string }>(
    db,
    `SELECT d.*, dc.class_id FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id
      WHERE dc.class_id IN (${marks}) AND dc.declined_at IS NULL AND dc.accepted_at IS NOT NULL AND d.state IN ('running', 'ended')
      ORDER BY CASE d.state WHEN 'running' THEN 0 ELSE 1 END, d.created_at DESC`,
    ...mine,
  ).filter((row) => (row.state === "running" || today <= addDays(row.ends_on, RESULT_DAYS)) && (row.state === "running" || startedAt(db, row) !== null));
  const seen = new Set<string>();
  const unique = rows.filter((row) => (seen.has(row.id) ? false : (seen.add(row.id), true)));
  const duelClasses = unique.length ? all<{ class_id: string }>(db, `SELECT DISTINCT class_id FROM duel_classes WHERE duel_id IN (${unique.map(() => "?").join(",")})`, ...unique.map((row) => row.id)).map((r) => classTag(r.class_id)) : [];
  // geheime Phase: Beginn und Auflösung stehen im Schlüssel (phaseToken), Auflösen durch die Lehrkraft entwertet über die Klassen-Tags
  const views: StudentDuelView[] = cached(db, "duels", `${user.id}|${today}|${phaseToken(db, unique, now)}`, [userTag(user.id), ...mine.map(classTag), ...duelClasses], () => unique.map((row): StudentDuelView => {
    const count = duelCountStatus(db, catalog, row, row.class_id, user.id, now);
    const { secret, ...shown } = standingOf(db, catalog, row, now, true, true);
    return { standing: shown, myClassId: row.class_id, ...(count ? { count } : {}), ...(secret ? { secret } : {}) };
  }), { max: KID_MAX });
  // „übt gerade“ ändert sich ohne neue Runde: außerhalb des Zwischenspeichers, nur die eigene Klasse, ohne das Kind selbst
  const rowsById = new Map(unique.map((row) => [row.id, row]));
  return views.map((view) => {
    if (view.standing.duel.state !== "running") return view;
    try {
      const active = practicingNow(db, view.myClassId, catalog, now, { demo, keep: practicingFilter(catalog, settingsOf(rowsById.get(view.standing.duel.id)!)) });
      active.delete(user.id);
      return { ...view, practicingNow: active.size };
    } catch (error) { console.error("[duels] übt gerade fehlgeschlagen:", error); return view; }
  });
}


/**
 * Kindersicht der Lehrkraft (Stufe 2, nur lesen): Duelle EINER Klasse ohne Daten eines echten Kindes. Kein settle, kein
 * Schreiben (persist = false), kein persönlicher Zählstand, kein „übt gerade“. Ohne settle endet ein Duell nicht von selbst:
 * vorbei nach dem letzten Tag wird als beendet gezeigt, der Sieger aus dem Stand abgeleitet.
 */
export function classDuelViews(db: Db, catalog: BlockCatalog, classId: string, now = new Date()): StudentDuelView[] {
  const today = berlinDay(now);
  /** ohne settle endet ein Duell nicht von selbst: vorbei nach dem letzten Tag gilt als beendet */
  const endedByDate = (row: DuelRow) => row.state !== "ended" && row.ends_on < today;
  const rows = all<DuelRow>(
    db,
    `SELECT DISTINCT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id
      WHERE dc.class_id = ? AND dc.declined_at IS NULL AND dc.accepted_at IS NOT NULL AND d.state IN ('running', 'ended')
      ORDER BY CASE WHEN d.state != 'ended' AND d.ends_on < ? THEN 1 WHEN d.state = 'running' THEN 0 ELSE 1 END, d.created_at DESC`,
    classId, today,
  ).filter((row) => {
    const ended = row.state === "ended" || endedByDate(row);
    // wie studentDuels nach dem settle: beendete nur 7 Tage nach dem Ende und nur, wenn gestartet
    return !ended || (today <= addDays(row.ends_on, RESULT_DAYS) && startedAt(db, row) !== null);
  });
  return rows.map((row): StudentDuelView => {
    // Zuerst mit der echten Zeile rechnen: crown liefert den Sieger nur bei state "running"
    const { secret, ...standing } = standingOf(db, catalog, row, now, false, true);
    const hidden = secret ? { secret } : {};
    if (!endedByDate(row)) return { standing, myClassId: classId, ...hidden };
    // geheime Phase: wie bei den Kindern kein Sieger bis zur Auflösung
    const winner = standing.winner
      ?? (secret ? null : row.winner_json ? (JSON.parse(row.winner_json) as DuelStanding["winner"]) : row.kind === "practice" && kindOf(row) !== "together" ? practiceWinner(standing.values, standing.dayWins) : null);
    // Anzeige auf beendet setzen (toDuel lässt invited weg, das nur zum laufenden Duell gehört); die Zahl aktiver Kinder bleibt
    const endedDuel = toDuel(db, { ...row, state: "ended" });
    const shownOf = (id: string) => standing.duel.classes.find((entry) => entry.classId === id);
    const classes = endedDuel.classes.map((entry) => {
      const shownClass = shownOf(entry.classId);
      return shownClass?.active !== undefined ? { ...entry, active: shownClass.active, ...(shownClass.points !== undefined ? { points: shownClass.points } : {}) } : entry;
    });
    return { standing: { ...standing, duel: { ...endedDuel, classes }, winner }, myClassId: classId, ...hidden };
  });
}

export function duelRoutes({ db, catalog, demo = false }: DuelDeps) {
  const app = new Hono<AppEnv>();
  registerCatalog(db, catalog);

  const requireUser = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  const requireTeacher = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    return user;
  };
  const requireStudent = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "student") throw new HttpError(403, "Das ist für Schüler:innen.");
    return user;
  };

  /** darf die Lehrkraft das Duell sehen? Ersteller:in oder Zugriff auf eine beteiligte Klasse; Abgelehntes nur die Ersteller:in */
  const mayView = (user: UserRow, row: DuelRow) => {
    if (row.created_by === user.id) return true;
    if (row.state === "declined") return false;
    return classRows(db, row.id).some((dc) => dc.declined_at === null && classAccess(db, dc.class_id, user).access !== "none");
  };
  /** reading: reiner Lesezugriff (GET), dann scheitert die Anzeige nicht am Beenden (settleDuelsForReading); Steuern bleibt streng */
  const teacherDuel = (c: Context<AppEnv>, reading = false) => {
    const user = requireTeacher(c);
    if (reading) settleDuelsForReading(db, catalog, new Date());
    else settleDuels(db, catalog, new Date());
    const row = duelRow(db, c.req.param("id")!);
    if (!mayView(user, row)) throw new HttpError(404, NOT_FOUND);
    return { user, row };
  };
  const standing = (id: string) => standingOf(db, catalog, duelRow(db, id), new Date());
  const creatorOnly = (user: UserRow, row: DuelRow) => {
    if (row.created_by !== user.id) throw new HttpError(403, "Das darf nur die Lehrkraft, die das Duell angelegt hat.");
  };

  /** „Wer ist zuerst sicher“: das Thema muss zum Jahrgang jeder beteiligten Klasse passen (Klassen ohne bekannten Jahrgang zählen nicht mit) */
  const checkGrades = (kind: DuelKind, settings: DuelSettings, classIds: readonly string[]) => {
    const fits = challengeSubject.mastery?.fitsGrade;
    if (kind !== "mastery" || !fits) return;
    for (const id of classIds) {
      const cls = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", id);
      const grade = cls ? effectiveGrade(cls) : null;
      if (grade !== null && !settings.mastery!.topics!.every((t) => fits(t, grade))) {
        throw new HttpError(400, "Dieses Thema passt nicht zum Jahrgang aller Klassen. Bei verschiedenen Jahrgängen geht nur „Wer übt mehr“.");
      }
    }
  };

  const advance = (id: string) => advanceDuel(db, catalog, id, new Date());

  /** Tags für den Zwischenspeicher: alle Klassen, die an den Duellen beteiligt sind (der Stand hängt an den Runden beider Seiten) */
  const duelTags = (duelIds: readonly string[]) => {
    if (!duelIds.length) return [];
    return all<{ class_id: string }>(db, `SELECT DISTINCT class_id FROM duel_classes WHERE duel_id IN (${duelIds.map(() => "?").join(",")})`, ...duelIds).map((r) => classTag(r.class_id));
  };

  // --- Lehrkraft ---------------------------------------------------------

  app.get("/duels/classes", (c) => {
    const user = requireTeacher(c);
    const rows = all<ClassRow & { owner_name: string }>(
      db,
      "SELECT c.*, u.name AS owner_name FROM classes c JOIN users u ON u.id = c.owner_id WHERE c.owner_id IS NOT NULL AND (c.source != 'demo' OR ?)",
      demo ? 1 : 0,
    );
    const options: DuelClassOption[] = rows.map((row) => ({
      classId: row.id, name: displayName(row.name), grade: effectiveGrade(row),
      teacher: teacherShortName(row.owner_name),
      own: decidesFor(classAccess(db, row.id, user).access),
    }));
    options.sort((a, b) => (a.grade ?? 99) - (b.grade ?? 99) || a.name.localeCompare(b.name, "de", { numeric: true }));
    return c.json(options);
  });

  app.get("/duels", (c) => {
    const user = requireTeacher(c);
    const now = new Date();
    // ?classId=: nur Duelle, an denen diese Klasse teilnimmt (nicht abgelehnt); Einsicht in die Klasse nötig
    const classId = c.req.query("classId") || null;
    if (classId) requireClassAccess(db, classId, user, "view");
    settleDuelsForReading(db, catalog, now);
    const rows = all<DuelRow>(
      db,
      `WITH acc AS (${ACCESSIBLE_CLASSES_SQL})
       SELECT d.* FROM duels d WHERE (d.created_by = ?
          OR (d.state != 'declined' AND EXISTS (SELECT 1 FROM duel_classes dc WHERE dc.duel_id = d.id AND dc.declined_at IS NULL AND dc.class_id IN (SELECT class_id FROM acc))))${classId ? `
          AND EXISTS (SELECT 1 FROM duel_classes dk WHERE dk.duel_id = d.id AND dk.class_id = ? AND dk.declined_at IS NULL)` : ""}
       ORDER BY d.created_at DESC LIMIT 200`,
      user.id, user.id, user.id, ...(classId ? [classId] : []),
    );
    // offene Einladungen an eine Klasse, die die Lehrkraft entscheiden darf, zuerst; dann laufende, wartende, beendete
    const pending = (row: DuelRow) => (row.state === "invited" || row.state === "running") && classRows(db, row.id).some((dc) => dc.accepted_at === null && dc.declined_at === null && decidesFor(classAccess(db, dc.class_id, user).access));
    const rank = (row: DuelRow) => (pending(row) ? 0 : row.state === "running" ? 1 : row.state === "invited" ? 2 : row.state === "ended" ? 3 : 4);
    rows.sort((a, b) => rank(a) - rank(b));
    return cachedJson(c, db, [userTag(user.id), ...duelTags(rows.map((row) => row.id))], () => rows.map((row) => standingOf(db, catalog, row, now)), `${user.id}|${phaseToken(db, rows, now)}`);
  });

  app.post("/duels", async (c) => {
    const user = requireTeacher(c);
    const body = await readJson(c);
    if (body.kind !== "practice" && body.kind !== "mastery" && body.kind !== "together") throw new HttpError(400, "Die Art fehlt (practice, mastery oder together).");
    const kind: DuelKind = body.kind;
    if (typeof body.classId !== "string") throw new HttpError(400, "Die eigene Klasse fehlt.");
    const classId = body.classId;
    if (!Array.isArray(body.opponentIds) || body.opponentIds.length < 1 || body.opponentIds.length > 3 || !body.opponentIds.every((id) => typeof id === "string")) {
      throw new HttpError(400, "Lade 1 bis 3 andere Klassen ein.");
    }
    const opponents = body.opponentIds as string[];
    if (new Set(opponents).size !== opponents.length || opponents.includes(classId)) throw new HttpError(400, "Jede Klasse kann nur einmal dabei sein.");
    const today = berlinDay(new Date());
    if (body.startsOn !== undefined && !isDay(body.startsOn)) throw new HttpError(400, "Beginn: Datum als JJJJ-MM-TT.");
    if (body.endsOn !== undefined && !isDay(body.endsOn)) throw new HttpError(400, "Ende: Datum als JJJJ-MM-TT.");
    const startsOn = (body.startsOn as string | undefined) ?? today;
    const endsOn = (body.endsOn as string | undefined) ?? addDays(startsOn, 6);
    if (endsOn < startsOn) throw new HttpError(400, "Das Ende liegt vor dem Beginn.");
    if (daysBetween(startsOn, endsOn) + 1 > MAX_DAYS) throw new HttpError(400, `Ein Duell dauert höchstens ${MAX_DAYS} Tage.`);
    const settings = parseSettings(catalog, kind, body.settings, { days: daysBetween(startsOn, endsOn) + 1 });
    let title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
    if (!title) title = defaultTitle(kind, settings);
    if (title.length > 120) throw new HttpError(400, "Titel: bitte höchstens 120 Zeichen.");

    const id = newId();
    transaction(db, () => {
      requireAssignAccess(db, classId, user);
      checkGrades(kind, settings, [classId, ...opponents]);
      const now = nowIso();
      run(
        db,
        "INSERT INTO duels (id, kind, title, settings_json, state, starts_on, ends_on, created_by, created_at) VALUES (?, ?, ?, ?, 'invited', ?, ?, ?, ?)",
        id, dbKind(kind), title, JSON.stringify(settings), startsOn, endsOn, user.id, now,
      );
      run(db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES (?, ?, ?, ?, ?)", id, classId, now, now, user.id);
      for (const opponent of opponents) {
        const info = classAccess(db, opponent, user);
        if (!info.exists) throw new HttpError(404, "Eine der Klassen gibt es nicht.");
        const mine = decidesFor(info.access);
        if (!mine && info.ownerId === null) throw new HttpError(400, "Diese Klasse hat noch keine Lehrkraft, die zustimmen könnte.");
        run(db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES (?, ?, ?, ?, ?)", id, opponent, now, mine ? now : null, mine ? user.id : null);
      }
      advance(id);
    });
    return c.json(standing(id));
  });

  /** Wie viele je Klasse gerade üben (nur Zahlen, ungepuffert, eigener Abruf: ändert sich ohne neue Runde) */
  app.get("/duels/:id/practicing", (c) => {
    const { row } = teacherDuel(c, true);
    if (row.state !== "running") return c.json({});
    const now = new Date();
    const keep = practicingFilter(catalog, settingsOf(row));
    return c.json(Object.fromEntries(toDuel(db, row).classes.filter((entry) => entry.acceptedAt !== null).map((entry) => [entry.classId, practicingNow(db, entry.classId, catalog, now, { demo, keep }).size])));
  });

  app.get("/duels/:id", (c) => {
    const { user, row } = teacherDuel(c, true);
    const now = new Date();
    return cachedJson(c, db, duelTags([row.id]), () => standingOf(db, catalog, row, now), `${user.id}|${phaseToken(db, [row], now)}`);
  });

  /** Entscheidung einer Klasse: ihre Lehrkraft (Owner oder Bearbeiten-Freigabe, nicht Admin), Einladung noch offen */
  const decide = async (c: Context<AppEnv>, accept: boolean) => {
    const { user, row } = teacherDuel(c);
    const body = await readJson(c);
    if (typeof body.classId !== "string") throw new HttpError(400, "Die Klasse fehlt.");
    const dc = classRows(db, row.id).find((x) => x.class_id === body.classId);
    if (!dc || dc.declined_at !== null) throw new HttpError(404, "Diese Klasse ist bei dem Duell nicht eingeladen.");
    requireClassAccess(db, dc.class_id, user, "edit");
    if (!decidesFor(classAccess(db, dc.class_id, user).access)) throw new HttpError(403, "Zustimmen kann nur die Lehrkraft dieser Klasse.");
    // invited: Einladung zum Start; running: Einladung einer nachträglich hinzugefügten Klasse
    if ((row.state !== "invited" && row.state !== "running") || dc.accepted_at !== null) throw new HttpError(409, "Darüber ist schon entschieden.");
    transaction(db, () => {
      if (accept) {
        run(db, "UPDATE duel_classes SET accepted_at = ?, accepted_by = ? WHERE duel_id = ? AND class_id = ? AND accepted_at IS NULL", nowIso(), user.id, row.id, dc.class_id);
        // nachträglich hinzugefügt: „zuerst sicher“ hält den Ausgangsstand der Klasse jetzt fest (Wer übt mehr zählt rückwirkend ab Beginn)
        if (row.state === "running" && dc.added_at) freezeBaseline(db, catalog, row, dc, new Date());
      } else run(db, "UPDATE duel_classes SET declined_at = ? WHERE duel_id = ? AND class_id = ? AND declined_at IS NULL", nowIso(), row.id, dc.class_id);
      advance(row.id);
    });
    return c.json(standing(row.id));
  };
  app.post("/duels/:id/accept", (c) => decide(c, true));
  app.post("/duels/:id/decline", (c) => decide(c, false));

  /**
   * Bearbeiten (nur Ersteller:in): Solange noch keine zwei Klassen zugestimmt haben (invited) alles (Titel, Art, Einstellungen, Zeitraum),
   * danach (running) nur das Ende und bei „Wer übt mehr“ das Zeitfenster. Die Änderung gilt ab heute: vorher werden die abgeschlossenen
   * Tage mit der alten Regel festgeschrieben. Die anderen Lehrkräfte sehen „Geändert von … am …“ (edited).
   * Klassen: In beiden Zuständen (nicht bei beendet) lassen sich Klassen hinzufügen (`addClassIds`, eigene sofort dabei, fremde müssen
   * zustimmen) und Klassen ohne Zustimmung entfernen (`removeClassIds`); höchstens MAX_CLASSES insgesamt, mindestens zwei.
   */
  app.patch("/duels/:id", async (c) => {
    const { user, row } = teacherDuel(c);
    creatorOnly(user, row);
    if (row.state === "ended" || row.state === "declined") throw new HttpError(409, "Dieses Duell ist beendet und lässt sich nicht mehr ändern.");
    const body = await readJson(c);
    const full = row.state === "invited";
    const raw = body.settings;
    if (raw !== undefined && (raw === null || typeof raw !== "object" || Array.isArray(raw))) throw new HttpError(400, "Die Einstellungen sind ungültig.");
    const rawSettings = (raw ?? {}) as { practice?: Record<string, unknown>; together?: Record<string, unknown>; mastery?: unknown };
    const rowKind = kindOf(row);
    const labels: Record<string, string> = { title: "Titel", kind: "Art", startsOn: "Beginn", settings: "Thema, Zählart und Ziel" };
    const practiceLabels: Record<string, string> = {
      unit: "Zählart", topics: "Thema", topic: "Thema", topicsLabel: "Thema", capPerBlock: "Deckel je Übung", capPerKidDay: "Höchstmenge je Kind und Tag",
      secretFromHour: "Geheime Phase", revealHour: "Auflösung der geheimen Phase", activeOnly: "Nur aktive Kinder zählen",
      dayWins: "Tageswertung", weightSteps: "Mehr Schritte, mehr Punkte", goalPerKid: "Tagesziel je Kind", slack: "Spielraum", days: "Gesamtziel",
    };
    if (!full) {
      const lockedKeys = Object.keys(body).filter((k) => k !== "endsOn" && k !== "settings" && k !== "addClassIds" && k !== "removeClassIds");
      const settingsLocked: string[] = [];
      if (body.settings !== undefined) {
        const own = rowKind === "together" ? rawSettings.together : rawSettings.practice;
        const other = rowKind === "together" ? rawSettings.practice : rawSettings.together;
        const ownKeys = rowKind !== "mastery" && own && typeof own === "object" ? Object.keys(own).filter((k) => k !== "fromHour" && k !== "toHour") : [];
        if (rowKind === "mastery" || rawSettings.mastery !== undefined || other !== undefined) settingsLocked.push(labels.settings!);
        else settingsLocked.push(...ownKeys.map((k) => practiceLabels[k] ?? k));
      }
      const locked = [...lockedKeys.map((k) => labels[k] ?? k), ...settingsLocked];
      if (locked.length) throw new HttpError(409, `Das lässt sich nicht mehr ändern: ${[...new Set(locked)].join(", ")}. Nach der Zustimmung aller Klassen lassen sich nur das Ende und das Zeitfenster ändern.`);
    }
    const now = new Date();
    const today = berlinDay(now);
    const stored = JSON.parse(row.settings_json) as DuelSettings;
    let kind = rowKind;
    let settings: DuelSettings = stored;
    let title = row.title;
    let startsOn = row.starts_on;
    let endsOn = row.ends_on;
    if (full) {
      if (body.kind !== undefined) { if (body.kind !== "practice" && body.kind !== "mastery" && body.kind !== "together") throw new HttpError(400, "Die Art fehlt (practice, mastery oder together)."); kind = body.kind; }
      // älteres Duell ohne Höchstmenge: beim Bearbeiten bleibt es unbegrenzt, solange nichts anderes gewählt wird (ebenso ohne „Mehr Schritte, mehr Punkte“: bleibt aus)
      const storedCount = countSettings(stored);
      const sameCount = kind !== "mastery" && kind === rowKind;
      const keepUnlimited = sameCount && storedCount?.capPerKidDay === undefined;
      const keepNoWeight = sameCount && storedCount?.weightSteps === undefined;
      const when = (value: unknown, fallback: string) => (isDay(value) ? value : fallback);
      const dayCount = daysBetween(when(body.startsOn, startsOn), when(body.endsOn, endsOn)) + 1;
      if (body.settings !== undefined || kind !== rowKind) settings = parseSettings(catalog, kind, body.settings, { defaultCap: !keepUnlimited, defaultWeight: !keepNoWeight, days: Math.max(1, dayCount) });
      if (body.startsOn !== undefined) { if (!isDay(body.startsOn)) throw new HttpError(400, "Beginn: Datum als JJJJ-MM-TT."); startsOn = body.startsOn; }
      if (body.title !== undefined) {
        title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
        if (!title) throw new HttpError(400, "Der Titel fehlt.");
        if (title.length > 120) throw new HttpError(400, "Titel: bitte höchstens 120 Zeichen.");
      } else if (settings !== stored) {
        title = defaultTitle(kind, settings);
      }
    } else if ((kind === "practice" || kind === "together") && rawSettings[kind]) {
      const own = rawSettings[kind]!;
      const current = countSettings(stored)!;
      const fromHour = own.fromHour ?? current.fromHour;
      const toHour = own.toHour ?? current.toHour;
      if (!isInt(fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr.");
      if (!isInt(toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr.");
      if (fromHour >= toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
      const secretFrom = stored.practice?.secretFromHour;
      if (secretFrom !== undefined && (secretFrom <= fromHour || secretFrom > toHour)) throw new HttpError(400, `Das Zeitfenster muss zur geheimen Phase passen: sie beginnt um ${secretFrom} Uhr, also nach dem Beginn und höchstens bis zum Ende des Zeitfensters.`);
      settings = kind === "practice" ? { practice: { ...stored.practice!, fromHour, toHour } } : { together: { ...stored.together!, fromHour, toHour } };
    }
    if (body.endsOn !== undefined) {
      if (!isDay(body.endsOn)) throw new HttpError(400, "Ende: Datum als JJJJ-MM-TT.");
      if (!full && body.endsOn < today) throw new HttpError(400, "Das Ende darf nicht vor heute liegen.");
      endsOn = body.endsOn;
    }
    if (endsOn < startsOn) throw new HttpError(400, "Das Ende liegt vor dem Beginn.");
    if (daysBetween(startsOn, endsOn) + 1 > MAX_DAYS) throw new HttpError(400, `Ein Duell dauert höchstens ${MAX_DAYS} Tage.`);
    // „Alle zusammen“: das Gesamtziel (x Tage) passt sich einem kürzeren Zeitraum an
    if (settings.together && settings.together.days > daysBetween(startsOn, endsOn) + 1) settings = { together: { ...settings.together, days: daysBetween(startsOn, endsOn) + 1 } };
    const ids = (value: unknown, label: string): string[] => {
      if (value === undefined) return [];
      if (!Array.isArray(value) || !value.every((x) => typeof x === "string") || new Set(value).size !== value.length) throw new HttpError(400, `${label}: Liste von Klassen erwartet, jede nur einmal.`);
      return value as string[];
    };
    const addIds = ids(body.addClassIds, "Klassen hinzufügen");
    const removeIds = ids(body.removeClassIds, "Klassen entfernen");
    transaction(db, () => {
      if (row.state === "running" && row.kind === "practice") practiceStanding(db, catalog, row, now);   // abgeschlossene Tage mit der alten Regel festschreiben
      // Klassen entfernen (nur ohne Zustimmung) und hinzufügen
      const late = row.state === "running";
      for (const classId of removeIds) {
        const dc = classRows(db, row.id).find((x) => x.class_id === classId && x.declined_at === null);
        if (!dc) throw new HttpError(404, "Diese Klasse ist bei dem Duell nicht dabei.");
        if (dc.accepted_at !== null) throw new HttpError(409, "Eine Klasse, die schon zugestimmt hat, bleibt dabei.");
        run(db, "DELETE FROM duel_classes WHERE duel_id = ? AND class_id = ?", row.id, classId);
      }
      for (const classId of addIds) {
        if (classRows(db, row.id).some((x) => x.class_id === classId && x.declined_at === null)) throw new HttpError(400, "Diese Klasse ist schon dabei.");
        const info = classAccess(db, classId, user);
        if (!info.exists) throw new HttpError(404, "Eine der Klassen gibt es nicht.");
        const mine = decidesFor(info.access);
        if (!mine && info.ownerId === null) throw new HttpError(400, "Diese Klasse hat noch keine Lehrkraft, die zustimmen könnte.");
        const at = nowIso();
        run(db, "DELETE FROM duel_classes WHERE duel_id = ? AND class_id = ? AND declined_at IS NOT NULL", row.id, classId);   // früher abgelehnt: neu einladen
        run(
          db,
          "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by, added_at) VALUES (?, ?, ?, ?, ?, ?)",
          row.id, classId, at, mine ? at : null, mine ? user.id : null, late ? at : null,
        );
        if (mine && late) freezeBaseline(db, catalog, row, classRows(db, row.id).find((x) => x.class_id === classId)!, now);
      }
      if (addIds.length || removeIds.length) {
        const total = classRows(db, row.id).filter((x) => x.declined_at === null).length;
        if (total > MAX_CLASSES) throw new HttpError(400, `Höchstens ${MAX_CLASSES} Klassen können mitmachen.`);
        if (total < 2) throw new HttpError(400, "Es müssen mindestens zwei Klassen dabei bleiben.");
      }
      checkGrades(kind, settings, classRows(db, row.id).filter((x) => x.declined_at === null).map((dc) => dc.class_id));
      run(
        db,
        "UPDATE duels SET title = ?, kind = ?, settings_json = ?, starts_on = ?, ends_on = ?, edited_json = ? WHERE id = ? AND state IN ('invited', 'running')",
        title, dbKind(kind), JSON.stringify(settings), startsOn, endsOn, JSON.stringify({ by: user.id, at: nowIso() }), row.id,
      );
      advance(row.id);   // invited: nach dem Entfernen können jetzt alle übrigen zugestimmt haben
    });
    return c.json(standing(row.id));
  });

  app.post("/duels/:id/end", (c) => {
    const { user, row } = teacherDuel(c);
    creatorOnly(user, row);
    if (row.state === "declined") throw new HttpError(409, "Dieses Duell wurde abgelehnt.");
    if (row.state !== "ended") {
      finishDuel(db, catalog, row, new Date());
    }
    return c.json(standing(row.id));
  });

  /** Geheime Phase auflösen (Rechte wie Beenden): der Endstand ist für die Kinder sofort sichtbar; ohne verdeckte Phase passiert nichts */
  app.post("/duels/:id/reveal", (c) => {
    const { user, row } = teacherDuel(c);
    creatorOnly(user, row);
    return c.json(revealDuel(db, catalog, row.id));
  });

  app.delete("/duels/:id", (c) => {
    const { user, row } = teacherDuel(c);
    creatorOnly(user, row);
    run(db, "DELETE FROM duels WHERE id = ?", row.id);
    run(db, "DELETE FROM meta WHERE key = ?", revealKey(row.id));
    return c.json({ ok: true });
  });

  // --- Kind ----------------------------------------------------------------

  app.get("/my-duels", (c) => c.json(studentDuels(db, catalog, requireStudent(c), demo)));

  return app;
}
