// Schmale Konto-Seite des Koordinators der fachübergreifenden Ansichten (Plan 8.2, 8.3, 8.4, Paket 11). Der Koordinator (kennzahlen/) berührt die
// Konto-Tabellen nie selbst (Wächterregel: konto__ nur in server/konto/), alles Nötige liegt hier: Namen der Klassen, Zugriffsprotokoll
// (einmal je Ansicht und Tag, fail-open) und der Antrag „Verknüpfung vorschlagen“ (Freitext an die Plattform-Admins, wie 2.6).
// Ohne @app, nur lesend bis auf das Zugriffsprotokoll und den Antrag.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { alle, eine, inTransaktion, kontoRoh, schreibe } from "./db.ts";
import { hatZugriff, protokolliereZugriff, protokolliereZugriffOffen, type ZugriffArt } from "./zugriff.ts";
import { zielPerson } from "./personen.ts";

export interface KlasseInfo { gruppenKey: string; name: string; jahrgang: number | null }

const marken = (n: number) => Array(n).fill("?").join(", ");

/** Name und Jahrgang der Klassen aus dem Konto (`konto__klasse`, geschrieben nur bei Lehrkraft-Logins über den Umgebungsanbieter) */
export function klassenInfos(db: DatabaseSync, schluessel: readonly string[]): Map<string, KlasseInfo> {
  const roh = kontoRoh(db);
  const aus = new Map<string, KlasseInfo>();
  if (!roh || !schluessel.length) return aus;
  for (let i = 0; i < schluessel.length; i += 400) {
    const stueck = schluessel.slice(i, i + 400);
    for (const z of alle<{ gruppen_key: string; name: string; jahrgang: number | null }>(roh, `SELECT gruppen_key, name, jahrgang FROM konto__klasse WHERE gruppen_key IN (${marken(stueck.length)})`, ...stueck)) {
      aus.set(z.gruppen_key, { gruppenKey: z.gruppen_key, name: z.name, jahrgang: z.jahrgang });
    }
  }
  return aus;
}

/** Alle ankreuzbaren Klassen des Kontos (nur Plattform-Admins sehen sie alle) */
export function alleKlassenInfos(db: DatabaseSync): KlasseInfo[] {
  const roh = kontoRoh(db);
  if (!roh) return [];
  return alle<{ gruppen_key: string; name: string; jahrgang: number | null }>(roh, "SELECT gruppen_key, name, jahrgang FROM konto__klasse WHERE gruppen_key LIKE 'uuid:%' OR gruppen_key LIKE 'act:%' ORDER BY name, gruppen_key")
    .map((z) => ({ gruppenKey: z.gruppen_key, name: z.name, jahrgang: z.jahrgang }));
}

/**
 * Zählt eine Ansicht im Zugriffsprotokoll (Art, Gegenstand ohne Namen, Tag): nur der Koordinator ruft das, einmal je geöffneter Ansicht, nie je
 * Teilaufruf und nie je Nachfrage zu „wird-gerechnet“. Fehler schlucken die Ansicht nicht (fail-open), der Rückgabewert meldet sie.
 */
export function protokolliereAnsicht(db: DatabaseSync, personId: string, art: ZugriffArt, gegenstand: string, jetztMs: number): boolean {
  const roh = kontoRoh(db);
  if (!roh) return false;
  return protokolliereZugriffOffen(roh, personId, art, zielGegenstand(roh, gegenstand), jetztMs);
}

/**
 * Zählt einen Export im Zugriffsprotokoll. Anders als die Ansicht fail-closed: Lässt sich der Zugriff nicht eintragen, wirft die Funktion
 * (die Route antwortet 503 und gibt keine Datei heraus), damit nie Daten ohne Spur herausgehen.
 */
export function protokolliereExport(db: DatabaseSync, personId: string, art: ZugriffArt, gegenstand: string, jetztMs: number): void {
  const roh = kontoRoh(db);
  if (!roh) throw new Error("Konto-Datenbank nicht erreichbar");
  protokolliereZugriff(roh, personId, art, zielGegenstand(roh, gegenstand), jetztMs);
}

/**
 * Zählt Gesprächsbögen (Paket 18): je Kind eine Zeile, alle in einer Transaktion. Fail-closed wie der Export: Die Route ruft das VOR der Antwort, lässt sich
 * eine Zeile nicht schreiben, gilt keine, und die Funktion wirft (503 ohne Daten).
 */
export function protokolliereBoegen(db: DatabaseSync, personId: string, gegenstaende: readonly string[], jetztMs: number): void {
  const roh = kontoRoh(db);
  if (!roh) throw new Error("Konto-Datenbank nicht erreichbar");
  inTransaktion(roh, () => {
    for (const g of new Set(gegenstaende.map((x) => zielGegenstand(roh, x)))) protokolliereZugriff(roh, personId, "bogen", g, jetztMs);
  });
}

/**
 * Zählt ein PDF zum Drucken: genau eine Zeile der Art „druck“. Auf Gesprächsbögen stehen Kinder; wer sie heute noch nicht geöffnet hat (der Aufruf kam ohne die
 * Seite oder nach Mitternacht), bekommt dazu die fehlenden Zeilen der Art „bogen“. Fail-closed wie der Export, alles in einer Transaktion.
 */
export function protokolliereDruck(db: DatabaseSync, personId: string, gegenstand: string, boegen: readonly string[], jetztMs: number): void {
  const roh = kontoRoh(db);
  if (!roh) throw new Error("Konto-Datenbank nicht erreichbar");
  inTransaktion(roh, () => {
    protokolliereZugriff(roh, personId, "druck", zielGegenstand(roh, gegenstand), jetztMs);
    for (const g of new Set(boegen.map((x) => zielGegenstand(roh, x)))) if (!hatZugriff(roh, personId, "bogen", g, jetztMs)) protokolliereZugriff(roh, personId, "bogen", g, jetztMs);
  });
}

/** Ein Kind, das inzwischen in eine andere Konto-Person zusammengeführt wurde, steht unter der Zielperson (sonst fände die Löschkette die Zeile nicht) */
function zielGegenstand(roh: NonNullable<ReturnType<typeof kontoRoh>>, gegenstand: string): string {
  if (!gegenstand.startsWith("kind:")) return gegenstand;
  try { return `kind:${zielPerson(roh, gegenstand.slice(5))}`; } catch { return gegenstand; }
}

const MAX_OFFENE_ANTRAEGE = 20;
export const VORSCHLAG_MAX_ZEICHEN = 500;

export type VorschlagErgebnis = "angelegt" | "vorhanden" | "zu-viele";

/**
 * „Verknüpfung vorschlagen“ für ein Kind ohne Konto-Zuordnung (Plan 8.2): ein Freitext-Antrag an die Plattform-Admins. Er verknüpft nichts und
 * enthält keinen berechneten Vorschlag, den Namensvergleich machen nur die Plattform-Admins in ihrer Verwaltung. Gleicher offener Antrag: kein zweiter.
 */
export function legeVerknuepfungsVorschlagAn(db: DatabaseSync, o: { personId: string; fach: string; kindUserId: string; text: string | null; jetzt: string }): VorschlagErgebnis {
  const roh = kontoRoh(db);
  if (!roh) throw new Error("kein Konto");
  const person = zielPerson(roh, o.personId);
  const offene = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__antrag WHERE person_id = ? AND status = 'offen'", person)!.n;
  if (offene >= MAX_OFFENE_ANTRAEGE) return "zu-viele";
  if (eine(roh, "SELECT 1 AS x FROM konto__antrag WHERE person_id = ? AND fach = ? AND kind_user_id = ? AND ziel_fach IS NULL AND status = 'offen'", person, o.fach, o.kindUserId)) return "vorhanden";
  schreibe(
    roh,
    "INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, ziel_fach, text, status) VALUES (?, ?, ?, ?, ?, NULL, ?, 'offen')",
    crypto.randomUUID(), o.jetzt, person, o.fach, o.kindUserId, o.text ? o.text.slice(0, VORSCHLAG_MAX_ZEICHEN) : null,
  );
  return "angelegt";
}
