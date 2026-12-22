// Aktivitäten-Registry (Server): weitere Arten zu üben (heute: die Programmierkurse von Merici Informatik) hängen sich hier ein,
// statt dass Kern-Dateien sie kennen. Dieses Modul hält nur die Liste; die Abfragen für die Kern-Dateien stehen in
// activities.ts. Merici Mathe und Merici Physik melden nichts an, für sie liefern alle Abfragen "nichts".
// Siehe docs/AKTIVITAETEN.md.
import type { Hono } from "hono";

/** Rahmen einer Abfrage (Klasse oder alle Klassen einer Lehrkraft), siehe dashboard.ts `Scope` */
export interface ActivityScope { sql: string; params: string[] }

/** Zeile in „Zuletzt geübt“ der Lehrkraft-Startseite (Form wie DashboardActivity der App, plus Felder der Aktivität) */
export type ActivityRecentRow = { at: string; kind: string } & Record<string, unknown>;

/** Kind und Zeitpunkt einer Abgabe */
export interface ActivityTouch { userId: string; at: string }

/** Zeile für die Live-Ansicht „übt gerade“ / „online“ */
export interface ActivityLiveRow { userId: string; at: string; title: string }

/** Antwort des Hooks `genutzt` einer Aktivität für eine Klasse */
export interface ActivityGenutzt { zuweisungen: number; kinder: number }

export interface Activity {
  id: string;
  /** Routen unter einem Pfad (z. B. "/api/course"); werden vor den Kern-Routen eingehängt, in der Reihenfolge der Anmeldung */
  routes?: (deps: { db: unknown; config: unknown; secret: unknown }) => { path: string; app: Hono<any> }[];
  /** Abgaben für „Zuletzt geübt“ (seit `since`, neueste zuerst) */
  recent?: (db: unknown, scope: ActivityScope, since: string, limit: number) => ActivityRecentRow[];
  /** SELECT user_id FROM … WHERE <Zeitspalte> >= ? (genau ein Platzhalter): Kinder, die damit als „aktiv“ zählen */
  activeUsersSql?: string;
  /** Abgaben und gelöste Einheiten im Rahmen seit `since` (Wochenansicht: Kinder je Tag, gelöste Einheiten je Tag) */
  days?: (db: unknown, scope: ActivityScope, since: string) => { touches: ActivityTouch[]; solved: { at: string }[] };
  /** zusätzliche Felder der Lehrkraft-Startseite (`scope: "teacher"`) bzw. der Klassenseite (`"class"`), z. B. hängende Kinder */
  dashboardExtra?: (db: unknown, scope: ActivityScope, now: Date, level: "teacher" | "class") => Record<string, unknown>;
  /** Live-Ansicht: arbeitet gerade (Entwurf frisch gesichert) bzw. eben abgegeben (online); neueste zuerst */
  live?: {
    working?: (db: unknown, scope: ActivityScope, since: string) => ActivityLiveRow[];
    online?: (db: unknown, scope: ActivityScope, since: string) => ActivityLiveRow[];
  };
  /** Schulüberblick: zeitpunkte gelöster Einheiten von Schüler:innen seit `since` (ISO), nur aktuelle Fassungen */
  solvedSince?: (db: unknown, since: string) => string[];
  /**
   * Kennzahlen (Paket 10b): SELECT user_id, tag FROM … WHERE <Zeitspalte> >= ? (genau ein Platzhalter: Beginn als ISO-Zeit).
   * `tag` ist der Kalendertag in deutscher Zeit, `date(<Zeitspalte>, 'localtime')` (der Container setzt TZ=Europe/Berlin).
   * Liefert die Tage, an denen ein Kind in dieser Art zu üben aktiv war (Kurs-Abgabe, Spieltag), für aktive Tage und Wochen.
   */
  aktivTageSql?: string;
  /**
   * Kennzahlen (Paket 10b): Hat diese Art in der Klasse im Zeitraum gearbeitet? `zuweisungen` = Freigaben und Hausaufgaben der
   * Klasse seit `since` (ISO), `kinder` = Schüler:innen der Klasse mit mindestens einer Abgabe seit `since`.
   */
  genutzt?: (db: unknown, classId: string, since: string) => ActivityGenutzt;
  /**
   * Offene Hausaufgaben dieser Art für ein Kind (Zähler am Symbol der Merici-App, push/offen.ts): nur mit Termin `heute` (Kalendertag in
   * deutscher Zeit, „JJJJ-MM-TT“) oder später, noch nicht ganz erledigt
   */
  offeneHausaufgaben?: (db: unknown, studentId: string, heute: string) => number;
  /**
   * Titel der offenen Hausaufgaben dieser Art mit Termin genau am Kalendertag `tag` („JJJJ-MM-TT“), für die Erinnerung am Tag
   * davor (mail/jobs.ts). Gleiche Regel wie `offeneHausaufgaben`, älteste zuerst.
   */
  offeneHausaufgabenTitel?: (db: unknown, studentId: string, tag: string) => string[];
  /** Lob-Anlass für ein Kind (oder null); `done` = schon gelobte IDs der letzten 14 Tage */
  praise?: (db: unknown, studentId: string, now: Date, done?: ReadonlySet<string>) => unknown | null;
}

const registry: Activity[] = [];

export function registerActivity(activity: Activity): void {
  const at = registry.findIndex((a) => a.id === activity.id);
  if (at >= 0) registry[at] = activity; else registry.push(activity);
}

export const activities = (): readonly Activity[] => registry;
