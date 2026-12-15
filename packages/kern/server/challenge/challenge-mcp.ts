// MCP-Werkzeuge für Challenges (Teams in der Klasse) und „Klasse gegen Klasse“ (intern duel), fachunabhängig für alle Apps.
// Schreibende Werkzeuge gehen über dieselben REST-Routen wie die App (challengeRoutes, duelRoutes), im Prozess und mit der Lehrkraft des
// Schlüssels: gleiche Prüfungen, gleiche Rechte, gleiche Meldungen. Ausgaben nennen nie Kinder: Stand je Team bzw. Klasse, dazu die
// Verteilung ohne Namen oder Einzelpunkte (spread.ts). Die App ruft `registerChallengeMcpTools` in ihrem MCP-Server auf.

import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { get, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "../errors.ts";
import { challengeRoutes, challengeSpread } from "./challenges.ts";
import { duelRoutes, duelSpread } from "./duels.ts";
import type { Spread } from "./spread.ts";
import type { ChallengeStanding, ClassChallengePrefs, ScoreTopic } from "../../src/shared/challenge-types.ts";
import type { DuelClassOption, DuelSettings, DuelStanding } from "../../src/shared/duel-types.ts";
import { rankTeams } from "../../src/shared/challenge-score.ts";

type Scope = "lesen" | "bearbeiten" | "verteilen" | "ergebnisse";

/** Das Werkzeug-Gerüst des MCP-Servers der App (siehe `tool` in apps/<app>/server/mcp/tools.ts) */
export type ChallengeToolRegistrar = <S extends z.ZodRawShape>(
  name: string,
  scope: Scope,
  options: { description: string; readOnly?: boolean; destructive?: boolean },
  shape: S,
  handler: (args: z.infer<z.ZodObject<S>>) => { text: string; data: unknown } | Promise<{ text: string; data: unknown }>,
) => void;

export interface ChallengeMcpDeps {
  tool: ChallengeToolRegistrar;
  db: Db;
  catalog: BlockCatalog;
  user: UserRow;
  demo?: boolean;
  /** Klasse mit Einsichtsprüfung und Namen für die Ausgabe */
  classRef: (classId: string) => { id: string; name: string };
  /** Beispiel für ein Thema im Parameter themen, z. B. „{ jahrgang: 7, kapitel: "2" }“ */
  themaBeispiel: string;
  /** App kennt „Wer ist zuerst sicher“ (Lernstand mit „sicher“) */
  mastery: boolean;
}

const idSchema = z.string().min(1).max(100);
const daySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum als JJJJ-MM-TT");
const hourSchema = z.number().int().min(0).max(24);

const STATE: Record<string, string> = { forming: "Teams werden gebildet", running: "läuft", ended: "beendet", invited: "wartet auf Zustimmung", declined: "abgelehnt" };
const DUEL_KIND: Record<string, string> = { practice: "Wer übt mehr", mastery: "Wer ist zuerst sicher", together: "Alle zusammen" };
const TEAM_MODE: Record<string, string> = { balanced: "ausgewogen", random: "ganz zufällig", self: "Kinder wählen selbst" };

const clock = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const when = (iso: string | null | undefined) => (iso ? clock.format(new Date(iso)) : null);
const unitWord = (unit: string | undefined) => (unit === "tasks" ? "Aufgaben" : "Punkte");
const hoursText = (from: number, to: number) => `${from} bis ${to} Uhr`;

const themaSchema = z.object({
  jahrgang: z.number().int().min(1).max(13).optional().describe("Jahrgang des Buchs (Mathe, Physik)"),
  buch: z.string().max(40).optional().describe("nur Informatik: Buch bzw. Bereich (z. B. codier, kurse)"),
  kapitel: z.string().min(1).max(40),
  abschnitt: z.string().max(40).optional().describe("z. B. 1.3; ohne = ganzes Kapitel"),
});
type Thema = z.infer<typeof themaSchema>;
const topicOf = (t: Thema) => ({ ...(t.jahrgang !== undefined ? { grade: t.jahrgang } : {}), ...(t.buch ? { book: t.buch } : {}), chapter: t.kapitel, ...(t.abschnitt ? { section: t.abschnitt } : {}) });

const secretSchema = z.object({
  ab_uhr: z.number().int().min(1).max(24).describe("ab dieser vollen Stunde sehen die Kinder den Stand nicht mehr (es zählt weiter)"),
  tage: z.enum(["jeden_abend", "letzter_abend"]).optional().describe("nur Team-Challenge; Standard jeden_abend. Bei Klasse gegen Klasse immer der letzte Abend"),
  aufloesung_uhr: z.number().int().min(0).max(12).optional().describe("Auflösung am nächsten Morgen (Standard 8 Uhr)"),
}).nullable();
type Secret = z.infer<typeof secretSchema>;

/** Verteilung lesbar: je Team bzw. Klasse; names = Anzeigenamen */
function spreadDto(spread: Spread | null, names: Map<string, string>) {
  if (!spread) return null;
  return {
    anteil_letzter_tag_prozent: spread.lastDayShare,
    je_einheit: spread.units.map((u) => ({
      name: names.get(u.id) ?? u.id, kinder: u.kids, kinder_mit_punkten: u.kidsWithPoints, punkte_roh: u.total,
      anteil_staerkster_tag_prozent: u.topDayShare, anteil_drei_staerkste_kinder_prozent: u.top3Share,
      tage: u.days.map((d) => ({ datum: d.date, punkte: d.points, kinder: d.kids })),
    })),
  };
}

/** Auffälligkeiten aus der Verteilung als kurze Sätze */
function spreadHints(spread: Spread | null, names: Map<string, string>): string[] {
  if (!spread) return [];
  const hints: string[] = [];
  if (spread.lastDayShare !== null && spread.lastDayShare >= 50 && spread.units.some((u) => u.days.length > 2)) hints.push(`${spread.lastDayShare} % aller Punkte kamen am letzten Tag.`);
  for (const u of spread.units) {
    const name = names.get(u.id) ?? u.id;
    if (u.kids > 0 && u.kidsWithPoints / u.kids < 0.5) hints.push(`${name}: nur ${u.kidsWithPoints} von ${u.kids} Kindern haben Punkte geholt.`);
    if (u.top3Share !== null && u.top3Share >= 50) hints.push(`${name}: drei Kinder brachten ${u.top3Share} % der Punkte.`);
    const lastActive = [...u.days].reverse().find((d) => d.points > 0);
    if (u.total > 0 && lastActive && u.days.length >= 4 && u.days[u.days.length - 1]!.date !== lastActive.date && u.days.slice(-2).every((d) => d.points === 0)) hints.push(`${name}: seit ${lastActive.date} keine Punkte mehr.`);
  }
  return hints;
}

function secretDto(secret: { day: string; since: string; revealAt: string } | undefined) {
  return secret ? { verdeckter_tag: secret.day, seit: when(secret.since), aufloesung: when(secret.revealAt) } : null;
}

export function registerChallengeMcpTools({ tool, db, catalog, user, demo = false, classRef, themaBeispiel, mastery }: ChallengeMcpDeps): void {
  // REST-Routen der App im Prozess, angemeldet als die Lehrkraft des Schlüssels
  const api = new Hono<AppEnv>();
  api.use(async (c, next) => { c.set("user", user); await next(); });
  api.route("/", challengeRoutes({ db, catalog, demo }));
  api.route("/", duelRoutes({ db, catalog, demo }));
  api.onError((error, c) => {
    if (error instanceof HttpError) return c.json({ ...(error.extra ?? {}), error: error.message }, error.status);
    throw error;
  });
  async function call<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
    const res = await api.request(path, { method, ...(body !== undefined ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) });
    const json = await res.json().catch(() => ({})) as T & { error?: string };
    if (!res.ok) throw new HttpError(res.status as 400, json.error ?? "Das hat nicht geklappt.");
    return json;
  }

  const className = (id: string) => { try { return classRef(id).name; } catch { return id; } };

  /** Team-Challenge oder Duell? (IDs sind eindeutig über beide Tabellen) */
  const kindOfId = (id: string): "challenge" | "duel" => {
    if (get(db, "SELECT 1 FROM challenges WHERE id = ?", id)) return "challenge";
    if (get(db, "SELECT 1 FROM duels WHERE id = ?", id)) return "duel";
    throw new HttpError(404, `Eine Challenge oder ein Duell mit der ID „${id}“ gibt es nicht (challenges_auflisten hilft).`);
  };

  // --- Ausgabe ---------------------------------------------------------------------------------------------------

  const challengeRules = (s: ChallengeStanding["challenge"]["settings"]) => ({
    zaehlart: unitWord(s.unit),
    ...(s.mode === "together"
      ? { ausgleich: s.togetherSlack ? "Ausgleich erlaubt (25 %)" : "Kein Ausgleich", gesamtziel_tage: s.togetherDays }
      : { ziel_zaehlt_mit: s.goalCounts === true, team_des_tages: s.teamOfDay === true }),
    tagesziel_je_kind: s.dailyGoal === undefined ? s.goalPerKid : null,
    ...(s.dailyGoal !== undefined ? { tagesziel_je_team: s.dailyGoal } : {}),
    hoechstmenge_je_kind_tag: s.capPerKidDay ?? "unbegrenzt",
    deckel_je_uebung: s.capPerBlock,
    zeitfenster: hoursText(s.fromHour, s.toHour),
    themen: s.topicsLabel || "Jahrgang der Klasse und einer darunter",
    mehr_schritte_mehr_punkte: s.weightSteps === true,
    geheime_phase: s.secretFromHour !== undefined ? { ab_uhr: s.secretFromHour, tage: s.secretDays === "last" ? "letzter Abend" : "jeden Abend", aufloesung_uhr: s.revealHour ?? 8 } : null,
  });

  const challengeDto = (s: ChallengeStanding, withSpread: boolean) => {
    const ch = s.challenge;
    const names = new Map(ch.teams.map((t) => [t.id, t.name]));
    const ranks = new Map(rankTeams(s).map((r) => [r.id, r.rank]));
    const together = ch.settings.mode === "together";
    const spread = withSpread ? challengeSpread(db, catalog, ch.id) : null;
    return {
      id: ch.id, art: together ? "Team-Challenge, alle zusammen" : "Team-Challenge, gegeneinander", titel: ch.title,
      klasse: { id: ch.classId, name: className(ch.classId) }, zustand: STATE[ch.state], beginn: ch.startsOn, ende: ch.endsOn, teambildung: TEAM_MODE[ch.teamMode],
      regeln: challengeRules(ch.settings),
      teams: ch.teams.map((t) => ({
        id: t.id, name: t.name, tier: t.icon, kinder: t.size, punkte: s.total[t.id] ?? 0, tagesziel_heute: s.goals[t.id] ?? null,
        ...(together ? {} : { tagessiege: s.wins[t.id] ?? 0, platz: ranks.get(t.id) ?? null }),
        ...(s.score ? { wertung: s.score[t.id] ?? 0, ziele_geschafft: s.goalsReached?.[t.id] ?? 0 } : {}),
      })).sort((a, b) => (a.platz ?? 0) - (b.platz ?? 0)),
      heute: { datum: s.today.date, punkte: Object.fromEntries(Object.entries(s.today.points).map(([id, p]) => [names.get(id) ?? id, p])), sieger: s.today.winner ? names.get(s.today.winner) ?? null : null },
      tage: s.days.map((d) => ({ datum: d.date, punkte: Object.fromEntries(Object.entries(d.points).map(([id, p]) => [names.get(id) ?? id, p])), sieger: d.winner ? names.get(d.winner) ?? null : null })),
      ...(s.together ? { gemeinsam: { gesamtziel: s.together.totalGoal, stand: s.together.total, tagesziel: s.together.dailyGoal, tage_noetig: s.together.daysNeeded, erreicht: s.together.reached, volle_tage_je_team: Object.fromEntries(Object.entries(s.together.fullDays).map(([id, n]) => [names.get(id) ?? id, n])), mindestens_volle_tage: s.together.minFullDays } } : {}),
      ...(s.teamOfDay ? { team_des_tages: names.get(s.teamOfDay.teamId) ?? null } : {}),
      geheim: secretDto(s.secret),
      ...(withSpread ? { verteilung: spreadDto(spread, names), auffaellig: spreadHints(spread, names) } : {}),
    };
  };

  const duelRules = (settings: DuelSettings) => {
    const p = settings.practice ?? settings.together;
    if (settings.mastery) return { themen: settings.mastery.topicsLabel, ziel_prozent_sicher: settings.mastery.goalPercent };
    if (!p) return {};
    return {
      zaehlart: unitWord(p.unit), hoechstmenge_je_kind_tag: p.capPerKidDay ?? "unbegrenzt", deckel_je_uebung: p.capPerBlock, zeitfenster: hoursText(p.fromHour, p.toHour),
      themen: p.topicsLabel || "alle Übungen", mehr_schritte_mehr_punkte: p.weightSteps === true,
      ...(settings.practice ? {
        nur_aktive_kinder: settings.practice.activeOnly === true, tageswertung: settings.practice.dayWins === true,
        geheime_phase: settings.practice.secretFromHour !== undefined ? { ab_uhr: settings.practice.secretFromHour, tage: "letzter Abend", aufloesung_uhr: settings.practice.revealHour ?? 8 } : null,
      } : {}),
      ...(settings.together ? { tagesziel_je_kind: settings.together.goalPerKid, ausgleich: settings.together.slack ? "Ausgleich erlaubt (25 %)" : "Kein Ausgleich", gesamtziel_tage: settings.together.days } : {}),
    };
  };

  const duelDto = (s: DuelStanding, withSpread: boolean) => {
    const d = s.duel;
    const names = new Map(d.classes.map((c) => [c.classId, c.name]));
    const valueWord = d.kind === "mastery" ? "prozent_sicher" : d.kind === "together" ? "punkte" : "punkte_je_kind";
    const spread = withSpread ? duelSpread(db, catalog, d.id) : null;
    return {
      id: d.id, art: `Klasse gegen Klasse, ${DUEL_KIND[d.kind]}`, titel: d.title, zustand: STATE[d.state], beginn: d.startsOn, ende: d.endsOn,
      angelegt_von_dir: d.createdBy === user.id,
      regeln: duelRules(d.settings),
      klassen: [...d.classes].sort((a, b) => (s.values[b.classId] ?? 0) - (s.values[a.classId] ?? 0)).map((c) => ({
        id: c.classId, name: c.name, lehrkraft: c.teacher, zugestimmt: c.acceptedAt !== null, kinder: c.kids, ...(c.active !== undefined ? { aktive_kinder: c.active } : {}),
        [valueWord]: s.values[c.classId] ?? 0, ...(s.dayWins ? { tagessiege: s.dayWins[c.classId] ?? 0 } : {}),
      })),
      ...(d.invited?.length ? { eingeladen: d.invited.map((c) => ({ id: c.classId, name: c.name, lehrkraft: c.teacher })) } : {}),
      sieger: s.winner ? { klasse: names.get(s.winner.classId) ?? s.winner.classId, zeitpunkt: when(s.winner.at) } : null,
      ...(s.days ? { tage: s.days.map((day) => ({ datum: day.date, stand: Object.fromEntries(Object.entries(day.values).map(([id, v]) => [names.get(id) ?? id, v])), ...(day.winner !== undefined ? { tagessieger: day.winner ? names.get(day.winner) ?? null : null } : {}) })) } : {}),
      ...(s.together ? { gemeinsam: { gesamtziel: s.together.totalGoal, stand: s.together.total, tagesziel: s.together.dailyGoal, tage_noetig: s.together.daysNeeded, erreicht: s.together.reached, volle_tage_je_klasse: Object.fromEntries(Object.entries(s.together.fullDays).map(([id, n]) => [names.get(id) ?? id, n])), mindestens_volle_tage: s.together.minFullDays } } : {}),
      geheim: secretDto(s.secret),
      ...(withSpread ? { verteilung: spreadDto(spread, names), auffaellig: spreadHints(spread, names) } : {}),
    };
  };

  const leaderText = (dto: ReturnType<typeof challengeDto> | ReturnType<typeof duelDto>): string => {
    if ("teams" in dto) {
      if (dto.gemeinsam) return `gemeinsam ${dto.gemeinsam.stand} von ${dto.gemeinsam.gesamtziel}${dto.gemeinsam.erreicht ? ", geschafft" : ""}`;
      const first = dto.teams[0];
      return first ? `vorn ${first.name} (${"wertung" in first ? `${first.wertung} Wertungspunkte, ` : ""}${first.tagessiege ?? 0} Tagessiege, ${first.punkte} ${dto.regeln.zaehlart})` : "";
    }
    if (dto.sieger) return `Sieger ${dto.sieger.klasse}`;
    if (dto.gemeinsam) return `gemeinsam ${dto.gemeinsam.stand} von ${dto.gemeinsam.gesamtziel}`;
    return dto.klassen[0] ? `vorn ${dto.klassen[0].name}` : "";
  };

  const standingOfId = async (id: string, withSpread: boolean) => (kindOfId(id) === "challenge"
    ? challengeDto(await call<ChallengeStanding>("GET", `/challenges/${encodeURIComponent(id)}`), withSpread)
    : duelDto(await call<DuelStanding>("GET", `/duels/${encodeURIComponent(id)}`), withSpread));

  // --- Lesen -----------------------------------------------------------------------------------------------------

  tool("challenges_auflisten", "lesen", {
    readOnly: true,
    description: "Team-Challenges (Teams in einer Klasse, gegeneinander oder alle zusammen) und „Klasse gegen Klasse“ (Wer übt mehr, Wer ist zuerst sicher, Alle zusammen) deiner Klassen: laufende und geplante zuerst, dann beendete. Je Eintrag ID, Art, Titel, Klasse(n), Zustand, Zeitraum und kurz der Stand. Mit klasse nur diese Klasse, dazu ob Challenges dort eingeschaltet sind. Kinder werden nie genannt.",
  }, { klasse: idSchema.optional(), nur_aktuelle: z.boolean().optional().describe("true = ohne beendete und abgelehnte") }, async ({ klasse, nur_aktuelle }) => {
    const query = klasse ? `?classId=${encodeURIComponent(klasse)}` : "";
    if (klasse) classRef(klasse);
    const [challenges, duels] = await Promise.all([call<ChallengeStanding[]>("GET", `/challenges${query}`), call<DuelStanding[]>("GET", `/duels${query}`)]);
    const current = (state: string) => !nur_aktuelle || (state !== "ended" && state !== "declined");
    const list = [
      ...challenges.filter((s) => current(s.challenge.state)).map((s) => challengeDto(s, false)),
      ...duels.filter((s) => current(s.duel.state)).map((s) => duelDto(s, false)),
    ].map((dto) => ({ id: dto.id, art: dto.art, titel: dto.titel, ...("klasse" in dto ? { klasse: dto.klasse.name } : { klassen: dto.klassen.map((c) => c.name) }), zustand: dto.zustand, beginn: dto.beginn, ende: dto.ende, stand: leaderText(dto), ...(dto.geheim ? { geheime_phase_laeuft: true } : {}) }));
    const order = (z: string) => ["läuft", "wartet auf Zustimmung", "Teams werden gebildet", "beendet", "abgelehnt"].indexOf(z);
    list.sort((a, b) => order(a.zustand ?? "") - order(b.zustand ?? "") || b.beginn.localeCompare(a.beginn));
    const prefs = klasse ? await call<ClassChallengePrefs>("GET", `/classes/${encodeURIComponent(klasse)}/challenge-prefs`) : null;
    return {
      text: `${list.length} Challenge(s) bzw. Duell(e)${klasse ? ` für ${className(klasse)}${prefs && !prefs.enabled ? ", Team-Challenges sind dort ausgeschaltet (challenge_einstellungen)" : ""}` : ""}.`,
      data: { ...(prefs ? { team_challenges_an: prefs.enabled, teambildung_standard: TEAM_MODE[prefs.teamMode] } : {}), eintraege: list },
    };
  });

  tool("challenge_stand", "ergebnisse", {
    readOnly: true,
    description: "Stand einer Team-Challenge oder eines Duells (ID aus challenges_auflisten): Regeln, Werte je Team bzw. Klasse (Punkte, Tagessiege, Wertung, Punkte je Kind, Prozent sicher), Verlauf je Tag, Sieger, geheime Phase (die Lehrkraft sieht immer den vollen Stand). Dazu `verteilung`: je Team bzw. Klasse und Tag die rohen Punkte und wie viele Kinder Punkte geholt haben, Anteil des letzten Tages, Anteil der drei stärksten Kinder (ohne zu sagen, wer), und `auffaellig` mit Hinweisen (Ansturm am Ende, wenige Kinder, aufgegeben). Die Verteilung rechnet nach der heutigen Regel; maßgeblich ist der offizielle Stand.",
  }, { id: idSchema }, async ({ id }) => {
    const dto = await standingOfId(id, true);
    const hints = dto.auffaellig ?? [];
    return { text: `${dto.titel} (${dto.art}, ${dto.zustand}, ${dto.beginn} bis ${dto.ende}): ${leaderText(dto)}.${hints.length ? ` Auffällig: ${hints.join(" ")}` : ""}`, data: dto };
  });

  tool("duell_klassen_auflisten", "lesen", {
    readOnly: true,
    description: "Klassen der Schule, die du zu „Klasse gegen Klasse“ einladen kannst (ID, Name, Jahrgang, Lehrkraft, eigene Klasse ja/nein). Eigene Klassen sind sofort dabei, andere müssen zustimmen.",
  }, { jahrgang: z.number().int().min(1).max(13).optional() }, async ({ jahrgang }) => {
    const list = (await call<DuelClassOption[]>("GET", "/duels/classes")).filter((c) => jahrgang === undefined || c.grade === jahrgang);
    return { text: `${list.length} Klasse(n).`, data: list.map((c) => ({ id: c.classId, name: c.name, jahrgang: c.grade, lehrkraft: c.teacher, eigene: c.own })) };
  });

  // --- Anlegen ---------------------------------------------------------------------------------------------------

  const commonShape = {
    titel: z.string().max(120).optional(),
    beginn: daySchema.optional().describe("Standard heute"),
    ende: daySchema.optional().describe("Standard Beginn + 6 Tage; höchstens 60 Tage"),
    zaehlart: z.enum(["punkte", "aufgaben"]).optional().describe("punkte (Standard) = Punkte nach Stufe; aufgaben = jede richtige Aufgabe 1"),
    themen: z.array(themaSchema).max(30).optional().describe(`nur Aufgaben dieser Kapitel/Abschnitte zählen, alle aus demselben Buch; z. B. ${themaBeispiel}. Ohne = Standard`),
    hoechstmenge_je_kind_tag: z.number().int().min(1).max(10000).nullable().optional().describe("nur vor dem Start änderbar; null = unbegrenzt; Standard Team-Challenge 2 × Tagesziel je Kind, Klasse gegen Klasse 30 Punkte bzw. 12 Aufgaben"),
    zeitfenster_von: hourSchema.optional().describe("Standard 7"),
    zeitfenster_bis: hourSchema.optional().describe("Standard 20"),
    mehr_schritte_mehr_punkte: z.boolean().optional().describe("nur Zählart Punkte; Standard an"),
  };
  const countFields = (a: { zaehlart?: "punkte" | "aufgaben"; themen?: Thema[]; hoechstmenge_je_kind_tag?: number | null; zeitfenster_von?: number; zeitfenster_bis?: number; mehr_schritte_mehr_punkte?: boolean }) => ({
    ...(a.zaehlart ? { unit: a.zaehlart === "aufgaben" ? "tasks" : "points" } : {}),
    ...(a.themen ? { topics: a.themen.map(topicOf) } : {}),
    ...(a.hoechstmenge_je_kind_tag !== undefined ? { capPerKidDay: a.hoechstmenge_je_kind_tag } : {}),
    ...(a.zeitfenster_von !== undefined ? { fromHour: a.zeitfenster_von } : {}),
    ...(a.zeitfenster_bis !== undefined ? { toHour: a.zeitfenster_bis } : {}),
    ...(a.mehr_schritte_mehr_punkte !== undefined ? { weightSteps: a.mehr_schritte_mehr_punkte } : {}),
  });
  const secretFields = (g: Secret | undefined, team: boolean) => {
    if (g === undefined) return {};
    if (g === null) return { secretFromHour: null };
    if (!team && g.tage === "jeden_abend") throw new HttpError(400, "Bei Klasse gegen Klasse gilt die geheime Phase nur am letzten Abend.");
    return { secretFromHour: g.ab_uhr, ...(g.aufloesung_uhr !== undefined ? { revealHour: g.aufloesung_uhr } : {}), ...(team && g.tage ? { secretDays: g.tage === "letzter_abend" ? "last" : "every" } : {}) };
  };

  tool("challenge_anlegen", "verteilen", {
    description: "Team-Challenge in einer Klasse anlegen (Rechte wie beim Verteilen; Challenges müssen in der Klasse eingeschaltet sein, challenge_einstellungen). Die Klasse wird in 2 bis 6 Teams geteilt (je mindestens 3 Kinder). gegeneinander: jeden Tag gewinnt das Team, das sein Tagesziel (Ziel je Kind × Teamgröße) zuerst erreicht; optional Wertung „Ziel zählt mit“ (Sieg 2, Ziel 1), „Team des Tages“, geheime Phase. alle_zusammen: alle Teams gegen ein Gesamtziel (Tagesziel an x Tagen), jedes Team muss an mindestens 2 Tagen voll dabei sein. Die Challenge beginnt im Zustand „Teams werden gebildet“; starten mit challenge_steuern.",
  }, {
    klasse: idSchema,
    teams: z.number().int().min(2).max(6),
    art: z.enum(["gegeneinander", "alle_zusammen"]).optional().describe("Standard gegeneinander"),
    teambildung: z.enum(["ausgewogen", "zufaellig", "kinder_waehlen"]).optional().describe("Standard aus der Klasseneinstellung"),
    tagesziel_je_kind: z.number().int().min(1).max(1000).optional().describe("Standard 15 Punkte bzw. 6 Aufgaben"),
    ...commonShape,
    geheime_phase: secretSchema.optional().describe("nur gegeneinander; null oder fehlt = aus"),
    ziel_zaehlt_mit: z.boolean().optional(),
    team_des_tages: z.boolean().optional(),
    ausgleich: z.union([z.literal(0), z.literal(25)]).optional().describe("nur alle_zusammen: 0 = Kein Ausgleich, 25 = Ausgleich erlaubt (Standard)"),
    gesamtziel_tage: z.number().int().min(1).max(60).optional().describe("nur alle_zusammen: Tagesziel an so vielen Tagen (Standard gut die Hälfte)"),
  }, async (a) => {
    const settings: Record<string, unknown> = {
      ...countFields(a), ...secretFields(a.geheime_phase, true),
      ...(a.tagesziel_je_kind !== undefined ? { goalPerKid: a.tagesziel_je_kind } : {}),
      ...(a.ziel_zaehlt_mit !== undefined ? { goalCounts: a.ziel_zaehlt_mit } : {}),
      ...(a.team_des_tages !== undefined ? { teamOfDay: a.team_des_tages } : {}),
      ...(a.art === "alle_zusammen" ? { mode: "together" } : {}),
      ...(a.ausgleich !== undefined ? { togetherSlack: a.ausgleich } : {}),
      ...(a.gesamtziel_tage !== undefined ? { togetherDays: a.gesamtziel_tage } : {}),
    };
    if (settings.secretFromHour === null) delete settings.secretFromHour;
    const body = {
      classId: a.klasse, teamCount: a.teams, settings,
      ...(a.titel ? { title: a.titel } : {}), ...(a.beginn ? { startsOn: a.beginn } : {}), ...(a.ende ? { endsOn: a.ende } : {}),
      ...(a.teambildung ? { teamMode: a.teambildung === "ausgewogen" ? "balanced" : a.teambildung === "zufaellig" ? "random" : "self" } : {}),
    };
    const dto = challengeDto(await call<ChallengeStanding>("POST", "/challenges", body), false);
    return { text: `Team-Challenge „${dto.titel}“ für ${dto.klasse.name} angelegt (${dto.teams.length} Teams, ${dto.beginn} bis ${dto.ende}). Sie läuft erst nach challenge_steuern mit aktion starten.`, data: dto };
  });

  tool("duell_anlegen", "verteilen", {
    description: `„Klasse gegen Klasse“ anlegen: eigene Klasse (Rechte wie beim Verteilen) gegen 1 bis 3 weitere Klassen (duell_klassen_auflisten). Eigene Klassen sind sofort dabei, Klassen anderer Lehrkräfte müssen zustimmen; sobald zwei Klassen zugestimmt haben, läuft es (wer später zusagt, steigt noch ein). wer_uebt_mehr: Punkte je Kind (optional nur aktive Kinder als Nenner, Tageswertung, geheime Phase am letzten Abend).${mastery ? " zuerst_sicher: Anteil der Kinder, die die Übungen des Themas sicher können; wer das Ziel zuerst erreicht, gewinnt (Thema muss zum Jahrgang aller Klassen passen)." : ""} alle_zusammen: alle Klassen gegen ein Gesamtziel.`,
  }, {
    klasse: idSchema,
    gegner: z.array(idSchema).min(1).max(3),
    art: z.enum(mastery ? ["wer_uebt_mehr", "zuerst_sicher", "alle_zusammen"] : ["wer_uebt_mehr", "alle_zusammen"]),
    ...commonShape,
    nur_aktive_kinder: z.boolean().optional().describe("nur wer_uebt_mehr: je Tag geteilt nur durch die Kinder, die an dem Tag mindestens eine zählende Aufgabe lösen; die Tageswerte zählen zusammen (Standard aus)"),
    tageswertung: z.boolean().optional().describe("nur wer_uebt_mehr: jeden Tag ein Tagessieger, gewonnen hat die Klasse mit den meisten Tagessiegen (Standard aus)"),
    geheime_phase: secretSchema.optional().describe("nur wer_uebt_mehr, nur am letzten Abend"),
    tagesziel_je_kind: z.number().int().min(1).max(1000).optional().describe("nur alle_zusammen"),
    ausgleich: z.union([z.literal(0), z.literal(25)]).optional().describe("nur alle_zusammen"),
    gesamtziel_tage: z.number().int().min(1).max(60).optional().describe("nur alle_zusammen"),
    ziel_prozent: z.number().int().min(1).max(100).optional().describe("nur zuerst_sicher: Standard 80"),
  }, async (a) => {
    const kind = a.art === "wer_uebt_mehr" ? "practice" : a.art === "zuerst_sicher" ? "mastery" : "together";
    const count = countFields(a);
    const settings = kind === "mastery"
      ? { mastery: { topics: count.topics, ...(a.ziel_prozent !== undefined ? { goalPercent: a.ziel_prozent } : {}) } }
      : kind === "together"
        ? { together: { ...count, ...(a.tagesziel_je_kind !== undefined ? { goalPerKid: a.tagesziel_je_kind } : {}), ...(a.ausgleich !== undefined ? { slack: a.ausgleich } : {}), ...(a.gesamtziel_tage !== undefined ? { days: a.gesamtziel_tage } : {}) } }
        : { practice: { ...count, ...secretFields(a.geheime_phase, false), ...(a.nur_aktive_kinder !== undefined ? { activeOnly: a.nur_aktive_kinder } : {}), ...(a.tageswertung !== undefined ? { dayWins: a.tageswertung } : {}) } };
    const body = { kind, classId: a.klasse, opponentIds: a.gegner, settings, ...(a.titel ? { title: a.titel } : {}), ...(a.beginn ? { startsOn: a.beginn } : {}), ...(a.ende ? { endsOn: a.ende } : {}) };
    const dto = duelDto(await call<DuelStanding>("POST", "/duels", body), false);
    const waiting = dto.klassen.filter((c) => !c.zugestimmt).map((c) => `${c.name} (${c.lehrkraft})`);
    return { text: `„${dto.titel}“ angelegt: ${dto.klassen.map((c) => c.name).join(" gegen ")}, ${dto.beginn} bis ${dto.ende}. ${waiting.length ? `Wartet auf Zustimmung von ${waiting.join(", ")}.` : "Läuft."}`, data: dto };
  });

  // --- Ändern und Steuern ------------------------------------------------------------------------------------------

  tool("challenge_aendern", "verteilen", {
    description: "Team-Challenge oder Duell ändern (ID aus challenges_auflisten). Team-Challenge: Titel, Ende (nicht vor heute), Zeitfenster und Tagesziel je Kind jederzeit; Höchstmenge je Kind, Mehr Schritte, geheime Phase, Ziel zählt mit, Team des Tages, Ausgleich und Gesamtziel nur vor dem Start; Zählart, Thema, Beginn und Teams nie. Duell (nur wer es angelegt hat): solange noch keine zwei Klassen zugestimmt haben fast alles (nicht Angegebenes bleibt), danach nur Ende und Zeitfenster; Klassen hinzufügen bzw. noch nicht zugestimmte entfernen geht immer. Änderungen gelten ab heute, abgeschlossene Tage bleiben.",
  }, {
    id: idSchema,
    titel: z.string().max(120).optional(),
    beginn: daySchema.optional().describe("nur Duell vor der Zustimmung aller"),
    ende: daySchema.optional(),
    zeitfenster_von: hourSchema.optional(),
    zeitfenster_bis: hourSchema.optional(),
    tagesziel_je_kind: z.number().int().min(1).max(1000).optional(),
    hoechstmenge_je_kind_tag: z.number().int().min(1).max(10000).nullable().optional().describe("null = unbegrenzt"),
    mehr_schritte_mehr_punkte: z.boolean().optional(),
    geheime_phase: secretSchema.optional().describe("null = aus"),
    ziel_zaehlt_mit: z.boolean().optional(),
    team_des_tages: z.boolean().optional(),
    ausgleich: z.union([z.literal(0), z.literal(25)]).optional(),
    gesamtziel_tage: z.number().int().min(1).max(60).optional(),
    zaehlart: z.enum(["punkte", "aufgaben"]).optional().describe("nur Duell vor der Zustimmung aller"),
    themen: z.array(themaSchema).max(30).optional().describe("nur Duell vor der Zustimmung aller"),
    nur_aktive_kinder: z.boolean().optional(),
    tageswertung: z.boolean().optional(),
    ziel_prozent: z.number().int().min(1).max(100).optional(),
    klassen_hinzufuegen: z.array(idSchema).max(3).optional().describe("nur Duell"),
    klassen_entfernen: z.array(idSchema).max(3).optional().describe("nur Duell, nur Klassen ohne Zustimmung"),
  }, async (a) => {
    if (kindOfId(a.id) === "challenge") {
      const duelOnly = (["beginn", "zaehlart", "themen", "nur_aktive_kinder", "tageswertung", "ziel_prozent", "klassen_hinzufuegen", "klassen_entfernen"] as const).filter((k) => a[k] !== undefined);
      if (duelOnly.length) throw new HttpError(409, `Bei einer Team-Challenge lässt sich das nicht ändern: ${duelOnly.join(", ")}. Zählart, Thema und Beginn sind fest.`);
      const settings: Record<string, unknown> = {
        ...countFields(a), ...secretFields(a.geheime_phase, true),
        ...(a.tagesziel_je_kind !== undefined ? { goalPerKid: a.tagesziel_je_kind } : {}),
        ...(a.ziel_zaehlt_mit !== undefined ? { goalCounts: a.ziel_zaehlt_mit } : {}),
        ...(a.team_des_tages !== undefined ? { teamOfDay: a.team_des_tages } : {}),
        ...(a.ausgleich !== undefined ? { togetherSlack: a.ausgleich } : {}),
        ...(a.gesamtziel_tage !== undefined ? { togetherDays: a.gesamtziel_tage } : {}),
      };
      const body = { ...(a.titel !== undefined ? { title: a.titel } : {}), ...(a.ende ? { endsOn: a.ende } : {}), ...(Object.keys(settings).length ? { settings } : {}) };
      const dto = challengeDto(await call<ChallengeStanding>("PATCH", `/challenges/${encodeURIComponent(a.id)}`, body), false);
      return { text: `„${dto.titel}“ geändert (${dto.beginn} bis ${dto.ende}).`, data: dto };
    }
    const teamOnly = (["ziel_zaehlt_mit", "team_des_tages"] as const).filter((k) => a[k] !== undefined);
    if (teamOnly.length) throw new HttpError(400, `Das gibt es nur bei Team-Challenges: ${teamOnly.join(", ")}.`);
    const current = await call<DuelStanding>("GET", `/duels/${encodeURIComponent(a.id)}`);
    const kind = current.duel.kind;
    const count = countFields(a);
    let settings: DuelSettings | undefined;
    const settingKeys = Object.keys(count).length || a.geheime_phase !== undefined || a.nur_aktive_kinder !== undefined || a.tageswertung !== undefined || a.tagesziel_je_kind !== undefined || a.ausgleich !== undefined || a.gesamtziel_tage !== undefined || a.ziel_prozent !== undefined;
    if (settingKeys) {
      if (current.duel.state === "invited") {
        // vor der Zustimmung ersetzt die Route die Einstellungen ganz: das Bisherige mitschicken, nur Angegebenes ändern
        const stored = current.duel.settings;
        const keepTopics = (s: { topics?: ScoreTopic[] }) => (s.topics?.length ? { topics: s.topics.map(({ label: _label, ...t }) => t) } : {});
        if (kind === "mastery") {
          const m = stored.mastery!;
          settings = { mastery: { ...keepTopics(m), goalPercent: m.goalPercent, ...(count.topics ? { topics: count.topics } : {}), ...(a.ziel_prozent !== undefined ? { goalPercent: a.ziel_prozent } : {}) } } as unknown as DuelSettings;
        } else {
          const own = (kind === "together" ? stored.together : stored.practice) as Record<string, unknown>;
          const { topicsLabel: _l, topic: _t, topics: _ts, ...rest } = own;
          const base = { ...rest, ...keepTopics(own as { topics?: ScoreTopic[] }), capPerKidDay: own.capPerKidDay ?? null, weightSteps: own.weightSteps ?? false };
          const extra = kind === "together"
            ? { ...(a.tagesziel_je_kind !== undefined ? { goalPerKid: a.tagesziel_je_kind } : {}), ...(a.ausgleich !== undefined ? { slack: a.ausgleich } : {}), ...(a.gesamtziel_tage !== undefined ? { days: a.gesamtziel_tage } : {}) }
            : { ...secretFields(a.geheime_phase, false), ...(a.nur_aktive_kinder !== undefined ? { activeOnly: a.nur_aktive_kinder } : {}), ...(a.tageswertung !== undefined ? { dayWins: a.tageswertung } : {}) };
          settings = { [kind]: { ...base, ...count, ...extra } } as unknown as DuelSettings;
        }
      } else {
        const locked = Object.keys(count).filter((k) => k !== "fromHour" && k !== "toHour");
        if (locked.length || a.geheime_phase !== undefined || a.nur_aktive_kinder !== undefined || a.tageswertung !== undefined || a.tagesziel_je_kind !== undefined || a.ausgleich !== undefined || a.gesamtziel_tage !== undefined || a.ziel_prozent !== undefined) {
          throw new HttpError(409, "Nach der Zustimmung aller Klassen lassen sich nur das Ende und das Zeitfenster ändern (dazu Klassen hinzufügen oder noch nicht zugestimmte entfernen).");
        }
        settings = { [kind === "together" ? "together" : "practice"]: count } as unknown as DuelSettings;
      }
    }
    const body = {
      ...(a.titel !== undefined ? { title: a.titel } : {}), ...(a.beginn ? { startsOn: a.beginn } : {}), ...(a.ende ? { endsOn: a.ende } : {}),
      ...(settings ? { settings } : {}), ...(a.klassen_hinzufuegen ? { addClassIds: a.klassen_hinzufuegen } : {}), ...(a.klassen_entfernen ? { removeClassIds: a.klassen_entfernen } : {}),
    };
    const dto = duelDto(await call<DuelStanding>("PATCH", `/duels/${encodeURIComponent(a.id)}`, body), false);
    return { text: `„${dto.titel}“ geändert (${dto.beginn} bis ${dto.ende}).`, data: dto };
  });

  tool("challenge_steuern", "verteilen", {
    description: "Team-Challenge oder Duell steuern (ID aus challenges_auflisten). starten: Team-Challenge beginnt, Kinder ohne Team kommen ins kleinste Team, ab jetzt zählt es. teams_mischen: Teams neu auslosen (nur vor dem Start). aufdecken: geheime Phase sofort auflösen (bei Duellen das Endergebnis; nur wer es angelegt hat). beenden: vorzeitig beenden, der Zeitraum endet heute. annehmen/ablehnen: Einladung zu einem Duell für deine Klasse (Parameter klasse).",
  }, {
    id: idSchema,
    aktion: z.enum(["starten", "teams_mischen", "aufdecken", "beenden", "annehmen", "ablehnen"]),
    klasse: idSchema.optional().describe("nur annehmen/ablehnen: deine eingeladene Klasse"),
  }, async ({ id, aktion, klasse }) => {
    const path = (kind: "challenges" | "duels", action: string) => `/${kind}/${encodeURIComponent(id)}/${action}`;
    if (kindOfId(id) === "challenge") {
      if (aktion === "annehmen" || aktion === "ablehnen") throw new HttpError(400, "Annehmen und ablehnen gibt es nur bei Einladungen zu „Klasse gegen Klasse“.");
      const action = { starten: "start", teams_mischen: "shuffle", aufdecken: "reveal", beenden: "end" }[aktion];
      const dto = challengeDto(await call<ChallengeStanding>("POST", path("challenges", action)), false);
      return { text: `„${dto.titel}“: ${aktion === "starten" ? "gestartet" : aktion === "teams_mischen" ? "Teams neu gemischt" : aktion === "aufdecken" ? (dto.geheim ? "nichts verdeckt" : "aufgedeckt") : "beendet"} (${dto.zustand}).`, data: dto };
    }
    if (aktion === "starten" || aktion === "teams_mischen") throw new HttpError(400, "„Klasse gegen Klasse“ startet von selbst, sobald zwei Klassen zugestimmt haben; Teams gibt es dort nicht.");
    if ((aktion === "annehmen" || aktion === "ablehnen") && !klasse) throw new HttpError(400, "Für annehmen und ablehnen fehlt die Klasse (klasse).");
    const action = { aufdecken: "reveal", beenden: "end", annehmen: "accept", ablehnen: "decline" }[aktion];
    const dto = duelDto(await call<DuelStanding>("POST", path("duels", action), klasse ? { classId: klasse } : undefined), false);
    return { text: `„${dto.titel}“: ${aktion === "aufdecken" ? "aufgedeckt" : aktion === "beenden" ? "beendet" : aktion === "annehmen" ? "angenommen" : "abgelehnt"} (${dto.zustand}).`, data: dto };
  });

  tool("challenge_loeschen", "verteilen", {
    destructive: true,
    description: "Team-Challenge oder Duell ganz löschen (auch für die Kinder weg, nicht rückgängig zu machen). Team-Challenge: wer sie angelegt hat oder Bearbeitungsrecht an der Klasse; Duell: nur wer es angelegt hat. Zum vorzeitigen Ende lieber challenge_steuern mit beenden.",
  }, { id: idSchema }, async ({ id }) => {
    const kind = kindOfId(id);
    await call("DELETE", `/${kind === "challenge" ? "challenges" : "duels"}/${encodeURIComponent(id)}`);
    return { text: `${kind === "challenge" ? "Team-Challenge" : "Duell"} gelöscht.`, data: { id, geloescht: true } };
  });

  tool("challenge_einstellungen", "verteilen", {
    description: "Team-Challenges für eine Klasse ein- oder ausschalten und die Standard-Teambildung festlegen (Bearbeitungsrecht an der Klasse). Ohne Angaben nur lesen. „Klasse gegen Klasse“ braucht diese Einstellung nicht.",
  }, {
    klasse: idSchema,
    an: z.boolean().optional(),
    teambildung: z.enum(["ausgewogen", "zufaellig", "kinder_waehlen"]).optional(),
  }, async ({ klasse, an, teambildung }) => {
    const ref = classRef(klasse);
    let prefs = await call<ClassChallengePrefs>("GET", `/classes/${encodeURIComponent(klasse)}/challenge-prefs`);
    if (an !== undefined || teambildung !== undefined) {
      const teamMode = teambildung ? (teambildung === "ausgewogen" ? "balanced" : teambildung === "zufaellig" ? "random" : "self") : prefs.teamMode;
      prefs = await call<ClassChallengePrefs>("PUT", `/classes/${encodeURIComponent(klasse)}/challenge-prefs`, { enabled: an ?? prefs.enabled, teamMode });
    }
    return { text: `${ref.name}: Team-Challenges ${prefs.enabled ? "an" : "aus"}, Teambildung ${TEAM_MODE[prefs.teamMode]}.`, data: { klasse: ref, an: prefs.enabled, teambildung: TEAM_MODE[prefs.teamMode] } };
  });
}
