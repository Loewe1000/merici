// Minimales Hash-Routing (#/…), damit „Zurück“ im Browser und die Wisch-Geste auf dem iPad funktionieren.
import { useEffect, useState } from "react";
import type { Level } from "../content";
import { KURSE, alleKursLevel } from "../sim/kurse";

/** Eintrag eines Trainingsplans zum Üben: Abschnitt, Zeile, Anzahl Aufgaben; blockId bei Einträgen mit mehreren
 * (nicht gemischten) Übungen */
export interface EntryRef { s: number; i: number; n: number; blockId: string | null; /** Stufe gewählt → Runde startet sofort */ level?: Level | null }

export type ClassTab = "uebersicht" | "aufgaben" | "lernstand" | "fragen" | "lob" | "einstellungen";
/** Unter-Reiter des Lernstands: Kapitel (Standard) · Schüler:innen · Tabelle (bisherige Matrix) · Kurse (Simulations-Kurse) */
export type LernstandSub = "kapitel" | "kinder" | "raster" | "fehler" | "kurse";
/** Reiter der Seite eines Kindes */
export type StudentTab = "ueberblick" | "hausaufgaben" | "runden";
/** Verwaltung: „start“ = Startseite mit den Bereichen (#/lehrkraft/verwaltung) */
export type AdminTab = "start" | "meldungen" | "vorschlaege" | "feedback" | "fehler" | "pruefung" | "mcp" | "rollen" | "ki" | "kifreitext" | "kiantworten" | "ferien" | "schule";
const CLASS_TABS: readonly string[] = ["uebersicht", "aufgaben", "lernstand", "fragen", "lob", "einstellungen"];
const ADMIN_TABS: readonly string[] = ["meldungen", "vorschlaege", "feedback", "fehler", "pruefung", "mcp", "rollen", "ki", "kifreitext", "kiantworten", "ferien", "schule"];

export type Route =
  | { name: "home" }
  | { name: "chapter"; chapterId: string }
  | { name: "block"; blockId: string }
  /** level = Startstufe (optional; sonst erst die Stufe wählen); count = Anzahl (frei üben: 3 · 6 · 10) */
  | { name: "practice"; blockId: string; level: Level | null; count?: number | null }
  /** count = vom Kind gewählte Anzahl (Teil eines Plans mit „Kind wählt“); level = gewählt → Runde startet sofort */
  | { name: "assignment"; assignmentId: string; count: number | null; level?: Level | null }
  | { name: "tryout" }
  /** Klassenseite mit Reitern Übersicht (Standard, auch die Adresse ohne Reiter) · Aufgaben · Lernstand · Fragen · Lob · Einstellungen – je eigene Adresse */
  | { name: "teacherClass"; classId: string; tab: ClassTab; sub?: LernstandSub; /** Lernstand › Kurse: gewählter Kurs */ world?: string; /** Reiter Fragen/Lob: nur dieses Kind */ studentId?: string }
  /** Lehrkraft: Seite eines Kindes (Lernstand) */
  | { name: "teacherStudent"; classId: string; studentId: string; tab: StudentTab }
  /** Lehrkraft: Gesprächsbogen eines Kindes (Vorschau aus Typst, Optionen, PDF) */
  | { name: "teacherTalkSheet"; classId: string; studentId: string }
  /** Lehrkraft: Druckansicht des Lernstands der Klasse (Browser-PDF) */
  /** Schüler:in und Lehrkraft: „Meine Rückmeldungen“ (Stand und Antworten auf eigene Meldungen) */
  | { name: "myFeedback" }
  /** Schüler:in: „Mein Fortschritt“ */
  | { name: "myProgress" }
  /** Lehrkraft: Stand einer Klasse in einem Trainingsplan bzw. einer Aufgabenserie (Kinder × Zeilen/Aufgaben) */
  | { name: "teacherPlanOverview"; classId: string; sheetId: string }
  | { name: "teacherSeriesOverview"; classId: string; worksheetId: string }
  | { name: "teacherHomework"; classId: string; assignmentId: string }
  /** öffentliche Übungsseite (ohne Anmeldung); mit blockId/level: laufende Runde */
  | { name: "sheet"; slug: string; blockId: string | null; level: Level | null; entry?: EntryRef | null }
  /** Lehrkraft: Trainingspläne (Reiter der Seite „Aufgaben“); sheetId "neu" = neuer Plan */
  | { name: "teacherSheets" }
  | { name: "teacherSheet"; sheetId: string }
  /** öffentliches Übungsblatt (ohne Anmeldung, ohne Speichern) */
  | { name: "worksheetPublic"; slug: string }
  | { name: "teacherClasses" }
  /** Lehrkraft: Fragen der Kinder (Aufgaben-Meldungen); classId = nur diese Klasse */
  | { name: "teacherQuestions"; classId: string | null }
  /** Lehrkraft: Seite „Touren“ (geführte Anleitungen) */
  | { name: "teacherTours" }
  /** Übungsseite, die der Klasse freigegeben ist (angemeldet, Ergebnisse werden gespeichert); mit blockId/level: Runde */
  | { name: "classSheet"; sheetId: string; blockId: string | null; level: Level | null; entry?: EntryRef | null }
  /** Lehrkraft: Aufgaben verteilen (Kapitel → Abschnitt → Übung); classId = vorgewählte Klasse */
  /** Lehrkraft: Challenges (Teams in der Klasse): Liste bzw. Detailseite (Beamer) */
  | { name: "teacherChallenges" }
  | { name: "teacherChallenge"; challengeId: string }
  /** Lehrkraft: Klasse gegen Klasse (Detailseite, Beamer) */
  | { name: "teacherDuel"; duelId: string }
  | { name: "teacherAssign"; classId: string | null }
  /** Lehrkraft: Kurse freigeben (Reiter der Seite „Aufgaben“); classId = vorgewählte Klasse */
  | { name: "teacherCourses"; classId: string | null }
  /** Lehrkraft: Aufgabenserien (Reiter der Seite „Aufgaben“) */
  | { name: "teacherWorksheets" }
  /** worksheetId "neu" = neue Aufgabenserie */
  | { name: "teacherWorksheet"; worksheetId: string }
  /** Schüler:in: Hausaufgabe aus mehreren Teilen (Kapitel, Auswahl, Trainingsplan) */
  | { name: "group"; groupId: string }
  /** Schüler:in: freigegebene Aufgabenserie üben; fromSheetId = zurück zum Trainingsplan */
  | { name: "series"; worksheetId: string; fromSheetId: string | null }
  /** Verwaltung (Avatar-Menü): Startseite mit den Bereichen Rückmeldungen, Aufgabenqualität und Zugänge (TeacherReports.tsx) */
  /** review: Prüfansicht einer Übung × Stufe (Reiter „Prüfung“; Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“) */
  | { name: "teacherAdmin"; tab: AdminTab; review?: { blockId: string; level: Level } }
  | { name: "dev"; page?: "eingabe" | "galerie" | "sim" | "bausatz"; sim?: string; /** nur die Bühne, für Vorschaubilder der Kurse (#/dev/sim/<id>/bild/<level>) */ bild?: boolean; level?: string }
  /** Simulations-Kurse: ohne kurs die Liste, mit kurs die Übersicht, mit level das Level (src/sim/kursui) */
  | { name: "kurs"; kurs?: string; level?: string }
  /** Lehrkraft: Aufgaben-Werkstatt (Übersicht; mit blockId der Editor einer Übung) */
  | { name: "teacherWorkshop"; blockId: string | null }
  | { name: "teacherTextFixes"; blockId: string | null }
  | { name: "notFound" };

const isLevel = (value: string | undefined) => value === "1" || value === "2" || value === "3";
const isCount = (value: string | undefined) => !!value && /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 30;

/** „e/<s>-<i>/<n>[/<blockId>][/l<Stufe>]“ hinter einer Plan-Adresse */
function parseEntry(rest: string[]): EntryRef | null {
  const [marker, position, count, ...tail] = rest;
  if (marker !== "e" || !position || !isCount(count)) return null;
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(position);
  if (!match) return null;
  const levelPart = tail.length && /^l[123]$/.test(tail[tail.length - 1]) ? tail.pop()! : null;
  if (tail.length > 1) return null;
  return { s: Number(match[1]), i: Number(match[2]), n: Number(count), blockId: tail[0] ?? null, level: levelPart ? (Number(levelPart.slice(1)) as Level) : null };
}
/** öffentlicher Trainingsplan: „tp“ (neu) oder „uebungsseite“ (alt) */
const isPublicPlan = (part: string | undefined) => part === "tp" || part === "uebungsseite";
const entryPath = (entry: EntryRef) => `e/${entry.s}-${entry.i}/${entry.n}${entry.blockId ? "/" + encodeURIComponent(entry.blockId) : ""}${entry.level ? "/l" + entry.level : ""}`;

export function parseHash(hash: string): Route {
  // Abfrage hinter dem Pfad (#/dev/sim/x/bild?perf=1) gehört nicht zur Route
  const path = hash.replace(/^#/, "").replace(/\?.*$/, "").replace(/^\/+/, "").replace(/\/+$/, "");
  const parts = path ? path.split("/").map(decodeURIComponent) : [];
  if (parts.length === 0) return { name: "home" };
  const [first, second, third] = parts;
  if (first === "kapitel" && second && parts.length === 2) return { name: "chapter", chapterId: second };
  if (first === "block" && second && parts.length === 2) return { name: "block", blockId: second };
  if (first === "ueben" && second && parts.length === 2) return { name: "practice", blockId: second, level: null };
  if (first === "ueben" && second && isLevel(third) && parts.length === 3) return { name: "practice", blockId: second, level: Number(third) as Level };
  if (first === "ueben" && second && isLevel(third) && isCount(parts[3]) && parts.length === 4) return { name: "practice", blockId: second, level: Number(third) as Level, count: Number(parts[3]) };
  if (first === "zuweisung" && second && parts.length === 2) return { name: "assignment", assignmentId: second, count: null };
  if (first === "zuweisung" && second && isCount(third) && parts.length === 3) return { name: "assignment", assignmentId: second, count: Number(third) };
  if (first === "zuweisung" && second && isCount(third) && isLevel(parts[3]) && parts.length === 4) return { name: "assignment", assignmentId: second, count: Number(third), level: Number(parts[3]) as Level };
  // öffentlicher Trainingsplan: kurz „tp“; „uebungsseite“ bleibt als Alias (alte Links, gedruckte QR-Codes)
  if (isPublicPlan(first) && second && parts[2] === "e") { const entry = parseEntry(parts.slice(2)); if (entry) return { name: "sheet", slug: second, blockId: null, level: null, entry }; }
  if (first === "klasse-seite" && second && parts[2] === "e") { const entry = parseEntry(parts.slice(2)); if (entry) return { name: "classSheet", sheetId: second, blockId: null, level: null, entry }; }
  if (first === "ausprobieren" && parts.length === 1) return { name: "tryout" };
  if (first === "lehrkraft" && second === "klasse" && third && parts.length === 3) return { name: "teacherClass", classId: third, tab: "uebersicht" };
  if (first === "lehrkraft" && second === "klasse" && third && CLASS_TABS.includes(parts[3] ?? "") && parts.length === 4) return { name: "teacherClass", classId: third, tab: parts[3] as ClassTab };
  if (first === "lehrkraft" && second === "klasse" && third && (parts[3] === "fragen" || parts[3] === "lob") && parts[4] === "kind" && parts[5] && parts.length === 6) return { name: "teacherClass", classId: third, tab: parts[3] as ClassTab, studentId: parts[5] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "kurse" && (parts.length === 5 || parts.length === 6)) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kurse", ...(parts[5] ? { world: parts[5] } : {}) };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "druck" && parts.length === 5) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kapitel" };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && (parts[4] === "kinder" || parts[4] === "raster" || parts[4] === "fehler" || parts[4] === "tabelle" || parts[4] === "kapitel") && parts.length === 5) return { name: "teacherClass", classId: third, tab: "lernstand", sub: (parts[4] === "tabelle" ? "raster" : parts[4]) as LernstandSub };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && parts.length === 5) return { name: "teacherStudent", classId: third, studentId: parts[4], tab: "ueberblick" };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && (parts[5] === "hausaufgaben" || parts[5] === "runden") && parts.length === 6) return { name: "teacherStudent", classId: third, studentId: parts[4], tab: parts[5] as StudentTab };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && parts[5] === "gespraech" && parts.length === 6) return { name: "teacherTalkSheet", classId: third, studentId: parts[4] };
  if (first === "rueckmeldungen" && parts.length === 1) return { name: "myFeedback" };
  if (first === "fortschritt" && parts.length === 1) return { name: "myProgress" };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "plan" && parts[4] && parts.length === 5) return { name: "teacherPlanOverview", classId: third, sheetId: parts[4] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "serie" && parts[4] && parts.length === 5) return { name: "teacherSeriesOverview", classId: third, worksheetId: parts[4] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "aufgabe" && parts[4] && parts.length === 5) return { name: "teacherHomework", classId: third, assignmentId: parts[4] };
  if (first === "kurs" && parts.length === 1) return { name: "kurs" };
  if (first === "kurs" && second && parts.length === 2) return { name: "kurs", kurs: second };
  if (first === "kurs" && second && third && parts.length === 3) return { name: "kurs", kurs: second, level: third };
  if (first === "dev" && parts.length === 1) return { name: "dev" };
  if (first === "dev" && second === "eingabe" && parts.length === 2) return { name: "dev", page: "eingabe" };
  if (first === "dev" && second === "bausatz" && parts.length === 2) return { name: "dev", page: "bausatz" };
  if (first === "dev" && second === "galerie" && parts.length === 2) return { name: "dev", page: "galerie" };
  if (first === "dev" && second === "sim" && parts.length === 3) return { name: "dev", page: "sim", sim: third };
  if (first === "dev" && second === "sim" && (parts.length === 4 || parts.length === 5) && parts[3] === "bild") return { name: "dev", page: "sim", sim: third, bild: true, level: parts[4] };
  if (isPublicPlan(first) && second && parts.length === 2) return { name: "sheet", slug: second, blockId: null, level: null };
  if (isPublicPlan(first) && second && third && parts.length === 4 && isLevel(parts[3])) return { name: "sheet", slug: second, blockId: third, level: Number(parts[3]) as Level };
  if (first === "lehrkraft" && second === "uebungsseiten" && parts.length === 2) return { name: "teacherSheets" };
  if (first === "blatt" && second && parts.length === 2) return { name: "worksheetPublic", slug: second };
  if (first === "klasse-seite" && second && parts.length === 2) return { name: "classSheet", sheetId: second, blockId: null, level: null };
  if (first === "klasse-seite" && second && third && parts.length === 4 && isLevel(parts[3])) return { name: "classSheet", sheetId: second, blockId: third, level: Number(parts[3]) as Level };
  if (first === "lehrkraft" && second === "klassen" && parts.length === 2) return { name: "teacherClasses" };
  if (first === "lehrkraft" && second === "fragen" && parts.length === 2) return { name: "teacherQuestions", classId: null };
  if (first === "lehrkraft" && second === "fragen" && third && parts.length === 3) return { name: "teacherQuestions", classId: third };
  if (first === "lehrkraft" && second === "touren" && parts.length === 2) return { name: "teacherTours" };
  if (first === "lehrkraft" && second === "texte" && parts.length === 2) return { name: "teacherTextFixes", blockId: null };
  if (first === "lehrkraft" && second === "texte" && third && parts.length === 3) return { name: "teacherTextFixes", blockId: third };
  if (first === "lehrkraft" && second === "werkstatt" && parts.length === 2) return { name: "teacherWorkshop", blockId: null };
  if (first === "lehrkraft" && second === "werkstatt" && third && parts.length === 3) return { name: "teacherWorkshop", blockId: third };
  if (first === "lehrkraft" && second === "verwaltung" && ADMIN_TABS.includes(third ?? "") && parts.length === 3) return { name: "teacherAdmin", tab: third as AdminTab };
  if (first === "lehrkraft" && second === "verwaltung" && third === "pruefung" && parts[3] && isLevel(parts[4]) && parts.length === 5) return { name: "teacherAdmin", tab: "pruefung", review: { blockId: parts[3], level: Number(parts[4]) as Level } };
  if (first === "lehrkraft" && second === "verwaltung" && parts.length === 2) return { name: "teacherAdmin", tab: "start" };
  // alte Adressen (Lesezeichen): Rückmeldungen und MCP stehen jetzt unter „Verwaltung“
  if (first === "lehrkraft" && second === "rueckmeldungen" && parts.length === 2) return { name: "teacherAdmin", tab: "meldungen" };
  if (first === "lehrkraft" && second === "mcp" && parts.length === 2) return { name: "teacherAdmin", tab: "mcp" };
  if (first === "lehrkraft" && second === "challenges" && parts.length === 2) return { name: "teacherChallenges" };
  if (first === "lehrkraft" && second === "challenges" && third === "klassen" && parts[3] && parts.length === 4) return { name: "teacherDuel", duelId: parts[3] };
  if (first === "lehrkraft" && second === "challenges" && third && parts.length === 3) return { name: "teacherChallenge", challengeId: third };
  if (first === "lehrkraft" && second === "aufgaben" && parts.length === 2) return { name: "teacherAssign", classId: null };
  if (first === "lehrkraft" && second === "aufgaben" && third && parts.length === 3) return { name: "teacherAssign", classId: third };
  if (first === "lehrkraft" && second === "kurse" && parts.length === 2) return { name: "teacherCourses", classId: null };
  if (first === "lehrkraft" && second === "kurse" && third && parts.length === 3) return { name: "teacherCourses", classId: third };
  if (first === "lehrkraft" && second === "blaetter" && parts.length === 2) return { name: "teacherWorksheets" };
  if (first === "lehrkraft" && second === "blaetter" && third && parts.length === 3) return { name: "teacherWorksheet", worksheetId: third };
  if (first === "lehrkraft" && second === "uebungsseiten" && third && parts.length === 3) return { name: "teacherSheet", sheetId: third };
  if (first === "hausaufgabe" && second && parts.length === 2) return { name: "group", groupId: second };
  if (first === "serie" && second && parts.length === 2) return { name: "series", worksheetId: second, fromSheetId: null };
  if (first === "serie" && second && third && parts.length === 3) return { name: "series", worksheetId: second, fromSheetId: third };
  return { name: "notFound" };
}

const enc = encodeURIComponent;

export const href = {
  home: () => "#/",
  chapter: (id: string) => `#/kapitel/${enc(id)}`,
  block: (id: string) => `#/block/${enc(id)}`,
  practice: (blockId: string, level?: Level, count?: number) => (level ? `#/ueben/${enc(blockId)}/${level}${count ? "/" + count : ""}` : `#/ueben/${enc(blockId)}`),
  /** mit count und level: Runde startet sofort (ein Tipp von der Startseite) */
  assignment: (id: string, count?: number | null, level?: Level | null) => (count ? `#/zuweisung/${enc(id)}/${count}${level ? "/" + level : ""}` : `#/zuweisung/${enc(id)}`),
  sheetEntry: (slug: string, entry: EntryRef) => `#/tp/${enc(slug)}/${entryPath(entry)}`,
  classSheetEntry: (sheetId: string, entry: EntryRef) => `#/klasse-seite/${enc(sheetId)}/${entryPath(entry)}`,
  tryout: () => "#/ausprobieren",
  kurs: (kurs?: string, level?: string) => (kurs ? (level ? `#/kurs/${enc(kurs)}/${enc(level)}` : `#/kurs/${enc(kurs)}`) : "#/kurs"),
  /** Kurs-Paket (Weiche): Kurs-Übersicht bzw. ein Level (Adresse braucht den Kurs, er steht im Register) */
  kurseWelt: (kurs: string) => `#/kurs/${enc(kurs)}`,
  kursLevel: (levelId: string) => {
    const kurs = KURSE.find((item) => alleKursLevel(item).some((level) => level.id === levelId));
    return kurs ? `#/kurs/${enc(kurs.id)}/${enc(levelId)}` : "#/kurs";
  },
  teacherTours: () => "#/lehrkraft/touren",
  teacherTextFixes: (blockId?: string | null) => (blockId ? `#/lehrkraft/texte/${enc(blockId)}` : "#/lehrkraft/texte"),
  teacherWorkshop: (blockId?: string | null) => (blockId ? `#/lehrkraft/werkstatt/${enc(blockId)}` : "#/lehrkraft/werkstatt"),
  /** studentId nur bei den Reitern Fragen und Lob: Liste auf dieses Kind einschränken */
  teacherClass: (id: string, tab: ClassTab = "uebersicht", studentId?: string) => `#/lehrkraft/klasse/${enc(id)}/${tab}${studentId && (tab === "fragen" || tab === "lob") ? "/kind/" + enc(studentId) : ""}`,
  lernstand: (id: string, sub: LernstandSub = "kapitel", world?: string) => `#/lehrkraft/klasse/${enc(id)}/lernstand${sub === "kapitel" ? "" : "/" + sub}${sub === "kurse" && world ? "/" + enc(world) : ""}`,
  teacherStudent: (classId: string, studentId: string, tab: StudentTab = "ueberblick") =>
    `#/lehrkraft/klasse/${enc(classId)}/kind/${enc(studentId)}${tab === "ueberblick" ? "" : "/" + tab}`,
  myProgress: () => "#/fortschritt",
  myFeedback: () => "#/rueckmeldungen",
  talkSheet: (classId: string, studentId: string) => `#/lehrkraft/klasse/${enc(classId)}/kind/${enc(studentId)}/gespraech`,
  teacherPlanOverview: (classId: string, sheetId: string) => `#/lehrkraft/klasse/${enc(classId)}/plan/${enc(sheetId)}`,
  teacherSeriesOverview: (classId: string, worksheetId: string) => `#/lehrkraft/klasse/${enc(classId)}/serie/${enc(worksheetId)}`,
  teacherHomework: (classId: string, assignmentId: string) => `#/lehrkraft/klasse/${enc(classId)}/aufgabe/${enc(assignmentId)}`,
  sheet: (slug: string) => `#/tp/${enc(slug)}`,
  sheetPractice: (slug: string, blockId: string, level: Level) => `#/tp/${enc(slug)}/${enc(blockId)}/${level}`,
  teacherSheets: () => "#/lehrkraft/uebungsseiten",
  classSheet: (sheetId: string) => `#/klasse-seite/${enc(sheetId)}`,
  classSheetPractice: (sheetId: string, blockId: string, level: Level) => `#/klasse-seite/${enc(sheetId)}/${enc(blockId)}/${level}`,
  worksheetPublic: (slug: string) => `#/blatt/${enc(slug)}`,
  teacherClasses: () => "#/lehrkraft/klassen",
  teacherQuestions: (classId?: string) => (classId ? `#/lehrkraft/fragen/${enc(classId)}` : "#/lehrkraft/fragen"),
  teacherAdmin: (tab: AdminTab = "start") => (tab === "start" ? "#/lehrkraft/verwaltung" : `#/lehrkraft/verwaltung/${tab}`),
  /** Prüfansicht einer Übung × Stufe (nur Admins) */
  teacherReview: (blockId: string, level: Level) => `#/lehrkraft/verwaltung/pruefung/${enc(blockId)}/${level}`,
  teacherChallenges: () => "#/lehrkraft/challenges",
  teacherDuel: (id: string) => `#/lehrkraft/challenges/klassen/${enc(id)}`,
  teacherChallenge: (id: string) => `#/lehrkraft/challenges/${enc(id)}`,
  teacherAssign: (classId?: string | null) => (classId ? `#/lehrkraft/aufgaben/${enc(classId)}` : "#/lehrkraft/aufgaben"),
  teacherCourses: (classId?: string | null) => (classId ? `#/lehrkraft/kurse/${enc(classId)}` : "#/lehrkraft/kurse"),
  teacherWorksheets: () => "#/lehrkraft/blaetter",
  teacherWorksheet: (id: string) => `#/lehrkraft/blaetter/${enc(id)}`,
  teacherSheet: (id: string) => `#/lehrkraft/uebungsseiten/${enc(id)}`,
  group: (id: string) => `#/hausaufgabe/${enc(id)}`,
  series: (worksheetId: string, fromSheetId?: string | null) => (fromSheetId ? `#/serie/${enc(worksheetId)}/${enc(fromSheetId)}` : `#/serie/${enc(worksheetId)}`),
};

/** Wächter für Seitenwechsel per navigate() (z. B. Editor mit ungespeicherten Änderungen): true = blockiert, der Wächter fragt selbst nach */
let navigateGuard: ((target: string) => boolean) | null = null;
export function setNavigateGuard(guard: ((target: string) => boolean) | null) {
  navigateGuard = guard;
}

export function navigate(target: string, options: { replace?: boolean } = {}) {
  if (navigateGuard?.(target)) return;
  if (options.replace) {
    // ersetzen und dabei history.state behalten (Position im Verlauf, siehe returnTo.ts)
    const url = new URL(window.location.href);
    url.hash = target;
    if (url.href === window.location.href) return;
    const oldURL = window.location.href;
    window.history.replaceState(window.history.state, "", url.href);
    window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }));
  } else {
    window.location.hash = target;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
