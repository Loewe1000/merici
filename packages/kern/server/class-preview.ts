// Kindersicht einer Klasse („So sieht es ein Kind“): GET /api/classes/:id/preview/home liefert die Startseite eines
// NEUTRALEN Beispielkindes der Klasse im Zustand „noch nichts gemacht“. Plan: docs/PLAN-KINDERSICHT.md.
//
// Grundsätze:
// - Kein echtes Kind: keine Fortschritte, Runden, Versuche oder Empfängerlisten; alles „offen“.
// - Nichts schreiben: reines GET, keine Aufräumfunktionen (settleAttempts, settleChallengesForReading, settleDuelsForReading),
//   keine Kindersitzung. Die Lesefunktionen der Fachteile kommen als Abhängigkeit herein (wie exams bei homeCardRoutes).
// - Zugriff: requireClassAccess(db, classId, user, "view") – Admins wie überall.
// - Gemeinsame Umrechnung: Hausaufgaben (homework.ts), Gruppen (groups.ts classGroups), Pläne (sheets.ts classSheets),
//   Freigaben (releases.ts releaseSheetsForClass) und Serien (App: worksheets.ts classSeriesFor).
import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { get } from "@app/server/db.ts";
import { effectiveGrade, effectiveLevel, requireClassAccess } from "@app/server/access.ts";
import type { ClassSeries, PracticeSheet, ProgressSummary, WeekGoal } from "@app/src/shared/api-types.ts";
import { HttpError } from "./errors.ts";
import { classGroups } from "./groups.ts";
import { classChallengeViews } from "./challenge/challenges.ts";
import { classDuelViews } from "./challenge/duels.ts";
import { classSheets } from "./sheets.ts";
import { freiBuecher, type FreiKatalog } from "./class-free-practice.ts";
import { freiRegelDerKlasse, parseFreiEinstellung, type FreiRegel } from "../src/shared/frei-ueben.ts";
import { HOME_CARDS_SLOW_MS, type HomeCards } from "../src/shared/home-cards.ts";
import type { ClassPreviewHome, PreviewAssignment, PreviewGroup, PreviewNiveau } from "../src/shared/class-preview.ts";

export interface ClassPreviewDeps {
  db: Db;
  catalog: BlockCatalog;
  builtinSheets?: readonly PracticeSheet[];
  /** alle Hausaufgaben der Klasse ohne Stand eines Kindes (App: eigenes SELECT, gemeinsame Umrechnung aus homework.ts) */
  assignments: (classId: string) => PreviewAssignment[];
  /** freigegebene Aufgabenserien der Klasse (App: worksheets.ts classSeriesFor) */
  series?: (classId: string) => ClassSeries[];
  /** eine Aufgabenserie, wie ein Kind der Klasse sie bekommt; null, wenn die Klasse sie nicht hat (App: worksheets.ts classPreviewWorksheet) */
  worksheet?: (classId: string, worksheetId: string) => unknown | null;
  /** Tests der Klasse als Karten (nur Merici; ohne: keine Testkarte) */
  exams?: (classId: string) => unknown[];
  /** „Mein Fortschritt“ eines neutralen Beispielkindes der Klasse (App: lernstand.ts classProgressPreview) */
  progress?: (classId: string, zeitraum: "jahr" | "4w", niveau?: "gA" | "eA") => unknown;
  /** Regel „Frei üben“ der Klasse (Apps mit Freigabe-Einstellung); ohne: null = alles frei */
  freePractice?: (classId: string) => FreiRegel | null;
  /** was die Vorschau noch nicht zeigt (App-eigene Teile, z. B. Kurse) */
  notShown?: readonly string[];
  /** Demo-Modus: erfundene Demo-Runden im Fortschritt (nur Vorschau) */
  demo?: boolean;
}

/** Klassenzeile; `level`/`free_practice` fehlen in Apps ohne Kursniveau bzw. ohne Freigabe-Einstellung */
interface ClassPreviewRow {
  id: string;
  name: string;
  grade: number | null;
  grade_override: number | null;
  level?: PreviewNiveau | null;
  level_override?: PreviewNiveau | null;
  free_practice?: string | null;
}

const teacherOnly = (user: UserRow | null | undefined): UserRow => {
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das ist für Lehrkräfte.");
  return user;
};


/** Erfundene Wochenzeile für die Vorschau im Demo-Modus: ein paar geübte Tage, damit die Startseite nicht leer wirkt */
function demoSummary(): ProgressSummary {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  const today = (now.getDay() + 6) % 7;
  const practiced = new Set([0, 2, 4].filter((index) => index <= today));
  if (practiced.size === 0) practiced.add(today);
  const week: WeekGoal["week"] = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((_day, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { day: iso(date), practiced: practiced.has(index), school: index < 5, today: index === today, future: index > today };
  });
  const done = week.filter((day) => day.practiced && !day.future).length;
  return {
    week: { rounds: 6, mastered: 2 },
    weekGoal: {
      goal: 2, chosen: false, target: 2, done, reached: done >= 2, holiday: false,
      week, streak: 3, total: 14,
    },
    last: [],
  };
}

/** Die Vorschau zeigt genau eine Klasse. */

export function classPreviewRoutes({ db, catalog, builtinSheets = [], assignments, series, worksheet, exams, progress, freePractice, notShown = [], demo = false }: ClassPreviewDeps) {
  const app = new Hono<AppEnv>();

  app.get("/classes/:id/preview/home", (c) => {
    const user = teacherOnly(c.get("user"));
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    const row = get<ClassPreviewRow>(db, "SELECT * FROM classes WHERE id = ?", classId);
    if (!row) throw new HttpError(404, "Diese Klasse gibt es nicht.");
    const grade = effectiveGrade(row);
    const niveau: PreviewNiveau | null = effectiveLevel(row as never);
    const freiUeben: FreiRegel | null = freePractice ? freePractice(classId) : freiRegelDerKlasse(parseFreiEinstellung(row.free_practice ?? null), grade, freiBuecher(catalog as unknown as FreiKatalog));
    const cards: HomeCards = {
      // Stufe 2: Teamstände und Klassenstände, nur lesend (kein settle, keine persönlichen Zählstände)
      challenges: classChallengeViews(db, catalog, classId),
      duels: classDuelViews(db, catalog, classId),
      exams: exams ? (exams(classId) as unknown[]) : [],
      refreshMs: HOME_CARDS_SLOW_MS,
    };
    const body: ClassPreviewHome = {
      classId,
      className: row.name,
      grades: grade === null ? [] : [grade],
      niveau,
      freiUeben,
      knobelFrei: parseFreiEinstellung(row.free_practice ?? null)?.knobeln ?? [],
      assignments: assignments(classId),
      groups: classGroups(db, classId, catalog) as PreviewGroup[],
      sheets: classSheets(db, catalog, builtinSheets, classId),
      series: series ? series(classId) : [],
      cards,
      // die Vorschau ist ein Beispiel: erfundene Wochenzeile, damit das Beispielkind nicht leer wirkt
      summary: demoSummary(),
      notShown: [...notShown],
      ...(demo ? { demo: true as const } : {}),
    };
    return c.json(body);
  });

  // Kindersicht: eine Aufgabenserie öffnen (Spielen ohne Speichern im Client); nur Serien, die die Klasse hat
  app.get("/classes/:id/preview/series/:worksheetId", (c) => {
    const user = teacherOnly(c.get("user"));
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    const found = worksheet ? worksheet(classId, c.req.param("worksheetId")!) : null;
    if (!found) throw new HttpError(404, "Diese Aufgabenserie hat die Klasse nicht.");
    return c.json(found);
  });

  // Kindersicht „Mein Fortschritt“: neutrales Beispielkind der Klasse, nur lesen
  app.get("/classes/:id/preview/progress", (c) => {
    const user = teacherOnly(c.get("user"));
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    if (!progress) throw new HttpError(404, "Diese Ansicht gibt es hier nicht.");
    const zeitraum = c.req.query("zeitraum") === "4w" ? "4w" as const : "jahr" as const;
    const niveau = c.req.query("niveau") === "gA" ? "gA" as const : c.req.query("niveau") === "eA" ? "eA" as const : undefined;
    return c.json(progress(classId, zeitraum, niveau));
  });

  return app;
}
