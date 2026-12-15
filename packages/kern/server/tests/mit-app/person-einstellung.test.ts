// Einstellungen der Personen für alle Fächer (Plan einheitliche Anmeldung, Paket 17.5): konto/person-einstellung.ts, die interne Route
// …/prefs-der-person (konto/verwaltung-recht.ts), Löschkette, Sperre und die Prüfung beim Import (merge/konten-import.ts).
// Geprüft: Wert in Mathe gesetzt, Physik liest ihn; Abweichung nur in einem Fach; ohne Zuordnung und mit Schaltern aus wirkt nur user_prefs (mit
// laufender Schicht, Konto-Sitzung im Fach und Zuordnung wird mitgeschrieben, kein stiller Rücksprung nach einer Pause; ein Fach ohne Konto-Sitzung
// schreibt nichts für alle Fächer); Erstbefüllung nimmt den jüngsten Wert, wartet auf
// alle Fächer, läuft bei gleichzeitigen Aufrufen nur einmal und vergleicht nach konten-import die Zeilen aus der Datei mit user_prefs; calc_methods und Wochenziel bleiben je Fach; Touren nur für Lehrkräfte
// und ohne Fach-Kennung; „Mein Konto“ nur für Fächer der Person; interne Route nur mit Geheimnis und passendem Beleg; Löschkette und Sperre.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/person-einstellung.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { FachDatabase } from "../../fach-db/fach-database.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { entfernePerson } from "../../konto/loeschkette.ts";
import { entsperren, sperren, zusammenfuehren } from "../../konto/operationen.ts";
import { liesFachPrefs } from "../../konto/fach-prefs.ts";
import {
  EinstellungFehler, ERSTBEFUELLT, NACH_IMPORT, erstbefuellung, ersteWerte, istFachTour, kontoEinstellungsLage, kontoPrefs, merkeKontoTour, schreibeKontoPrefs,
  MAX_FEHLVERSUCHE, setzeKontoEinstellung, vergissErstbefuellung, WARTEN_NACH_FEHLER_MS, wirksam,
} from "../../konto/person-einstellung.ts";
import { bildeVerwaltungsBeleg, verwaltungInternRouten, verwaltungsTor } from "../../konto/verwaltung-recht.ts";
import { personEinstellungGueltig } from "../../merge/konten-import.ts";
import { ALLE_FAECHER, KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zeilen } from "../konto-hilfe.ts";

const T0 = Date.parse("2026-12-15T09:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();
const GEHEIM = "einstellungen-intern-geheimnis-0123456789abcdef";

/** Konto-Schicht, Konto-Sitzung und Verwaltung an (alle vier Fächer) */
const AN: Record<string, string> = { ...KONTO_AN, FAECHER: ALLE_FAECHER, KONTO_SITZUNG: "an", KONTO_SITZUNG_FAECHER: ALLE_FAECHER, KONTO_VERWALTUNG: "an", KONTO_INTERN: GEHEIM, FACH_PORTS: "mathe:18931,physik:18932,informatik:18933,musik:18934" };

/** user_prefs wie in Mathe und Physik (mit Tastenfeld, Formelschrift, Werkstatt) bzw. Informatik und Musik (nur Textschrift) */
function prefsTabelle(db: FachDatabase) {
  if (db.fach === "mathe" || db.fach === "physik") {
    db.exec(`CREATE TABLE IF NOT EXISTS user_prefs (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, pad_layout TEXT, math_font TEXT, text_font TEXT,
      formula_notation TEXT, calc_methods TEXT, week_goal INTEGER, tours_seen TEXT, updated_at TEXT NOT NULL)`);
  } else {
    db.exec("CREATE TABLE IF NOT EXISTS user_prefs (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, text_font TEXT, tours_seen TEXT, updated_at TEXT NOT NULL)");
  }
}
function setzePrefs(db: FachDatabase, userId: string, werte: Record<string, string | number | null>, zeit: number) {
  db.prepare("INSERT INTO user_prefs (user_id, updated_at) VALUES (?, ?) ON CONFLICT(user_id) DO NOTHING").run(userId, iso(zeit));
  for (const [k, v] of Object.entries(werte)) db.prepare(`UPDATE user_prefs SET ${k} = ? WHERE user_id = ?`).run(v, userId);
  db.prepare("UPDATE user_prefs SET updated_at = ? WHERE user_id = ?").run(iso(zeit), userId);
}

function welt() {
  vergissErstbefuellung();
  const datei = neueGesamtdatei("einstellungen");
  const db: Record<string, FachDatabase> = {};
  for (const fach of ["mathe", "physik", "informatik"]) { db[fach] = fachMitKonto(datei, fach); prefsTabelle(db[fach]!); }
  const mathe = db.mathe!, physik = db.physik!, informatik = db.informatik!;
  const login = (f: FachDatabase, userId: string, rolle: "teacher" | "student", uuid: string) => {
    legeFachPersonAn(f, userId, `Name ${userId}`, rolle);
    kontoNachLogin(f, { userId, rolle, sub: `s-${uuid}`, uuid }, { env: KONTO_AN, jetzt: iso(T0) });
    return personDerFachPerson(rohVon(f), f.fach, userId)!;
  };
  const kind = login(mathe, "k-m", "student", "u-kind");
  login(physik, "k-p", "student", "u-kind");
  const lk = login(mathe, "l-m", "teacher", "u-lk");
  login(physik, "l-p", "teacher", "u-lk");
  login(informatik, "l-i", "teacher", "u-lk");
  // Fach-Person ohne Zuordnung (Konto-Schicht war beim Anlegen aus)
  legeFachPersonAn(mathe, "ohne", "Ohne Konto", "student");
  const intern = (f: FachDatabase) => verwaltungInternRouten({ db: f, istAdmin: () => false, rollen: () => { throw new Error("nicht gebraucht"); }, env: AN, jetzt: () => T0 } as unknown as Parameters<typeof verwaltungInternRouten>[0]);
  const routen: Record<string, ReturnType<typeof intern>> = { mathe: intern(mathe), physik: intern(physik), informatik: intern(informatik) };
  const netz = { weg: new Set<string>() };
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    const fach = Object.entries({ "18931": "mathe", "18932": "physik", "18933": "informatik" }).find(([port]) => u.port === port)?.[1];
    if (!fach || netz.weg.has(fach)) throw new Error(`${fach} nicht erreichbar`);
    return routen[fach]!.request(u.pathname.replace("/api/konto/intern/verwaltung", "") + u.search, init);
  }) as typeof fetch;
  const tor = (eigen: FachDatabase) => verwaltungsTor({ eigenesFach: eigen.fach, eigeneRouten: routen[eigen.fach]!, env: AN, fetchFn });
  return { mathe, physik, informatik, kind, lk, routen, netz, tor, roh: rohVon(mathe) };
}

const einstellungZeilen = (w: ReturnType<typeof welt>, person: string) =>
  zeilen(w.roh, "SELECT schluessel, fach, wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel <> ? ORDER BY schluessel, fach", person, ERSTBEFUELLT);

test("Wert in Mathe gesetzt, Physik liest ihn (Kind)", () => {
  const w = welt();
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "layers", math_font: "ncm" }, AN), true);
  const p = kontoPrefs(w.physik, "k-p", AN)!;
  assert.equal(p.werte.padLayout, "layers");
  assert.equal(p.werte.mathFont, "ncm");
  assert.ok(p.prefsGlobal.includes("padLayout"));
  // Werkstatt nur für Lehrkräfte, Ton nur in Informatik: für das Kind in Physik nicht dabei
  assert.ok(!p.prefsGlobal.includes("formulaNotation"));
  assert.ok(!p.prefsGlobal.includes("ton"));
  assert.deepEqual(einstellungZeilen(w, w.kind), [{ schluessel: "math_font", fach: "", wert: "ncm" }, { schluessel: "pad_layout", fach: "", wert: "layers" }]);
});

test("Abweichung nur in einem Fach; das Fach schreibt danach in seine eigene Zeile", () => {
  const w = welt();
  schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "layers" }, AN);
  assert.equal(setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", "physik", "float", AN, iso(T0)), true);
  assert.equal(kontoPrefs(w.physik, "k-p", AN)!.werte.padLayout, "float");
  assert.ok(!kontoPrefs(w.physik, "k-p", AN)!.prefsGlobal.includes("padLayout"));
  assert.equal(kontoPrefs(w.mathe, "k-m", AN)!.werte.padLayout, "layers");
  // Physik ändert: nur seine Zeile, alle Fächer bleiben
  schreibeKontoPrefs(w.physik, "k-p", { pad_layout: "block" }, AN);
  assert.deepEqual(einstellungZeilen(w, w.kind), [{ schluessel: "pad_layout", fach: "", wert: "layers" }, { schluessel: "pad_layout", fach: "physik", wert: "block" }]);
  // „wie alle Fächer“ entfernt die Abweichung
  setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", "physik", "wie-alle", AN);
  assert.equal(kontoPrefs(w.physik, "k-p", AN)!.werte.padLayout, "layers");
  // Mein Konto schreibt den wirksamen Wert in user_prefs des antwortenden Fachs mit (Rückfall)
  setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", null, "float", AN, iso(T0));
  assert.equal(liesFachPrefs(w.mathe, "k-m")!.werte.pad_layout, "float");
});

test("Fachgrenzen in „Mein Konto“: fremdes Fach 403, Einstellung ohne Fach 400, Ungültiges 400", () => {
  const w = welt();
  const fehler = (fn: () => unknown, status: number) => assert.throws(fn, (e: unknown) => e instanceof EinstellungFehler && e.status === status);
  // das Kind hat kein Informatik
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "text_font", "informatik", "lexend", AN), 403);
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "text_font", "musik", "lexend", AN), 403);
  // Tastenfeld gibt es in Informatik nicht, die Werkstatt nicht für Kinder
  fehler(() => setzeKontoEinstellung(w.mathe, "l-m", "pad_layout", "informatik", "float", AN), 400);
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "formula_notation", "physik", "tex", AN), 400);
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", null, "riesig", AN), 400);
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "calc_methods", null, "{}", AN), 400);
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", "../x", "block", AN), 400);
  // für alle Fächer nur, was es in einem Fach der Person gibt: kein Ton und keine Werkstatt für das Kind (keine toten Zeilen)
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "formula_notation", null, "tex", AN), 400);
  fehler(() => setzeKontoEinstellung(w.mathe, "k-m", "ton", null, "aus", AN), 400);
  assert.deepEqual(einstellungZeilen(w, w.kind), []);
  // Lage: das Kind sieht Mathe und Physik, keine Werkstatt und keinen Ton
  const lage = kontoEinstellungsLage(w.mathe, "k-m", AN)!;
  assert.deepEqual(lage.faecher.map((f) => f.fach).sort(), ["mathe", "physik"]);
  assert.deepEqual(lage.zeilen.map((z) => z.schluessel), ["pad_layout", "text_font", "math_font"]);
  // die Lehrkraft sieht Ton (Informatik) und Werkstatt
  const lageL = kontoEinstellungsLage(w.mathe, "l-m", AN)!;
  assert.deepEqual(lageL.zeilen.map((z) => z.schluessel), ["pad_layout", "text_font", "math_font", "formula_notation", "ton"]);
  assert.equal(lageL.zeilen.find((z) => z.schluessel === "ton")!.faecher.mathe, null);
  assert.equal(lageL.zeilen.find((z) => z.schluessel === "ton")!.faecher.informatik, "wie-alle");
});

test("ohne Zuordnung und mit Schaltern aus: nur user_prefs wirken; mit Zuordnung und laufender Schicht wird mitgeschrieben", async () => {
  const w = welt();
  assert.equal(kontoPrefs(w.mathe, "ohne", AN), null);
  assert.equal(schreibeKontoPrefs(w.mathe, "ohne", { pad_layout: "float" }, AN), false);
  assert.equal(merkeKontoTour(w.mathe, "ohne", "willkommen", AN), null);
  assert.equal(kontoEinstellungsLage(w.mathe, "ohne", AN), null);
  assert.equal(await erstbefuellung(w.mathe, "ohne", { env: AN, tor: w.tor(w.mathe), jetzt: T0 }), false);
  // Schicht aus: gar nichts auf der Konto-Ebene
  const ohneSchicht = { ...AN, KONTO_SCHICHT: undefined } as Record<string, string | undefined>;
  assert.equal(kontoPrefs(w.mathe, "k-m", ohneSchicht), null);
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "float" }, ohneSchicht), false);
  assert.equal(merkeKontoTour(w.mathe, "l-m", "willkommen", ohneSchicht), null);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person_einstellung")[0]!.n, 0);
  // Konto-Sitzung im Fach aus: nichts wirkt und nichts wird mitgeschrieben (das Fach bleibt bei seinen eigenen Werten)
  const ohneSitzung = { ...AN, KONTO_SITZUNG: undefined } as Record<string, string | undefined>;
  assert.equal(kontoPrefs(w.mathe, "k-m", ohneSitzung), null);
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "layers" }, ohneSitzung), false);
  assert.equal(merkeKontoTour(w.mathe, "l-m", "willkommen", ohneSitzung), null);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person_einstellung")[0]!.n, 0);
  // Verwaltung aus: nichts wirkt, aber die Wahl wird in die Konto-Zeile mitgeschrieben (nur schreiben, nicht lesen)
  const ohneVerwaltung = { ...AN, KONTO_VERWALTUNG: undefined } as Record<string, string | undefined>;
  assert.equal(kontoPrefs(w.mathe, "k-m", ohneVerwaltung), null);
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "float" }, ohneVerwaltung), false);
  assert.equal(setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", null, "block", ohneVerwaltung), false);
  assert.equal(merkeKontoTour(w.mathe, "l-m", "willkommen", ohneVerwaltung), null);
  assert.equal(await erstbefuellung(w.mathe, "k-m", { env: ohneVerwaltung, tor: w.tor(w.mathe), jetzt: T0 }), false);
  assert.deepEqual(einstellungZeilen(w, w.kind), [{ schluessel: "pad_layout", fach: "", wert: "float" }]);
  assert.deepEqual(einstellungZeilen(w, w.lk), [{ schluessel: "tours_seen", fach: "", wert: JSON.stringify(["willkommen"]) }]);
});

test("ein Fach ohne Konto-Sitzung schreibt nichts für alle Fächer, die anderen Fächer bleiben unverändert", () => {
  const w = welt();
  // der Verteiler meldet Konto-Sitzungen nur in Mathe und Informatik; Physik läuft mit KONTO_SITZUNG=aus
  const mathe = { ...AN, KONTO_SITZUNG_FAECHER: "mathe,informatik" };
  const physik = { ...AN, KONTO_SITZUNG: undefined, KONTO_SITZUNG_FAECHER: "mathe,informatik" } as Record<string, string | undefined>;
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "layers", text_font: "lexend" }, mathe), true);
  assert.equal(schreibeKontoPrefs(w.physik, "k-p", { pad_layout: "float", text_font: "dyslexic" }, physik), false);
  assert.equal(merkeKontoTour(w.physik, "l-p", "willkommen", physik), null);
  assert.equal(kontoPrefs(w.physik, "k-p", physik), null);
  const m = kontoPrefs(w.mathe, "k-m", mathe)!;
  assert.equal(m.werte.padLayout, "layers");
  assert.equal(m.werte.textFont, "lexend");
  assert.deepEqual(einstellungZeilen(w, w.kind), [{ schluessel: "pad_layout", fach: "", wert: "layers" }, { schluessel: "text_font", fach: "", wert: "lexend" }]);
  assert.deepEqual(einstellungZeilen(w, w.lk), []);
});

test("Pause der Verwaltung: die Wahl in der Zwischenzeit gilt nach dem Wiedereinschalten (kein stiller Rücksprung)", async () => {
  const w = welt();
  const aus = { ...AN, KONTO_VERWALTUNG: undefined } as Record<string, string | undefined>;
  schreibeKontoPrefs(w.mathe, "k-m", { text_font: "standard" }, AN);
  assert.equal(await erstbefuellung(w.mathe, "k-m", { env: AN, tor: w.tor(w.mathe), jetzt: T0 }), true);
  // Schalter aus: das Kind wählt in Physik OpenDyslexic (die App schreibt user_prefs und ruft schreibeKontoPrefs)
  setzePrefs(w.physik, "k-p", { text_font: "dyslexic" }, T0 + 1_000);
  schreibeKontoPrefs(w.physik, "k-p", { text_font: "dyslexic" }, aus);
  // Schalter wieder an: Mathe und Physik lesen die neue Wahl
  assert.equal(kontoPrefs(w.mathe, "k-m", AN)!.werte.textFont, "dyslexic");
  assert.equal(kontoPrefs(w.physik, "k-p", AN)!.werte.textFont, "dyslexic");
});

test("nach konten-import: ein jüngeres user_prefs gewinnt über die Zeile aus der Datei, ältere bleiben", async () => {
  const w = welt();
  // so steht es nach dem Import: Zeilen mit alter Zeit und die Merkzeile „nach-import“, keine „erstbefuellt“
  const alt = iso(T0 - 60_000);
  const zeile = (s: string, fach: string, wert: string) =>
    w.roh.prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, ?, ?, ?)").run(w.kind, s, fach, wert, alt);
  zeile("text_font", "", "standard");
  zeile("math_font", "", "ncm");
  zeile("pad_layout", "physik", "float");
  w.roh.prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, '', ?, ?)").run(w.kind, NACH_IMPORT, iso(T0), iso(T0));
  // während des Rückwegs: in Mathe OpenDyslexic gewählt, in Physik das Tastenfeld; Mathe hat math_font nie gesetzt
  setzePrefs(w.mathe, "k-m", { text_font: "dyslexic" }, T0 - 10_000);
  setzePrefs(w.physik, "k-p", { pad_layout: "layers", math_font: "fira" }, T0 - 120_000);
  assert.equal(await erstbefuellung(w.mathe, "k-m", { env: AN, tor: w.tor(w.mathe), jetzt: T0 }), true);
  assert.deepEqual(einstellungZeilen(w, w.kind).filter((z) => z.schluessel !== NACH_IMPORT), [
    { schluessel: "math_font", fach: "", wert: "ncm" },
    { schluessel: "pad_layout", fach: "", wert: "layers" },
    { schluessel: "pad_layout", fach: "physik", wert: "float" },
    { schluessel: "text_font", fach: "", wert: "dyslexic" },
  ]);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person_einstellung WHERE schluessel = ?", NACH_IMPORT)[0]!.n, 0);
  // Physik älter als die Zeile des Fachs: bleibt; jünger: ersetzt
  assert.equal(kontoPrefs(w.physik, "k-p", AN)!.werte.padLayout, "float");
  assert.equal(kontoPrefs(w.mathe, "k-m", AN)!.werte.textFont, "dyslexic");
});

test("Erstbefüllung: gleichzeitige Aufrufe (GET /api/me und /api/me/prefs) fragen die Fächer nur einmal", async () => {
  const w = welt();
  setzePrefs(w.physik, "l-p", { pad_layout: "float" }, T0 - 1_000);
  let anfragen = 0;
  const tor = w.tor(w.mathe);
  const zaehlTor: typeof tor = async (fach, a) => { anfragen++; return tor(fach, a); };
  const [a, b] = await Promise.all([
    erstbefuellung(w.mathe, "l-m", { env: AN, tor: zaehlTor, jetzt: T0 }),
    erstbefuellung(w.mathe, "l-m", { env: AN, tor: zaehlTor, jetzt: T0 }),
  ]);
  assert.deepEqual([a, b], [true, true]);
  // Physik und Informatik je einmal
  assert.equal(anfragen, 2);
  assert.equal(kontoPrefs(w.mathe, "l-m", AN)!.werte.padLayout, "float");
});

test("Erstbefüllung: jüngster Wert je Einstellung über alle Fächer, Touren vereinigt, wartet auf alle Fächer", async () => {
  const w = welt();
  setzePrefs(w.mathe, "l-m", { pad_layout: "layers", math_font: "ncm", calc_methods: "{\"sub\":\"borrow\"}", week_goal: 5, tours_seen: JSON.stringify(["willkommen", "mathe-werkstatt"]) }, T0 - 3_000);
  setzePrefs(w.physik, "l-p", { pad_layout: "float", tours_seen: JSON.stringify(["kurse"]) }, T0 - 1_000);
  setzePrefs(w.informatik, "l-i", { text_font: "lexend" }, T0 - 2_000);
  // Informatik antwortet nicht: nichts geschrieben, keine Merkzeile
  w.netz.weg.add("informatik");
  assert.equal(await erstbefuellung(w.mathe, "l-m", { env: AN, tor: w.tor(w.mathe), jetzt: T0 }), false);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person_einstellung")[0]!.n, 0);
  w.netz.weg.clear();
  // nach einem Fehlschlag fragt dieser Prozess eine Weile nicht erneut (sonst bei jedem GET /api/me alle Fächer)
  assert.equal(await erstbefuellung(w.mathe, "l-m", { env: AN, tor: w.tor(w.mathe), jetzt: T0 + 1_000 }), false);
  // (Merker des Prozesses geleert statt Uhr vorgestellt: die Belege der internen Route gelten nur kurz um T0)
  vergissErstbefuellung();
  assert.equal(await erstbefuellung(w.mathe, "l-m", { env: AN, tor: w.tor(w.mathe), jetzt: T0 }), true);
  assert.deepEqual(einstellungZeilen(w, w.lk), [
    { schluessel: "math_font", fach: "", wert: "ncm" },
    { schluessel: "pad_layout", fach: "", wert: "float" },
    { schluessel: "text_font", fach: "", wert: "lexend" },
    { schluessel: "tours_seen", fach: "", wert: JSON.stringify(["kurse", "willkommen"]) },
  ]);
  // calc_methods und Wochenziel bleiben je Fach (nie auf der Konto-Ebene)
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person_einstellung WHERE schluessel IN ('calc_methods', 'week_goal')")[0]!.n, 0);
  // zweiter Aufruf (auch aus einem anderen Fach): nichts mehr überschrieben
  setzePrefs(w.physik, "l-p", { pad_layout: "block" }, T0 + 1_000);
  vergissErstbefuellung();
  assert.equal(await erstbefuellung(w.physik, "l-p", { env: AN, tor: w.tor(w.physik), jetzt: T0 + 2_000 }), true);
  assert.equal(kontoPrefs(w.mathe, "l-m", AN)!.werte.padLayout, "float");
  // die Touren mit Fach-Kennung bleiben im Fach, die übrigen gelten überall
  assert.deepEqual(kontoPrefs(w.informatik, "l-i", AN)!.toursSeen, ["kurse", "willkommen"]);
});

test("Erstbefüllung: ein dauerhaft fehlendes Fach verhindert sie nicht für immer", async () => {
  const w = welt();
  setzePrefs(w.mathe, "l-m", { pad_layout: "layers" }, T0 - 3_000);
  setzePrefs(w.informatik, "l-i", { text_font: "lexend" }, T0 - 2_000);
  w.netz.weg.add("informatik");
  let t = T0;
  for (let i = 0; i < MAX_FEHLVERSUCHE; i++) {
    assert.equal(await erstbefuellung(w.mathe, "l-m", { env: AN, tor: w.tor(w.mathe), jetzt: t }), false);
    t += WARTEN_NACH_FEHLER_MS;
  }
  // danach ohne das fehlende Fach
  assert.equal(await erstbefuellung(w.mathe, "l-m", { env: AN, tor: w.tor(w.mathe), jetzt: t }), true);
  assert.deepEqual(einstellungZeilen(w, w.lk).filter((z) => z.schluessel !== "tours_seen"), [{ schluessel: "pad_layout", fach: "", wert: "layers" }]);
});

test("prefsGlobal nur, wenn es die Einstellung in mehr als einem Fach der Person gibt", () => {
  const w = welt();
  // Lehrkraft in Mathe, Physik und Informatik: Schrift und Tastenfeld gibt es in mehr als einem ihrer Fächer
  const lk = kontoPrefs(w.mathe, "l-m", AN)!;
  assert.ok(lk.prefsGlobal.includes("textFont"));
  assert.ok(lk.prefsGlobal.includes("padLayout"));
  // Person nur in Mathe: kein Hinweis „Gilt für alle Fächer“
  legeFachPersonAn(w.mathe, "solo", "Solo", "student");
  kontoNachLogin(w.mathe, { userId: "solo", rolle: "student", sub: "s-solo", uuid: "u-solo" }, { env: KONTO_AN, jetzt: iso(T0) });
  const solo = kontoPrefs(w.mathe, "solo", AN)!;
  assert.deepEqual(solo.prefsGlobal, []);
  assert.deepEqual(kontoEinstellungsLage(w.mathe, "solo", AN)!.hier.global, []);
  // geschrieben wird trotzdem in die Zeile für alle Fächer (ein später verbundenes Fach übernimmt den Wert)
  schreibeKontoPrefs(w.mathe, "solo", { text_font: "lexend" }, AN);
  assert.equal(zeilen(w.roh, "SELECT fach FROM konto__person_einstellung WHERE person_id = ? AND schluessel = 'text_font'", personDerFachPerson(w.roh, "mathe", "solo"))[0]!.fach, "");
});

test("ersteWerte: reine Regel", () => {
  const q = (werte: Record<string, string>, updatedAt: string | null, touren: string[] = []) => ({ werte, touren, updatedAt });
  const r = ersteWerte([q({ pad_layout: "block", text_font: "dyslexic" }, "2026-01-01"), q({ pad_layout: "float" }, "2026-02-01", ["physik-a", "b"]), q({ math_font: "ncm" }, null)], AN);
  assert.deepEqual(r.werte, { pad_layout: "float", text_font: "dyslexic", math_font: "ncm" });
  assert.deepEqual(r.touren, ["b"]);
  assert.equal(istFachTour("physik-start", AN), true);
  assert.equal(istFachTour("willkommen", AN), false);
  assert.equal(istFachTour("start-hilfe", AN), false);
  // wirksam: Fach-Zeile vor alle Fächer, nur was es im Fach gibt
  const z = [{ schluessel: "pad_layout", fach: "", wert: "layers" }, { schluessel: "pad_layout", fach: "physik", wert: "float" }, { schluessel: "ton", fach: "", wert: "aus" }];
  assert.deepEqual(wirksam(z, "physik", "student").werte, { pad_layout: "float" });
  assert.deepEqual(wirksam(z, "informatik", "teacher").werte, { ton: "aus" });
  assert.ok(wirksam(z, "mathe", "student").global.includes("pad_layout"));
});

test("Touren: nur Lehrkräfte, nur ohne Fach-Kennung", () => {
  const w = welt();
  assert.deepEqual(merkeKontoTour(w.mathe, "l-m", "willkommen", AN), ["willkommen"]);
  assert.deepEqual(merkeKontoTour(w.mathe, "l-m", "mathe-werkstatt", AN), ["willkommen"]);
  assert.equal(merkeKontoTour(w.mathe, "k-m", "willkommen", AN), null);
  assert.deepEqual(kontoPrefs(w.physik, "l-p", AN)!.toursSeen, ["willkommen"]);
  assert.deepEqual(kontoPrefs(w.physik, "k-p", AN)!.toursSeen, []);
});

test("interne Route prefs-der-person: nur mit Geheimnis, passendem Beleg und Art", async () => {
  const w = welt();
  setzePrefs(w.physik, "k-p", { pad_layout: "float", calc_methods: "{}" }, T0);
  const beleg = (art: "prefs" | "code-ips", ziel = "physik", person = w.kind) => bildeVerwaltungsBeleg({ person, art, ziel }, AN, T0)!;
  const rufe = (kopf: Record<string, string>) => w.routen.physik!.request("/prefs-der-person", { headers: kopf });
  const gut = { "x-konto-intern": GEHEIM, "x-konto-person": w.kind, "x-konto-art": "prefs", "x-konto-beleg": beleg("prefs") };
  const ok = await rufe(gut);
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.deepEqual(body, { fach: "physik", prefs: { werte: { pad_layout: "float" }, touren: [], updatedAt: iso(T0) } });
  assert.equal((await rufe({ ...gut, "x-konto-intern": "falsch" })).status, 404);
  assert.equal((await rufe({ ...gut, "x-konto-art": "code-ips", "x-konto-beleg": beleg("code-ips") })).status, 404);
  assert.equal((await rufe({ ...gut, "x-konto-beleg": beleg("prefs", "mathe") })).status, 404);
  assert.equal((await rufe({ ...gut, "x-konto-person": w.lk })).status, 404);
  // Schalter aus: 404
  const aus = verwaltungInternRouten({ db: w.physik, istAdmin: () => false, rollen: () => { throw new Error("-"); }, env: { ...AN, KONTO_VERWALTUNG: undefined }, jetzt: () => T0 } as unknown as Parameters<typeof verwaltungInternRouten>[0]);
  assert.equal((await aus.request("/prefs-der-person", { headers: gut })).status, 404);
});

test("Sperre: Werte bleiben, wirken aber nicht, eine Wahl wird mitgeschrieben; Löschkette entfernt sie", () => {
  const w = welt();
  schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "layers" }, AN);
  sperren(w.roh, w.kind, { jetzt: iso(T0) });
  assert.equal(kontoPrefs(w.physik, "k-p", AN), null);
  // „Mein Konto“ gibt es nicht, eine Wahl im Fach geht nur mit in die Konto-Zeile
  assert.equal(setzeKontoEinstellung(w.mathe, "k-m", "pad_layout", null, "block", AN), false);
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { pad_layout: "float" }, AN), false);
  assert.deepEqual(einstellungZeilen(w, w.kind), [{ schluessel: "pad_layout", fach: "", wert: "float" }]);
  entsperren(w.roh, w.kind, { jetzt: iso(T0) });
  assert.equal(kontoPrefs(w.physik, "k-p", AN)!.werte.padLayout, "float");
  w.roh.exec("BEGIN");
  entfernePerson(w.roh, w.kind);
  w.roh.exec("COMMIT");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person_einstellung WHERE person_id = ?", w.kind)[0]!.n, 0);
  // die Lehrkraft bleibt unberührt
  schreibeKontoPrefs(w.mathe, "l-m", { text_font: "lexend" }, AN);
  assert.equal(kontoPrefs(w.informatik, "l-i", AN)!.werte.textFont, "lexend");
});

test("Import prüft Einstellungen der Personen", () => {
  assert.equal(personEinstellungGueltig({ schluessel: "pad_layout", fach: "", wert: "float", updated_at: iso(T0) }), true);
  assert.equal(personEinstellungGueltig({ schluessel: "ton", fach: "informatik", wert: "aus", updated_at: iso(T0) }), true);
  assert.equal(personEinstellungGueltig({ schluessel: "tours_seen", fach: "", wert: "[\"a\"]", updated_at: iso(T0) }), true);
  assert.equal(personEinstellungGueltig({ schluessel: "tours_seen", fach: "mathe", wert: "[\"a\"]", updated_at: iso(T0) }), false);
  assert.equal(personEinstellungGueltig({ schluessel: "calc_methods", fach: "", wert: "{}", updated_at: iso(T0) }), false);
  assert.equal(personEinstellungGueltig({ schluessel: "pad_layout", fach: "", wert: "riesig", updated_at: iso(T0) }), false);
  assert.equal(personEinstellungGueltig({ schluessel: "pad_layout", fach: "../x", wert: "block", updated_at: iso(T0) }), false);
  assert.equal(personEinstellungGueltig({ schluessel: "erstbefuellt", fach: "", wert: iso(T0), updated_at: iso(T0) }), false);
});

test("Zusammenführen: Touren vereinigt, Zeile der Zielperson gewinnt, nichts bleibt an der weggeführten Person", () => {
  vergissErstbefuellung();
  const datei = neueGesamtdatei("einstellungen-zusammen");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const f of [mathe, physik]) prefsTabelle(f);
  legeFachPersonAn(mathe, "a", "A", "teacher");
  legeFachPersonAn(physik, "b", "B", "teacher");
  kontoNachLogin(mathe, { userId: "a", rolle: "teacher", sub: "s-a", uuid: null }, { env: KONTO_AN, jetzt: iso(T0) });
  kontoNachLogin(physik, { userId: "b", rolle: "teacher", sub: "s-b", uuid: null }, { env: KONTO_AN, jetzt: iso(T0 + 1000) });
  const roh = rohVon(mathe);
  const pa = personDerFachPerson(roh, "mathe", "a")!, pb = personDerFachPerson(roh, "physik", "b")!;
  merkeKontoTour(mathe, "a", "willkommen", AN);
  merkeKontoTour(physik, "b", "kurse", AN);
  schreibeKontoPrefs(mathe, "a", { pad_layout: "layers" }, AN);
  schreibeKontoPrefs(physik, "b", { pad_layout: "float", text_font: "lexend" }, AN);
  const e = zusammenfuehren(roh, pa, pb, { jetzt: iso(T0 + 2000) });
  const ziel = e.ziel;
  assert.equal(ziel, pa);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__person_einstellung WHERE person_id = ?", pb)[0]!.n, 0);
  assert.deepEqual(zeilen(roh, "SELECT schluessel, wert FROM konto__person_einstellung WHERE person_id = ? ORDER BY schluessel", ziel), [
    { schluessel: "pad_layout", wert: "layers" },
    { schluessel: "text_font", wert: "lexend" },
    { schluessel: "tours_seen", wert: JSON.stringify(["willkommen", "kurse"]) },
  ]);
  assert.deepEqual(kontoPrefs(physik, "b", AN)!.toursSeen, ["willkommen", "kurse"]);
});

test("Zusammenführen: ist nur die Zielperson erstbefüllt, läuft die Erstbefüllung neu (user_prefs der weggeführten Person fließen ein)", async () => {
  vergissErstbefuellung();
  const datei = neueGesamtdatei("einstellungen-zusammen-erst");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const f of [mathe, physik]) prefsTabelle(f);
  legeFachPersonAn(mathe, "a", "A", "student");
  legeFachPersonAn(physik, "b", "B", "student");
  kontoNachLogin(mathe, { userId: "a", rolle: "student", sub: "s-a", uuid: null }, { env: KONTO_AN, jetzt: iso(T0) });
  kontoNachLogin(physik, { userId: "b", rolle: "student", sub: "s-b", uuid: null }, { env: KONTO_AN, jetzt: iso(T0 + 1000) });
  setzePrefs(mathe, "a", { pad_layout: "layers" }, T0 - 5_000);
  setzePrefs(physik, "b", { pad_layout: "float", math_font: "ncm" }, T0 - 1_000);
  const roh = rohVon(mathe);
  const pa = personDerFachPerson(roh, "mathe", "a")!, pb = personDerFachPerson(roh, "physik", "b")!;
  assert.equal(await erstbefuellung(mathe, "a", { env: AN, jetzt: T0 }), true);
  const e = zusammenfuehren(roh, pa, pb, { jetzt: iso(T0 + 2000) });
  assert.equal(e.ziel, pa);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ?", pa, ERSTBEFUELLT)[0]!.n, 0);
  const intern = (f: FachDatabase) => verwaltungInternRouten({ db: f, istAdmin: () => false, rollen: () => { throw new Error("nicht gebraucht"); }, env: AN, jetzt: () => T0 } as unknown as Parameters<typeof verwaltungInternRouten>[0]);
  const routen = { mathe: intern(mathe), physik: intern(physik) };
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    const fach = u.port === "18932" ? "physik" : "mathe";
    return routen[fach].request(u.pathname.replace("/api/konto/intern/verwaltung", "") + u.search, init);
  }) as typeof fetch;
  const tor = verwaltungsTor({ eigenesFach: "mathe", eigeneRouten: routen.mathe, env: AN, fetchFn });
  assert.equal(await erstbefuellung(mathe, "a", { env: AN, tor, jetzt: T0 + 3000 }), true);
  // vorhandener Wert der Zielperson bleibt, fehlender kommt aus Physik dazu
  assert.deepEqual(zeilen(roh, "SELECT schluessel, wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel <> ? ORDER BY schluessel", pa, ERSTBEFUELLT), [
    { schluessel: "math_font", wert: "ncm" },
    { schluessel: "pad_layout", wert: "layers" },
  ]);
});

test("calc_methods und Wochenziel bleiben je Fach: Mathe schreibt sie nicht auf die Konto-Ebene, Physik sieht sie nicht", () => {
  const w = welt();
  setzePrefs(w.physik, "k-p", { calc_methods: JSON.stringify({ sub: "ab" }), week_goal: 3 }, T0);
  assert.equal(schreibeKontoPrefs(w.mathe, "k-m", { calc_methods: JSON.stringify({ sub: "ee" }), week_goal: "5", pad_layout: "layers" } as Record<string, string>, AN), true);
  assert.deepEqual(einstellungZeilen(w, w.kind), [{ schluessel: "pad_layout", fach: "", wert: "layers" }]);
  const p = kontoPrefs(w.physik, "k-p", AN)!;
  assert.deepEqual(Object.keys(p.werte), ["padLayout"]);
  const physik = w.physik.prepare("SELECT calc_methods, week_goal FROM user_prefs WHERE user_id = 'k-p'").get() as { calc_methods: string; week_goal: number };
  assert.equal(physik.calc_methods, JSON.stringify({ sub: "ab" }));
  assert.equal(physik.week_goal, 3);
});

test("„Mein Konto“: ohne Wert für alle Fächer zeigt „standard“ den wirksamen Wert hier, mit Abweichung dieses Fachs", () => {
  const w = welt();
  setzePrefs(w.mathe, "k-m", { text_font: "dyslexic" }, T0);
  assert.equal(kontoEinstellungsLage(w.mathe, "k-m", AN)!.zeilen.find((z) => z.schluessel === "text_font")!.standard, "dyslexic");
  setzeKontoEinstellung(w.mathe, "k-m", "text_font", "mathe", "lexend", AN, iso(T0));
  const z = kontoEinstellungsLage(w.mathe, "k-m", AN)!.zeilen.find((x) => x.schluessel === "text_font")!;
  assert.equal(z.alle, null);
  assert.equal(z.standard, "lexend");
  assert.equal(kontoEinstellungsLage(w.physik, "k-p", AN)!.zeilen.find((x) => x.schluessel === "text_font")!.standard, "standard");
});
