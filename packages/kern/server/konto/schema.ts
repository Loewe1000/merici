// Schema des gemeinsamen Kontos: Tabellen konto__* in der Gesamtdatei (Plan einheitliche Anmeldung, 2.2). Additiv: Fach-Tabellen und
// Fach-IDs bleiben unberührt, es entstehen nur Tabellen mit dem Präfix konto__. Sie stehen nie im Register (fach-db/register.ts);
// angelegt wird über roh() derselben Verbindung. Wer die erste Verbindung nach dem Einschalten öffnet, legt sie an, alle anderen
// Fächer finden sie vor (IF NOT EXISTS, je Öffnen idempotent, unabhängig von der Schema-Version der Fächer).
//
// Nur mit KONTO_SCHICHT=an, nur mit mindestens zwei Fächern in FAECHER und nur auf einer Gesamtdatei (FachDatabase). Sonst passiert
// nichts: kein Schema, kein Eintrag, das Verhalten ist wie vorher.
//
// Fehler: Existiert konto__* schon (Sperren und Abmelde-Marken könnten darin stehen), ist ein Fehler hier fatal (wirft): lieber ganz
// aus als ohne Sperren. Existiert es noch nicht (erstes Einschalten), fängt die Funktion den Fehler selbst ab: Schicht bleibt aus,
// Fehlerzeile im Protokoll, das Fach startet.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { eine, inTransaktion, kontoFach, kontoRoh, kontoSchemaDa, schreibe, type KontoRoh } from "./db.ts";
import { kontoLeerlaufUngueltig, kontoSchichtAktiv, kontoSitzungAn } from "./schalter.ts";
import { deckelBevorstehend, merkeEinschaltstichtag } from "./deckel.ts";

/**
 * Stand des Konto-Schemas (konto__meta, Schlüssel schema_version). 2: konto__schul_einstellung (Paket 17.3). 3: konto__person_einstellung (Paket 17.5).
 * 4: konto__mcp_schluessel (Paket 17.6).
 * Der Stand steigt beim Öffnen von selbst (nur nach oben, auch ohne KONTO_VERWALTUNG); ein älterer Code bricht bei einem neueren Stand ab. Rückweg auf ein
 * älteres Image also nur, wenn man vorher schema_version in konto__meta von Hand auf dessen Stand setzt (die Tabellen dürfen bleiben, der alte Code kennt
 * sie nicht; die Einstellungen der Personen stehen zusätzlich in user_prefs jedes Fachs).
 */
export const KONTO_SCHEMA_VERSION = 4;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS konto__meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Eine Person kann je Fach eine Fach-Person haben. Kein Name: der Name wird immer aus der Fach-Zeile gelesen.
CREATE TABLE IF NOT EXISTS konto__person (
  id          TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL,
  merged_into TEXT REFERENCES konto__person(id) ON DELETE SET NULL,
  state       TEXT NOT NULL DEFAULT 'aktiv' CHECK (state IN ('aktiv', 'gesperrt'))
);

-- Welche Fach-Person (Fach, users.id) gehört zu welcher Person. rolle und stand nur zur Anzeige und für den Zweifelsfall
-- „Rolle verschieden“, nie alleinige Grundlage einer Berechtigung.
CREATE TABLE IF NOT EXISTS konto__zuordnung (
  fach         TEXT NOT NULL,
  user_id      TEXT NOT NULL,
  person_id    TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  quelle       TEXT NOT NULL DEFAULT 'auto' CHECK (quelle IN ('auto', 'manuell')),
  rolle        TEXT NOT NULL CHECK (rolle IN ('teacher', 'student')),
  stand        TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  created_by   TEXT,
  claims_stand TEXT,
  PRIMARY KEY (fach, user_id),
  UNIQUE (person_id, fach)
);

-- Je Fach-Person eine Zeile mit den Kennungen des Anmeldeanbieters. Nur für Logins über den Umgebungs-IServ.
CREATE TABLE IF NOT EXISTS konto__identitaet (
  person_id  TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  fach       TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  aussteller TEXT NOT NULL,
  sub        TEXT NOT NULL,
  iserv_uuid TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE (fach, user_id),
  UNIQUE (fach, aussteller, sub),
  UNIQUE (fach, iserv_uuid)
);
CREATE INDEX IF NOT EXISTS konto__identitaet_person ON konto__identitaet(person_id);
CREATE INDEX IF NOT EXISTS konto__identitaet_uuid ON konto__identitaet(iserv_uuid);
CREATE INDEX IF NOT EXISTS konto__identitaet_sub ON konto__identitaet(aussteller, sub);

-- Konto-Sitzungen (Cookie __Host-mer_session, kommt mit der Konto-Sitzung; hier nur die Tabelle)
CREATE TABLE IF NOT EXISTS konto__sitzung (
  id_hash         TEXT PRIMARY KEY,
  person_id       TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  created_at      TEXT NOT NULL,
  expires_at      TEXT NOT NULL,
  renewed_at      TEXT NOT NULL,
  sliding         INTEGER NOT NULL DEFAULT 1,
  stille_versuche TEXT,
  uuid            TEXT,
  per_code        INTEGER NOT NULL DEFAULT 0,
  code_id         TEXT,
  fach_code       TEXT,
  aktiv_am        TEXT,
  geraet          TEXT
);
CREATE INDEX IF NOT EXISTS konto__sitzung_person ON konto__sitzung(person_id);
CREATE INDEX IF NOT EXISTS konto__sitzung_ablauf ON konto__sitzung(expires_at);

-- Herkunft der Fach-Sitzungen (Paket 19, konto/leerlauf.ts): sitzung ist die Konto-Sitzung (id_hash), aus der die Fach-Sitzung entstand oder zu der
-- sie gehört. Endet die Konto-Sitzung (Abmelden, Leerlauf, Ablauf), gilt die Fach-Sitzung nicht mehr. sitzung NULL: Anmeldung ohne Konto-Person (Code nur
-- für ein Fach, Einladung, lokaler Admin) oder aus der Zeit vor der Konto-Sitzung; dann stehen die letzte Eingabe (aktiv_am) und das Gerät hier. Bewusst
-- kein Fremdschlüssel: Die Zeile muss die gelöschte Konto-Sitzung überdauern, sonst gälte die Fach-Sitzung wieder. Nur Hashes, kein Personenbezug;
-- jedes Fach räumt die Zeilen seiner verschwundenen Fach-Sitzungen im Aufräumlauf weg.
CREATE TABLE IF NOT EXISTS konto__fach_sitzung (
  fach     TEXT NOT NULL,
  id_hash  TEXT NOT NULL,
  sitzung  TEXT,
  aktiv_am TEXT,
  geraet   TEXT,
  PRIMARY KEY (fach, id_hash)
);

-- Push-Abo und die Anmeldung, in der es zuletzt angemeldet wurde (Paket 19): Endet sie durch Abmelden oder Leerlauf, endet das Abo dieses Geräts vor dem
-- nächsten Versand (konto/push-pruefung.ts, push-konto.ts), auch in den Fächern, deren Abo der Browser beim Abmelden nicht erreicht. fach '' = Merici-App.
-- anmeldung: id_hash der Konto-Sitzung oder „<fach>:<id_hash>“ einer Fach-Sitzung ohne Konto-Sitzung. endpoint_hash: SHA-256 des Endpunkts.
CREATE TABLE IF NOT EXISTS konto__abo_anmeldung (
  fach          TEXT NOT NULL,
  endpoint_hash TEXT NOT NULL,
  anmeldung     TEXT NOT NULL,
  beendet       INTEGER NOT NULL DEFAULT 0,
  updated_at    TEXT NOT NULL,
  PRIMARY KEY (fach, endpoint_hash)
);
CREATE INDEX IF NOT EXISTS konto__abo_anmeldung_anmeldung ON konto__abo_anmeldung(anmeldung);

-- Marke für „Überall abmelden“ und „Sperren“: eine Zeile je Person (Upsert, kein Protokoll)
CREATE TABLE IF NOT EXISTS konto__abmeldung (
  person_id TEXT PRIMARY KEY REFERENCES konto__person(id) ON DELETE CASCADE,
  zeit      TEXT NOT NULL
);

-- Zweifelsfälle und Entscheidungen. abgelehnt und getrennt sind eine Sperrliste: Der Login verknüpft ein solches Paar nie automatisch.
-- Gebunden an Identitätsschlüssel (schluessel_*: u:<iserv_uuid> oder s:<aussteller>:<sub>), nicht an users.id. hash_* ist der gesalzene
-- SHA-256 (Salz: konto__meta.sperr_salz) von Fach und Schlüssel; beim Löschen einer Fach-Person bleibt nur der Hash.
CREATE TABLE IF NOT EXISTS konto__verknuepfung_vorschlag (
  id              TEXT PRIMARY KEY,
  created_at      TEXT NOT NULL,
  fach_a          TEXT NOT NULL,
  user_a          TEXT,
  schluessel_a    TEXT,
  fach_b          TEXT NOT NULL,
  user_b          TEXT,
  schluessel_b    TEXT,
  grund           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'offen' CHECK (status IN ('offen', 'bestaetigt', 'abgelehnt', 'getrennt')),
  entschieden_von TEXT,
  entschieden_am  TEXT,
  hash_a          TEXT,
  hash_b          TEXT,
  verfaellt_am    TEXT
);
CREATE INDEX IF NOT EXISTS konto__vorschlag_status ON konto__verknuepfung_vorschlag(status);
CREATE INDEX IF NOT EXISTS konto__vorschlag_hash ON konto__verknuepfung_vorschlag(hash_a, hash_b);

-- Ereignisse (Zusammenführen, Trennen, Sperren, Kennung geändert); nur Konto-IDs (dazu von_person_id, unten nachgetragen), Fachname und eine Zahl
CREATE TABLE IF NOT EXISTS konto__audit (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  zeit      TEXT NOT NULL,
  art       TEXT NOT NULL,
  person_id TEXT REFERENCES konto__person(id) ON DELETE SET NULL,
  fach      TEXT,
  zahl      INTEGER
);
CREATE INDEX IF NOT EXISTS konto__audit_zeit ON konto__audit(zeit);

-- Nachweise der Migration (nur Zahlen und Hash über sortierte Tripel)
CREATE TABLE IF NOT EXISTS konto__migration (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  zeit         TEXT NOT NULL,
  lauf         TEXT NOT NULL,
  fach         TEXT,
  probelauf    INTEGER NOT NULL DEFAULT 0,
  soll_personen INTEGER,
  zuordnungen  INTEGER,
  verknuepft   INTEGER,
  vorschlaege  INTEGER,
  tripel_hash  TEXT
);

-- Klassenschlüssel für die Klassenlehrkraft-Zuordnung: nur Name und Jahrgang, keine Mitglieder
CREATE TABLE IF NOT EXISTS konto__klasse (
  gruppen_key     TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  jahrgang        INTEGER,
  zuletzt_gesehen TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS konto__klassenlehrkraft (
  id                  TEXT PRIMARY KEY,
  gruppen_key         TEXT NOT NULL,
  person_id           TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  schuljahr           INTEGER NOT NULL,
  status              TEXT NOT NULL CHECK (status IN ('beantragt', 'aktiv', 'abgelehnt', 'beendet')),
  quelle              TEXT NOT NULL CHECK (quelle IN ('selbst', 'admin', 'liste')),
  gesetzt_am          TEXT NOT NULL,
  bestaetigt_von      TEXT,
  bestaetigt_am       TEXT,
  gueltig_bis         TEXT,
  antragsteller_name  TEXT,
  klasse_name         TEXT
);
CREATE INDEX IF NOT EXISTS konto__klassenlehrkraft_klasse ON konto__klassenlehrkraft(gruppen_key, status);
CREATE INDEX IF NOT EXISTS konto__klassenlehrkraft_person ON konto__klassenlehrkraft(person_id, status);

CREATE TABLE IF NOT EXISTS konto__klassenlehrkraft_kind (
  id                  TEXT PRIMARY KEY,
  lehrkraft_person_id TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  kind_person_id      TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  schuljahr           INTEGER NOT NULL,
  status              TEXT NOT NULL CHECK (status IN ('beantragt', 'aktiv', 'abgelehnt', 'beendet')),
  begruendung         TEXT,
  gesetzt_am          TEXT NOT NULL,
  bestaetigt_von      TEXT,
  gueltig_bis         TEXT,
  kind_name           TEXT
);
CREATE INDEX IF NOT EXISTS konto__klassenlehrkraft_kind_lehrkraft ON konto__klassenlehrkraft_kind(lehrkraft_person_id, status);
CREATE INDEX IF NOT EXISTS konto__klassenlehrkraft_kind_kind ON konto__klassenlehrkraft_kind(kind_person_id);

-- Zusätzliche Rechte für die fachübergreifenden Ansichten (Schulzahlen, Plattform-Admin-Ansicht), sofort widerrufbar
CREATE TABLE IF NOT EXISTS konto__recht (
  person_id     TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  recht         TEXT NOT NULL CHECK (recht IN ('schulzahlen', 'ansicht-admin')),
  vergeben_von  TEXT,
  vergeben_am   TEXT NOT NULL,
  widerrufen_am TEXT,
  PRIMARY KEY (person_id, recht, vergeben_am)
);

-- Zugriffe auf die fachübergreifenden Ansichten: eine Zeile je (Lehrkraft, Art, Gegenstand, Tag) mit Zähler, keine Inhalte
CREATE TABLE IF NOT EXISTS konto__zugriff (
  person_id  TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  art        TEXT NOT NULL,
  gegenstand TEXT NOT NULL,
  tag        TEXT NOT NULL,
  zaehler    INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (person_id, art, gegenstand, tag)
);

-- Zweitbestätigung (Plan 2.5 c, 2.6): eine heikle Operation wartet, bis eine ZWEITE Plattform-Admin-Person sie bestätigt. Nur Operationsart
-- und Parameter (Person-IDs, Schalter), nie Namen. Verfällt nach 24 Stunden; entschiedene Zeilen gehen nach 180 Tagen (Aufräumlauf).
-- angefragt_von: ON DELETE CASCADE. Wird die anfragende Person gelöscht (Löschkette, Aufräumlauf, konten-loeschen), verschwindet ihre Zeile
-- samt dem Nachweis, wer angefragt hat. Das ist gewollt: Eine Freigabe ohne Anfragende ist nicht mehr ausführbar (die zweite Person darf
-- nichts mehr bestätigen, dessen Urheber fehlt), der Nachweis der ausgeführten Operation steht in konto__audit.
-- entschieden_von: bewusst KEIN Fremdschlüssel. Die entscheidende Person darf wegfallen, ohne die entschiedene Zeile zu verändern; der
-- Aufräumlauf setzt entschieden_von dann auf NULL (die ID ist ein Pseudonym und lebt höchstens bis zur Frist von 180 Tagen).
CREATE TABLE IF NOT EXISTS konto__freigabe (
  id              TEXT PRIMARY KEY,
  art             TEXT NOT NULL,
  parameter       TEXT NOT NULL,
  angefragt_von   TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  angefragt_am    TEXT NOT NULL,
  verfaellt_am    TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'offen' CHECK (status IN ('offen', 'ausgefuehrt', 'abgelehnt', 'zurueckgenommen', 'verfallen')),
  entschieden_von TEXT,
  entschieden_am  TEXT
);
CREATE INDEX IF NOT EXISTS konto__freigabe_status ON konto__freigabe(status, verfaellt_am);

-- Antrag einer Lehrkraft, ein Kind ihres Fachs mit einer Fach-Person in einem anderen Fach zu verknüpfen (Plan 2.6): reiner Freitext ohne
-- Gegenstück-Auswahl und ohne Wirkung, die Plattform-Admins suchen das Gegenstück selbst. Kein Name in dieser Tabelle (2.2): Das Kind steht
-- als Griff (fach, kind_user_id), seinen Namen liest die Verwaltung zur Anfragezeit aus der Fach-Zeile. Die Ausnahme „zwei Textfelder mit
-- Namen“ (2.2, 5.1) gilt nur für den Klassenlehrkraft-Antrag (konto__klassenlehrkraft, konto__klassenlehrkraft_kind), nicht hier.
-- Der Freitext kann von Hand geschriebene Namen enthalten: Er wird bei der Entscheidung auf NULL gesetzt. Der Griff fällt mit dem Kind weg
-- (Löschkette); entschiedene Anträge (ohne Text) gehen 30 Tage nach der Entscheidung, offene 90 Tage nach dem Anlegen (Aufräumlauf).
CREATE TABLE IF NOT EXISTS konto__antrag (
  id              TEXT PRIMARY KEY,
  created_at      TEXT NOT NULL,
  person_id       TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  fach            TEXT NOT NULL,
  kind_user_id    TEXT NOT NULL,
  ziel_fach       TEXT,
  text            TEXT,
  status          TEXT NOT NULL DEFAULT 'offen' CHECK (status IN ('offen', 'erledigt', 'abgelehnt', 'zurueckgenommen')),
  entschieden_von TEXT,
  entschieden_am  TEXT
);
CREATE INDEX IF NOT EXISTS konto__antrag_status ON konto__antrag(status, created_at);
CREATE INDEX IF NOT EXISTS konto__antrag_kind ON konto__antrag(fach, kind_user_id);

-- Anmeldecodes der Konto-Person (Paket 15): ein Code öffnet alle Fächer, in denen die Person als Kind zugeordnet ist. Nur der HMAC
-- (Geheimnis KONTO_CODE_GEHEIMNIS aus der Umgebung, gleich für alle Fächer, nie in der Datenbank) und der verschlüsselte Code für den
-- Nachdruck, kein Name. Ausgestellt von
-- einer Lehrkraft (Fach und users.id in diesem Fach); je Kind und Lehrkraft höchstens ein gültiger Code, Codes verschiedener Lehrkräfte
-- gelten nebeneinander. Fällt mit der Person weg (Löschkette); Sperre und Zurückziehen setzen zurueckgezogen_am.
CREATE TABLE IF NOT EXISTS konto__login_code (
  id                TEXT PRIMARY KEY,
  code_hash         TEXT NOT NULL UNIQUE,
  code_enc          TEXT,
  person_id         TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  ausgestellt_fach  TEXT NOT NULL,
  ausgestellt_von   TEXT NOT NULL,
  ausgestellt_am    TEXT NOT NULL,
  laeuft_ab         TEXT NOT NULL,
  zurueckgezogen_am TEXT,
  zuletzt_genutzt   TEXT
);
CREATE INDEX IF NOT EXISTS konto__login_code_person ON konto__login_code(person_id);
CREATE INDEX IF NOT EXISTS konto__login_code_von ON konto__login_code(ausgestellt_fach, ausgestellt_von);

-- Fach-Sitzungen, die aus einer Code-Anmeldung entstanden sind (Fach, Hash der Fach-Sitzung, Code): Wird der Code zurückgezogen, verwirft
-- jedes Fach seine Sitzung beim nächsten Laden. code_id: Code der Konto-Person; fach_code: alter Fach-Code („fach:login_codes.id“), sein
-- Zurückziehen im Fach setzt verworfen. Nur bis zum Ablauf.
CREATE TABLE IF NOT EXISTS konto__code_sitzung (
  fach       TEXT NOT NULL,
  id_hash    TEXT NOT NULL,
  code_id    TEXT,
  expires_at TEXT NOT NULL,
  fach_code  TEXT,
  verworfen  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (fach, id_hash)
);
CREATE INDEX IF NOT EXISTS konto__code_sitzung_code ON konto__code_sitzung(code_id);

-- Mitteilungen der Merici-App als Ganzes (Paket 16): ein Push-Abo des Wurzel-Service-Workers (/sw.js, Bereich /), gehört zur Konto-Person,
-- nicht zu einem Fach. faecher: die gewählten Fächer (kommagetrennt); nur aus diesen kommt etwas an. Kein Name, nur der Gerätename
-- („iPad, Safari“). Fällt mit der Person weg (Löschkette), Sperre löscht alle Abos der Person, die Abmelde-Marke die älteren.
-- schluessel: Kennung des öffentlichen Schlüssels (VAPID) bei der Anmeldung. Nach einem neuen KONTO_CODE_GEHEIMNIS passt sie nicht mehr; solche
-- Abos nähme der Push-Dienst nicht mehr an (403), sie fallen vor dem Versand und beim Aufräumen weg.
CREATE TABLE IF NOT EXISTS konto__push_abo (
  id         TEXT PRIMARY KEY,
  person_id  TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  faecher    TEXT NOT NULL DEFAULT '',
  device     TEXT,
  schluessel TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_ok_at TEXT
);
CREATE INDEX IF NOT EXISTS konto__push_abo_person ON konto__push_abo(person_id);

-- Benachrichtigungen für alle Fächer zusammen, je Fach abweichend (Paket 16, Ergänzung): art wie die Arten der Fach-Einstellungen
-- (hausaufgaben, uebung …), fach NULL = alle Fächer. Gilt für alle Abos der Person. Fehlt eine Zeile, gilt die bisherige Einstellung im
-- Fach (Rückfallstufe, wird nie gelöscht). Fällt mit der Person weg.
CREATE TABLE IF NOT EXISTS konto__benachrichtigung (
  person_id  TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  art        TEXT NOT NULL,
  fach       TEXT,
  an         INTEGER NOT NULL CHECK (an IN (0, 1)),
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS konto__benachrichtigung_schluessel ON konto__benachrichtigung(person_id, art, COALESCE(fach, ''));

-- Schuleinstellungen für alle Fächer, je Fach abweichend (Paket 17.3, konto/schul-einstellung.ts): fach '' = alle Fächer (kein NULL im Schlüssel).
-- wert ist JSON. Schlüssel: schulname, ferien (nur alle Fächer), mitteilungen-standard, email-standard (auch je Fach). Die bisherigen Werte im Fach
-- (app_settings, school_holidays) bleiben als Rückfallstufe stehen und werden nie gelöscht. updated_by_person mit ON DELETE SET NULL: die Person darf
-- wegfallen, die Einstellung bleibt.
CREATE TABLE IF NOT EXISTS konto__schul_einstellung (
  schluessel        TEXT NOT NULL,
  fach              TEXT NOT NULL DEFAULT '',
  wert              TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  updated_by_person TEXT REFERENCES konto__person(id) ON DELETE SET NULL,
  PRIMARY KEY (schluessel, fach)
);

-- Einstellungen der Person für alle Fächer, je Fach abweichend (Paket 17.5, konto/person-einstellung.ts): fach '' = alle Fächer (kein NULL im Schlüssel).
-- Schlüssel: pad_layout, text_font, math_font, formula_notation, ton, tours_seen (Liste als JSON) und die Merkzeile erstbefuellt. Die Werte stehen
-- zusätzlich in user_prefs jedes Fachs (Rückfall, Rückweg). Fällt mit der Person weg (Löschkette); eine Sperre lässt sie stehen, liest sie aber nicht.
CREATE TABLE IF NOT EXISTS konto__person_einstellung (
  person_id  TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  schluessel TEXT NOT NULL,
  fach       TEXT NOT NULL DEFAULT '',
  wert       TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (person_id, schluessel, fach)
);

-- MCP-Schlüssel der Person für alle Fächer (Paket 17.6, konto/mcp-schluessel.ts): nur der SHA-256 des Schlüssels, Bereiche und Fächer mit Komma getrennt.
-- Widerrufene Zeilen löscht der Aufräumlauf nach 180 Tagen. Sperren und Trennen widerrufen, das Löschen der Person nimmt sie mit.
CREATE TABLE IF NOT EXISTS konto__mcp_schluessel (
  id           TEXT PRIMARY KEY,
  person_id    TEXT NOT NULL REFERENCES konto__person(id) ON DELETE CASCADE,
  hash         TEXT NOT NULL UNIQUE,
  scopes       TEXT NOT NULL,
  faecher      TEXT NOT NULL,
  name         TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  last_used_at TEXT,
  revoked_at   TEXT
);
CREATE INDEX IF NOT EXISTS konto__mcp_schluessel_person ON konto__mcp_schluessel(person_id);
`;

/** Namen aller Konto-Tabellen (Reihenfolge der Anlage); die Abnahme prüft, dass genau diese entstehen */
export const KONTO_TABELLEN = [
  "konto__meta",
  "konto__person",
  "konto__zuordnung",
  "konto__identitaet",
  "konto__sitzung",
  "konto__fach_sitzung",
  "konto__abo_anmeldung",
  "konto__abmeldung",
  "konto__verknuepfung_vorschlag",
  "konto__audit",
  "konto__migration",
  "konto__klasse",
  "konto__klassenlehrkraft",
  "konto__klassenlehrkraft_kind",
  "konto__recht",
  "konto__zugriff",
  "konto__freigabe",
  "konto__antrag",
  "konto__login_code",
  "konto__code_sitzung",
  "konto__push_abo",
  "konto__benachrichtigung",
  "konto__schul_einstellung",
  "konto__person_einstellung",
  "konto__mcp_schluessel",
] as const;

/** Spalten, die nach der ersten Fassung zu bestehenden Konto-Tabellen kamen (idempotent per ALTER TABLE) */
const NACHGETRAGENE_SPALTEN: { tabelle: string; spalte: string; typ: string }[] = [
  { tabelle: "konto__sitzung", spalte: "per_code", typ: "INTEGER NOT NULL DEFAULT 0" },
  { tabelle: "konto__sitzung", spalte: "code_id", typ: "TEXT" },
  { tabelle: "konto__sitzung", spalte: "fach_code", typ: "TEXT" },
  // Leerlauf (Paket 19): letzte echte Eingabe (NULL: noch keine Frist begonnen, sie beginnt mit der nächsten Anfrage) und Gerät („bleiben“ Haken „Auf
  // diesem Gerät angemeldet bleiben“, „app“ installierte App, NULL Browser ohne Haken). KONTO_SCHEMA_VERSION bleibt 4, auch mit konto__fach_sitzung und
  // konto__abo_anmeldung: Älterer Code nennt beim Einfügen seine Spalten und kennt die Tabellen nicht, er läuft nach einem Rückweg ohne Handgriff weiter.
  { tabelle: "konto__sitzung", spalte: "aktiv_am", typ: "TEXT" },
  { tabelle: "konto__sitzung", spalte: "geraet", typ: "TEXT" },
  { tabelle: "konto__code_sitzung", spalte: "fach_code", typ: "TEXT" },
  { tabelle: "konto__code_sitzung", spalte: "verworfen", typ: "INTEGER NOT NULL DEFAULT 0" },
  // Rolle der Einträge rolle-vergeben und rolle-entzogen (Paket 17.2), sonst NULL
  { tabelle: "konto__audit", spalte: "rolle", typ: "TEXT" },
  // Handelnde Person eines Eintrags (Paket 18.6): Konto-Person, „system“ oder NULL (nicht erfasst). Kein Fremdschlüssel, denn „system“ ist keine Person.
  // KONTO_SCHEMA_VERSION bleibt 4: Älterer Code kommt mit der zusätzlichen Spalte zurecht. Seine INSERTs in konto__audit nennen ihre Spalten (die neue
  // bleibt NULL), er liest die Tabelle nie mit „SELECT *“. Löscht er eine Person, bliebe nur ihre Kennung als handelnde Person stehen; das holt
  // der nächste Aufräumlauf dieses Codes nach (bereinigen.ts).
  { tabelle: "konto__audit", spalte: "von_person_id", typ: "TEXT" },
];

/**
 * Schema, Version und Salz der Sperrmarken, ohne eigene Transaktion: für Aufrufer, die schon eine halten (das Werkzeug legt das Schema und
 * die Personen von konten-verknuepfen in EINER Transaktion an). Idempotent.
 */
export function kontoSchemaInTransaktion(roh: KontoRoh) {
  roh.exec(SCHEMA);
  for (const { tabelle, spalte, typ } of NACHGETRAGENE_SPALTEN) {
    const da = (roh.prepare(`PRAGMA table_info(${tabelle})`).all() as { name: string }[]).some((s) => s.name === spalte);
    if (!da) roh.exec(`ALTER TABLE ${tabelle} ADD COLUMN ${spalte} ${typ}`);
  }
  schreibe(roh, "INSERT OR IGNORE INTO konto__meta (key, value) VALUES ('schema_version', ?)", String(KONTO_SCHEMA_VERSION));
  // neue Tabellen sind angelegt: Stand anheben (nur nach oben; ein höherer Stand bleibt stehen und bricht unten ab)
  schreibe(roh, "UPDATE konto__meta SET value = ? WHERE key = 'schema_version' AND CAST(value AS INTEGER) < ?", String(KONTO_SCHEMA_VERSION), KONTO_SCHEMA_VERSION);
  // Das Geheimnis der Codes für alle Fächer liegt nie in der Datenbank (KONTO_CODE_GEHEIMNIS, schalter.ts); ein Wert aus einer frühen Entwicklungsfassung fällt weg
  schreibe(roh, "DELETE FROM konto__meta WHERE key = 'code_geheimnis'");
  // Salz der Sperrmarken: je Installation einmal, nie überschrieben (kein Fach-Geheimnis, sonst machte dessen Wechsel die Marken unlesbar)
  schreibe(roh, "INSERT OR IGNORE INTO konto__meta (key, value) VALUES ('sperr_salz', ?)", crypto.randomBytes(32).toString("hex"));
  const stand = Number(eine<{ value: string }>(roh, "SELECT value FROM konto__meta WHERE key = 'schema_version'")?.value);
  if (!(stand <= KONTO_SCHEMA_VERSION)) throw new Error(`Das Konto-Schema steht auf Version ${stand}, dieser Code kennt nur ${KONTO_SCHEMA_VERSION}.`);
}

function lege(roh: KontoRoh) {
  inTransaktion(roh, () => kontoSchemaInTransaktion(roh));
}

/**
 * Spalten der stillen Anmeldung in oidc_flows (Plan 2.4): `stille` (1 nur bei einer Zeile aus dem Klick-Dialog, die Flow-ID ist das
 * Einmal-Token), `ruecksprung_fach` und `ruecksprung_pfad` (Ziel nach der Rückkehr, nur das eigene Fach und ein fester Pfad),
 * `erwartete_person` (Konto-Person, die den Dialog ausgelöst hat). Idempotent per ALTER TABLE wie provider_id, purpose und actor_id
 * (sso-schema.ts), aber hier und nicht in ensureSsoSchema: Die Spalten entstehen nur mit eingeschalteter Konto-Schicht, ohne sie bleibt
 * die Fach-Tabelle unverändert. oidc_flows ist eine Fach-Tabelle (Verbindung db, nicht roh). Gibt es die Tabelle nicht, geschieht nichts.
 */
export const STILLE_FLOW_SPALTEN = ["stille", "ruecksprung_fach", "ruecksprung_pfad", "erwartete_person"] as const;

/**
 * Spalte der Wahl „Auf diesem Gerät angemeldet bleiben“ (oder installierte App) in oidc_flows (Paket 19): Sie überdauert so den Umweg über den Anbieter.
 * Nicht Teil von STILLE_FLOW_SPALTEN: Die stille Anmeldung hängt nicht an ihr.
 */
export const GERAET_FLOW_SPALTE = "geraet";

function legeFlowSpaltenAn(db: DatabaseSync) {
  const vorhanden = (db.prepare("PRAGMA table_info(oidc_flows)").all() as { name: string }[]).map((s) => s.name);
  if (!vorhanden.length) return;
  for (const name of [...STILLE_FLOW_SPALTEN, GERAET_FLOW_SPALTE]) {
    if (vorhanden.includes(name)) continue;
    try {
      db.exec(`ALTER TABLE oidc_flows ADD COLUMN ${name} ${name === "stille" ? "INTEGER" : "TEXT"}`);
    } catch (fehler) {
      // ein anderer Worker war schneller (gleichzeitiger Start): dann ist die Spalte da
      if (!/duplicate column/i.test((fehler as Error).message)) throw fehler;
    }
  }
}

/** Hat oidc_flows (dieses Fachs) die Spalten der stillen Anmeldung? */
export function stilleFlowSpaltenDa(db: DatabaseSync): boolean {
  const vorhanden = (db.prepare("PRAGMA table_info(oidc_flows)").all() as { name: string }[]).map((s) => s.name);
  return STILLE_FLOW_SPALTEN.every((name) => vorhanden.includes(name));
}

/**
 * Sperre nach dem Rückweg (Plan 4.4): konten-zurueck setzt in merici_meta (Plattform-Tabelle, kein Fach, kein konto__) den Schlüssel
 * `konto_rueckweg`. Solange er steht, legt kein Start das Konto-Schema neu an, auch nicht mit KONTO_SCHICHT=an: Sonst entstünde ein leeres
 * Schema mit neuem sperr_salz, Logins legten sofort neue Personen an, die Sperrliste fehlte und getrennte Paare würden über Rang 1 wieder
 * verbunden, bevor konten-import die Entscheidungen zurückspielt (der dann mit „salz“ scheitern kann). Aufgehoben wird die Sperre nur von
 * einem ausdrücklichen Echtlauf im Stillstand: konten-import (legt das Schema selbst an und spielt die Entscheidungen ein), konten-verknuepfen
 * --ausfuehren (der Import danach führt zusammen) oder `merici-daten konten-rueckweg-aufheben` (ein bewusster Neubeginn ohne die alten Entscheidungen).
 */
export const RUECKWEG_MARKE = "konto_rueckweg";

const metaDa = (roh: KontoRoh) => !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'merici_meta'");

/** Zeitpunkt des Rückwegs, wenn die Sperre steht, sonst null */
export function rueckwegMarke(roh: KontoRoh): string | null {
  if (!metaDa(roh)) return null;
  return eine<{ value: string }>(roh, "SELECT value FROM merici_meta WHERE key = ?", RUECKWEG_MARKE)?.value ?? null;
}

/** Setzt die Sperre (in der Transaktion des Aufrufers) */
export function setzeRueckwegMarke(roh: KontoRoh, jetzt: string) {
  roh.exec("CREATE TABLE IF NOT EXISTS merici_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  schreibe(roh, "INSERT INTO merici_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", RUECKWEG_MARKE, jetzt);
}

/** Hebt die Sperre auf; liefert true, wenn sie stand */
export function hebeRueckwegMarkeAuf(roh: KontoRoh): boolean {
  if (!metaDa(roh)) return false;
  return Number(schreibe(roh, "DELETE FROM merici_meta WHERE key = ?", RUECKWEG_MARKE).changes) > 0;
}

/**
 * Legt das Konto-Schema an, wenn die Schicht eingeschaltet ist (KONTO_SCHICHT=an, mindestens zwei Fächer in FAECHER, das eigene Fach
 * dabei) und die Verbindung eine Fach-Verbindung auf einer Gesamtdatei ist. Idempotent, bei jedem Öffnen aufrufbar.
 * Liefert true, wenn das Konto-Schema danach vorhanden und nutzbar ist.
 */
export function ensureKontoSchema(db: DatabaseSync, env: Record<string, string | undefined> = process.env, log: (zeile: string) => void = (z) => console.error(z)): boolean {
  const fach = kontoFach(db);
  if (!fach || !kontoSchichtAktiv(fach, env)) return false;
  const roh = kontoRoh(db)!;
  const vorhanden = kontoSchemaDa(roh);
  if (!vorhanden) {
    const rueckweg = rueckwegMarke(roh);
    if (rueckweg) {
      log(`[konto] Nach dem Rückweg vom ${rueckweg} wird das Konto-Schema nicht neu angelegt, die Konto-Schicht bleibt aus. Erst konten-import im Stillstand (oder bewusst neu beginnen: merici-daten konten-rueckweg-aufheben), dann neu starten.`);
      return false;
    }
  }
  try {
    lege(roh);
  } catch (fehler) {
    // konto__* gibt es schon: Sperren und Marken könnten darin stehen, ein Weiterlaufen ohne Prüfung wäre unsicher. Der Fehler zählt.
    if (vorhanden) throw fehler;
    log(`[konto] Konto-Schema konnte nicht angelegt werden, die Konto-Schicht bleibt aus: ${(fehler as Error).message}`);
    return false;
  }
  if (kontoSitzungAn(fach, env) && kontoLeerlaufUngueltig(env)) {
    log(`[konto] KONTO_LEERLAUF_MINUTEN ist keine ganze Zahl von 1 bis 1440: Das Abmelden nach Inaktivität bleibt aus.`);
  }
  // Stichtag des Deckels alter Fach-Sitzungen (konto/deckel.ts): beim ersten Start mit KONTO_SITZUNG=an, nie überschrieben
  if (kontoSitzungAn(fach, env)) {
    try {
      const neu = merkeEinschaltstichtag(roh, fach);
      const ab = deckelBevorstehend(roh, fach);
      if (neu) log(`[konto] Einschaltstichtag für ${fach} gesetzt: Alte Fach-Sitzungen ohne Zuordnung laufen spätestens 30 Tage danach ab${ab ? ` (am ${ab})` : ""}.`);
      else if (ab) log(`[konto] ${fach}: Am ${ab} laufen alte Fach-Sitzungen ohne Zuordnung ab (Deckel). Wer dann noch so angemeldet ist, meldet sich einmal neu an; Lehrkräfte vorher erinnern.`);
    } catch (fehler) {
      log(`[konto] Einschaltstichtag für ${fach} konnte nicht geschrieben werden (der Deckel alter Fach-Sitzungen beginnt beim nächsten Start): ${(fehler as Error).message}`);
    }
  }
  // Die Spalten der stillen Anmeldung sind kein Teil der Sperr- und Abmelde-Prüfung: Scheitern sie, läuft die Schicht weiter, nur die
  // stille Anmeldung bleibt aus (wer sie nutzt, fragt stilleFlowSpaltenDa), und die Zeile im Protokoll sagt es.
  try {
    legeFlowSpaltenAn(db);
  } catch (fehler) {
    log(`[konto] Die Spalten der stillen Anmeldung in oidc_flows konnten nicht angelegt werden, die stille Anmeldung bleibt aus: ${(fehler as Error).message}`);
  }
  return true;
}

/** Ist das Konto-Schema in dieser Datei vorhanden? (für den Login-Schritt: ohne Schema nichts schreiben) */
export function kontoSchemaBereit(db: DatabaseSync): boolean {
  const roh = kontoRoh(db);
  return !!roh && kontoSchemaDa(roh);
}
