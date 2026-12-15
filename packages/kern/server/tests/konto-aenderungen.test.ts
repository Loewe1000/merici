// Protokoll der Änderungen mit handelnder Person (Paket 18.6): Spalte in einer alten Datei nachtragen, handelnde Person je Vorgang, Löschkette und Aufräumlauf,
// Route GET /plattform/aenderungen (Rechte, Filter, Seiten, Namen erst beim Anzeigen) und der Klartext für jede Art.
// npx tsx --test packages/kern/server/tests/konto-aenderungen.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { kontoAdminRouten } from "../konto/admin-routes.ts";
import { AENDERUNGS_ARTEN, AUDIT_ARTEN, AUDIT_SYSTEM, auditVonDa, kontoAudit } from "../konto/audit.ts";
import { auskunftUeberPerson } from "../konto/auskunft.ts";
import { bereinigeKonto } from "../konto/bereinigen.ts";
import { stelleKontoCodeAus, zieheAlleKontoCodesZurueck } from "../konto/codes.ts";
import { bestaetigeKlasse, beantrageKlasse, trageKlasseEin, widerrufeKlasse } from "../konto/klassenlehrkraft.ts";
import { kontoLoeschkette, loescheKontoSpuren } from "../konto/loeschkette.ts";
import { sperren, zusammenfuehren } from "../konto/operationen.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { vergibRecht, widerrufeRecht } from "../konto/recht.ts";
import { ensureKontoSchema, KONTO_SCHEMA_VERSION } from "../konto/schema.ts";
import { setzeSchulEinstellung } from "../konto/schul-einstellung.ts";
import { kontoKontext, legeKontoSitzungAn } from "../konto/sitzung.ts";
import { liesAenderungen, type AenderungsZeile } from "../../src/shared/konto-admin-types.ts";
import { AENDERUNG_OPTIONEN, AENDERUNG_TEXT, betroffenText, einzelheitText, fachText, vorgangText, werText } from "../../src/ui/aenderungen-text.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zeilen } from "./konto-hilfe.ts";

const T0 = Date.parse("2026-12-10T08:00:00.000Z");
const TAG = 86_400_000;
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const ENV = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_VERWALTUNG: "an", KONTO_ADMIN_UUIDS: `${ADMIN_A}, ${ADMIN_B}` };
const iso = (ms: number) => new Date(ms).toISOString();

function welt(o: { env?: Record<string, string>; verwaltung?: boolean } = {}) {
  const env = { ...ENV, ...o.env };
  const datei = neueGesamtdatei("aenderungen");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student" } = {}) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: iso(T0) });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    t1: login(mathe, "t1", { rolle: "teacher", uuid: ADMIN_A }), t2: login(mathe, "t2", { rolle: "teacher", uuid: ADMIN_B }),
    t3: login(mathe, "t3", { rolle: "teacher" }), t3p: login(physik, "t3p", { rolle: "teacher" }),
    k1: login(mathe, "k1", { uuid: "u-k1" }), k1p: login(physik, "k1p", { uuid: "u-k1" }), k2: login(mathe, "k2"),
  };
  roh.prepare("INSERT INTO konto__klasse (gruppen_key, name, jahrgang, zuletzt_gesehen) VALUES ('uuid:k7b', '7b', 7, ?)").run(iso(T0));
  roh.prepare("DELETE FROM konto__audit").run();
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: T0 }) });
  });
  app.route("/a", kontoAdminRouten({
    db: mathe, secure: false, env, jetzt: () => T0, verwaltung: o.verwaltung ?? true,
    fachUser: (c) => { const id = c.req.header("x-user"); return (id ? (mathe.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as { id: string; role: string } | undefined) : undefined) ?? null; },
    istFachAdmin: (c) => c.req.header("x-fach-admin") === "1",
    fachCookie: (c) => c.req.header("x-fach-cookie"),
  }));
  const sitzung = async (person: string, uuid: string | null) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid }) });
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const ruf = (methode: string, pfad: string, o: { cookie?: string; user?: string; fachAdmin?: boolean; fachCookie?: string; body?: unknown } = {}) =>
    app.request(`/a${pfad}`, {
      method: methode, body: o.body === undefined ? undefined : JSON.stringify(o.body),
      headers: { "content-type": "application/json", ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.user ? { "x-user": o.user } : {}), ...(o.fachAdmin ? { "x-fach-admin": "1" } : {}), ...(o.fachCookie ? { "x-fach-cookie": o.fachCookie } : {}) },
    });
  const audit = () => zeilen(roh, "SELECT art, person_id, von_person_id FROM konto__audit ORDER BY id").map((z) => [z.art, z.person_id, z.von_person_id]);
  return { datei, mathe, physik, roh, p, sitzung, ruf, audit };
}

test("Nachtragen: Eine Datei ohne die Spalte bekommt sie beim Start, alte Einträge bleiben ohne handelnde Person, die Schema-Version bleibt; ohne Spalte schreibt kontoAudit weiter", () => {
  const w = welt();
  w.roh.exec("ALTER TABLE konto__audit DROP COLUMN von_person_id");
  assert.equal(auditVonDa(w.roh), false);
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0), von: w.p.t1 });
  loescheKontoSpuren(w.roh, "mathe", "k2", { jetzt: iso(T0) });
  const version = () => zeilen(w.roh, "SELECT value FROM konto__meta WHERE key = 'schema_version'")[0]!.value;
  const vorher = version();
  assert.equal(ensureKontoSchema(w.mathe, KONTO_AN), true);
  assert.equal(auditVonDa(w.roh), true);
  assert.equal(version(), vorher);
  assert.equal(Number(vorher), KONTO_SCHEMA_VERSION);
  assert.deepEqual(w.audit()[0], ["gesperrt", w.p.k1, null]);
  kontoAudit(w.roh, "entsperrt", w.p.k1, { zeit: iso(T0), von: w.p.t1 });
  assert.deepEqual(w.audit().at(-1), ["entsperrt", w.p.k1, w.p.t1]);
  // so schreibt ein älterer Code: mit benannten Spalten, ohne die neue
  w.roh.prepare("INSERT INTO konto__audit (zeit, art, person_id, fach, zahl) VALUES (?, 'getrennt', NULL, 'mathe', 1)").run(iso(T0));
  assert.deepEqual(w.audit().at(-1), ["getrennt", null, null]);
});

test("Sperren und Trennen durch Plattform-Admins nennen die handelnde Person", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  assert.equal((await w.ruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: w.p.k2 } })).status, 200);
  assert.equal((await w.ruf("POST", "/plattform/trennen", { cookie: c1, user: "t1", body: { fach: "physik", userId: "k1p" } })).status, 200);
  const arten = w.audit();
  assert.deepEqual(arten.filter((z) => z[0] === "gesperrt"), [["gesperrt", w.p.k2, w.p.t1]]);
  assert.deepEqual(arten.filter((z) => z[0] === "getrennt").map((z) => z[2]), [w.p.t1]);
});

test("Trennen im Fach: Der Fach-Admin steht mit seiner Konto-Person, ohne Konto-Person (lokales Konto) bleibt das Feld leer", async () => {
  for (const mitPerson of [true, false]) {
    const w = welt();
    if (!mitPerson) legeFachPersonAn(w.mathe, "lokal", "Lokale Administration", "teacher");
    const user = mitPerson ? "t3" : "lokal";
    w.mathe.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)")
      .run(crypto.createHash("sha256").update("frisch").digest("hex"), user, iso(T0), iso(T0 + TAG), iso(T0));
    const r = await w.ruf("POST", "/fach/trennen", { user, fachAdmin: true, fachCookie: "frisch", body: { userId: "k1" } });
    assert.equal(r.status, 200, await r.clone().text());
    assert.deepEqual(w.audit().filter((z) => z[0] === "getrennt").map((z) => z[2]), [mitPerson ? w.p.t3 : null]);
  }
});

test("Auskunft: zählt Einträge mit der Person als betroffener und als handelnder, jeden Eintrag einmal", () => {
  const w = welt();
  const n = (p: string) => auskunftUeberPerson(w.roh, p).konto.audit;
  assert.equal(n(w.p.t1), 0);
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0), von: w.p.t1 });
  kontoAudit(w.roh, "recht-vergeben", w.p.t1, { zeit: iso(T0), von: w.p.t2 });
  kontoAudit(w.roh, "klassenlehrkraft-beendet", w.p.t1, { zeit: iso(T0), von: w.p.t1 });
  kontoAudit(w.roh, "bereinigt", null, { zeit: iso(T0), von: AUDIT_SYSTEM });
  assert.deepEqual([n(w.p.t1), n(w.p.t2), n(w.p.k1), n(w.p.k2)], [3, 1, 1, 0]);
});

test("Auskunft: Einträge mit der Kennung einer aufgegangenen Person zählen bei der Zielperson mit, als betroffene und als handelnde", () => {
  const w = welt();
  // aufgegangene Person, wie sie eine Zusammenführung hinterlässt
  w.roh.prepare("UPDATE konto__person SET merged_into = ? WHERE id = ?").run(w.p.t3, w.p.t3p);
  kontoAudit(w.roh, "recht-vergeben", w.p.t3p, { zeit: iso(T0), von: w.p.t1 });
  kontoAudit(w.roh, "gesperrt", w.p.k2, { zeit: iso(T0), von: w.p.t3p });
  kontoAudit(w.roh, "klassenlehrkraft-beendet", w.p.t3, { zeit: iso(T0), von: w.p.t3p });
  assert.equal(auskunftUeberPerson(w.roh, w.p.t3).konto.audit, 3);
});

test("Zusammenführen mit Zweitbestätigung: eingetragen ist die bestätigende Person, nicht die anfragende", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  const r = await w.ruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } });
  assert.equal(r.status, 202);
  const { freigabe } = (await r.json()) as { freigabe: { id: string } };
  assert.equal((await w.ruf("POST", `/plattform/freigaben/${freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" })).status, 200);
  assert.deepEqual(w.audit().filter((z) => z[0] === "zusammengefuehrt").map((z) => z[2]), [w.p.t2]);
});

test("Klassenleitung, Rechte und Schuleinstellungen: jede Entscheidung mit Person, das Aufräumen mit „system“", () => {
  const w = welt();
  const z = trageKlasseEin(w.roh, { personId: w.p.t3, gruppenKey: "uuid:k7b", von: w.p.t1, jetzt: T0 });
  widerrufeKlasse(w.roh, z.id, T0 + 1000, w.p.t2);
  const a = beantrageKlasse(w.roh, { personId: w.p.t3, gruppenKey: "uuid:k7b", antragstellerName: "Name", jetzt: T0 + 2000 });
  bestaetigeKlasse(w.roh, a.id, { von: w.p.t1, istPlattformAdmin: true, modus: "an", jetzt: T0 + 3000 });
  vergibRecht(w.roh, { personId: w.p.t3, recht: "schulzahlen", von: w.p.t1, jetzt: iso(T0) });
  widerrufeRecht(w.roh, w.p.t3, "schulzahlen", iso(T0), w.p.t2);
  setzeSchulEinstellung(w.roh, { schluessel: "schulname", fach: "", wert: "Schule", person: w.p.t1, jetzt: iso(T0) });
  assert.deepEqual(w.audit().map((x) => [x[0], x[2]]), [
    ["klassenlehrkraft-eingetragen", w.p.t1], ["klassenlehrkraft-widerrufen", w.p.t2], ["klassenlehrkraft-bestaetigt", w.p.t1],
    ["recht-vergeben", w.p.t1], ["recht-widerrufen", w.p.t2], ["schuleinstellung-geaendert", w.p.t1],
  ]);
});

test("Löschkette: Mit der Person verschwindet ihre Kennung auch als handelnde, der Eintrag bleibt; wer ein Kind im Fach löscht, steht im Protokoll", () => {
  const w = welt();
  sperren(w.roh, w.p.k2, { jetzt: iso(T0), handelnd: w.p.t3 });
  sperren(w.roh, w.p.k1, { jetzt: iso(T0), handelnd: w.p.t1 });
  loescheKontoSpuren(w.roh, "mathe", "t3", { jetzt: iso(T0), rolle: "teacher" });
  const sperr = () => w.audit().filter((z) => z[0] === "gesperrt");
  assert.deepEqual(sperr(), [["gesperrt", w.p.k2, null], ["gesperrt", w.p.k1, w.p.t1]]);
  kontoLoeschkette(w.mathe, "k2", { jetzt: iso(T0), vonUserId: "t1" });
  assert.deepEqual(w.audit().filter((z) => z[0] === "fach-person-geloescht").at(-1), ["fach-person-geloescht", null, w.p.t1]);
});

test("Löschkette nach einer Zusammenführung: Auch die Kennungen der aufgegebenen Person verschwinden sofort, andere bleiben", () => {
  const w = welt();
  const { ziel, aufgegeben } = zusammenfuehren(w.roh, w.p.t3, w.p.t3p, { jetzt: iso(T0), handelnd: w.p.t1 });
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0), von: aufgegeben });
  kontoAudit(w.roh, "recht-vergeben", aufgegeben, { zeit: iso(T0), von: w.p.t1 });
  loescheKontoSpuren(w.roh, "mathe", "t3", { jetzt: iso(T0), rolle: "teacher" });
  assert.ok(w.audit().flat().includes(aufgegeben), "eine Fach-Person bleibt, die Person auch");
  loescheKontoSpuren(w.roh, "physik", "t3p", { jetzt: iso(T0), rolle: "teacher" });
  const a = w.audit();
  assert.ok(!a.flat().includes(aufgegeben) && !a.flat().includes(ziel));
  assert.deepEqual(a.filter((z) => z[0] === "gesperrt" || z[0] === "recht-vergeben"), [["gesperrt", w.p.k1, null], ["recht-vergeben", null, w.p.t1]]);
});

test("Aufräumlauf: leert eine Kennung, zu der es keine Person mehr gibt (älterer Code hat gelöscht), „system“ bleibt", () => {
  const w = welt();
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0), von: "weg" });
  kontoAudit(w.roh, "bereinigt", null, { zeit: iso(T0), zahl: 1, von: AUDIT_SYSTEM });
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0 - 181 * TAG), von: w.p.t1 });
  bereinigeKonto(w.roh, { jetzt: new Date(T0) });
  assert.deepEqual(w.audit().slice(0, 2), [["gesperrt", w.p.k1, null], ["bereinigt", null, AUDIT_SYSTEM]]);
  assert.equal(w.audit().filter((z) => z[0] === "gesperrt").length, 1, "nach 180 Tagen gelöscht");
});

test("GET /plattform/aenderungen: nur Plattform-Admins, neueste zuerst, Namen aufgelöst, automatisch und nicht erfasst getrennt, Filter und Seiten", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const admin = { cookie: c1, user: "t1" };
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zahl: 2, zeit: iso(T0 - 3 * TAG), von: w.p.t2 });
  kontoAudit(w.roh, "bereinigt", null, { zahl: 4, zeit: iso(T0 - 2 * TAG), von: AUDIT_SYSTEM });
  kontoAudit(w.roh, "getrennt", w.p.k1, { fach: "physik", zeit: iso(T0 - 40 * TAG) });
  kontoAudit(w.roh, "schuleinstellung-geaendert", w.p.t1, { rolle: "ferien", zeit: iso(T0 - 5 * TAG) });
  kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0 - 200 * TAG), von: w.p.t1 });
  for (const o of [{}, { user: "t1" }, { user: "t3", fachAdmin: true }, { cookie: await w.sitzung(w.p.t3, null), user: "t3", fachAdmin: true }, { cookie: await w.sitzung(w.p.k1, "u-k1"), user: "k1" }]) {
    const r = await w.ruf("GET", "/plattform/aenderungen", o);
    assert.ok(r.status === 401 || r.status === 403, `${JSON.stringify(o)}: ${r.status}`);
  }
  const hole = async (q = "") => { const r = await w.ruf("GET", `/plattform/aenderungen${q}`, admin); assert.equal(r.status, 200, await r.clone().text()); const j = (await r.json()) as { gesamt: number }; return { gesamt: j.gesamt, zeilen: liesAenderungen(j) }; };
  const alle = await hole();
  assert.equal(alle.gesamt, 4, "höchstens 180 Tage");
  assert.deepEqual(alle.zeilen.map((z) => [z.art, betroffenText(z), werText(z)]), [
    ["bereinigt", "ohne Person", "automatisch"], ["gesperrt", "Name k1", "Name t2"],
    ["schuleinstellung-geaendert", "ohne Person", "Name t1"], ["getrennt", "Name k1", "nicht erfasst"],
  ]);
  const roh = await (await w.ruf("GET", "/plattform/aenderungen", admin)).text();
  for (const id of Object.values(w.p)) assert.ok(!roh.includes(id), "keine Konto-IDs in der Antwort");
  assert.equal((await hole("?tage=30")).gesamt, 3);
  assert.equal((await hole("?tage=9999")).gesamt, 4);
  assert.deepEqual((await hole("?art=gesperrt")).zeilen.map((z) => z.art), ["gesperrt"]);
  assert.deepEqual((await hole("?offset=3")).zeilen.map((z) => z.art), ["getrennt"]);
  for (const q of ["?art=unfug", "?art=toString", "?tage=0", "?tage=x"]) assert.equal((await w.ruf("GET", `/plattform/aenderungen${q}`, admin)).status, 400, q);
});

test("GET /plattform/aenderungen: Anmeldecodes der Lehrkräfte (Unterricht) fehlen in Liste, Zahl und Filter, gespeichert bleiben sie; das Zurückziehen durch Plattform-Admins steht mit Person da", async () => {
  const w = welt();
  const admin = { cookie: await w.sitzung(w.p.t1, ADMIN_A), user: "t1" };
  assert.ok(stelleKontoCodeAus(kontoKontext(w.mathe, false, { ...ENV, KONTO_CODE_GEHEIMNIS: "test-geheimnis-der-codes-0123456789abcdef" })!, "k1", "t3", new Date(T0)));
  assert.deepEqual(w.audit(), [["code-ausgestellt", w.p.k1, null]]);
  const hole = async () => { const r = await w.ruf("GET", "/plattform/aenderungen", admin); assert.equal(r.status, 200); const j = (await r.json()) as { gesamt: number }; return { gesamt: j.gesamt, zeilen: liesAenderungen(j) }; };
  assert.deepEqual(await hole(), { gesamt: 0, zeilen: [] });
  assert.equal((await w.ruf("GET", "/plattform/aenderungen?art=code-ausgestellt", admin)).status, 400);
  zieheAlleKontoCodesZurueck(w.roh, w.p.k1, { jetzt: iso(T0), audit: true, handelnd: w.p.t1 });
  const danach = await hole();
  assert.equal(danach.gesamt, 1);
  assert.deepEqual(danach.zeilen.map((z) => [z.art, werText(z)]), [["codes-zurueckgezogen", "Name t1"]]);
});

test("GET /plattform/aenderungen: 404 ohne KONTO_UEBERSICHT, ohne KONTO_VERWALTUNG und im Fach, auch für Plattform-Admins; die Zugriffe bleiben wie vorher", async () => {
  const faelle: [string, Parameters<typeof welt>[0], string][] = [
    ["KONTO_UEBERSICHT aus", { env: { KONTO_UEBERSICHT: "aus" } }, "uebersicht-aus"], ["KONTO_UEBERSICHT fehlt", { env: { KONTO_UEBERSICHT: "" } }, "uebersicht-aus"],
    ["KONTO_VERWALTUNG aus", { env: { KONTO_VERWALTUNG: "aus" } }, "verwaltung-aus"],
    ["im Fach, beide an", { verwaltung: false }, "verwaltung-aus"], ["im Fach, KONTO_VERWALTUNG aus", { verwaltung: false, env: { KONTO_VERWALTUNG: "aus" } }, "verwaltung-aus"],
  ];
  for (const [grund, o, code] of faelle) {
    const w = welt(o);
    kontoAudit(w.roh, "gesperrt", w.p.k1, { zeit: iso(T0), von: w.p.t2 });
    const admin = { cookie: await w.sitzung(w.p.t1, ADMIN_A), user: "t1" };
    const r = await w.ruf("GET", "/plattform/aenderungen", admin);
    assert.equal(r.status, 404, grund);
    assert.deepEqual(await r.json(), { error: "Nicht gefunden.", code }, grund);
    assert.equal((await w.ruf("GET", "/plattform/zugriffe", admin)).status, 200, `${grund}: Zugriffe`);
  }
});

test("Klartext: jede Art hat einen eigenen Text ohne Gedankenstrich und einen Eintrag im Filter; Einzelheiten", () => {
  const texte = AENDERUNGS_ARTEN.map((a) => AENDERUNG_TEXT[a].text);
  assert.equal(new Set(texte).size, AENDERUNGS_ARTEN.length);
  for (const t of texte) assert.match(t, /^[A-ZÄÖÜ][^–—"]+$/);
  assert.deepEqual(new Set(AENDERUNG_OPTIONEN.map((o) => o.value)), new Set(["", ...AENDERUNGS_ARTEN]));
  assert.deepEqual(AUDIT_ARTEN.filter((a) => !(AENDERUNGS_ARTEN as readonly string[]).includes(a)), ["code-ausgestellt"], "nur Vorgänge aus dem Unterricht fehlen");
  const z = (x: Partial<AenderungsZeile>): AenderungsZeile => ({ id: 1, zeit: iso(T0), art: "gesperrt", person: null, fach: null, zahl: null, rolle: null, von: { art: "unbekannt", name: "" }, ...x });
  // ohne Angaben bleibt jede Einzelheit lesbar (kein „null“)
  for (const art of AENDERUNGS_ARTEN) assert.doesNotMatch(einzelheitText(z({ art })), /null|undefined/);
  assert.equal(einzelheitText(z({ zahl: 1 })), "in 1 Fach");
  assert.equal(einzelheitText(z({ zahl: 3 })), "in 3 Fächern");
  const recht = z({ art: "recht-vergeben", fach: "schulzahlen" });
  assert.deepEqual([einzelheitText(recht), fachText(recht)], ["Zahlen der ganzen Schule", ""]);
  assert.deepEqual([einzelheitText(z({ art: "schuleinstellung-geaendert", rolle: "ferien" })), fachText(z({ art: "schuleinstellung-geaendert" }))], ["Ferien", "alle Fächer"]);
  assert.equal(fachText(z({ art: "getrennt", fach: "physik" })), "Physik");
  assert.notEqual(einzelheitText(z({ art: "rolle-vergeben", rolle: "mcp", fach: "mathe" })), "");
  assert.equal(vorgangText("neue-art"), "neue-art");
  assert.deepEqual(["konten-import", "person-geloescht", "neue-art"].map((art) => betroffenText({ art, person: null })), ["ohne Person", "gelöschte Person oder ohne Person", "gelöschte Person oder ohne Person"]);
});
