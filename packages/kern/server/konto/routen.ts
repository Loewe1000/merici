// Konto-Schnittstelle je Fach (Plan 3.5): GET /api/konto/me (ohne Fachdaten, für die Startseite des Verteilers und „Mein Konto“),
// POST /api/konto/abmelden-ueberall und der Zustand „Konto-Sitzung ohne Zuordnung“ für GET /api/me (401 mit Code no-assignment).
// Ohne laufende Konto-Schicht (Standard) tut nichts davon etwas: /me liefert dann schicht=false, kein 401 mit besonderem Code.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError } from "../errors.ts";
import type { KeineZuordnung, KontoFach, KontoMe } from "../../src/shared/konto-types.ts";
import { alle } from "./db.ts";
import { personDerFachPerson } from "./personen.ts";
import { meldeAb } from "./abmelden.ts";
import { kontoUebersichtAn } from "./schalter.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

/** Fächer, in denen die Person ein Konto hat, in fester Reihenfolge des Fachschlüssels; nurKind: nur Zuordnungen als Kind (Code-Sitzung, Paket 15) */
export function faecherDerPerson(k: KontoKontext, personId: string, nurKind = false): KontoFach[] {
  return alle<{ fach: string; rolle: string }>(k.roh, "SELECT fach, rolle FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", personId).filter((z) => !nurKind || z.rolle === "student").map((z) => ({
    fach: z.fach,
    rolle: z.rolle === "teacher" ? "teacher" : "student",
    hier: z.fach === k.fach,
    pfad: `/${z.fach}/`,
  }));
}

/**
 * Zustand der Anfrage für GET /api/konto/me. `fachUserId`: users.id der Fach-Person, wenn loadSession eine gefunden hat, sonst null.
 * Fail-closed wie die anderen Prüfungen (Scheitern gibt 503).
 */
export function kontoMe(db: DatabaseSync, c: Context, fachUserId: string | null, secure: boolean, env: Umgebung = process.env): KontoMe {
  return kontoPruefung(() => {
    const k = kontoKontext(db, secure, env);
    if (!k) return { schicht: false, sitzungAn: false, angemeldet: fachUserId !== null, faecher: [] };
    let person = fachUserId ? personDerFachPerson(k.roh, k.fach, fachUserId) : null;
    // Code-Sitzung (Paket 15): nur die Fächer als Kind. Eine Fach-Sitzung aus einem Code gehört nie zu einer Person mit Lehrkraft-Zuordnung
    // (entscheideZugang verwirft sie, codeFachSitzungVerworfen), deshalb reicht die Konto-Sitzung hier nur ohne Fach-Person.
    let perCode = false;
    if (!person && k.sitzungAn) {
      const sitzung = kontoSitzungDesBrowsers(k, c);
      person = sitzung?.personId ?? null;
      perCode = !!sitzung?.perCode;
    }
    return { schicht: true, sitzungAn: k.sitzungAn, angemeldet: fachUserId !== null || person !== null, faecher: person ? faecherDerPerson(k, person, perCode) : [] };
  });
}

/**
 * Für GET /api/me, wenn niemand im Fach angemeldet ist: Hat dieser Browser eine gültige Konto-Sitzung, aber keine frische Zuordnung in
 * diesem Fach, antwortet das Fach 401 mit Code no-assignment und der Liste der Fächer. Alte Tabs und Service Worker sehen weiter das
 * gewohnte 401. Ohne Konto-Sitzung (oder ohne Schicht) tut die Funktion nichts.
 */
export function werfeKeineZuordnung(db: DatabaseSync, c: Context, secure: boolean, env: Umgebung = process.env): void {
  const faecher = kontoPruefung(() => {
    const k = kontoKontext(db, secure, env);
    if (!k || !k.sitzungAn) return null;
    const sitzung = kontoSitzungDesBrowsers(k, c);
    // Code-Sitzung (Paket 15): kein Fach ohne Zuordnung, also auch kein „Fach öffnen“; das Fach antwortet wie ohne Anmeldung
    return sitzung && !sitzung.perCode ? faecherDerPerson(k, sitzung.personId) : null;
  });
  if (!faecher) return;
  const koerper: Omit<KeineZuordnung, "error" | "code"> = { faecher };
  throw new HttpError(401, "Du bist angemeldet, hast in diesem Fach aber noch keinen Zugang. Öffne das Fach mit „Fach öffnen“.", { code: "no-assignment", ...koerper });
}

export interface KontoRoutenAbhaengigkeiten {
  db: DatabaseSync;
  secure: boolean;
  /** users.id der angemeldeten Person dieser Anfrage oder null (die Sitzungsmiddleware des Fachs hat sie gesetzt) */
  userId: (c: Context) => string | null;
  /** Abmelden: Fach-Zeile und Cookies dieses Browsers löschen (destroySession des Fachs) */
  beendeSitzung: (c: Context) => void;
  /** Name des Fach-Cookies und PUBLIC_URL: mit beiden löscht das Abmelden das Cookie auch auf den Unterpfaden und die der anderen Fächer (konto/abmelden.ts) */
  fachCookie?: string;
  publicUrl?: string;
}

/** /api/konto/* */
export function kontoRouten(deps: KontoRoutenAbhaengigkeiten) {
  const app = new Hono();
  app.get("/me", (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(kontoMe(deps.db, c, deps.userId(c), deps.secure));
  });
  // „Abmelden überall“: alle Konto-Sitzungen der Person weg, Abmelde-Marke gesetzt (jedes Fach verwirft ältere Fach-Zeilen beim Laden)
  app.post("/abmelden-ueberall", (c) => {
    meldeAb(deps.db, c, { userId: deps.userId(c), secure: deps.secure, beende: deps.beendeSitzung, fachCookie: deps.fachCookie, publicUrl: deps.publicUrl });
    return c.json({ ok: true as const });
  });
  return app;
}

/**
 * Zusätze für GET /api/config: `kontoSitzung` (nur wenn dieses Fach Konto-Sitzungen annimmt, für den Hinweis „Du bleibst in allen Fächern
 * angemeldet“), `kontoUebersicht` (nur wenn KONTO_UEBERSICHT an ist und die Konto-Schicht läuft: der Menüeintrag „Klassenleitung“ und der Abschnitt
 * in „Mein Konto“) und `startUrl` (START_URL der Laufzeit, wirkt statt VITE_START_URL, wenn gesetzt). Ohne alles davon: leeres Objekt.
 * Keine Prüfung auf Fehler der Datenbank: Scheitert sie, fehlt das Feld (die Konfiguration muss immer antworten).
 */
export function konfigZusaetze(db: DatabaseSync, secure: boolean, env: Umgebung = process.env): { kontoSitzung?: true; kontoUebersicht?: true; startUrl?: string } {
  const aus: { kontoSitzung?: true; kontoUebersicht?: true; startUrl?: string } = {};
  try {
    const k = kontoKontext(db, secure, env);
    if (k?.sitzungAn) aus.kontoSitzung = true;
    if (k && kontoUebersichtAn(env)) aus.kontoUebersicht = true;
  } catch { /* ohne Feld */ }
  const start = (env.START_URL ?? "").trim();
  if (/^(https?:\/\/[^\s"'<>]+|\/[^\s"'<>/\\][^\s"'<>]*|\/)$/.test(start)) aus.startUrl = start;
  return aus;
}
