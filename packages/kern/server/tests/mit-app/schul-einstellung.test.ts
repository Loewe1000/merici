// Schuleinstellungen für alle Fächer mit Abweichung je Fach (Plan einheitliche Anmeldung, Paket 17.3): konto/schul-einstellung.ts, das Lesen in den
// Fächern (Schulname, Ferien, Standards der Mitteilungen und E-Mails) und /api/verwaltung/einstellungen (konto/einstellungen-routen.ts).
// Geprüft: Vorrang Umgebung > Fach-Zeile > alle Fächer > Wert des Fachs; ohne Konto-Schicht oder ohne KONTO_VERWALTUNG gilt nur der Wert des Fachs;
// Ferien in allen vier Fächern gleich und isSchoolDay richtig; ferien_lesen in zwei Fächern gleich; das Fach schreibt mit Schaltern nichts mehr und
// lässt seine alten Werte stehen; Fach-Admins ändern nur die Abweichung ihrer Fächer; Audit; ohne Schalter 404.
// Der Rückweg (konten-zurueck lässt die Fach-Werte stehen, Export und Import der Tabelle) steht in tests/konten-rueckweg.test.ts.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/schul-einstellung.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { Config } from "@app/server/config.ts";
import { HttpError } from "../../errors.ts";
import type { FachDatabase } from "../../fach-db/fach-database.ts";
import { configureCache, stampOf } from "../../cache.ts";
import { ferienAbgleichen, ferienAdminRoutes, liesFerien, listFachFerien, loadFerien, setFerienClock } from "../../ferien.ts";
import { artenDerTabelle } from "../../konto/einstellungen-routen.ts";
import { schulZeileGueltig } from "../../merge/konten-import.ts";
import { KINDER_MAIL_ARTEN } from "../../../src/shared/mail-types.ts";
import { getSetting, schoolNameOf, SETTING_SCHOOL_NAME } from "../../local-admin.ts";
import { ferienImZeitraum } from "../../mcp/aktivitaet.ts";
import { MAIL_KIND_INFO, MAIL_KINDS, recipientsWith, standardArten, standardFor } from "../../mail/prefs.ts";
import { mitteilungStandard } from "../../push/store.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { KONTO_SCHEMA_VERSION } from "../../konto/schema.ts";
import {
  artStandard, liesSchulEinstellung, ohneKinderArten, SchulEinstellungFehler, schulEinstellungGlobal, schulnameAusEinrichtung, setzeSchulEinstellung, zeilenWert, schulZeilen,
} from "../../konto/schul-einstellung.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { verwaltungInternRouten, verwaltungsTor } from "../../konto/verwaltung-recht.ts";
import { verwaltungsRouten } from "../../konto/verwaltung-routen.ts";
import { rollenQuelle } from "../../rights.ts";
import { isAdmin, userMitAdminFeldern } from "../../sessions.ts";
import { einstellungenQuelle } from "../../schul-einstellung-quelle.ts";
import { getFerien, isSchoolDay, setFerien } from "../../../src/shared/schoolcalendar.ts";
import type { SchulEinstellungen, SchuljahrStand } from "../../../src/shared/verwaltung-types.ts";
import { ALLE_FAECHER, KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zeilen } from "../konto-hilfe.ts";
import { mitTypst } from "../typst-attrappe.ts";

const T0 = Date.parse("2026-12-15T09:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const GEHEIM = "verwaltung-intern-geheimnis-0123456789abcdef";

/** Konto-Schicht, Konto-Sitzung und Verwaltung an (alle vier Fächer) */
const AN: Record<string, string> = { ...KONTO_AN, FAECHER: ALLE_FAECHER, KONTO_SITZUNG: "an", KONTO_VERWALTUNG: "an" };

/** process.env für die Dauer von fn setzen (Lesestellen im Fach lesen die Umgebung des Prozesses) */
function mitEnv<T>(env: Record<string, string | undefined>, fn: () => T): T {
  const vorher: Record<string, string | undefined> = {};
  for (const k of ["KONTO_SCHICHT", "FAECHER", "KONTO_VERWALTUNG", "SCHOOL_NAME", "KONTO_SITZUNG"]) { vorher[k] = process.env[k]; delete process.env[k]; }
  for (const [k, v] of Object.entries(env)) if (v !== undefined) process.env[k] = v;
  try { return fn(); } finally {
    for (const [k, v] of Object.entries(vorher)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}
async function mitEnvAsync<T>(env: Record<string, string | undefined>, fn: () => Promise<T>): Promise<T> {
  const vorher: Record<string, string | undefined> = {};
  for (const k of ["KONTO_SCHICHT", "FAECHER", "KONTO_VERWALTUNG", "SCHOOL_NAME", "KONTO_SITZUNG"]) { vorher[k] = process.env[k]; delete process.env[k]; }
  for (const [k, v] of Object.entries(env)) if (v !== undefined) process.env[k] = v;
  try { return await fn(); } finally {
    for (const [k, v] of Object.entries(vorher)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}

/** Fach-Tabellen für Schulname, Ferien und Rollen */
function fachTabellen(db: FachDatabase) {
  db.exec(`CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_by TEXT REFERENCES users(id) ON DELETE SET NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS school_holidays (id TEXT PRIMARY KEY, state TEXT NOT NULL DEFAULT 'NI', from_date TEXT NOT NULL, to_date TEXT NOT NULL, name TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'builtin', updated_at TEXT NOT NULL);
    ALTER TABLE users ADD COLUMN account TEXT; ALTER TABLE users ADD COLUMN origin TEXT NOT NULL DEFAULT 'iserv';
    CREATE TABLE IF NOT EXISTS user_roles (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL CHECK (role IN ('mcp', 'admin')), granted_by TEXT REFERENCES users(id) ON DELETE SET NULL, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, role));
    CREATE TABLE IF NOT EXISTS teacher_rights (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, right_key TEXT NOT NULL, granted_by TEXT REFERENCES users(id) ON DELETE SET NULL, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, right_key));
    CREATE TABLE IF NOT EXISTS sso_providers (id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS user_identities (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, provider_id TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0)`);
}
const fachSchulname = (db: FachDatabase, name: string) => db.prepare("INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)").run(SETTING_SCHOOL_NAME, name, iso(T0));
const fachFerien = (db: FachDatabase, rows: [string, string, string][]) => {
  db.prepare("DELETE FROM school_holidays").run();
  rows.forEach(([from, to, name], i) => db.prepare("INSERT INTO school_holidays (id, state, from_date, to_date, name, source, updated_at) VALUES (?, 'NI', ?, ?, ?, 'builtin', ?)").run(`${db.fach}-${i}`, from, to, name, iso(T0)));
};

/** Vier Fächer in einer Gesamtdatei, jedes mit eigenem Schulnamen und eigenen Ferien */
function vierFaecher() {
  const datei = neueGesamtdatei("schul-einstellung");
  const faecher = ["mathe", "physik", "informatik", "musik"].map((f) => {
    const db = fachMitKonto(datei, f);
    fachTabellen(db);
    fachSchulname(db, `Schule ${f}`);
    fachFerien(db, [["2027-03-01", "2027-03-05", `Ferien ${f}`]]);
    return db;
  });
  return { datei, faecher, mathe: faecher[0]!, physik: faecher[1]! };
}

const GLOBALE_FERIEN = { land: "NI", liste: [
  { id: "g1", from: "2027-02-01", to: "2027-02-02", name: "Zeugnisferien", source: "openholidays" as const, updatedAt: iso(T0) },
  { id: "g2", from: "2027-03-22", to: "2027-04-02", name: "Osterferien", source: "openholidays" as const, updatedAt: iso(T0) },
] };

test("Schema: ab Version 2 mit konto__schul_einstellung", () => {
  const { mathe } = vierFaecher();
  assert.ok(KONTO_SCHEMA_VERSION >= 2);
  assert.deepEqual(zeilen(rohVon(mathe), "SELECT value FROM konto__meta WHERE key = 'schema_version'"), [{ value: String(KONTO_SCHEMA_VERSION) }]);
  assert.deepEqual(zeilen(rohVon(mathe), "SELECT count(*) AS n FROM konto__schul_einstellung"), [{ n: 0 }]);
});

test("Vorrang: Umgebung vor Fach-Zeile vor alle Fächer vor dem Wert des Fachs", () => {
  const { mathe, physik } = vierFaecher();
  const roh = rohVon(mathe);
  // Schulname: ohne Zeile der Wert des Fachs, dann die Zeile für alle Fächer, über allem SCHOOL_NAME
  assert.deepEqual(liesSchulEinstellung(mathe, "schulname", () => "Rückfall", AN), { wert: "Rückfall", quelle: "rueckfall" });
  assert.equal(setzeSchulEinstellung(roh, { schluessel: "schulname", fach: "", wert: "  Gemeinsame Schule  ", person: null, env: AN, jetzt: iso(T0) }), true);
  assert.deepEqual(liesSchulEinstellung(mathe, "schulname", () => "Rückfall", AN), { wert: "Gemeinsame Schule", quelle: "alle" });
  assert.deepEqual(liesSchulEinstellung(physik, "schulname", () => "Rückfall", AN), { wert: "Gemeinsame Schule", quelle: "alle" });
  assert.deepEqual(liesSchulEinstellung(mathe, "schulname", () => "Rückfall", { ...AN, SCHOOL_NAME: "Aus der Umgebung" }), { wert: "Aus der Umgebung", quelle: "umgebung" });
  // eine Fach-Zeile beim Schulnamen (ohne Abweichung) wird nie geschrieben und nie gelesen
  assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "schulname", fach: "mathe", wert: "Nur Mathe", person: null, env: AN }), SchulEinstellungFehler);
  roh.prepare("INSERT INTO konto__schul_einstellung (schluessel, fach, wert, updated_at) VALUES ('schulname', 'mathe', '\"Nur Mathe\"', ?)").run(iso(T0));
  assert.equal(liesSchulEinstellung(mathe, "schulname", () => "Rückfall", AN).wert, "Gemeinsame Schule");
  assert.equal(zeilenWert(schulZeilen(roh), "schulname", "mathe")?.quelle, "alle");

  // Standards je Art: Fach-Zeile vor alle Fächer, sonst undefined (dann gilt der Code)
  assert.equal(artStandard(mathe, "mitteilungen-standard", "duellverlauf", AN), undefined);
  setzeSchulEinstellung(roh, { schluessel: "mitteilungen-standard", fach: "", wert: { duellverlauf: true, duelle: true }, person: null, env: AN });
  setzeSchulEinstellung(roh, { schluessel: "mitteilungen-standard", fach: "physik", wert: { duellverlauf: false }, person: null, env: AN });
  assert.equal(artStandard(mathe, "mitteilungen-standard", "duellverlauf", AN), true);
  assert.equal(artStandard(physik, "mitteilungen-standard", "duellverlauf", AN), false, "Abweichung des Fachs");
  assert.equal(artStandard(physik, "mitteilungen-standard", "duelle", AN), true, "andere Art: alle Fächer");
  assert.equal(artStandard(physik, "mitteilungen-standard", "meldungen", AN), undefined);
  // unbekanntes Fach, ungültige Werte
  assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "email-standard", fach: "chemie", wert: {}, person: null, env: AN }), SchulEinstellungFehler);
  assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "email-standard", fach: "", wert: { hausaufgaben: "ja" }, person: null, env: AN }), SchulEinstellungFehler);
  assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "schulname", fach: "", wert: "x".repeat(200), person: null, env: AN }), SchulEinstellungFehler);
  // gleicher Wert: keine Änderung, kein Audit
  const audit = () => zeilen(roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'schuleinstellung-geaendert'")[0]!.n;
  const vorher = audit();
  assert.equal(setzeSchulEinstellung(roh, { schluessel: "schulname", fach: "", wert: "Gemeinsame Schule", person: null, env: AN }), false);
  assert.equal(audit(), vorher);
  // null löscht die Zeile: wieder der Wert des Fachs
  assert.equal(setzeSchulEinstellung(roh, { schluessel: "schulname", fach: "", wert: null, person: null, env: AN }), true);
  assert.deepEqual(liesSchulEinstellung(mathe, "schulname", () => "Rückfall", AN).quelle, "rueckfall");
});

test("Fach liest die Werte für alle Fächer: Schulname, Standards der Mitteilungen und E-Mails; ohne Schalter nur den Wert des Fachs", () => {
  const { mathe, physik } = vierFaecher();
  const roh = rohVon(mathe);
  setzeSchulEinstellung(roh, { schluessel: "schulname", fach: "", wert: "Gemeinsame Schule", person: null, env: AN });
  setzeSchulEinstellung(roh, { schluessel: "mitteilungen-standard", fach: "", wert: { duellverlauf: true }, person: null, env: AN });
  setzeSchulEinstellung(roh, { schluessel: "email-standard", fach: "physik", wert: { meldungen: false }, person: null, env: AN });
  const admin = { role: "teacher" as const, account: null, admin_role: 1, sso_admin: 0 };
  mitEnv(AN, () => {
    assert.equal(schoolNameOf(mathe, "Merici"), "Gemeinsame Schule");
    assert.equal(schoolNameOf(physik, "Merici"), "Gemeinsame Schule");
    assert.equal(mitteilungStandard(mathe, "duellverlauf"), true);
    assert.equal(mitteilungStandard(mathe, "duelle"), false, "ohne Einstellung: aus wie bisher");
    assert.equal(standardFor(physik, "meldungen", admin), false, "Abweichung Physik");
    assert.equal(standardFor(mathe, "meldungen", admin), true, "Code-Vorgabe");
    assert.equal(standardFor(physik, "meldungen", { ...admin, role: "student", admin_role: 0 }), undefined, "die Art gibt es für Kinder nicht");
  });
  // ohne Konto-Sitzung im Fach (dort zeigt die Oberfläche auch die Reiter Ferien und Version wie vorher) ebenso nur der Wert des Fachs
  for (const env of [{ ...KONTO_AN }, { ...AN, KONTO_SCHICHT: "aus" }, { KONTO_VERWALTUNG: "an" }, { ...AN, KONTO_SITZUNG: "aus" }]) {
    mitEnv(env, () => {
      assert.equal(schoolNameOf(mathe, "Merici"), "Schule mathe", JSON.stringify(env));
      assert.equal(schoolNameOf(physik, "Merici"), "Schule physik");
      assert.equal(mitteilungStandard(mathe, "duellverlauf"), false);
      assert.equal(standardFor(physik, "meldungen", admin), true);
      assert.equal(schulEinstellungGlobal(mathe), false);
    });
  }
  // SCHOOL_NAME hat wie bisher Vorrang, auch ohne Schalter, auch lang (keine Längengrenze der Verwaltung)
  mitEnv({ SCHOOL_NAME: "Umgebungsschule" }, () => assert.equal(schoolNameOf(mathe, "Merici"), "Umgebungsschule"));
  const lang = "Sehr lange Schule ".repeat(10).trim();
  mitEnv({ ...AN, SCHOOL_NAME: lang }, () => assert.equal(schoolNameOf(mathe, "Merici"), lang));
  // Einzel-Container ohne Gesamtdatei: wie vorher
  const einzel = fachVerbindung(neueGesamtdatei("einzel"), "mathe");
  fachTabellen(einzel);
  fachSchulname(einzel, "Einzelschule");
  mitEnv(AN, () => assert.equal(schoolNameOf(einzel, "Merici"), "Einzelschule"));
});

test("Einrichtung mit Schaltern: Schulname geht in die Zeile für alle Fächer (nur wenn noch keine da ist), app_settings bleibt unberührt", () => {
  const { mathe } = vierFaecher();
  assert.equal(schulnameAusEinrichtung(mathe, "Erste Schule", AN), true);
  assert.equal(schulnameAusEinrichtung(mathe, "Zweite Schule", AN), false, "vorhandene Einstellung bleibt");
  assert.equal(liesSchulEinstellung(mathe, "schulname", () => null, AN).wert, "Erste Schule");
  assert.equal(getSetting(mathe, SETTING_SCHOOL_NAME), "Schule mathe");
  assert.equal(schulnameAusEinrichtung(mathe, "Dritte Schule", KONTO_AN), false, "ohne KONTO_VERWALTUNG nichts");
});

test("Ferien für alle Fächer: in allen vier Fächern gleich, isSchoolDay richtig; die Ferien der Fächer bleiben stehen; ohne Schalter die des Fachs", () => {
  const { faecher, mathe } = vierFaecher();
  const vorher = getFerien();
  try {
    setzeSchulEinstellung(rohVon(mathe), { schluessel: "ferien", fach: "", wert: GLOBALE_FERIEN, person: null, env: AN });
    mitEnv(AN, () => {
      const listen = faecher.map((db) => liesFerien(db));
      for (const l of listen) {
        assert.equal(l.global, true);
        assert.deepEqual(l.liste.map((z) => [z.from, z.to, z.name]), [["2027-02-01", "2027-02-02", "Zeugnisferien"], ["2027-03-22", "2027-04-02", "Osterferien"]]);
      }
      for (const db of faecher) {
        loadFerien(db);
        assert.equal(isSchoolDay("2027-02-01"), false, `${db.fach}: Zeugnisferien (Montag)`);
        assert.equal(isSchoolDay("2027-03-01"), true, `${db.fach}: die alten Fach-Ferien gelten nicht mehr`);
        assert.equal(isSchoolDay("2027-03-08"), true);
        assert.equal(listFachFerien(db).length, 1, "school_holidays unberührt");
      }
    });
    mitEnv(KONTO_AN, () => {
      for (const db of faecher) {
        loadFerien(db);
        assert.equal(liesFerien(db).global, false);
        assert.equal(isSchoolDay("2027-03-01"), false, `${db.fach}: ohne KONTO_VERWALTUNG die eigenen Ferien`);
        assert.equal(isSchoolDay("2027-02-01"), true);
      }
    });
  } finally { setFerienZurueck(vorher); }
});

test("ferien_lesen (MCP) liefert in zwei Fächern dasselbe; der Abgleich lädt nach einer Änderung neu", () => {
  const { mathe, physik } = vierFaecher();
  fachFerien(physik, [["2027-02-15", "2027-02-19", "Andere Ferien"]]);
  const vorher = getFerien();
  const zeitraum = { von: "2027-01-25", bis: "2027-04-10" };
  try {
    setzeSchulEinstellung(rohVon(mathe), { schluessel: "ferien", fach: "", wert: GLOBALE_FERIEN, person: null, env: AN, jetzt: iso(T0) });
    mitEnv(AN, () => {
      loadFerien(mathe);
      const a = ferienImZeitraum(zeitraum);
      loadFerien(physik);
      const b = ferienImZeitraum(zeitraum);
      assert.deepEqual(b, a);
      assert.deepEqual(a.ferien.map((f) => f.name), ["Zeugnisferien", "Osterferien"]);
      // Verwaltung ändert die Ferien: der Abgleich des Fachs merkt es am Stand und lädt neu (gedrosselt)
      const neu = { land: "NI", liste: [...GLOBALE_FERIEN.liste, { id: "g3", from: "2027-02-15", to: "2027-02-16", name: "Brückentage", source: "builtin" as const, updatedAt: iso(T0 + 1000) }] };
      setzeSchulEinstellung(rohVon(mathe), { schluessel: "ferien", fach: "", wert: neu, person: null, env: AN, jetzt: iso(T0 + 60_000) });
      // Der Klassen-Worker lädt die Ferien nur neu, wenn sich catalogKey (stampOf(db, []) im Haupt-Thread, class-compute.ts) ändert: Das Neuladen
      // muss den Stand also über invalidateAll weiterschalten, sonst rechnete der Worker mit den alten Ferien weiter
      configureCache(physik, { enabled: true });
      const stempel = stampOf(physik, []);
      assert.equal(ferienAbgleichen(physik, T0 + 60_000), true);
      const nachAbgleich = stampOf(physik, []);
      assert.notEqual(nachAbgleich, stempel, "catalogKey des Workers ändert sich");
      assert.equal(ferienAbgleichen(physik, T0 + 61_000), false, "gedrosselt");
      assert.equal(ferienAbgleichen(physik, T0 + 120_000), false, "Stand unverändert");
      assert.equal(stampOf(physik, []), nachAbgleich, "ohne Änderung bleibt der Worker bei seinem Stand");
      assert.equal(isSchoolDay("2027-02-15"), false);
    });
    mitEnv(KONTO_AN, () => {
      loadFerien(mathe);
      const a = ferienImZeitraum(zeitraum);
      loadFerien(physik);
      const b = ferienImZeitraum(zeitraum);
      assert.notDeepEqual(b.ferien, a.ferien, "ohne Schalter jedes Fach seine eigenen");
    });
  } finally { setFerienZurueck(vorher); }
});

function setFerienZurueck(liste: ReturnType<typeof getFerien>) { setFerien(liste); }

// ---------------------------------------------------------------------------------------------------------------------------------
// Routen der Verwaltung

const ENV: Record<string, string> = {
  ...KONTO_AN, FAECHER: "mathe,physik", KONTO_SITZUNG: "an", KONTO_VERWALTUNG: "an",
  KONTO_ADMIN_UUIDS: ADMIN_A, KONTO_INTERN: GEHEIM, FACH_PORTS: "mathe:18921,physik:18922",
  KONTO_CODE_GEHEIMNIS: "konto-code-geheimnis-fuer-den-test-0123456789",
  ISERV_URL: "https://iserv.example.org/iserv", KLASSENGRUPPEN: "",
};
const konfig = () => ({ adminAccounts: [], demoMode: false }) as unknown as Config;

function welt(env: Record<string, string> = ENV) {
  const datei = neueGesamtdatei("einstellungen");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const db of [mathe, physik]) { fachTabellen(db); fachSchulname(db, `Schule ${db.fach}`); fachFerien(db, [["2027-03-01", "2027-03-05", `Ferien ${db.fach}`]]); }
  physik.prepare("INSERT INTO app_settings (key, value, updated_at) VALUES ('code-trusted-ips', ?, ?)").run(JSON.stringify(["10.0.0.0/8"]), iso(T0));
  const login = (db: FachDatabase, userId: string, rolle: "teacher" | "student", uuid: string) => {
    legeFachPersonAn(db, userId, `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: `s-${userId}`, uuid }, { env: KONTO_AN, jetzt: iso(T0) });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    admin: login(physik, "pa", "teacher", ADMIN_A),
    fachAdmin: login(mathe, "fa", "teacher", "u-fa"),
    lehrkraft: login(mathe, "lk", "teacher", "u-lk"),
    kind: login(mathe, "k1", "student", "u-k1"),
  };
  login(physik, "fap", "teacher", "u-fa"); // in Physik nur Lehrkraft
  mathe.prepare("INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES ('fa', 'admin', NULL, ?)").run(iso(T0));
  const deps = (db: FachDatabase) => ({ db, istAdmin: (id: string) => isAdmin(userMitAdminFeldern(db, id), konfig()), rollen: () => rollenQuelle(db, konfig()), env, jetzt: () => T0 });
  const internMathe = verwaltungInternRouten(deps(mathe));
  const internPhysik = verwaltungInternRouten(deps(physik));
  const netz = { physikWeg: false };
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    if (netz.physikWeg) throw new Error("Physik nicht erreichbar");
    const u = new URL(String(url));
    return internPhysik.request(u.pathname.replace("/api/konto/intern/verwaltung", "") + u.search, init);
  }) as typeof fetch;
  const geladen: string[] = [];
  const abruf = async () => [{ from: "2027-02-01", to: "2027-02-02", name: "Zeugnisferien" }, { from: "2027-03-22", to: "2027-04-02", name: "Osterferien" }];
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: T0 }) });
  });
  app.route("/api/verwaltung", verwaltungsRouten({
    db: mathe, secure: false, intern: internMathe, env, jetzt: () => T0,
    tor: verwaltungsTor({ eigenesFach: "mathe", eigeneRouten: internMathe, env, fetchFn }),
    einstellungen: { ...einstellungenQuelle(mathe), ferienGeaendert: () => { geladen.push("mathe"); }, abruf },
  }));
  const sitzung = async (person: string, uuid: string) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const aufruf = (methode: string, pfad: string, cookie: string, body?: unknown) =>
    app.request(pfad, { method: methode, headers: { "content-type": "application/json", cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
  const laden = async (cookie: string): Promise<SchulEinstellungen> => {
    const r = await aufruf("GET", "/api/verwaltung/einstellungen", cookie);
    assert.equal(r.status, 200, await r.clone().text());
    return (await r.json()) as SchulEinstellungen;
  };
  return { mathe, physik, p, sitzung, aufruf, laden, geladen, netz };
}

test("Ferien des Wurzel-Fachs nicht lesbar: Die Seite „Schuljahr“ meldet „nicht prüfbar“ statt „fehlt“, die Einstellungen bleiben bedienbar", async () => {
  const w = welt({ ...ENV, KONTO_UEBERSICHT: "an" });
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const ferien = async () => {
    const r = await w.aufruf("GET", "/api/verwaltung/schuljahr", c);
    assert.equal(r.status, 200, await r.clone().text());
    return ((await r.json()) as SchuljahrStand).punkte.filter((p) => p.schluessel.startsWith("ferien-")).map((p) => [p.stand, p.zahl]);
  };
  assert.deepEqual(await ferien(), [["offen", 1], ["offen", 1]], "lesbar, aber unvollständig");
  w.mathe.exec("DROP TABLE school_holidays");
  assert.deepEqual(await ferien(), [["nicht-pruefbar", null], ["nicht-pruefbar", null]]);
  const d = await w.laden(c);
  assert.deepEqual([d.ferien?.global, d.ferien?.holidays], [false, []]);
});

test("Schuljahr als PDF: nur Plattform-Admins, Schalter aus 404, dieselben Punkte wie auf der Seite, ohne Eintrag im Zugriffsprotokoll", () => mitTypst("attrappe", async (typst) => {
  const w = welt({ ...ENV, KONTO_UEBERSICHT: "an" });
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const druck = (x: typeof w, cookie: string) => x.aufruf("POST", "/api/verwaltung/schuljahr/druck", cookie, {});
  const r = await druck(w, c);
  assert.equal(r.status, 200, await r.clone().text());
  assert.deepEqual([r.headers.get("content-type"), r.headers.get("cache-control")], ["application/pdf", "no-store"]);
  assert.match(r.headers.get("content-disposition")!, /^inline; filename="Schuljahr-\d{4}-\d{2}\.pdf"$/);
  const punkte = ((await (await w.aufruf("GET", "/api/verwaltung/schuljahr", c)).json()) as SchuljahrStand).punkte;
  const listen = typst.daten().seiten[0].bloecke.filter((b: { art: string }) => b.art === "checkliste").flatMap((b: { zeilen: unknown[] }) => b.zeilen);
  assert.equal(listen.length, punkte.length);
  assert.deepEqual(zeilen(rohVon(w.mathe), "SELECT count(*) AS n FROM konto__zugriff"), [{ n: 0 }]);
  assert.equal((await druck(w, await w.sitzung(w.p.lehrkraft, "u-lk"))).status, 403);
  const aus = welt({ ...ENV, KONTO_UEBERSICHT: "" });
  assert.equal((await druck(aus, await aus.sitzung(aus.p.admin, ADMIN_A))).status, 404);
  assert.equal(typst.laeufe(), 1);
  assert.deepEqual(typst.reste(), []);
}));

test("Verwaltung: Plattform-Admin sieht und ändert alles, mit Audit; Anmeldung und Code-Adressen nur lesend", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const d = await w.laden(c);
  assert.equal(d.plattformAdmin, true);
  assert.deepEqual(d.faecher, ["mathe", "physik"]);
  assert.deepEqual(d.schulname, { wert: null, umgebung: null, bisher: "Schule mathe" });
  assert.equal(d.ferien?.global, false, "noch keine Liste für alle Fächer: die des Wurzel-Fachs");
  assert.deepEqual(d.ferien?.holidays.map((h) => h.name), ["Ferien mathe"]);
  assert.equal(d.anmeldung?.anbieter.adresse, "https://iserv.example.org");
  assert.deepEqual(d.codeIps, [{ fach: "mathe", ips: [] }, { fach: "physik", ips: ["10.0.0.0/8"] }]);
  assert.ok(d.mitteilungen.some((z) => z.art === "duellverlauf"));
  assert.ok(!JSON.stringify(d).includes(GEHEIM));

  let r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "schulname", wert: "Gemeinsame Schule" });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal(((await r.json()) as SchulEinstellungen).schulname?.wert, "Gemeinsame Schule");
  r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "mitteilungen-standard", fach: null, art: "duellverlauf", wahl: "an" });
  assert.equal(r.status, 200);
  r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "email-standard", fach: "physik", art: "meldungen", wahl: "aus" });
  const nach = (await r.json()) as SchulEinstellungen;
  assert.equal(nach.email.find((z) => z.art === "meldungen")?.faecher.physik, "aus");
  assert.equal(nach.mitteilungen.find((z) => z.art === "duellverlauf")?.alle, true);
  // „wie alle Fächer“ nimmt die Abweichung zurück, die leere Zeile verschwindet
  r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "email-standard", fach: "physik", art: "meldungen", wahl: "wie-alle" });
  assert.equal(r.status, 200);
  assert.deepEqual(zeilen(rohVon(w.mathe), "SELECT count(*) AS n FROM konto__schul_einstellung WHERE schluessel = 'email-standard'"), [{ n: 0 }]);
  // ungültig
  assert.equal((await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "mitteilungen-standard", fach: "chemie", art: "duellverlauf", wahl: "an" })).status, 400);
  assert.equal((await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "geheim", wert: 1 })).status, 400);

  // Ferien: Vorschau und Übernehmen, einmal für alle Fächer; Physik liest dieselbe Liste
  r = await w.aufruf("GET", "/api/verwaltung/einstellungen/ferien/vorschau", c);
  assert.equal(r.status, 200, await r.clone().text());
  r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "ferien", aktion: "uebernehmen" });
  assert.equal(r.status, 200, await r.clone().text());
  const f = (await r.json()) as SchulEinstellungen;
  assert.equal(f.ferien?.global, true);
  assert.deepEqual(w.geladen, ["mathe"]);
  mitEnv(ENV, () => {
    assert.deepEqual(liesFerien(w.physik).liste.map((z) => z.name), ["Zeugnisferien", "Osterferien"]);
    assert.equal(listFachFerien(w.physik).length, 1);
    assert.equal(schoolNameOf(w.physik, "Merici"), "Gemeinsame Schule");
  });
  assert.equal(getSetting(w.mathe, SETTING_SCHOOL_NAME), "Schule mathe", "app_settings bleibt stehen");

  const audit = zeilen(rohVon(w.mathe), "SELECT person_id, fach, rolle FROM konto__audit WHERE art = 'schuleinstellung-geaendert' ORDER BY id");
  assert.deepEqual(audit.map((a) => [a.person_id, a.fach, a.rolle]), [
    [w.p.admin, null, "schulname"], [w.p.admin, null, "mitteilungen-standard"], [w.p.admin, "physik", "email-standard"], [w.p.admin, "physik", "email-standard"], [w.p.admin, null, "ferien"],
  ]);
});

test("Verwaltung: Fach-Admin ändert nur die Abweichung seines Fachs; Lehrkraft und Kind nichts", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.fachAdmin, "u-fa");
  const d = await w.laden(c);
  assert.equal(d.plattformAdmin, false);
  assert.deepEqual(d.bearbeitbar, ["mathe"]);
  assert.equal(d.schulname, null);
  assert.equal(d.ferien, null);
  assert.equal(d.anmeldung, null);
  assert.equal(d.codeIps, null);
  const put = (body: unknown) => w.aufruf("PUT", "/api/verwaltung/einstellungen", c, body);
  assert.equal((await put({ schluessel: "mitteilungen-standard", fach: "mathe", art: "duellverlauf", wahl: "an" })).status, 200);
  assert.equal((await put({ schluessel: "email-standard", fach: "mathe", art: "meldungen", wahl: "aus" })).status, 200);
  assert.equal((await put({ schluessel: "mitteilungen-standard", fach: "physik", art: "duellverlauf", wahl: "an" })).status, 403, "fremdes Fach (dort nur Lehrkraft)");
  assert.equal((await put({ schluessel: "mitteilungen-standard", fach: null, art: "duellverlauf", wahl: "an" })).status, 403, "alle Fächer");
  assert.equal((await put({ schluessel: "schulname", wert: "Meine Schule" })).status, 403);
  assert.equal((await put({ schluessel: "ferien", aktion: "uebernehmen" })).status, 403);
  assert.equal((await w.aufruf("GET", "/api/verwaltung/einstellungen/ferien/vorschau", c)).status, 403);
  assert.deepEqual(zeilen(rohVon(w.mathe), "SELECT schluessel, fach, wert FROM konto__schul_einstellung ORDER BY schluessel"), [
    { schluessel: "email-standard", fach: "mathe", wert: '{"meldungen":false}' },
    { schluessel: "mitteilungen-standard", fach: "mathe", wert: '{"duellverlauf":true}' },
  ]);
  for (const [person, uuid] of [[w.p.lehrkraft, "u-lk"], [w.p.kind, "u-k1"]] as const) {
    const ck = await w.sitzung(person, uuid);
    assert.equal((await w.aufruf("GET", "/api/verwaltung/einstellungen", ck)).status, 403, person);
    assert.equal((await w.aufruf("PUT", "/api/verwaltung/einstellungen", ck, { schluessel: "mitteilungen-standard", fach: "mathe", art: "duellverlauf", wahl: "an" })).status, 403);
  }
});

test("Verwaltung: ohne KONTO_VERWALTUNG gibt es /einstellungen nicht, und die Fächer lesen ihre eigenen Werte", async () => {
  const w = welt({ ...ENV, KONTO_VERWALTUNG: "aus" });
  const c = await w.sitzung(w.p.admin, ADMIN_A).catch(() => "");
  const r = await w.aufruf("GET", "/api/verwaltung/einstellungen", c);
  assert.equal(r.status, 404);
  setzeSchulEinstellung(rohVon(w.mathe), { schluessel: "schulname", fach: "", wert: "Gemeinsame Schule", person: null, env: ENV });
  await mitEnvAsync({ ...ENV, KONTO_VERWALTUNG: "aus" }, async () => {
    assert.equal(schoolNameOf(w.physik, "Merici"), "Schule physik");
  });
});

test("Fach-Admin: ein nicht erreichbares Fach ist nicht bearbeitbar, auch wenn er dort Admin ist", async () => {
  const w = welt();
  w.physik.prepare("INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES ('fap', 'admin', NULL, ?)").run(iso(T0));
  const c = await w.sitzung(w.p.fachAdmin, "u-fa");
  assert.deepEqual((await w.laden(c)).bearbeitbar, ["mathe", "physik"], "erreichbar: beide Fächer");
  w.netz.physikWeg = true;
  const d = await w.laden(c);
  assert.deepEqual(d.bearbeitbar, ["mathe"], "Physik gerade nicht erreichbar");
  assert.deepEqual(Object.keys(d.mitteilungen[0]!.faecher), ["mathe"]);
  const r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "mitteilungen-standard", fach: "physik", art: "duellverlauf", wahl: "an" });
  assert.equal(r.status, 403);
  assert.deepEqual(zeilen(rohVon(w.mathe), "SELECT count(*) AS n FROM konto__schul_einstellung"), [{ n: 0 }]);
});

test("E-Mails an Kinder: keine Vorgabe „an“ ohne eigene Zustimmung (Speichern, Lesen, Versand, Tabelle der Verwaltung)", async () => {
  // dieselben Kinder-Arten wie die Vorgaben in prefs.ts
  assert.deepEqual([...KINDER_MAIL_ARTEN].sort(), MAIL_KINDS.filter((k) => MAIL_KIND_INFO[k].defaults.student !== undefined).sort());
  assert.deepEqual(standardArten().filter((a) => a.fuer === "Kinder").map((a) => a.art).sort(), [...KINDER_MAIL_ARTEN].sort());
  assert.deepEqual(artenDerTabelle(standardArten()).filter((a) => a.fuer === "Kinder"), [], "Tabellen ohne Kinder-Arten");

  const { mathe } = vierFaecher();
  const roh = rohVon(mathe);
  for (const art of KINDER_MAIL_ARTEN) {
    assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "email-standard", fach: "", wert: { [art]: true }, person: null, env: AN }), SchulEinstellungFehler, art);
    assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "email-standard", fach: "mathe", wert: { [art]: true }, person: null, env: AN }), SchulEinstellungFehler, art);
  }
  assert.equal(setzeSchulEinstellung(roh, { schluessel: "email-standard", fach: "", wert: { hausaufgaben: false }, person: null, env: AN }), true, "„aus“ ist erlaubt");
  // eine Zeile, die doch „an“ enthält (von Hand, alte Datei), wird beim Lesen übergangen
  roh.prepare("INSERT INTO konto__schul_einstellung (schluessel, fach, wert, updated_at) VALUES ('email-standard', 'mathe', ?, ?)").run(JSON.stringify({ hausaufgaben: true, uebung: true }), iso(T0));
  assert.equal(artStandard(mathe, "email-standard", "hausaufgaben", AN), false, "Fach-Zeile übergangen, es gilt die Zeile für alle");
  const kind = { role: "student" as const, account: null, admin_role: 0, sso_admin: 0 };
  mitEnv(AN, () => {
    // zweite Sicherung: selbst eine Schuleinstellung „an“ schaltet Kindern nichts ein
    for (const art of KINDER_MAIL_ARTEN) assert.equal(standardFor(mathe, art, kind, true), false, art);
    assert.equal(standardFor(mathe, "hausaufgaben", kind), false);
    mathe.exec(`CREATE TABLE IF NOT EXISTS mail_addresses (user_id TEXT PRIMARY KEY, email TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS mail_prefs (user_id TEXT NOT NULL, kind TEXT NOT NULL, enabled INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, kind));
      CREATE TABLE IF NOT EXISTS mail_times (user_id TEXT NOT NULL, kind TEXT NOT NULL, hour INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, kind));
      CREATE TABLE IF NOT EXISTS mail_rhythm (user_id TEXT NOT NULL, kind TEXT NOT NULL, rhythm TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, kind))`);
    legeFachPersonAn(mathe, "kind1", "Kind Eins", "student");
    mathe.prepare("INSERT INTO mail_addresses (user_id, email, updated_at) VALUES ('kind1', 'kind1@example.org', ?)").run(iso(T0));
    assert.deepEqual(recipientsWith(mathe, "student", "hausaufgaben"), [], "kein Versand ohne eigene Wahl");
  });

  // Route: die Verwaltung lehnt „an“ für Kinder-Arten bei den E-Mails ab und zeigt sie dort nicht
  const w = welt();
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const d = await w.laden(c);
  assert.equal(d.email.some((z) => z.fuer === "Kinder"), false);
  assert.equal(d.mitteilungen.some((z) => z.fuer === "Kinder"), false);
  for (const fach of [null, "mathe"]) {
    const r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "email-standard", fach, art: "hausaufgaben", wahl: "an" });
    assert.equal(r.status, 400);
    assert.equal(((await r.json()) as { code?: string }).code, "kinder-selbst");
  }
  assert.deepEqual(zeilen(rohVon(w.mathe), "SELECT count(*) AS n FROM konto__schul_einstellung WHERE schluessel = 'email-standard'"), [{ n: 0 }]);
});

test("Mitteilungen an Kinder (Paket 19): Speichern weder an noch aus, gespeicherte Werte werden übergangen, der Rest der Zeile gilt", async () => {
  const { mathe } = vierFaecher();
  const roh = rohVon(mathe);
  for (const art of KINDER_MAIL_ARTEN) for (const an of [true, false]) {
    assert.throws(() => setzeSchulEinstellung(roh, { schluessel: "mitteilungen-standard", fach: "", wert: { [art]: an, duelle: true }, person: null, env: AN }), SchulEinstellungFehler, art);
  }
  const alt = (fach: string, wert: object) => roh.prepare("INSERT INTO konto__schul_einstellung (schluessel, fach, wert, updated_at) VALUES ('mitteilungen-standard', ?, ?, ?)").run(fach, JSON.stringify(wert), iso(T0));
  alt("", { hausaufgaben: true, duelle: true });
  alt("mathe", { hausaufgaben: true, uebung: false });
  assert.equal(artStandard(mathe, "mitteilungen-standard", "hausaufgaben", AN), undefined);
  assert.equal(artStandard(mathe, "mitteilungen-standard", "uebung", AN), undefined);
  assert.equal(artStandard(mathe, "mitteilungen-standard", "duelle", AN), true, "andere Arten der Zeile gelten weiter");
  mitEnv(AN, () => assert.equal(mitteilungStandard(mathe, "hausaufgaben"), false, "es gilt der Standard der App"));
  assert.equal(ohneKinderArten("mitteilungen-standard", '{"hausaufgaben":true,"duelle":true}'), '{"duelle":true}');
  assert.equal(ohneKinderArten("mitteilungen-standard", '{"hausaufgaben":true}'), null);
  assert.equal(ohneKinderArten("email-standard", '{"hausaufgaben":false}'), '{"hausaufgaben":false}');

  const w = welt();
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  for (const fach of [null, "mathe"]) for (const wahl of ["an", "aus"]) {
    const r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "mitteilungen-standard", fach, art: "hausaufgaben", wahl });
    assert.equal(r.status, 400);
    assert.equal(((await r.json()) as { code?: string }).code, "kinder-selbst");
  }
  // Ändert jemand eine andere Art, verschwinden alte Kinder-Arten aus der Zeile
  rohVon(w.mathe).prepare("INSERT INTO konto__schul_einstellung (schluessel, fach, wert, updated_at) VALUES ('mitteilungen-standard', '', ?, ?)").run('{"hausaufgaben":true,"duelle":true}', iso(T0));
  assert.equal((await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "mitteilungen-standard", fach: null, art: "meldungen", wahl: "an" })).status, 200);
  assert.deepEqual(zeilen(rohVon(w.mathe), "SELECT wert FROM konto__schul_einstellung WHERE schluessel = 'mitteilungen-standard'"), [{ wert: '{"duelle":true,"meldungen":true}' }]);
});

test("Fach-Routen der Ferien: mit Schaltern 409 (Code verwaltung), die Liste kommt aus der Verwaltung", async () => {
  const { mathe } = vierFaecher();
  setzeSchulEinstellung(rohVon(mathe), { schluessel: "ferien", fach: "", wert: GLOBALE_FERIEN, person: null, env: AN });
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.use("*", async (c, next) => { (c as unknown as { set: (k: string, v: unknown) => void }).set("user", { id: "admin1", role: "teacher", admin_role: 1, account: null, origin: "iserv" }); await next(); });
  app.route("/api/admin/ferien", ferienAdminRoutes({ db: mathe, config: konfig() }) as unknown as Hono);
  await mitEnvAsync(AN, async () => {
    for (const pfad of ["/api/admin/ferien/preview", "/api/admin/ferien/apply"]) {
      const r = await app.request(pfad, { method: "POST" });
      assert.equal(r.status, 409, pfad);
      assert.equal(((await r.json()) as { code?: string }).code, "verwaltung");
    }
    const liste = (await (await app.request("/api/admin/ferien")).json()) as { global: boolean; holidays: { name: string }[] };
    assert.equal(liste.global, true);
    assert.deepEqual(liste.holidays.map((h) => h.name), ["Zeugnisferien", "Osterferien"]);
  });
  assert.equal(listFachFerien(mathe).length, 1, "school_holidays unberührt");
});

test("Ferien übernehmen: alte Jahre fallen aus der Liste für alle Fächer (sonst wüchse sie über FERIEN_MAX)", async () => {
  setFerienClock(() => new Date("2026-12-15T09:00:00.000Z"));
  try {
    const w = welt();
    const alt = { id: "alt", from: "2020-10-12", to: "2020-10-23", name: "Herbstferien", source: "openholidays" as const, updatedAt: iso(T0) };
    const vorjahr = { id: "vj", from: "2025-10-13", to: "2025-10-25", name: "Herbstferien", source: "openholidays" as const, updatedAt: iso(T0) };
    setzeSchulEinstellung(rohVon(w.mathe), { schluessel: "ferien", fach: "", wert: { land: "NI", liste: [alt, vorjahr] }, person: null, env: ENV });
    const c = await w.sitzung(w.p.admin, ADMIN_A);
    const r = await w.aufruf("PUT", "/api/verwaltung/einstellungen", c, { schluessel: "ferien", aktion: "uebernehmen" });
    assert.equal(r.status, 200, await r.clone().text());
    const namen = ((await r.json()) as SchulEinstellungen).ferien!.holidays.map((h) => `${h.from} ${h.name}`);
    assert.deepEqual(namen, ["2025-10-13 Herbstferien", "2027-02-01 Zeugnisferien", "2027-03-22 Osterferien"], "2020 weg, Vorjahr bleibt");
  } finally { setFerienClock(null); }
});

test("Anmeldung (nur lesend): leeres OIDC_ISSUER fällt auf ISERV_URL zurück", async () => {
  const w = welt({ ...ENV, OIDC_ISSUER: "  " });
  const d = await w.laden(await w.sitzung(w.p.admin, ADMIN_A));
  assert.equal(d.anmeldung?.anbieter.adresse, "https://iserv.example.org");
});

test("Import der Schuleinstellungen: dieselbe Prüfung wie beim Speichern", () => {
  const z = (schluessel: string, fach: string, wert: unknown) => ({ schluessel, fach, wert: JSON.stringify(wert), updated_at: iso(T0) });
  assert.equal(schulZeileGueltig(z("schulname", "", "Schule")), true);
  assert.equal(schulZeileGueltig(z("email-standard", "physik", { meldungen: false })), true);
  assert.equal(schulZeileGueltig(z("geheim", "", 1)), false, "unbekannter Schlüssel");
  assert.equal(schulZeileGueltig(z("schulname", "mathe", "Nur Mathe")), false, "Fach-Zeile ohne Abweichung");
  assert.equal(schulZeileGueltig(z("email-standard", "Mathe!", {})), false, "Fachname");
  assert.equal(schulZeileGueltig(z("email-standard", "", { hausaufgaben: true })), false, "Kinder-Art an");
  assert.equal(schulZeileGueltig(z("ferien", "", { land: "NI", liste: "x" })), false, "Wert");
  assert.equal(schulZeileGueltig({ schluessel: "schulname", fach: "", wert: "{kaputt", updated_at: iso(T0) }), false, "JSON");
});
