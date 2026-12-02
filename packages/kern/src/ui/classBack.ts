// „Klasse bleibt Klasse“ (UI-Plan P6): Wer aus einer Klasse heraus eine Seite außerhalb öffnet (Editor, Übung ansehen,
// Challenge), bekommt den Rückweg als „?zurueck=…“ mit. Die Seite zeigt dann die Brotkrume „Klassen › 5a › Verteilt“,
// die oberste Leiste markiert „Klassen“, und Zurück führt in die Klasse. Die Adresse prüft der Router der App (nur
// interne Seiten einer Klasse); hier nur die Beschriftung.
import { useEffect } from "react";
import { href, navigate, parseHash } from "@app/src/ui/router";
import type { ClassInfo } from "@app/src/shared/api-types";
import { formatClassName } from "./common";
import type { Crumb } from "./layout";
import { BEGRIFF, CLASS_TAB_LABEL } from "../shared/begriffe";

/** Beschriftung der Klassenreiter: aus dem Begriffsmodul (eine Quelle für Reiter, Brotkrumen und Touren) */
export { CLASS_TAB_LABEL };

/** Seiten „Aufgaben“ mit vorgewählter Klasse (Verteilen aus der Klasse) */
const ASSIGN_PAGES: readonly string[] = ["teacherAssign", "teacherWorksheets", "teacherTests", "teacherSheets", "teacherCourses"];

export interface ClassBack {
  classId: string;
  /** Adresse der Seite in der Klasse, von der man kam */
  href: string;
  /** Reiter der Klasse, zu dem diese Seite gehört */
  tab: string;
  /** Beschriftung des Reiters bzw. der Seite „Verteilen“ (Brotkrume) */
  tabLabel: string;
  /** Beschriftung des Rückwegs („‹ Hausaufgabe“, „‹ Fragen“, „‹ Kapitel“ …) */
  label: string;
  /** Herkunft ist eine Detailseite unter dem Reiter (Plan, Serie, Hausaufgabe, Kapitel …), nicht die Liste selbst: die Brotkrume zeigt sie als letztes Glied */
  detail: boolean;
  /** Ziel nach dem Löschen des Eintrags, von dessen Seite man kam (Plan- bzw. Serienseite gibt es dann nicht mehr): die Liste des Reiters */
  afterDelete: string;
}

/** genauere Beschriftung des Rückwegs je Seite (sonst der Reiter) */
const PAGE_LABEL: Record<string, string> = {
  teacherHomework: "Hausaufgabe",
  teacherPlanOverview: "Trainingsplan",
  teacherSeriesOverview: "Aufgabenserie",
  teacherExam: "Test",
  teacherExamReview: "Nachkorrektur",
  teacherStudent: "Schüler:in",
  teacherTalkSheet: "Gesprächsbogen",
};

/** Rückweg aus der Adresse („#/lehrkraft/klasse/k1/fragen“) auslesen; null = keine Seite einer Klasse */
export function classBackOf(back: string | null | undefined): ClassBack | null {
  if (!back) return null;
  const route = parseHash(back) as { name: string; classId?: string | null; tab?: string; chapter?: unknown };
  if (typeof route.classId !== "string" || !route.classId) return null;
  if (ASSIGN_PAGES.includes(route.name)) return { classId: route.classId, href: back, tab: "aufgaben", tabLabel: "Verteilen", label: "Verteilen", detail: false, afterDelete: back };
  const tab = route.name === "teacherClass" && route.tab ? route.tab : route.name === "teacherStudent" || route.name === "teacherTalkSheet" ? "lernstand" : "aufgaben";
  const tabLabel = CLASS_TAB_LABEL[tab] ?? CLASS_TAB_LABEL.aufgaben;
  const detail = route.name in PAGE_LABEL || (route.name === "teacherClass" && !!route.chapter);
  const label = PAGE_LABEL[route.name] ?? (detail ? "Kapitel" : tabLabel);
  const tabHref = href.teacherClass(route.classId, tab as Parameters<typeof href.teacherClass>[1]);
  const gone = route.name === "teacherPlanOverview" || route.name === "teacherSeriesOverview";
  return { classId: route.classId, href: back, tab, tabLabel, label, detail, afterDelete: gone ? tabHref : back };
}

/** Name der Klasse für die Brotkrume („5a“; unbekannt: „Klasse“) */
export function classNameOf(classes: readonly ClassInfo[] | null | undefined, classId: string): string {
  const item = classes?.find((entry) => entry.id === classId);
  return item ? formatClassName(item.name) : "Klasse";
}

/** Brotkrume in die Klasse: „Klassen › 5a › Verteilt“ (der Reiter „Überblick“ fällt weg, er ist die Klasse selbst), bei einer
 *  Detailseite als Herkunft dazu deren Name („› Wiederholung Runden“, sonst „› Trainingsplan“); Zurück führt genau zur Herkunft */
export function classCrumbs(back: ClassBack, classes: readonly ClassInfo[] | null | undefined, page?: string): Crumb[] {
  return [
    { label: BEGRIFF.klassen, href: href.teacherClasses() },
    { label: classNameOf(classes, back.classId), href: href.teacherClass(back.classId) },
    // „Verteilt“ führt zur Liste des Reiters, „Verteilen“ zurück auf die Seite „Aufgaben“ der Klasse
    ...(back.tab === "uebersicht" ? [] : [{ label: back.tabLabel, href: back.tabLabel === "Verteilen" ? back.href : href.teacherClass(back.classId, back.tab as Parameters<typeof href.teacherClass>[1]) }]),
    ...(back.detail ? [{ label: page?.trim() || back.label, href: back.href }] : []),
  ];
}

/** Aktuelle Adresse als Rückweg (für Links aus einer Klassenseite heraus) */
export const hereHash = () => (typeof window === "undefined" ? "" : window.location.hash || "#/");

/** Alte Adresse: ersetzt sich im Verlauf durch die neue (Browser-Zurück springt nicht wieder hierher) */
export function Redirect({ to }: { to: string }): null {
  useEffect(() => { navigate(to, { replace: true }); }, [to]);
  return null;
}
