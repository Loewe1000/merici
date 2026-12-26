// Minimales Hash-Routing (#/…), damit „Zurück“ im Browser und die Wisch-Geste auf dem iPad funktionieren.
import { teilAusPfad, uebersichtHref } from "@schule/kern/src/ui/uebersicht/adressen";
import { useEffect, useState } from "react";
import type { Level } from "../content";
import { KURS_STATT_UEBUNG } from "../content/alte-spiele";
import { kursVonLevel } from "../kurse/kurse";

/** Eintrag eines Trainingsplans zum Üben: Abschnitt, Zeile, Anzahl Aufgaben; blockId bei Einträgen mit mehreren
 * (nicht gemischten) Übungen */
export interface EntryRef { s: number; i: number; n: number; blockId: string | null; /** Stufe gewählt → Runde startet sofort */ level?: Level | null }

export type ClassTab = "uebersicht" | "aufgaben" | "lernstand" | "fragen" | "lob" | "einstellungen";
/** Unter-Reiter des Lernstands: Kapitel (Standard, mit der Kapitelseite …/lernstand/kapitel/:cid) · Schüler:innen · Häufige Fehler · Kurse */
export type LernstandSub = "kapitel" | "kinder" | "fehler" | "kurse";
/** Filter der Kapitelseite (Adresse „…/lernstand/kapitel/:cid?zeigen=schwierig“): alle · nur Schüler:innen mit „noch schwierig“ · nur Übungen mit offener Hausaufgabe */
export type ChapterFilter = "alle" | "schwierig" | "ha";
const CHAPTER_FILTERS: readonly string[] = ["schwierig", "ha"];
/** Herkunft der Seite einer Schüler:in („?von=kapitel:<cid>“, „?von=aufgabe:<id>“, „?von=fehler:<übungen>:<offen>“,
 * „?von=liste:<übung>“, „?von=uebung:<cid>:<übung>“): Zurück führt dorthin, mit Filter und offenem Eintrag (Häufige Fehler) bzw. offenem Fenster
 * „Häufiger Fehler“ (Kapitelliste) */
export type StudentFrom = { kind: "kapitel"; chapter: string } | { kind: "uebung"; chapter: string; block: string } | { kind: "aufgabe"; id: string } | { kind: "plan"; id: string } | { kind: "serie"; id: string } | { kind: "fehler"; blocks?: string[]; open?: string } | { kind: "liste"; problem?: string } | { kind: "kinder"; /** Kapitelwahl der Schülerliste: „alle“ oder ein Kapitelschlüssel */ chapter: string }
  /** Startseite bzw. Klassen-Überblick („Diese Woche“, „Zuletzt aktiv“) */ | { kind: "start" } | { kind: "ueberblick" };
/** Verlauf einer Übung als Fenster mit eigener Adresse („?schueler=<sid>&uebung=<blockId>“; Browser-Zurück schließt es) */
export interface HistoryRef { studentId: string; blockId: string }
/** Filter der Schülerliste im Lernstand (Adresse „…/lernstand/kinder?zeigen=lange“): Lange nicht geübt bzw. Lob fällig */
export type KidListFilter = "alle" | "lange" | "loben";
const KID_LIST_FILTERS: readonly string[] = ["lange", "loben"];
/** Reiter der Seite eines Kindes */
export type StudentTab = "kapitel" | "fuersgespraech" | "hausaufgaben" | "runden";
/** Verwaltung: „start“ = Startseite mit den Bereichen (#/lehrkraft/verwaltung) */
export type AdminTab = "start" | "anmeldung" | "benutzer" | "meldungen" | "vorschlaege" | "feedback" | "fehler" | "pruefung" | "mcp" | "rollen" | "ki" | "ferien" | "schule" | "notfall" | "einladungen" | "benachrichtigungen" | "version" | "konto";
const CLASS_TABS: readonly string[] = ["uebersicht", "aufgaben", "lernstand", "fragen", "lob", "einstellungen"];
const ADMIN_TABS: readonly string[] = ["anmeldung", "benutzer", "meldungen", "vorschlaege", "feedback", "fehler", "pruefung", "mcp", "rollen", "ki", "ferien", "schule", "notfall", "einladungen", "benachrichtigungen", "version", "konto"];

/** Offenes Fenster in „Stärken und Fehler“ */
export type MyRoundsDialog = { run: string } | { blockId: string; code: string };

export type Route =
  | { name: "home" }
  /** Kind: Unterseiten der Startseite (Hausaufgaben, Zum Üben, Frei üben) */
  | { name: "studentHomework" }
  | { name: "studentToPractice" }
  | { name: "studentFreePractice" }
  /** Kind: Probearbeit (Plan: docs/PROBEARBEIT-PLAN.md): Liste, Zusammenstellen (plan = Plan vorbelegt), Bearbeiten, Auswertung, „Falsche Aufgaben üben“ (section = nur dieses Unterkapitel) */
  | { name: "probe" }
  | { name: "probeNew"; plan?: string }
  | { name: "probeRun"; testId: string }
  | { name: "probeResult"; testId: string }
  | { name: "probePractice"; testId: string; section?: string }
  | { name: "chapter"; chapterId: string }
  /** back: Rückweg in eine Klasse („?zurueck=…“, z. B. von den Fragen oder einer Hausaufgabe): Klassenreiter bleiben sichtbar */
  | { name: "block"; blockId: string; back?: string }
  /** level = Startstufe (optional; sonst erst die Stufe wählen); count = Anzahl (frei üben: 3 · 5 · 10, alte Adressen mit 6 laufen weiter);
   *  untilSure = Runde „bis ich sicher bin“ (Adresse …/sicher, nur mit Stufe) */
  | { name: "practice"; blockId: string; level: Level | null; count?: number | null; untilSure?: boolean }
  /** count = vom Kind gewählte Anzahl (Teil eines Plans mit „Kind wählt“); level = gewählt → Runde startet sofort */
  | { name: "assignment"; assignmentId: string; count: number | null; level?: Level | null }
  | { name: "tryout" }
  /** Klassenseite mit Reitern Übersicht (Standard, auch die Adresse ohne Reiter) · Aufgaben · Lernstand · Fragen · Lob · Einstellungen – je eigene Adresse */
  /** Lehrkraft: Vorschau „So sieht es ein Kind“ (neutrales Beispielkind dieser Klasse, nur lesen); page: Startseite oder „Mein Fortschritt“ */
  | { name: "teacherClassPreview"; classId: string; page?: "fortschritt" | "hausaufgaben" | "zum-ueben" | "frei-ueben" | "plan" | "serie" | "hausaufgabe" | "gruppe"; /** Plan, Serie, Hausaufgabe bzw. Hausaufgabe aus mehreren Teilen */ item?: string; /** Hausaufgabe: gewählte Anzahl und Stufe (wie #/zuweisung/…) */ count?: number; level?: Level; niveau?: "gA" | "eA" }
  | { name: "teacherClass"; classId: string; tab: ClassTab; sub?: LernstandSub; /** Lernstand › Kurse: gewählter Kurs */ world?: string; /** Reiter Fragen/Lob: nur dieses Kind */ studentId?: string; /** Schülerliste im Lernstand: gesetzter Filter */ show?: KidListFilter; /** Schülerliste: Kapitelwahl („?kapitel=alle“ oder ein Kapitelschlüssel; sonst das Kapitel im Blick) */ kapitel?: string; /** Häufige Fehler: nur diese Übungen (Warnzahl auf der Startseite) */ blocks?: string[];
      /** Kapitelseite (Tabelle Schüler:innen × Übungen): Kapitel, Filter, offenes Verlauf-Fenster; block = Übungs-Ebene darunter */ chapter?: { key: string; filter: ChapterFilter; history?: HistoryRef; block?: string };
      /** alte Adresse „…/lernstand/raster“ bzw. „…/tabelle“: weiter zur Kapitelseite des Kapitels im Blick */ toFocus?: true;
      /** Kapitelliste: offenes Fenster „Häufiger Fehler“ dieser Übung („?fehler=<blockId>“); Häufige Fehler: offener Eintrag („?offen=<id>“) */ open?: { problem?: string; error?: string } }
  /** Lehrkraft: Seite eines Kindes (Lernstand) */
  | { name: "teacherStudent"; classId: string; studentId: string; tab: StudentTab; /** aus der gefilterten Schülerliste geöffnet: Zurück und Blättern bleiben in dieser Liste */ show?: Exclude<KidListFilter, "alle">;
      /** geöffnet von einer Kapitelseite, Hausaufgabe oder „Häufige Fehler“: Zurück führt dorthin */ from?: StudentFrom; /** offenes Verlauf-Fenster dieser Übung */ history?: string }
  /** Lehrkraft: Gesprächsbogen eines Kindes (Vorschau aus Typst, Optionen, PDF) */
  | { name: "teacherTalkSheet"; classId: string; studentId: string; /** Herkunft der Seite der Schüler:in: Zurück führt mit ihr dorthin */ show?: Exclude<KidListFilter, "alle">; from?: StudentFrom; /** zuletzt offenes Segment der Seite der Schüler:in („?bereich=“) */ tab?: StudentTab }
  /** Lehrkraft: Druckansicht des Lernstands der Klasse (Browser-PDF) */
  /** Schüler:in und Lehrkraft: „Meine Rückmeldungen“ (Stand und Antworten auf eigene Meldungen) */
  | { name: "myFeedback" }
  /** „Mein Konto“: Fächer der Person, Abmelden (mit Konto-Sitzung für alle Fächer) */
  | { name: "myKonto" }
  /** Lehrkraft: „Alle Fächer“ (Klassen und Kinder über alle Fächer, kern/src/ui/uebersicht); `teil` ist der Pfad hinter „alle-faecher“ */
  | { name: "alleFaecher"; teil: string[] }
  /** Schüler:in: „Mein Fortschritt“ */
  /** Schüler:in: „Runde für heute“ (gemischte Runde aus den eigenen Runden) */
  | { name: "todayRound" }
  /** „Mein Fortschritt“; runden = Reiter „Stärken und Fehler“, dialog = offenes Fenster (eine Runde oder ein Fehler) */
  | { name: "myProgress"; view?: "runden"; dialog?: MyRoundsDialog }
  /** „Mein Fortschritt“, Reiter „Für die Arbeit“; choose = Themen wählen */
  | { name: "myProgress"; view: "arbeit"; choose?: true; dialog?: undefined }
  /** Lehrkraft: Stand einer Klasse in einem Trainingsplan bzw. einer Aufgabenserie (Kinder × Zeilen/Aufgaben) */
  | { name: "teacherPlanOverview"; classId: string; sheetId: string }
  | { name: "teacherSeriesOverview"; classId: string; worksheetId: string }
  | { name: "teacherHomework"; classId: string; assignmentId: string }
  /** Lehrkraft: Test steuern (Start, Startcode, Live-Liste) bzw. nachkorrigieren (Reiter „Verteilt“, Gruppe „Tests“) */
  | { name: "teacherExam"; classId: string; examId: string }
  | { name: "teacherExamReview"; classId: string; examId: string }
  /** öffentliche Übungsseite (ohne Anmeldung); mit blockId/level: laufende Runde */
  | { name: "sheet"; slug: string; blockId: string | null; level: Level | null; entry?: EntryRef | null }
  /** Lehrkraft: Trainingspläne (Reiter der Seite „Aufgaben“); sheetId "neu" = neuer Plan */
  | { name: "teacherSheets"; classId?: string | null }
  /** back: aus einer Klasse geöffnet („?zurueck=…“): Brotkrume und Zurück führen in die Klasse */
  | { name: "teacherSheet"; sheetId: string; back?: string }
  /** öffentliches Übungsblatt (ohne Anmeldung, ohne Speichern) */
  | { name: "worksheetPublic"; slug: string }
  | { name: "teacherClasses" }
  /** Lehrkraft: alte Adresse „Fragen aller Klassen“ (#/lehrkraft/fragen): leitet in eine Klasse weiter (Fragen gibt es nur noch dort) */
  | { name: "teacherQuestions" }
  /** alte Adresse, die auf eine neue weiterleitet (ersetzt im Verlauf) */
  | { name: "redirect"; to: string }
  /** Lehrkraft: Seite „Touren“ (geführte Anleitungen) */
  | { name: "teacherTours" }
  /** Lehrkraft: Handbuch (ohne Kapitel die Übersicht; anchor = Abschnitt im Kapitel) */
  | { name: "teacherHandbook"; chapter: string | null; anchor: string | null }
  /** Übungsseite, die der Klasse freigegeben ist (angemeldet, Ergebnisse werden gespeichert); mit blockId/level: Runde */
  | { name: "classSheet"; sheetId: string; blockId: string | null; level: Level | null; entry?: EntryRef | null }
  /** Lehrkraft: Aufgaben verteilen (Kapitel → Abschnitt → Übung); classId = vorgewählte Klasse */
  | { name: "teacherAssign"; classId: string | null }
  /** Lehrkraft: Aufgabenserien (Reiter der Seite „Aufgaben“) */
  /** classId: aus einer Klasse geöffnet („?klasse=“), wie bei teacherAssign */
  | { name: "teacherWorksheets"; classId?: string | null }
  /** Lehrkraft: Tests (Reiter der Seite „Aufgaben“; ein Test ist eine Aufgabenserie mit kind "test", Editor wie die Serie) */
  | { name: "teacherTests"; classId?: string | null }
  /** worksheetId "neu" = neue Aufgabenserie; back wie bei teacherSheet */
  | { name: "teacherWorksheet"; worksheetId: string; back?: string }
  /** Schüler:in: Hausaufgabe aus mehreren Teilen (Kapitel, Auswahl, Trainingsplan) */
  | { name: "group"; groupId: string }
  /** Schüler:in: freigegebene Aufgabenserie üben; fromSheetId = zurück zum Trainingsplan */
  | { name: "series"; worksheetId: string; fromSheetId: string | null }
  /** Verwaltung (Avatar-Menü): Startseite mit den Bereichen Rückmeldungen, Aufgabenqualität und Zugänge (TeacherReports.tsx) */
  /** review: Prüfansicht einer Übung × Stufe (Reiter „Prüfung“; Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“) */
  | { name: "teacherAdmin"; tab: AdminTab; review?: { blockId: string; level: Level } }
  | { name: "dev"; page?: "eingabe" | "galerie" }
  /** Kurse: ohne kurs die Liste, mit kurs die Übersicht, mit level das Level */
  | { name: "kurs"; kurs?: string; level?: string }
  /** Lehrkraft: Kurse freigeben (Reiter der Seite „Aufgaben“); classId = vorgewählte Klasse */
  | { name: "teacherCourses"; classId: string | null }
  /** Lehrkraft: Aufgaben-Werkstatt (Übersicht; mit blockId der Editor einer Übung) */
  | { name: "teacherWorkshop"; blockId: string | null }
  | { name: "teacherTextFixes"; blockId: string | null }
  /** Lehrkraft: Challenges (Teams in der Klasse): Liste bzw. Detailseite (Beamer) */
  | { name: "teacherChallenges"; /** aus einer Klasse geöffnet: nur ihre Challenges, Brotkrume „Klassen › 5a“ */ back?: string }
  | { name: "teacherChallenge"; challengeId: string; back?: string }
  /** Lehrkraft: Klasse gegen Klasse (Detailseite, Beamer); back: aus der Klasse geöffnet (Karte „Challenge läuft“) */
  | { name: "teacherDuel"; duelId: string; back?: string }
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
  // Abfrage hinter „?“ (z. B. „?zeigen=lange“) gehört nicht zum Pfad
  const raw = hash.replace(/^#/, "");
  const cut = raw.indexOf("?");
  const query = new URLSearchParams(cut >= 0 ? raw.slice(cut + 1) : "");
  const path = (cut >= 0 ? raw.slice(0, cut) : raw).replace(/^\/+/, "").replace(/\/+$/, "");
  const parts = path ? path.split("/").map(decodeURIComponent) : [];
  // „?zeigen=lange|loben“: gefilterte Schülerliste bzw. Seite eines Kindes aus dieser Liste (Unbekanntes = ganze Liste)
  const kidShow = KID_LIST_FILTERS.includes(query.get("zeigen") ?? "") ? { show: query.get("zeigen") as Exclude<KidListFilter, "alle"> } : {};
  // Seite eines Kindes: Herkunft und offenes Verlauf-Fenster
  const from = parseFrom(query.get("von"));
  const kidExtra = { ...kidShow, ...(from ? { from } : {}), ...(query.get("uebung") ? { history: query.get("uebung")! } : {}) };
  // „?zurueck=…“: Rückweg in eine Klasse (nur interne Adressen einer Klasse); „?klasse=“: aus einer Klasse geöffnet
  const back = parseBack(query.get("zurueck"));
  const withBack = back ? { back } : {};
  const classQuery = query.get("klasse") ? { classId: query.get("klasse")! } : {};
  if (parts.length === 0) return { name: "home" };
  const [first, second, third] = parts;
  if (first === "hausaufgaben" && parts.length === 1) return { name: "studentHomework" };
  if (first === "zum-ueben" && parts.length === 1) return { name: "studentToPractice" };
  if (first === "frei-ueben" && parts.length === 1) return { name: "studentFreePractice" };
  if (first === "kurs" && parts.length <= 3) return { name: "kurs", ...(second ? { kurs: second } : {}), ...(third ? { level: third } : {}) };
  if (first === "probe" && parts.length === 1) return { name: "probe" };
  if (first === "probe" && second === "neu" && parts.length === 2) return { name: "probeNew", ...(query.get("plan") ? { plan: query.get("plan")! } : {}) };
  if (first === "probe" && second && parts.length === 2) return { name: "probeRun", testId: second };
  if (first === "probe" && second && third === "ergebnis" && parts.length === 3) return { name: "probeResult", testId: second };
  if (first === "probe" && second && third === "ueben" && parts.length === 3) return { name: "probePractice", testId: second };
  if (first === "probe" && second && third === "ueben" && parts[3] && parts.length === 4) return { name: "probePractice", testId: second, section: parts[3] };
  if (first === "kapitel" && second && parts.length === 2) return { name: "chapter", chapterId: second };
  // Spiele waren früher Übungen: alte Links führen auf den Kurs
  if ((first === "block" || first === "ueben") && second && KURS_STATT_UEBUNG[second]) return { name: "kurs", kurs: KURS_STATT_UEBUNG[second] };
  if (first === "block" && second && parts.length === 2) return { name: "block", blockId: second, ...withBack };
  if (first === "ueben" && second && parts.length === 2) return { name: "practice", blockId: second, level: null };
  if (first === "ueben" && second && isLevel(third) && parts.length === 3) return { name: "practice", blockId: second, level: Number(third) as Level };
  if (first === "ueben" && second && isLevel(third) && isCount(parts[3]) && parts.length === 4) return { name: "practice", blockId: second, level: Number(third) as Level, count: Number(parts[3]) };
  if (first === "ueben" && second && isLevel(third) && parts[3] === "sicher" && parts.length === 4) return { name: "practice", blockId: second, level: Number(third) as Level, untilSure: true };
  if (first === "zuweisung" && second && parts.length === 2) return { name: "assignment", assignmentId: second, count: null };
  if (first === "zuweisung" && second && isCount(third) && parts.length === 3) return { name: "assignment", assignmentId: second, count: Number(third) };
  if (first === "zuweisung" && second && isCount(third) && isLevel(parts[3]) && parts.length === 4) return { name: "assignment", assignmentId: second, count: Number(third), level: Number(parts[3]) as Level };
  // öffentlicher Trainingsplan: kurz „tp“; „uebungsseite“ bleibt als Alias (alte Links, gedruckte QR-Codes)
  if (isPublicPlan(first) && second && parts[2] === "e") { const entry = parseEntry(parts.slice(2)); if (entry) return { name: "sheet", slug: second, blockId: null, level: null, entry }; }
  if (first === "klasse-seite" && second && parts[2] === "e") { const entry = parseEntry(parts.slice(2)); if (entry) return { name: "classSheet", sheetId: second, blockId: null, level: null, entry }; }
  if (first === "ausprobieren" && parts.length === 1) return { name: "tryout" };
  if (first === "lehrkraft" && second === "klasse" && third && parts.length === 3) return { name: "teacherClass", classId: third, tab: "uebersicht" };
  const previewNiveau = query.get("niveau") === "gA" ? "gA" as const : query.get("niveau") === "eA" ? "eA" as const : undefined;
  for (const sub of ["fortschritt", "hausaufgaben", "zum-ueben", "frei-ueben"] as const) {
    if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kindersicht" && parts[4] === sub && parts.length === 5) return { name: "teacherClassPreview", classId: third, page: sub, ...(previewNiveau ? { niveau: previewNiveau } : {}) };
  }
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kindersicht" && parts[4] === "gruppe" && parts[5] && parts.length === 6) return { name: "teacherClassPreview", classId: third, page: "gruppe", item: parts[5], ...(previewNiveau ? { niveau: previewNiveau } : {}) };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kindersicht" && parts[4] === "hausaufgabe" && parts[5] && (parts.length === 6 || (isCount(parts[6]) && (parts.length === 7 || (isLevel(parts[7]) && parts.length === 8))))) {
    return { name: "teacherClassPreview", classId: third, page: "hausaufgabe", item: parts[5], ...(parts[6] ? { count: Number(parts[6]) } : {}), ...(parts[7] ? { level: Number(parts[7]) as Level } : {}), ...(previewNiveau ? { niveau: previewNiveau } : {}) };
  }
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kindersicht" && (parts[4] === "plan" || parts[4] === "serie") && parts[5] && parts.length === 6) return { name: "teacherClassPreview", classId: third, page: parts[4], item: parts[5], ...(previewNiveau ? { niveau: previewNiveau } : {}) };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kindersicht" && parts.length === 4) return { name: "teacherClassPreview", classId: third, ...(previewNiveau ? { niveau: previewNiveau } : {}) };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "kurse" && (parts.length === 5 || parts.length === 6)) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kurse", ...(parts[5] ? { world: parts[5] } : {}) };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts.length === 4 && query.get("fehler")) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kapitel", open: { problem: query.get("fehler")! } };
  if (first === "lehrkraft" && second === "klasse" && third && CLASS_TABS.includes(parts[3] ?? "") && parts.length === 4) return { name: "teacherClass", classId: third, tab: parts[3] as ClassTab };
  if (first === "lehrkraft" && second === "klasse" && third && (parts[3] === "fragen" || parts[3] === "lob") && parts[4] === "kind" && parts[5] && parts.length === 6) return { name: "teacherClass", classId: third, tab: parts[3] as ClassTab, studentId: parts[5] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "druck" && parts.length === 5) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kapitel" };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "kinder" && parts.length === 5 && (KID_LIST_FILTERS.includes(query.get("zeigen") ?? "") || query.get("kapitel"))) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kinder", ...(KID_LIST_FILTERS.includes(query.get("zeigen") ?? "") ? { show: query.get("zeigen") as KidListFilter } : {}), ...(query.get("kapitel") ? { kapitel: query.get("kapitel")! } : {}) };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "fehler" && parts.length === 5 && (query.get("uebung") || query.get("offen"))) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "fehler", ...(query.get("uebung") ? { blocks: query.get("uebung")!.split(",").filter(Boolean) } : {}), ...(query.get("offen") ? { open: { error: query.get("offen")! } } : {}) };
  // Übungs-Ebene: eine Stufe unter der Kapitelseite (Spaltenkopf der Tabelle)
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "kapitel" && parts[5] && parts[6] === "uebung" && parts[7] && parts.length === 8) {
    return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kapitel", chapter: { key: parts[5], filter: "alle", block: parts[7] } };
  }
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && parts[4] === "kapitel" && parts[5] && parts.length === 6) {
    const filter = CHAPTER_FILTERS.includes(query.get("zeigen") ?? "") ? (query.get("zeigen") as ChapterFilter) : "alle";
    const sid = query.get("schueler"), bid = query.get("uebung");
    return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kapitel", chapter: { key: parts[5], filter, ...(sid && bid ? { history: { studentId: sid, blockId: bid } } : {}) } };
  }
  // alte Adressen „Raster“/„Tabelle“: leiten zur Kapitelseite des Kapitels im Blick weiter (LernstandTab)
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && (parts[4] === "raster" || parts[4] === "tabelle") && parts.length === 5) return { name: "teacherClass", classId: third, tab: "lernstand", sub: "kapitel", toFocus: true };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "lernstand" && (parts[4] === "kinder" || parts[4] === "fehler" || parts[4] === "kapitel") && parts.length === 5) return { name: "teacherClass", classId: third, tab: "lernstand", sub: parts[4] as LernstandSub };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && parts.length === 5) return { name: "teacherStudent", classId: third, studentId: parts[4], tab: "kapitel", ...kidExtra };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && (parts[5] === "fuersgespraech" || parts[5] === "hausaufgaben" || parts[5] === "runden") && parts.length === 6) return { name: "teacherStudent", classId: third, studentId: parts[4], tab: parts[5] as StudentTab, ...kidExtra };
  // alte Adresse des Segments „Überblick“ (heute „Kapitel“)
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && parts[5] === "ueberblick" && parts.length === 6) return { name: "teacherStudent", classId: third, studentId: parts[4], tab: "kapitel", ...kidExtra };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "kind" && parts[4] && parts[5] === "gespraech" && parts.length === 6) return { name: "teacherTalkSheet", classId: third, studentId: parts[4], ...kidShow, ...(from ? { from } : {}), ...(["fuersgespraech", "hausaufgaben", "runden"].includes(query.get("bereich") ?? "") ? { tab: query.get("bereich") as StudentTab } : {}) };
  if (first === "rueckmeldungen" && parts.length === 1) return { name: "myFeedback" };
  if (first === "konto" && parts.length === 1) return { name: "myKonto" };
  { const teil = teilAusPfad(parts); if (teil) return { name: "alleFaecher", teil }; }
  if (first === "fortschritt" && parts.length === 1) return { name: "myProgress" };
  if (first === "fortschritt" && second === "arbeit" && parts.length === 2) return { name: "myProgress", view: "arbeit" };
  if (first === "fortschritt" && second === "arbeit" && parts[2] === "themen" && parts.length === 3) return { name: "myProgress", view: "arbeit", choose: true };
  if (first === "fortschritt" && second === "heute" && parts.length === 2) return { name: "todayRound" };
  if (first === "fortschritt" && second === "runden" && parts.length === 2) {
    const run = query.get("runde"), blockId = query.get("uebung"), code = query.get("fehler");
    return { name: "myProgress", view: "runden", ...(run ? { dialog: { run } } : blockId && code ? { dialog: { blockId, code } } : {}) };
  }
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "plan" && parts[4] && parts.length === 5) return { name: "teacherPlanOverview", classId: third, sheetId: parts[4] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "serie" && parts[4] && parts.length === 5) return { name: "teacherSeriesOverview", classId: third, worksheetId: parts[4] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "aufgabe" && parts[4] && parts.length === 5) return { name: "teacherHomework", classId: third, assignmentId: parts[4] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "test" && parts[4] && parts.length === 5) return { name: "teacherExam", classId: third, examId: parts[4] };
  if (first === "lehrkraft" && second === "klasse" && third && parts[3] === "test" && parts[4] && parts[5] === "korrektur" && parts.length === 6) return { name: "teacherExamReview", classId: third, examId: parts[4] };
  if (first === "dev" && parts.length === 1) return { name: "dev" };
  if (first === "dev" && second === "eingabe" && parts.length === 2) return { name: "dev", page: "eingabe" };
  if (first === "dev" && second === "galerie" && parts.length === 2) return { name: "dev", page: "galerie" };
  if (isPublicPlan(first) && second && parts.length === 2) return { name: "sheet", slug: second, blockId: null, level: null };
  if (isPublicPlan(first) && second && third && parts.length === 4 && isLevel(parts[3])) return { name: "sheet", slug: second, blockId: third, level: Number(parts[3]) as Level };
  if (first === "lehrkraft" && second === "uebungsseiten" && parts.length === 2) return { name: "teacherSheets", ...classQuery };
  if (first === "blatt" && second && parts.length === 2) return { name: "worksheetPublic", slug: second };
  if (first === "klasse-seite" && second && parts.length === 2) return { name: "classSheet", sheetId: second, blockId: null, level: null };
  if (first === "klasse-seite" && second && third && parts.length === 4 && isLevel(parts[3])) return { name: "classSheet", sheetId: second, blockId: third, level: Number(parts[3]) as Level };
  if (first === "lehrkraft" && second === "klassen" && parts.length === 2) return { name: "teacherClasses" };
  // alte Adressen der Fragen: Fragen gibt es nur noch unter der Klasse
  if (first === "lehrkraft" && second === "fragen" && parts.length === 2) return { name: "teacherQuestions" };
  if (first === "lehrkraft" && second === "fragen" && third && parts.length === 3) return { name: "redirect", to: href.teacherQuestions(third) };
  if (first === "lehrkraft" && second === "touren" && parts.length === 2) return { name: "teacherTours" };
  if (first === "lehrkraft" && second === "handbuch" && parts.length <= 4) return { name: "teacherHandbook", chapter: third ?? null, anchor: parts[3] ?? null };
  if (first === "lehrkraft" && second === "texte" && parts.length === 2) return { name: "teacherTextFixes", blockId: null };
  if (first === "lehrkraft" && second === "texte" && third && parts.length === 3) return { name: "teacherTextFixes", blockId: third };
  if (first === "lehrkraft" && second === "challenges" && parts.length === 2) return { name: "teacherChallenges", ...withBack };
  if (first === "lehrkraft" && second === "challenges" && third === "klassen" && parts[3] && parts.length === 4) return { name: "teacherDuel", duelId: parts[3], ...withBack };
  if (first === "lehrkraft" && second === "challenges" && third && parts.length === 3) return { name: "teacherChallenge", challengeId: third, ...withBack };
  if (first === "lehrkraft" && second === "werkstatt" && parts.length === 2) return { name: "teacherWorkshop", blockId: null };
  if (first === "lehrkraft" && second === "werkstatt" && third && parts.length === 3) return { name: "teacherWorkshop", blockId: third };
  if (first === "lehrkraft" && second === "verwaltung" && ADMIN_TABS.includes(third ?? "") && parts.length === 3) return { name: "teacherAdmin", tab: third as AdminTab };
  if (first === "lehrkraft" && second === "verwaltung" && third === "pruefung" && parts[3] && isLevel(parts[4]) && parts.length === 5) return { name: "teacherAdmin", tab: "pruefung", review: { blockId: parts[3], level: Number(parts[4]) as Level } };
  if (first === "lehrkraft" && second === "verwaltung" && parts.length === 2) return { name: "teacherAdmin", tab: "start" };
  // alte Adressen (Lesezeichen): Rückmeldungen und MCP stehen jetzt unter „Verwaltung“
  if (first === "lehrkraft" && second === "rueckmeldungen" && parts.length === 2) return { name: "teacherAdmin", tab: "meldungen" };
  if (first === "lehrkraft" && second === "mcp" && parts.length === 2) return { name: "teacherAdmin", tab: "mcp" };
  if (first === "lehrkraft" && second === "aufgaben" && parts.length === 2) return { name: "teacherAssign", classId: null };
  if (first === "lehrkraft" && second === "aufgaben" && third && parts.length === 3) return { name: "teacherAssign", classId: third };
  if (first === "lehrkraft" && second === "blaetter" && parts.length === 2) return { name: "teacherWorksheets", ...classQuery };
  if (first === "lehrkraft" && second === "kurse" && parts.length <= 3) return { name: "teacherCourses", classId: third ?? null };
  if (first === "lehrkraft" && second === "tests" && parts.length === 2) return { name: "teacherTests", ...classQuery };
  if (first === "lehrkraft" && second === "blaetter" && third && parts.length === 3) return { name: "teacherWorksheet", worksheetId: third, ...withBack };
  if (first === "lehrkraft" && second === "uebungsseiten" && third && parts.length === 3) return { name: "teacherSheet", sheetId: third, ...withBack };
  if (first === "hausaufgabe" && second && parts.length === 2) return { name: "group", groupId: second };
  if (first === "serie" && second && parts.length === 2) return { name: "series", worksheetId: second, fromSheetId: null };
  if (first === "serie" && second && third && parts.length === 3) return { name: "series", worksheetId: second, fromSheetId: third };
  return { name: "notFound" };
}

const enc = encodeURIComponent;

/** Seiten, die zu einer Klasse gehören (Rückweg „?zurueck=“ nur dorthin) */
const CLASS_PAGES: readonly string[] = ["teacherClass", "teacherClassPreview", "teacherStudent", "teacherTalkSheet", "teacherPlanOverview", "teacherSeriesOverview", "teacherHomework", "teacherExam", "teacherExamReview", "teacherAssign", "teacherWorksheets", "teacherTests", "teacherSheets", "teacherCourses"];
/** „lehrkraft/klasse/k1/fragen“ → „#/lehrkraft/klasse/k1/fragen“, wenn es eine Seite einer Klasse ist; sonst null (keine offenen Umleitungen) */
function parseBack(value: string | null): string | null {
  if (!value || value.length > 400 || /[\s\\]/.test(value) || value.startsWith("/")) return null;
  const target = "#/" + value;
  const route = parseHash(target) as { name: string; classId?: string | null };
  return CLASS_PAGES.includes(route.name) && typeof route.classId === "string" && route.classId ? target : null;
}
/** „?zurueck=…“ an eine Adresse hängen (Schrägstriche bleiben lesbar); ohne Rückweg nichts */
const backQuery = (back?: string | null) => (back && back.startsWith("#/") ? "?zurueck=" + enc(back.slice(2)).replace(/%2F/g, "/") : "");
const classQueryOf = (classId?: string | null) => (classId ? "?klasse=" + enc(classId) : "");

/** „kapitel:<cid>“ · „aufgabe:<id>“ · „fehler“ → Herkunft (Unbekanntes = keine) */
function parseFrom(value: string | null): StudentFrom | null {
  if (!value) return null;
  if (value === "fehler") return { kind: "fehler" };
  if (value === "liste") return { kind: "liste" };
  if (value === "start") return { kind: "start" };
  if (value === "ueberblick") return { kind: "ueberblick" };
  // „fehler:<übungen, mit Komma>:<offener Eintrag>“ (beides darf leer sein)
  if (value.startsWith("fehler:")) {
    const [, blocks = "", open = ""] = value.split(":");
    const list = blocks.split(",").filter(Boolean);
    return { kind: "fehler", ...(list.length ? { blocks: list } : {}), ...(open ? { open } : {}) };
  }
  // „uebung:<kapitel>:<übung>“ (Übungs-Ebene; die Übung steht hinter dem letzten Doppelpunkt)
  if (value.startsWith("uebung:")) {
    const rest = value.slice(7), last = rest.lastIndexOf(":");
    return last > 0 && last < rest.length - 1 ? { kind: "uebung", chapter: rest.slice(0, last), block: rest.slice(last + 1) } : null;
  }
  const cut = value.indexOf(":");
  const kind = value.slice(0, cut), id = value.slice(cut + 1);
  if (cut > 0 && id && kind === "kapitel") return { kind: "kapitel", chapter: id };
  if (cut > 0 && id && kind === "aufgabe") return { kind: "aufgabe", id };
  if (cut > 0 && id && kind === "plan") return { kind: "plan", id };
  if (cut > 0 && id && kind === "serie") return { kind: "serie", id };
  if (cut > 0 && id && kind === "liste") return { kind: "liste", problem: id };
  if (cut > 0 && id && kind === "kinder") return { kind: "kinder", chapter: id };
  return null;
}
function fromParam(from: StudentFrom): string {
  if (from.kind === "fehler") return from.blocks?.length || from.open ? `fehler:${(from.blocks ?? []).join(",")}${from.open ? ":" + from.open : ""}` : "fehler";
  if (from.kind === "liste") return from.problem ? `liste:${from.problem}` : "liste";
  if (from.kind === "kinder") return `kinder:${from.chapter}`;
  if (from.kind === "start" || from.kind === "ueberblick") return from.kind;
  if (from.kind === "plan" || from.kind === "serie") return `${from.kind}:${from.id}`;
  if (from.kind === "uebung") return `uebung:${from.chapter}:${from.block}`;
  return from.kind === "kapitel" ? `kapitel:${from.chapter}` : `aufgabe:${from.id}`;
}
/** Abfrage „?a=1&b=2“ aus den gesetzten Werten, in fester Reihenfolge; leer = "" */
function queryOf(pairs: [string, string | null | undefined][]): string {
  const set = pairs.filter((p): p is [string, string] => !!p[1]);
  return set.length ? "?" + set.map(([k, v]) => `${k}=${enc(v)}`).join("&") : "";
}

export const href = {
  home: () => "#/",
  /** Unterseiten der Kinder-Startseite */
  homework: () => "#/hausaufgaben",
  toPractice: () => "#/zum-ueben",
  freePractice: () => "#/frei-ueben",
  kurs: (kurs?: string, level?: string) => "#/kurs" + [kurs, level].filter((teil) => !!teil).map((teil) => "/" + enc(teil!)).join(""),
  /** Kurs-Paket (Weiche): Übersicht eines Kurses bzw. ein Level (die Adresse braucht den Kurs dazu) */
  kurseWelt: (kurs: string): string => href.kurs(kurs),
  kursLevel: (levelId: string): string => { const kurs = kursVonLevel(levelId); return kurs ? href.kurs(kurs.id, levelId) : href.kurs(); },
  /** Probearbeit: Liste, neu (optional mit Plan), Bearbeiten, Auswertung, „Falsche Aufgaben üben“ (optional nur ein Unterkapitel) */
  probe: () => "#/probe",
  probeNew: (planId?: string | null) => "#/probe/neu" + queryOf([["plan", planId]]),
  probeRun: (testId: string) => `#/probe/${enc(testId)}`,
  probeResult: (testId: string) => `#/probe/${enc(testId)}/ergebnis`,
  probePractice: (testId: string, sectionId?: string | null) => `#/probe/${enc(testId)}/ueben${sectionId ? "/" + enc(sectionId) : ""}`,
  chapter: (id: string) => `#/kapitel/${enc(id)}`,
  /** back: Rückweg in die Klasse (Adresse der Seite, von der aus „Übung ansehen“ geöffnet wird) */
  block: (id: string, back?: string | null) => `#/block/${enc(id)}${backQuery(back)}`,
  practice: (blockId: string, level?: Level, count?: number) => (level ? `#/ueben/${enc(blockId)}/${level}${count ? "/" + count : ""}` : `#/ueben/${enc(blockId)}`),
  /** Runde „bis ich sicher bin“ ab dieser Stufe */
  practiceUntilSure: (blockId: string, level: Level) => `#/ueben/${enc(blockId)}/${level}/sicher`,
  /** mit count und level: Runde startet sofort (ein Tipp von der Startseite) */
  assignment: (id: string, count?: number | null, level?: Level | null) => (count ? `#/zuweisung/${enc(id)}/${count}${level ? "/" + level : ""}` : `#/zuweisung/${enc(id)}`),
  sheetEntry: (slug: string, entry: EntryRef) => `#/tp/${enc(slug)}/${entryPath(entry)}`,
  classSheetEntry: (sheetId: string, entry: EntryRef) => `#/klasse-seite/${enc(sheetId)}/${entryPath(entry)}`,
  tryout: () => "#/ausprobieren",
  teacherTours: () => "#/lehrkraft/touren",
  teacherHandbook: (chapter?: string | null, anchor?: string | null) => `#/lehrkraft/handbuch${chapter ? "/" + enc(chapter) : ""}${chapter && anchor ? "/" + enc(anchor) : ""}`,
  teacherTextFixes: (blockId?: string | null) => (blockId ? `#/lehrkraft/texte/${enc(blockId)}` : "#/lehrkraft/texte"),
  teacherChallenges: (back?: string | null) => `#/lehrkraft/challenges${backQuery(back)}`,
  teacherDuel: (id: string, back?: string | null) => `#/lehrkraft/challenges/klassen/${enc(id)}${backQuery(back)}`,
  teacherChallenge: (id: string, back?: string | null) => `#/lehrkraft/challenges/${enc(id)}${backQuery(back)}`,
  teacherWorkshop: (blockId?: string | null) => (blockId ? `#/lehrkraft/werkstatt/${enc(blockId)}` : "#/lehrkraft/werkstatt"),
  /** studentId nur bei den Reitern Fragen und Lob: Liste auf dieses Kind einschränken */
  /** Vorschau „So sieht es ein Kind“: neutrales Beispielkind dieser Klasse, nichts wird gespeichert */
  teacherClassPreview: (id: string, page?: "fortschritt" | "hausaufgaben" | "zum-ueben" | "frei-ueben", niveau?: "gA" | "eA") => `#/lehrkraft/klasse/${enc(id)}/kindersicht${page ? "/" + page : ""}${queryOf([["niveau", niveau]])}`,
  teacherClassPreviewItem: (id: string, page: "plan" | "serie" | "gruppe", item: string, niveau?: "gA" | "eA") => `#/lehrkraft/klasse/${enc(id)}/kindersicht/${page}/${enc(item)}${queryOf([["niveau", niveau]])}`,
  /** Kindersicht: eine Hausaufgabe öffnen (Anzahl und Stufe wie #/zuweisung/…) */
  teacherClassPreviewHomework: (id: string, assignmentId: string, count?: number | null, level?: Level | null, niveau?: "gA" | "eA") =>
    `#/lehrkraft/klasse/${enc(id)}/kindersicht/hausaufgabe/${enc(assignmentId)}${count ? "/" + count + (level ? "/" + level : "") : ""}${queryOf([["niveau", niveau]])}`,
  teacherClass: (id: string, tab: ClassTab = "uebersicht", studentId?: string) => `#/lehrkraft/klasse/${enc(id)}/${tab}${studentId && (tab === "fragen" || tab === "lob") ? "/kind/" + enc(studentId) : ""}`,
  lernstand: (id: string, sub: LernstandSub = "kapitel", world?: string) => `#/lehrkraft/klasse/${enc(id)}/lernstand${sub === "kapitel" ? "" : "/" + sub}${sub === "kurse" && world ? "/" + enc(world) : ""}`,
  /** Kapitelliste mit offenem Fenster „Häufiger Fehler“ einer Übung (eigene Adresse: Browser-Zurück schließt es) */
  lernstandProblem: (id: string, blockId: string) => `#/lehrkraft/klasse/${enc(id)}/lernstand?fehler=${enc(blockId)}`,
  /** Kapitelseite: Tabelle Schüler:innen × Übungen eines Kapitels; mit history das Verlauf-Fenster einer Zelle */
  lernstandChapter: (id: string, chapter: string, filter: ChapterFilter = "alle", history?: HistoryRef | null) =>
    `#/lehrkraft/klasse/${enc(id)}/lernstand/kapitel/${enc(chapter)}` + queryOf([["zeigen", filter === "alle" ? null : filter], ["schueler", history?.studentId], ["uebung", history?.blockId]]),
  /** Übungs-Ebene: Schüler:innen nach Stand und häufige Fehler einer Übung (Spaltenkopf der Kapitelseite) */
  lernstandBlock: (id: string, chapter: string, blockId: string) => `#/lehrkraft/klasse/${enc(id)}/lernstand/kapitel/${enc(chapter)}/uebung/${enc(blockId)}`,
  /** Schülerliste im Lernstand mit gesetztem Filter (Lange nicht geübt, Lob fällig) */
  /** Häufige Fehler, auf Übungen eingeschränkt (Warnzahl „n häufige Fehler“ der Klassenkarte) */
  lernstandErrors: (id: string, blockIds: readonly string[] = [], open?: string | null) => `#/lehrkraft/klasse/${enc(id)}/lernstand/fehler${blockIds.length ? "?uebung=" + blockIds.map(enc).join(",") : ""}${open ? (blockIds.length ? "&" : "?") + "offen=" + enc(open) : ""}`,
  /** kapitel: „alle“ (Alle Kapitel) oder ein Kapitelschlüssel; ohne: das Kapitel im Blick */
  lernstandKids: (id: string, show: KidListFilter = "alle", kapitel?: string | null) => `#/lehrkraft/klasse/${enc(id)}/lernstand/kinder` + queryOf([["zeigen", show === "alle" ? null : show], ["kapitel", kapitel]]),
  /** show: aus der gefilterten Schülerliste („Lange nicht geübt“, „Lob fällig“) geöffnet */
  /** from: Herkunft (Zurück führt dorthin); history: Verlauf-Fenster dieser Übung offen */
  teacherStudent: (classId: string, studentId: string, tab: StudentTab = "kapitel", show: KidListFilter = "alle", extra: { from?: StudentFrom | null; history?: string | null } = {}) =>
    `#/lehrkraft/klasse/${enc(classId)}/kind/${enc(studentId)}${tab === "kapitel" ? "" : "/" + tab}` + queryOf([["zeigen", show === "alle" ? null : show], ["von", extra.from ? fromParam(extra.from) : null], ["uebung", extra.history]]),
  myProgress: () => "#/fortschritt",
  /** Reiter „Für die Arbeit“; choose = Themen wählen */
  examPrep: (choose = false) => "#/fortschritt/arbeit" + (choose ? "/themen" : ""),
  /** „Runde für heute“ üben */
  todayRound: () => "#/fortschritt/heute",
  /** Reiter „Stärken und Fehler“; mit dialog das Fenster einer Runde oder eines Fehlers */
  myRounds: (dialog?: MyRoundsDialog) => "#/fortschritt/runden" + (dialog ? "run" in dialog ? `?runde=${enc(dialog.run)}` : `?uebung=${enc(dialog.blockId)}&fehler=${enc(dialog.code)}` : ""),
  myFeedback: () => "#/rueckmeldungen",
  myKonto: () => "#/konto",
  /** immer im Fach; mit Konto-Sitzung und KONTO_VERWALTUNG leitet die Seite selbst in die Verwaltung an der Wurzel um (UebersichtSeite) */
  alleFaecher: () => uebersichtHref.start(),
  /** Gesprächsbogen; show/from: Herkunft der Seite der Schüler:in, damit „Zurück“ dorthin und weiter zur Herkunft führt */
  talkSheet: (classId: string, studentId: string, back: { show?: KidListFilter; from?: StudentFrom | null; tab?: StudentTab } = {}) =>
    `#/lehrkraft/klasse/${enc(classId)}/kind/${enc(studentId)}/gespraech` + queryOf([["zeigen", back.show && back.show !== "alle" ? back.show : null], ["von", back.from ? fromParam(back.from) : null], ["bereich", back.tab && back.tab !== "kapitel" ? back.tab : null]]),
  teacherPlanOverview: (classId: string, sheetId: string) => `#/lehrkraft/klasse/${enc(classId)}/plan/${enc(sheetId)}`,
  teacherSeriesOverview: (classId: string, worksheetId: string) => `#/lehrkraft/klasse/${enc(classId)}/serie/${enc(worksheetId)}`,
  teacherHomework: (classId: string, assignmentId: string) => `#/lehrkraft/klasse/${enc(classId)}/aufgabe/${enc(assignmentId)}`,
  teacherExam: (classId: string, examId: string) => `#/lehrkraft/klasse/${enc(classId)}/test/${enc(examId)}`,
  teacherExamReview: (classId: string, examId: string) => `#/lehrkraft/klasse/${enc(classId)}/test/${enc(examId)}/korrektur`,
  sheet: (slug: string) => `#/tp/${enc(slug)}`,
  sheetPractice: (slug: string, blockId: string, level: Level) => `#/tp/${enc(slug)}/${enc(blockId)}/${level}`,
  teacherSheets: (classId?: string | null) => "#/lehrkraft/uebungsseiten" + classQueryOf(classId),
  classSheet: (sheetId: string) => `#/klasse-seite/${enc(sheetId)}`,
  classSheetPractice: (sheetId: string, blockId: string, level: Level) => `#/klasse-seite/${enc(sheetId)}/${enc(blockId)}/${level}`,
  worksheetPublic: (slug: string) => `#/blatt/${enc(slug)}`,
  teacherClasses: () => "#/lehrkraft/klassen",
  /** Fragen der Schüler:innen: Reiter der Klasse (die alte Adresse #/lehrkraft/fragen/… leitet hierher weiter) */
  teacherQuestions: (classId: string, studentId?: string) => `#/lehrkraft/klasse/${enc(classId)}/fragen${studentId ? "/kind/" + enc(studentId) : ""}`,
  teacherAdmin: (tab: AdminTab = "start") => (tab === "start" ? "#/lehrkraft/verwaltung" : `#/lehrkraft/verwaltung/${tab}`),
  /** Prüfansicht einer Übung × Stufe (nur Admins) */
  teacherReview: (blockId: string, level: Level) => `#/lehrkraft/verwaltung/pruefung/${enc(blockId)}/${level}`,
  teacherAssign: (classId?: string | null) => (classId ? `#/lehrkraft/aufgaben/${enc(classId)}` : "#/lehrkraft/aufgaben"),
  teacherWorksheets: (classId?: string | null) => "#/lehrkraft/blaetter" + classQueryOf(classId),
  teacherCourses: (classId?: string | null) => "#/lehrkraft/kurse" + (classId ? "/" + enc(classId) : ""),
  teacherTests: (classId?: string | null) => "#/lehrkraft/tests" + classQueryOf(classId),
  /** Editor für einen neuen Test (gleiche Seite wie der Serien-Editor, Kennung „neu-test“) */
  teacherNewTest: (back?: string | null) => `#/lehrkraft/blaetter/neu-test${backQuery(back)}`,
  /** back: aus einer Klasse geöffnet (Adresse dorthin): Brotkrume und Zurück führen in die Klasse */
  teacherWorksheet: (id: string, back?: string | null) => `#/lehrkraft/blaetter/${enc(id)}${backQuery(back)}`,
  teacherSheet: (id: string, back?: string | null) => `#/lehrkraft/uebungsseiten/${enc(id)}${backQuery(back)}`,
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
    // nur die Abfrage geändert (Filter wie „?zeigen=lange“): dieselbe Seite, nicht nach oben springen
    const pathOf = (hash: string) => hash.split("?")[0];
    let last = pathOf(window.location.hash);
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      const path = pathOf(window.location.hash);
      if (path !== last) window.scrollTo(0, 0);
      last = path;
    };
    window.addEventListener("hashchange", onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
    };
  }, []);
  return route;
}
