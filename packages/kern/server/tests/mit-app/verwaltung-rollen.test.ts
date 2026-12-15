// Rollen je Fach in der Verwaltung an der Wurzel (Plan einheitliche Anmeldung, Paket 17.2): Einhängepunkt (rollen-register.ts, rights.ts), interne
// Rollen-Routen je Fach (konto/rollen-intern.ts) und /api/verwaltung/rollen (konto/rollen-routes.ts). Mehr-Worker: Wurzel-Fach Mathe im Prozess,
// Physik „über das Netz“ (eigene Routen hinter fetch, abschaltbar für den Ausfall). Geprüft: Vergabe in einem Nicht-Wurzel-Fach wirkt dort sofort
// auf hasRight und isAdmin, Fachgrenzen der Fach-Admins und nie „admin“, Selbstvergabe nur mit Freigabe, Kinder abgewiesen, letzter Admin und
// Betriebs-Admin geschützt, mcp-Entzug widerruft die Schlüssel, Audit und Mitteilung, gesperrte Person, Ausfall eines Fachs, Schalter aus,
// Trennen lässt die Rechte bei der Fach-Person, Löschen der Fach-Person nimmt ihre Zeilen über die Fremdschlüssel mit.
// Dazu: Eine Admin-Zeile einer IServ-Person macht sie nicht zum lokalen Konto (Anmeldeseite, Passwortpflicht).
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/verwaltung-rollen.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { newId, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { HttpError } from "../../errors.ts";
import type { FachDatabase } from "../../fach-db/fach-database.ts";
import { localAdminRoutes, resetLocalAdminThrottle, verifyLocalAdmin } from "../../local-admin.ts";
import { sperren, trennen } from "../../konto/operationen.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { speichereKontoAbo } from "../../konto/push-konto.ts";
import { rollenInternRouten } from "../../konto/rollen-intern.ts";
import { rollenTor } from "../../konto/rollen-routes.ts";
import { fachPersonGesperrt, legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { verwaltungInternRouten, verwaltungsTor } from "../../konto/verwaltung-recht.ts";
import { verwaltungsRouten } from "../../konto/verwaltung-routen.ts";
import { hasRight, isRoleKey, rollenQuelle, setRoleIntern } from "../../rights.ts";
import { isAdmin, loadSession, SESSION_COOKIE, userMitAdminFeldern } from "../../sessions.ts";
import type { PushMessage } from "../../push/webpush.ts";
import type { RollenMatrix } from "../../../src/shared/verwaltung-types.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "../konto-hilfe.ts";

const T0 = Date.parse("2026-12-15T09:00:00.000Z");
const MIN = 60_000;
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const GEHEIM = "verwaltung-intern-geheimnis-0123456789abcdef";
const iso = (ms: number) => new Date(ms).toISOString();

const ENV: Record<string, string> = {
  ...KONTO_AN, FAECHER: "mathe,physik", KONTO_SITZUNG: "an", KONTO_VERWALTUNG: "an",
  KONTO_ADMIN_UUIDS: `${ADMIN_A}, ${ADMIN_B}`, KONTO_INTERN: GEHEIM, FACH_PORTS: "mathe:18911,physik:18912",
  KONTO_CODE_GEHEIMNIS: "konto-code-geheimnis-fuer-den-test-0123456789",
};

/** Fach-Tabellen, die rights.ts und mcp/access.ts brauchen (zusätzlich zu den kleinen Tabellen der Konto-Tests) */
function rollenTabellen(db: FachDatabase) {
  db.exec(`ALTER TABLE users ADD COLUMN account TEXT; ALTER TABLE users ADD COLUMN origin TEXT NOT NULL DEFAULT 'iserv';
    CREATE TABLE IF NOT EXISTS user_roles (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL CHECK (role IN ('mcp', 'admin')), granted_by TEXT REFERENCES users(id) ON DELETE SET NULL, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, role));
    CREATE TABLE IF NOT EXISTS teacher_rights (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, right_key TEXT NOT NULL, granted_by TEXT REFERENCES users(id) ON DELETE SET NULL, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, right_key));
    CREATE TABLE IF NOT EXISTS sso_providers (id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS user_identities (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, provider_id TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0)`);
}

const konfig = (adminAccounts: string[] = []) => ({ adminAccounts, demoMode: false }) as unknown as Config;

interface Gesendet { endpoint: string; message: PushMessage }

function welt(o: { env?: Record<string, string>; physikAus?: boolean } = {}) {
  const env = o.env ?? ENV;
  const datei = neueGesamtdatei("rollen");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  rollenTabellen(mathe);
  rollenTabellen(physik);
  const roh = rohVon(mathe);
  const zeit = { ms: T0 };
  const cfg = { mathe: konfig(), physik: konfig(["chef"]) };
  const login = (db: FachDatabase, userId: string, l: { rolle?: "teacher" | "student"; uuid?: string | null; account?: string } = {}) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, `Name ${userId}`, rolle);
    if (l.account) db.prepare("UPDATE users SET account = ? WHERE id = ?").run(l.account, userId);
    kontoNachLogin(db, { userId, rolle, sub: `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: iso(zeit.ms) });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    // Plattform-Admin A nur in Physik (Wurzel ist Mathe), Plattform-Admin B nur in Mathe
    admin: login(physik, "pa", { rolle: "teacher", uuid: ADMIN_A }),
    admin2: login(mathe, "pb", { rolle: "teacher", uuid: ADMIN_B }),
    fachAdmin: login(mathe, "fa", { rolle: "teacher", uuid: "u-fa" }),
    lehrkraft: login(mathe, "lk", { rolle: "teacher", uuid: "u-lk" }),
    chef: login(physik, "chef", { rolle: "teacher", uuid: "u-chef", account: "chef" }),
    kind: login(mathe, "k1", { uuid: "u-k1" }),
  };
  login(physik, "lkp", { rolle: "teacher", uuid: "u-lk" }); // dieselbe Lehrkraft auch in Physik
  login(physik, "fap", { rolle: "teacher", uuid: "u-fa" }); // der Mathe-Fach-Admin ist in Physik nur Lehrkraft
  // Fach-Admin in Mathe über user_roles 'admin' (der einzige Admin in Mathe); in Physik ist „chef“ Admin aus der Betreibereinstellung
  mathe.prepare("INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES ('fa', 'admin', NULL, ?)").run(iso(T0));

  const istAdmin = (db: FachDatabase, c: Config) => (id: string) => isAdmin(userMitAdminFeldern(db, id), c);
  const quelleMathe = rollenQuelle(mathe, cfg.mathe);
  const quellePhysik = rollenQuelle(physik, cfg.physik);
  const deps = (db: FachDatabase, c: Config, q: typeof quelleMathe) => ({ db, istAdmin: istAdmin(db, c), rollen: () => q, env, jetzt: () => zeit.ms });
  const internMathe = verwaltungInternRouten(deps(mathe, cfg.mathe, quelleMathe));
  const internPhysik = verwaltungInternRouten(deps(physik, cfg.physik, quellePhysik));
  const rollenMathe = rollenInternRouten(deps(mathe, cfg.mathe, quelleMathe));
  const rollenPhysik = rollenInternRouten(deps(physik, cfg.physik, quellePhysik));
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    if (o.physikAus) return new Promise<Response>(() => undefined);
    const u = new URL(String(url));
    if (u.pathname.startsWith("/api/konto/intern/rollen")) return rollenPhysik.request(u.pathname.replace("/api/konto/intern/rollen", "") || "/", init);
    return internPhysik.request(u.pathname.replace("/api/konto/intern/verwaltung", "") + u.search, init);
  }) as typeof fetch;
  const gesendet: Gesendet[] = [];
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: b.jetzt ?? zeit.ms }) });
  });
  app.route("/api/verwaltung", verwaltungsRouten({
    db: mathe, secure: false, intern: internMathe, env, jetzt: () => zeit.ms,
    tor: verwaltungsTor({ eigenesFach: "mathe", eigeneRouten: internMathe, env, fetchFn }),
    rollenIntern: rollenMathe,
    rollenTor: rollenTor({ eigenesFach: "mathe", eigeneRouten: rollenMathe, env, fetchFn }),
    sende: async (sub, message) => { gesendet.push({ endpoint: sub.endpoint, message }); return { ok: true }; },
  }));
  const sitzung = async (person: string, uuid: string | null, angelegt = zeit.ms) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid, jetzt: angelegt }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const aufruf = (methode: string, pfad: string, o2: { cookie?: string; body?: unknown } = {}) =>
    app.request(pfad, {
      method: methode,
      headers: { "content-type": "application/json", ...(o2.cookie ? { cookie: o2.cookie } : {}) },
      body: o2.body === undefined ? undefined : JSON.stringify(o2.body),
    });
  const setze = (cookie: string, fach: string, person: string, rolle: string, vergeben = true) => aufruf("PUT", "/api/verwaltung/rollen", { cookie, body: { fach, person, rolle, vergeben } });
  const matrix = async (cookie: string): Promise<RollenMatrix> => {
    const r = await aufruf("GET", "/api/verwaltung/rollen", { cookie });
    assert.equal(r.status, 200, await r.clone().text());
    return (await r.json()) as RollenMatrix;
  };
  // nur „review“: das einzige Fachrecht, das es in allen vier Fächern gibt (der Test läuft in jeder App)
  const recht = (db: FachDatabase, c: Config, userId: string, r: "review") => hasRight(db, c, userMitAdminFeldern(db, userId), r);
  const admin = (db: FachDatabase, c: Config, userId: string) => isAdmin(userMitAdminFeldern(db, userId), c);
  return { mathe, physik, roh, p, zeit, cfg, app, sitzung, aufruf, setze, matrix, recht, admin, gesendet, rollenMathe };
}

const code = async (r: Response) => ((await r.json()) as { code?: string }).code;

test("Plattform-Admin vergibt in Physik (nicht das Wurzel-Fach): hasRight und isAdmin wirken dort sofort, ohne Neustart", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  assert.equal(w.recht(w.physik, w.cfg.physik, "lkp", "review"), false);
  const r = await w.setze(c, "physik", w.p.lehrkraft, "review");
  assert.equal(r.status, 200, await r.clone().text());
  assert.deepEqual(await r.json(), { ok: true, geaendert: true });
  assert.equal(w.recht(w.physik, w.cfg.physik, "lkp", "review"), true, "Recht in Physik");
  assert.equal(w.recht(w.mathe, w.cfg.mathe, "lk", "review"), false, "nicht in Mathe");
  // granted_by: der Plattform-Admin ist in Physik selbst Lehrkraft
  assert.equal((w.physik.prepare("SELECT granted_by FROM teacher_rights WHERE user_id = 'lkp'").get() as { granted_by: string }).granted_by, "pa");

  assert.equal(w.admin(w.physik, w.cfg.physik, "lkp"), false);
  const a = await w.setze(c, "physik", w.p.lehrkraft, "admin");
  assert.equal(a.status, 200, await a.clone().text());
  assert.equal(w.admin(w.physik, w.cfg.physik, "lkp"), true, "Fach-Admin über user_roles");
  assert.equal(w.recht(w.physik, w.cfg.physik, "chef", "review"), true, "Admins haben jedes Recht, auch aus der Betreibereinstellung");

  const m = await w.matrix(c);
  assert.equal(m.plattformAdmin, true);
  assert.deepEqual(m.faecher.map((f) => [f.fach, f.status, f.darfAdmin]), [["mathe", "ok", true], ["physik", "ok", true]]);
  const lk = m.personen.find((x) => x.person === w.p.lehrkraft)!;
  assert.equal(lk.name, "Name lk", "Name aus der Konto-Schicht");
  assert.deepEqual(lk.zellen.physik, { admin: true, adminQuelle: "datenbank", rechte: ["review"], mcp: false });
  assert.deepEqual(lk.zellen.mathe, { admin: false, adminQuelle: null, rechte: [], mcp: false });
  assert.equal(m.personen.some((x) => x.person === w.p.kind), false, "Kinder stehen nicht in der Matrix");

  // erneut vergeben: nichts geändert, kein zweites Audit
  const nochmal = await w.setze(c, "physik", w.p.lehrkraft, "review");
  assert.deepEqual(await nochmal.json(), { ok: true, geaendert: false });
});

test("Fach-Admin: nur sein Fach, nie „admin“, fremdes Fach 403; Matrix nur mit seinen Fächern", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.fachAdmin, "u-fa");
  const ok = await w.setze(c, "mathe", w.p.lehrkraft, "review");
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal(w.recht(w.mathe, w.cfg.mathe, "lk", "review"), true);
  assert.equal((w.mathe.prepare("SELECT granted_by FROM teacher_rights WHERE user_id = 'lk'").get() as { granted_by: string }).granted_by, "fa");

  const fremd = await w.setze(c, "physik", w.p.lehrkraft, "review");
  assert.equal(fremd.status, 403);
  assert.equal(await code(fremd), "kein-fach-admin");
  assert.equal(w.recht(w.physik, w.cfg.physik, "lkp", "review"), false);

  for (const fach of ["mathe", "physik"]) {
    const a = await w.setze(c, fach, w.p.lehrkraft, "admin");
    assert.equal(a.status, 403);
    assert.equal(await code(a), "nur-plattform");
  }
  assert.equal(w.admin(w.mathe, w.cfg.mathe, "lk"), false);

  const m = await w.matrix(c);
  assert.equal(m.plattformAdmin, false);
  assert.deepEqual(m.faecher.map((f) => [f.fach, f.status, f.darfAdmin]), [["mathe", "ok", false], ["physik", "kein-zugriff", false]]);
  assert.ok(m.personen.every((x) => Object.keys(x.zellen).every((f) => f === "mathe")), "keine Zellen aus Physik");

  // eine Lehrkraft ohne Admin-Recht bekommt keine Matrix
  const cl = await w.sitzung(w.p.lehrkraft, "u-lk");
  const r = await w.aufruf("GET", "/api/verwaltung/rollen", { cookie: cl });
  assert.equal(r.status, 403);
  assert.equal((await w.setze(cl, "mathe", w.p.fachAdmin, "review")).status, 403);
});

test("Selbstvergabe: nur über eine Freigabe, die eine zweite Plattform-Admin-Person bestätigt; mit nur einem Plattform-Admin 403 mit Hinweis", async () => {
  const w = welt();
  const cb = await w.sitzung(w.p.admin2, ADMIN_B);
  const r = await w.setze(cb, "mathe", w.p.admin2, "review");
  assert.equal(r.status, 202, await r.clone().text());
  const { freigabe } = (await r.json()) as { freigabe: { id: string; fach: string; rolle: string; eigene: boolean } };
  assert.deepEqual([freigabe.fach, freigabe.rolle, freigabe.eigene], ["mathe", "review", true]);
  assert.equal(w.recht(w.mathe, w.cfg.mathe, "pb", "review"), false, "noch nicht vergeben");
  // selbst bestätigen geht nicht
  const selbst = await w.aufruf("POST", `/api/verwaltung/rollen/freigaben/${freigabe.id}/bestaetigen`, { cookie: cb });
  assert.equal(selbst.status, 403);
  // in den Konten-Freigaben erscheint sie nicht, und dort lässt sie sich nicht bestätigen
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  const konten = await (await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/freigaben", { cookie: ca })).json() as { freigaben: unknown[] };
  assert.equal(konten.freigaben.length, 0);
  assert.equal((await w.aufruf("POST", `/api/verwaltung/konto/admin/plattform/freigaben/${freigabe.id}/bestaetigen`, { cookie: ca })).status, 409);
  // die zweite Person sieht und bestätigt sie
  assert.equal((await w.matrix(ca)).freigaben.length, 1);
  const ja = await w.aufruf("POST", `/api/verwaltung/rollen/freigaben/${freigabe.id}/bestaetigen`, { cookie: ca });
  assert.equal(ja.status, 200, await ja.clone().text());
  assert.equal(w.recht(w.mathe, w.cfg.mathe, "pb", "review"), true);
  assert.equal((await w.matrix(ca)).freigaben.length, 0);
  // Entziehen darf man sich selbst
  assert.equal((await w.setze(cb, "mathe", w.p.admin2, "review", false)).status, 200);
  assert.equal(w.recht(w.mathe, w.cfg.mathe, "pb", "review"), false);
  // Fach-Admin für sich selbst: ebenfalls nur über die Freigabe (keine direkte Vergabe)
  const cf = await w.sitzung(w.p.fachAdmin, "u-fa");
  assert.equal((await w.setze(cf, "mathe", w.p.fachAdmin, "review")).status, 202);
  assert.equal(w.recht(w.mathe, w.cfg.mathe, "fa", "review"), true, "als Admin hat er es ohnehin implizit");
  assert.equal(w.mathe.prepare("SELECT count(*) AS n FROM teacher_rights WHERE user_id = 'fa'").get()!.n, 0, "keine Zeile ohne Bestätigung");

  // nur ein Plattform-Admin: keine Freigabe, 403 mit Hinweis
  const w1 = welt({ env: { ...ENV, KONTO_ADMIN_UUIDS: ADMIN_B } });
  const c1 = await w1.sitzung(w1.p.admin2, ADMIN_B);
  const nein = await w1.setze(c1, "mathe", w1.p.admin2, "review");
  assert.equal(nein.status, 403);
  const body = (await nein.json()) as { code: string; error: string };
  assert.equal(body.code, "selbst-gesperrt");
  assert.match(body.error, /zweiten Plattform-Admin-Person/);

  // auch das Fach selbst lehnt eine Selbstvergabe ab (Beleg mit Absender = Ziel)
  const { bildeVerwaltungsBeleg, ART_KOPF, PERSON_KOPF } = await import("../../konto/verwaltung-recht.ts");
  const { setzZiel } = await import("../../konto/rollen-intern.ts");
  const beleg = bildeVerwaltungsBeleg({ person: w.p.admin2, art: "rolle-setzen-plattform", ziel: setzZiel("mathe", w.p.admin2, "review", true) }, ENV, w.zeit.ms)!;
  const direkt = await w.rollenMathe.request("/", {
    method: "POST", headers: { "content-type": "application/json", "x-konto-intern": GEHEIM, "x-konto-beleg": beleg, [PERSON_KOPF]: w.p.admin2, [ART_KOPF]: "rolle-setzen-plattform" },
    body: JSON.stringify({ person: w.p.admin2, rolle: "review", vergeben: true }),
  });
  assert.equal(direkt.status, 403);
  assert.equal(await code(direkt), "selbst");
});

test("Kinder: keine Verwaltung der Rollen und nie Ziel einer Rolle", async () => {
  const w = welt();
  const ck = await w.sitzung(w.p.kind, "u-k1");
  assert.equal((await w.aufruf("GET", "/api/verwaltung/rollen", { cookie: ck })).status, 403);
  assert.equal((await w.setze(ck, "mathe", w.p.kind, "review")).status, 403);
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  const r = await w.setze(ca, "mathe", w.p.kind, "review");
  assert.equal(r.status, 403);
  assert.equal(await code(r), "keine-lehrkraft");
  assert.equal(w.mathe.prepare("SELECT count(*) AS n FROM teacher_rights").get()!.n, 0);
});

test("Letzter Admin eines Fachs und Admin aus der Betreibereinstellung sind nicht entziehbar; Frische für „admin“", async () => {
  const w = welt();
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  const letzter = await w.setze(ca, "mathe", w.p.fachAdmin, "admin", false);
  assert.equal(letzter.status, 409);
  assert.equal(await code(letzter), "letzter-admin");
  assert.equal(w.admin(w.mathe, w.cfg.mathe, "fa"), true);
  // mit einem zweiten Admin geht es
  assert.equal((await w.setze(ca, "mathe", w.p.lehrkraft, "admin")).status, 200);
  assert.equal((await w.setze(ca, "mathe", w.p.fachAdmin, "admin", false)).status, 200);
  assert.equal(w.admin(w.mathe, w.cfg.mathe, "fa"), false);

  // Physik: „chef“ steht in ADMIN_ACCOUNTS
  const m = await w.matrix(ca);
  assert.deepEqual(m.personen.find((x) => x.person === w.p.chef)!.zellen.physik, { admin: true, adminQuelle: "betrieb", rechte: [], mcp: false });
  const betrieb = await w.setze(ca, "physik", w.p.chef, "admin", false);
  assert.equal(betrieb.status, 409);
  assert.equal(await code(betrieb), "betrieb");

  // „admin“ vergeben verlangt eine frische Anmeldung
  const alt = await w.sitzung(w.p.admin, ADMIN_A, T0 - 60 * MIN);
  const r = await w.setze(alt, "physik", w.p.lehrkraft, "admin");
  assert.equal(r.status, 403);
  assert.equal(await code(r), "konto-frisch");
  assert.equal((await w.setze(alt, "physik", w.p.lehrkraft, "review")).status, 200, "Fachrechte auch ohne frische Anmeldung");
});

test("Entzug von „mcp“ widerruft die Schlüssel; Audit und Mitteilung in Sie-Form entstehen", async () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.p.lehrkraft, { endpoint: "https://push.example.org/lk", p256dh: "p", auth: "a" }, ["mathe"], iso(T0));
  speichereKontoAbo(w.roh, w.p.lehrkraft, { endpoint: "https://push.example.org/nur-physik", p256dh: "p", auth: "a" }, ["physik"], iso(T0));
  const cf = await w.sitzung(w.p.fachAdmin, "u-fa");
  assert.equal((await w.setze(cf, "mathe", w.p.lehrkraft, "mcp")).status, 200);
  w.mathe.prepare("INSERT INTO mcp_tokens (id, user_id, label, token_hash, scopes, created_at) VALUES ('t1', 'lk', 'Laptop', 'h1', 'lesen', ?)").run(iso(T0));
  assert.equal(w.gesendet.length, 1, "nur das Gerät mit Mathe");
  assert.equal(w.gesendet[0]!.endpoint, "https://push.example.org/lk");
  assert.equal(w.gesendet[0]!.message.body, "In Mathe wurde Ihnen das Recht MCP erteilt.");
  assert.equal(w.gesendet[0]!.message.title, "Mathe: Ihre Rechte");

  const r = await w.setze(cf, "mathe", w.p.lehrkraft, "mcp", false);
  assert.equal(r.status, 200, await r.clone().text());
  const t = w.mathe.prepare("SELECT revoked_at FROM mcp_tokens WHERE id = 't1'").get() as { revoked_at: string | null };
  assert.ok(t.revoked_at, "Schlüssel widerrufen");
  assert.equal(w.mathe.prepare("SELECT count(*) AS n FROM user_roles WHERE user_id = 'lk'").get()!.n, 0);
  assert.equal(w.gesendet[1]!.message.body, "In Mathe wurde Ihnen das Recht MCP entzogen.");

  const audit = w.roh.prepare("SELECT art, person_id, fach, rolle, von_person_id FROM konto__audit WHERE art IN ('rolle-vergeben', 'rolle-entzogen') ORDER BY id").all() as Record<string, unknown>[];
  assert.deepEqual(audit.map((a) => [a.art, a.person_id, a.fach, a.rolle]), [["rolle-vergeben", w.p.lehrkraft, "mathe", "mcp"], ["rolle-entzogen", w.p.lehrkraft, "mathe", "mcp"]]);
  assert.ok(audit.every((a) => a.von_person_id === w.p.fachAdmin), "handelnde Person, hier der Fach-Admin");
});

test("Gesperrte Person: das Recht bleibt stehen, wirkt aber nicht (Sperre), keine Mitteilung; Matrix zeigt die Sperre", async () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.p.lehrkraft, { endpoint: "https://push.example.org/lk", p256dh: "p", auth: "a" }, ["mathe"], iso(T0));
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  assert.equal((await w.setze(ca, "mathe", w.p.lehrkraft, "review")).status, 200);
  sperren(w.roh, w.p.lehrkraft);
  assert.equal(fachPersonGesperrt(w.mathe, "lk", ENV), true, "Sitzungen und Schlüssel der Person gelten nicht mehr");
  assert.equal(w.mathe.prepare("SELECT count(*) AS n FROM teacher_rights WHERE user_id = 'lk'").get()!.n, 1, "Sperren entzieht nichts");
  const m = await w.matrix(ca);
  assert.equal(m.personen.find((x) => x.person === w.p.lehrkraft)!.gesperrt, true);
  const vorher = w.gesendet.length;
  assert.equal((await w.setze(ca, "mathe", w.p.lehrkraft, "mcp")).status, 200);
  assert.equal(w.gesendet.length, vorher, "keine Mitteilung an eine gesperrte Person");
});

test("Ausfall eines Fachs: Physik steht als nicht erreichbar, Mathe bleibt bedienbar, Setzen in Physik 503", async () => {
  const w = welt({ physikAus: true });
  const cb = await w.sitzung(w.p.admin2, ADMIN_B);
  const m = await w.matrix(cb);
  assert.deepEqual(m.faecher.map((f) => [f.fach, f.status]), [["mathe", "ok"], ["physik", "nicht-erreichbar"]]);
  assert.equal((await w.setze(cb, "mathe", w.p.lehrkraft, "review")).status, 200);
  const r = await w.setze(cb, "physik", w.p.lehrkraft, "review");
  assert.equal(r.status, 503);
  assert.equal(await code(r), "nicht-erreichbar");
});

test("Mein Zugang: eigene Rollen je Fach in /api/verwaltung/ich", async () => {
  const w = welt();
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  assert.equal((await w.setze(ca, "mathe", w.p.lehrkraft, "review")).status, 200);
  assert.equal((await w.setze(ca, "physik", w.p.lehrkraft, "mcp")).status, 200);
  const cl = await w.sitzung(w.p.lehrkraft, "u-lk");
  const ich = (await (await w.aufruf("GET", "/api/verwaltung/ich", { cookie: cl })).json()) as { faecher: { fach: string; rollen?: string[] }[] };
  assert.deepEqual(ich.faecher.map((f) => [f.fach, f.rollen]), [["mathe", ["review"]], ["physik", ["mcp"]]]);
  const cc = await w.sitzung(w.p.chef, "u-chef");
  const chef = (await (await w.aufruf("GET", "/api/verwaltung/ich", { cookie: cc })).json()) as { faecher: { fach: string; rollen?: string[]; adminBetrieb?: boolean }[] };
  assert.deepEqual(chef.faecher.find((f) => f.fach === "physik"), { fach: "physik", status: "ok", zugeordnet: true, lehrkraft: true, admin: true, zahlen: chef.faecher.find((f) => f.fach === "physik")!.zahlen, rollen: ["admin"], adminBetrieb: true });
});

test("Schalter aus: /api/verwaltung/rollen und die interne Route antworten 404 wie vorher", async () => {
  const env = { ...ENV, KONTO_VERWALTUNG: "aus" };
  const w = welt({ env });
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  assert.equal((await w.aufruf("GET", "/api/verwaltung/rollen", { cookie: ca })).status, 404);
  assert.equal((await w.setze(ca, "mathe", w.p.lehrkraft, "review")).status, 404);
  const intern = await w.rollenMathe.request("/", { headers: { "x-konto-intern": GEHEIM } });
  assert.equal(intern.status, 404);
  // auch mit Schalter: ohne Geheimnis oder ohne gültigen Beleg nichts
  const w2 = welt();
  assert.equal((await w2.rollenMathe.request("/")).status, 404);
  assert.equal((await w2.rollenMathe.request("/", { headers: { "x-konto-intern": GEHEIM, "x-konto-person": w2.p.admin, "x-konto-art": "rollen-liste-plattform", "x-konto-beleg": "1.abc" } })).status, 404);
});

test("Fach-Weg bleibt ohne „admin“: isRoleKey lehnt ab, nur der interne Weg setzt user_roles 'admin'", () => {
  assert.equal(isRoleKey("admin"), false);
  assert.equal(isRoleKey("mcp"), true);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// lokaler Admin: eine admin-Zeile einer IServ-Person ist kein lokales Konto

test("Admin-Zeile einer IServ-Person: kein lokales Konto, keine Anmeldung mit Passwort, keine Passwortpflicht", async () => {
  resetLocalAdminThrottle();
  const db: Db = openDatabase(":memory:");
  const config = { ...konfig(), logRequests: false } as Config;
  const id = newId();
  run(db, "INSERT INTO users (id, account, name, role, origin, created_at) VALUES (?, 'mueller', 'Frau Müller', 'teacher', 'iserv', ?)", id, nowIso());
  setRoleIntern(db, userMitAdminFeldern(db, id)!, "admin", true, null);
  assert.equal(isAdmin(userMitAdminFeldern(db, id), config), true, "Fach-Admin über user_roles");
  assert.equal(await verifyLocalAdmin(db, "mueller", "irgendein-passwort-1234"), null, "kein Passwort, keine lokale Anmeldung");

  const app = new Hono<AppEnv>();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message }, e.status) : c.json({ error: String(e) }, 500)));
  app.use("/api/*", async (c, next) => { c.set("user", loadSession(db, c, { days: 30, secure: false })); await next(); });
  app.route("/api", localAdminRoutes({ db, config, session: { days: 30, secure: false } }));
  const sid = crypto.randomBytes(32).toString("base64url");
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(sid).digest("hex"), id, nowIso(), "2999-01-01T00:00:00.000Z", nowIso());
  const cookie = `${SESSION_COOKIE}=${sid}`;
  const lokal = (await (await app.request("/api/local-admin", { headers: { cookie } })).json()) as { login: string | null; accounts: { login: string }[] };
  assert.equal(lokal.login, null, "kein eigener Anmeldename");
  assert.deepEqual(lokal.accounts, [], "erscheint nicht unter den lokalen Konten");
  const pw = await app.request("/api/local-admin/password", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ current: "x", password: "neues-langes-passwort-123" }) });
  assert.equal(pw.status, 400);
  assert.match(((await pw.json()) as { error: string }).error, /kein Passwort/);
  const anmeldung = await app.request("/api/admin-login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ login: "mueller", password: "irgendein-passwort-1234" }) });
  assert.equal(anmeldung.status, 400, "Anmeldeseite des lokalen Zugangs nimmt die Person nicht an");
  // Entzug über den internen Weg entfernt nur die Zeile
  setRoleIntern(db, userMitAdminFeldern(db, id)!, "admin", false, null);
  assert.equal(isAdmin(userMitAdminFeldern(db, id), config), false);
});

test("Trennen lässt die Rechte bei der Fach-Person; Löschen der Fach-Person entfernt ihre Zeilen über die Fremdschlüssel", async () => {
  const w = welt();
  const ca = await w.sitzung(w.p.admin, ADMIN_A);
  assert.equal((await w.setze(ca, "physik", w.p.lehrkraft, "review")).status, 200);
  assert.equal((await w.setze(ca, "physik", w.p.lehrkraft, "mcp")).status, 200);
  trennen(w.roh, { fach: "physik", userId: "lkp" });
  assert.notEqual(personDerFachPerson(w.roh, "physik", "lkp"), w.p.lehrkraft, "getrennt");
  assert.equal(w.recht(w.physik, w.cfg.physik, "lkp", "review"), true, "Recht bleibt bei der Fach-Person");
  assert.equal(w.physik.prepare("SELECT count(*) AS n FROM user_roles WHERE user_id = 'lkp'").get()!.n, 1);
  // Löschen über die Gesamtdatei (wie Auskunft und Löschen über alle Fächer): ON DELETE CASCADE
  w.roh.prepare(`DELETE FROM "physik__users" WHERE id = 'lkp'`).run();
  assert.equal(w.physik.prepare("SELECT count(*) AS n FROM teacher_rights WHERE user_id = 'lkp'").get()!.n, 0);
  assert.equal(w.physik.prepare("SELECT count(*) AS n FROM user_roles WHERE user_id = 'lkp'").get()!.n, 0);
});
