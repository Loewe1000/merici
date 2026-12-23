// Codes für alle Fächer in der echten App (Plan einheitliche Anmeldung, Paket 15): Routen /api/login-codes/… und POST /api/login-code mit
// Konto-Schicht und Konto-Sitzung. Ausstellen nur für Kinder mit Zuordnung, Einlösen gibt eine Konto-Sitzung und die Fach-Sitzung beim Laden,
// zwei Lehrkräfte, nur eigene zurückziehen und anzeigen, Zurückziehen beendet die Anmeldung, Drossel, ohne Schalter wie bisher.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-codes.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { FAILS_PER_IP, resetLoginCodeThrottle } from "../../login-codes.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { kontoFach, type KontoRoh } from "../../konto/db.ts";
import { entsperren, sperren } from "../../konto/operationen.ts";
import { gueltigeKontoCodes, zieheAlleKontoCodesZurueck } from "../../konto/codes.ts";
import { kontoCookieName } from "../../konto/schalter.ts";
import type { LoginCodeClass, LoginCodeCreated, LoginCodeShown } from "../../../src/shared/login-code-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const FAECHER = ALLE_MIT_EIGENEM;
const GEHEIM = "test-geheimnis-der-codes-0123456789abcdef";
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER, KONTO_CODE_GEHEIMNIS: GEHEIM };
const OHNE = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined, FAECHER, KONTO_CODE_GEHEIMNIS: undefined };
const KONTO = kontoCookieName(false);

beforeEach(() => resetLoginCodeThrottle());

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

/** Ein Browser: Cookies aus Set-Cookie (Name → Wert, Max-Age=0 löscht) */
class Glas {
  private readonly werte = new Map<string, string>();
  nimm(r: Response) {
    for (const zeile of r.headers.getSetCookie()) {
      const [paar, ...attribute] = zeile.split(";");
      const gleich = paar.indexOf("=");
      const name = paar.slice(0, gleich).trim();
      const wert = paar.slice(gleich + 1).trim();
      if (attribute.some((a) => /^\s*max-age=0\s*$/i.test(a)) || wert === "") this.werte.delete(name); else this.werte.set(name, wert);
    }
    return r;
  }
  kopf() { return [...this.werte].map(([n, w]) => `${n}=${w}`).join("; "); }
  wert(name: string) { return this.werte.get(name); }
  setze(name: string, wert: string) { this.werte.set(name, wert); }
}

function sessionFuer(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const jetzt = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, jetzt, "2999-01-01T00:00:00.000Z", jetzt);
  return id;
}

const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };

/** Lehrkraft t (Klasse 5a), Admin (darf jede Klasse bearbeiten), Kind kid (mit Konto-Person), Kind kidc (ohne) */
function welt() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, logRequests: false, adminAccounts: ["admin"] }, secret: "geheim", catalog });
  const mk = (sub: string, name: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lena Lehrer", true), admin: mk("admin", "Ada Admin", true), kid: mk("kid", "Anna Eins", false), kidc: mk("kidc", "Ben Code", false) };
  run(db, "UPDATE classes SET owner_id = ? WHERE name = ?", ids.t, "Klasse 5a");
  kontoNachLogin(db, { userId: ids.kid, rolle: "student", sub: "kid", uuid: "uuid-kid" });
  const klasse = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", "Klasse 5a")!.id;
  const json = (method: string, pfad: string, glas: Glas | null, body?: unknown) =>
    app.request(pfad, {
      method,
      headers: { "Content-Type": "application/json", Origin: config.publicUrl, "X-Forwarded-For": "10.0.0.9", ...(glas ? { Cookie: glas.kopf() } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).then((r) => { glas?.nimm(r); return r; });
  const lehrer = (userId: string) => { const g = new Glas(); g.setze(SESSION_COOKIE, sessionFuer(db, userId)); return g; };
  const basis = `/api/login-codes/classes/${klasse}`;
  const wer = async (glas: Glas) => {
    const r = await json("GET", "/api/me", glas);
    return r.status === 200 ? ((await r.json()) as { id: string }).id : null;
  };
  const roh = () => (db as unknown as { roh(): { prepare(s: string): { get(...p: unknown[]): Record<string, unknown> | undefined } } }).roh();
  const zahl = (tabelle: string) => (roh().prepare(`SELECT count(*) AS n FROM ${tabelle}`).get() as { n: number }).n;
  const alleFaecher = async (von: string, studentIds: string[]) => {
    const r = await json("POST", basis, lehrer(von), { studentIds, alleFaecher: true });
    assert.equal(r.status, 201, await r.clone().text());
    return (await r.json()) as LoginCodeCreated;
  };
  const fach = kontoFach(db as never)!;
  return { db, app, ids, klasse, json, lehrer, basis, wer, zahl, alleFaecher, fach, roh };
}

test("ohne Konto-Schicht: keine Codes für alle Fächer, Liste und Einlösen wie bisher", async () => {
  await mitUmgebung(OHNE, async () => {
    const w = welt();
    const liste = (await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass;
    assert.equal(liste.konto, undefined);
    const r = await w.json("POST", w.basis, w.lehrer(w.ids.t), { studentIds: [w.ids.kid], alleFaecher: true });
    assert.equal(r.status, 400);
    const fach = await w.json("POST", w.basis, w.lehrer(w.ids.t), { studentIds: [w.ids.kid] });
    const code = ((await fach.json()) as LoginCodeCreated).codes[0]!.code;
    const g = new Glas();
    assert.deepEqual(await (await w.json("POST", "/api/login-code", g, { code })).json(), { ok: true });
    assert.equal(g.wert(KONTO), undefined);
    assert.equal(await w.wer(g), w.ids.kid);
  });
});

test("Code für alle Fächer: nur für Kinder mit Zuordnung; Einlösen gibt eine Konto-Sitzung, das Fach seine Sitzung beim Laden", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const liste = (await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass;
    assert.ok(liste.konto, "Codes für alle Fächer möglich");
    assert.equal(liste.konto!.kinder[w.ids.kid]!.moeglich, true);
    assert.equal(liste.konto!.kinder[w.ids.kidc]!.moeglich, false, "nie über den Anbieter angemeldet");
    const erzeugt = await w.alleFaecher(w.ids.t, [w.ids.kid, w.ids.kidc]);
    assert.equal(erzeugt.alleFaecher, true);
    assert.deepEqual(erzeugt.codes.map((c) => c.studentId), [w.ids.kid]);
    assert.deepEqual(erzeugt.ohneKonto, [{ studentId: w.ids.kidc, name: "Ben Code" }]);
    assert.match(erzeugt.codes[0]!.code, /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    const g = new Glas();
    const r = await w.json("POST", "/api/login-code", g, { code: erzeugt.codes[0]!.code });
    assert.deepEqual(await r.json(), { ok: true, faecher: [w.fach], hier: true });
    assert.ok(g.wert(KONTO), "Konto-Cookie");
    assert.equal(g.wert(SESSION_COOKIE), undefined, "die Fach-Sitzung entsteht erst beim Laden");
    assert.equal(await w.wer(g), w.ids.kid);
    assert.ok(g.wert(SESSION_COOKIE), "Fach-Sitzung ausgestellt");
    assert.equal(w.zahl("konto__code_sitzung"), 1, "zum Code vermerkt");
    const s = get<{ sliding: number; expires_at: string; created_at: string }>(w.db, "SELECT sliding, expires_at, created_at FROM sessions WHERE user_id = ?", w.ids.kid)!;
    assert.equal(s.sliding, 0, "feste Fach-Sitzung");
    assert.ok(Date.parse(s.expires_at) - Date.parse(s.created_at) <= 12 * 3600_000 + 1000, "höchstens 12 Stunden");
    const me = (await (await w.json("GET", "/api/me", g)).json()) as { role: string };
    assert.equal(me.role, "student");
  });
});

test("Zurückziehen durch die Lehrkraft beendet die Anmeldung (Konto- und Fach-Sitzung)", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const code = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
    const g = new Glas();
    await w.json("POST", "/api/login-code", g, { code });
    assert.equal(await w.wer(g), w.ids.kid);
    const liste = (await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass;
    const id = liste.konto!.kinder[w.ids.kid]!.eigener!.id;
    const r = await w.json("POST", `${w.basis}/revoke`, w.lehrer(w.ids.t), { ids: [id] });
    assert.deepEqual(await r.json(), { revoked: 1 });
    assert.equal(await w.wer(g), null, "abgemeldet");
    const nochmal = await w.json("POST", "/api/login-code", new Glas(), { code });
    assert.equal(nochmal.status, 400, "der Code gilt nicht mehr");
  });
});

test("zwei Lehrkräfte: beide Codes gelten, jede sieht und zieht nur die eigenen zurück, „neu ausstellen“ trifft nur den eigenen", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const vonT = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
    const vonAdmin = (await w.alleFaecher(w.ids.admin, [w.ids.kid])).codes[0]!.code;
    const sichtT = ((await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass).konto!.kinder[w.ids.kid]!;
    assert.deepEqual(sichtT.weitere, { anzahl: 1, faecher: [w.fach] }, "nur Zahl und Fach des anderen Codes");
    const sichtA = ((await (await w.json("GET", w.basis, w.lehrer(w.ids.admin))).json()) as LoginCodeClass).konto!.kinder[w.ids.kid]!;
    // anzeigen: nur der eigene
    const gezeigt = (await (await w.json("POST", `${w.basis}/show`, w.lehrer(w.ids.t), {})).json()) as LoginCodeShown;
    assert.deepEqual(gezeigt.codes.filter((c) => c.alleFaecher).map((c) => c.code), [vonT]);
    // fremden Code zurückziehen: nichts
    assert.deepEqual(await (await w.json("POST", `${w.basis}/revoke`, w.lehrer(w.ids.t), { ids: [sichtA.eigener!.id] })).json(), { revoked: 0 });
    // neu ausstellen (t): nur sein Code wird ersetzt
    const neu = (await (await w.json("POST", `${w.basis}/reissue`, w.lehrer(w.ids.t), { id: sichtT.eigener!.id })).json()) as LoginCodeCreated;
    assert.equal(neu.alleFaecher, true);
    assert.notEqual(neu.codes[0]!.code, vonT);
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: vonT })).status, 400, "eigener alter Code gilt nicht mehr");
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: vonAdmin })).status, 200, "Code der anderen Lehrkraft gilt weiter");
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: neu.codes[0]!.code })).status, 200);
    // „Alle zurückziehen“ der Lehrkraft: nur die eigenen
    await w.json("POST", `${w.basis}/revoke`, w.lehrer(w.ids.t), {});
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: neu.codes[0]!.code })).status, 400);
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: vonAdmin })).status, 200);
  });
});

test("Rückfall KONTO_SITZUNG=aus: Karte „Merici“ gibt eine feste Fach-Sitzung nur in diesem Fach, ohne Konto-Cookie; Zurückziehen beendet sie", async () => {
  let w!: ReturnType<typeof welt>;
  let code = "";
  await mitUmgebung(MIT, async () => {
    w = welt();
    code = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
  });
  await mitUmgebung({ ...MIT, KONTO_SITZUNG: "aus" }, async () => {
    const g = new Glas();
    const r = await w.json("POST", "/api/login-code", g, { code });
    assert.equal(r.status, 200, await r.clone().text());
    assert.deepEqual(await r.json(), { ok: true });
    assert.equal(g.wert(KONTO), undefined, "keine Konto-Sitzung im Rückfall");
    assert.ok(g.wert(SESSION_COOKIE), "Fach-Sitzung sofort");
    assert.equal(await w.wer(g), w.ids.kid);
    const sliding = get<{ sliding: number }>(w.db, "SELECT sliding FROM sessions ORDER BY created_at DESC LIMIT 1")!.sliding;
    assert.equal(sliding, 0, "fest wie jede Code-Sitzung");
    // die Lehrkraft zieht den Code zurück (auch im Rückfall möglich, über die Konto-Tabellen): die Fach-Sitzung endet
    await mitUmgebung(MIT, async () => {
      const liste = (await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass;
      await w.json("POST", `${w.basis}/revoke`, w.lehrer(w.ids.t), { ids: [liste.konto!.kinder[w.ids.kid]!.eigener!.id] });
    });
    assert.equal(await w.wer(g), null);
  });
});

test("Rückfall: Kind ohne Zuordnung in diesem Fach bekommt 409 (kein Fehlversuch), ohne Schicht zählt der Code als falsch", async () => {
  let w!: ReturnType<typeof welt>;
  let code = "";
  await mitUmgebung(MIT, async () => {
    w = welt();
    code = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
  });
  await mitUmgebung({ ...MIT, KONTO_SITZUNG: "aus" }, async () => {
    // die Fach-Zeile des Kindes ist hier keine Kind-Zeile mehr (Rolle gewechselt): kein Zugang in diesem Fach
    run(w.db, "UPDATE users SET role = 'teacher' WHERE id = ?", w.ids.kid);
    for (let i = 0; i < FAILS_PER_IP + 2; i++) {
      const r = await w.json("POST", "/api/login-code", null, { code });
      assert.equal(r.status, 409);
    }
    const genutzt = () => w.roh().prepare("SELECT zuletzt_genutzt AS z FROM konto__login_code").get()?.z ?? null;
    assert.equal(genutzt(), null, "abgewiesen: keine Nutzung in der Statistik");
    run(w.db, "UPDATE users SET role = 'student' WHERE id = ?", w.ids.kid);
    assert.equal((await w.json("POST", "/api/login-code", null, { code })).status, 200, "die Drossel hat nichts gezählt");
    assert.ok(genutzt(), "nach der gelungenen Anmeldung vermerkt");
  });
  await mitUmgebung(OHNE, async () => {
    assert.equal((await w.json("POST", "/api/login-code", null, { code })).status, 400, "Schalter aus: wie vorher");
  });
});

test("Drossel: falsche Codes zählen wie bisher, auch mit Codes für alle Fächer", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    let status = 0;
    for (let i = 0; i <= FAILS_PER_IP && status !== 429; i++) status = (await w.json("POST", "/api/login-code", null, { code: "ACDE-FH34-KMNP" })).status;
    assert.equal(status, 429);
    const code = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
    assert.equal((await w.json("POST", "/api/login-code", null, { code })).status, 429, "auch ein richtiger Code wartet");
  });
});

/** Code nur für dieses Fach (Dauercode bis in 30 Tagen) */
async function fachDauercode(w: ReturnType<typeof welt>, studentId: string) {
  const bis = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const r = await w.json("POST", w.basis, w.lehrer(w.ids.t), { studentIds: [studentId], until: bis });
  assert.equal(r.status, 201, await r.clone().text());
  return ((await r.json()) as LoginCodeCreated).codes[0]!.code;
}
/** Offene Codes je Fach als „alt“ markieren: ausgestellt, bevor es in diesem Fach Codes für alle Fächer gab (Plan Nr. 6) */
const alsAlt = (w: ReturnType<typeof welt>) => run(w.db, "UPDATE login_codes SET created_at = '2000-01-01T00:00:00.000Z' WHERE used_at IS NULL AND revoked_at IS NULL");
const offen = async (w: ReturnType<typeof welt>) => ((await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass).open;

test("ohne KONTO_CODE_GEHEIMNIS: keine Codes für alle Fächer, auch mit Konto-Schicht", async () => {
  await mitUmgebung({ ...MIT, KONTO_CODE_GEHEIMNIS: undefined }, async () => {
    const w = welt();
    const liste = (await (await w.json("GET", w.basis, w.lehrer(w.ids.t))).json()) as LoginCodeClass;
    assert.equal(liste.konto, undefined);
    assert.equal((await w.json("POST", w.basis, w.lehrer(w.ids.t), { studentIds: [w.ids.kid], alleFaecher: true })).status, 400);
  });
});

test("Codes nur für dieses Fach gibt es mit Konto weiter (Kinder ohne Zuordnung); offene alte Codes zugeordneter Kinder sind markiert", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const code = await fachDauercode(w, w.ids.kidc);
    await fachDauercode(w, w.ids.kid);
    assert.equal((await offen(w)).find((o) => o.studentId === w.ids.kid)!.wirdKontoCode, false, "eben bewusst „nur in diesem Fach“ gewählt");
    alsAlt(w);
    const liste = await offen(w);
    assert.equal(liste.find((o) => o.studentId === w.ids.kidc)!.wirdKontoCode, false);
    assert.equal(liste.find((o) => o.studentId === w.ids.kid)!.wirdKontoCode, true);
    const g = new Glas();
    assert.deepEqual(await (await w.json("POST", "/api/login-code", g, { code })).json(), { ok: true });
    assert.equal(g.wert(KONTO), undefined, "ohne Zuordnung keine Konto-Sitzung");
    assert.equal(await w.wer(g), w.ids.kidc);
  });
});

test("alter Fach-Code eines zugeordneten Kindes: „neu ausstellen“ ergibt einen Code für alle Fächer, der alte gilt nicht mehr", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const alt = await fachDauercode(w, w.ids.kid);
    alsAlt(w);
    const id = (await offen(w)).find((o) => o.studentId === w.ids.kid)!.id;
    const g = new Glas();
    await w.json("POST", "/api/login-code", g, { code: alt });
    assert.equal(await w.wer(g), w.ids.kid);
    const neu = (await (await w.json("POST", `${w.basis}/reissue`, w.lehrer(w.ids.t), { id })).json()) as LoginCodeCreated;
    assert.equal(neu.alleFaecher, true);
    assert.match(neu.codes[0]!.code, /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    assert.deepEqual(await offen(w), [], "kein alter Code mehr offen");
    assert.equal(await w.wer(g), null, "die Anmeldung mit dem alten Code ist beendet");
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: alt })).status, 400);
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: neu.codes[0]!.code })).status, 200);
  });
});

test("Nachdruck („anzeigen“) eines alten Fach-Codes eines zugeordneten Kindes: Code für alle Fächer statt des alten (ersetzt)", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const alt = await fachDauercode(w, w.ids.kid);
    const altC = await fachDauercode(w, w.ids.kidc);
    alsAlt(w);
    const ids = (await offen(w)).map((o) => o.id);
    const gezeigt = (await (await w.json("POST", `${w.basis}/show`, w.lehrer(w.ids.t), { ids })).json()) as LoginCodeShown;
    assert.equal(gezeigt.ersetzt, 1);
    const kid = gezeigt.codes.filter((c) => c.studentId === w.ids.kid);
    assert.equal(kid.length, 1);
    assert.equal(kid[0]!.alleFaecher, true);
    assert.notEqual(kid[0]!.code, alt);
    assert.deepEqual(gezeigt.codes.filter((c) => c.studentId === w.ids.kidc).map((c) => [c.code, !!c.alleFaecher]), [[altC, false]], "ohne Zuordnung bleibt der Fach-Code");
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: alt })).status, 400);
    // ein zweites Anzeigen zeigt denselben Code für alle Fächer, ohne neuen
    const nochmal = (await (await w.json("POST", `${w.basis}/show`, w.lehrer(w.ids.t), {})).json()) as LoginCodeShown;
    assert.equal(nochmal.ersetzt, undefined);
    assert.deepEqual(nochmal.codes.filter((c) => c.studentId === w.ids.kid).map((c) => c.code), [kid[0]!.code]);
  });
});

test("bewusst „nur in diesem Fach“ gewählter Code (nach dem Einschalten): Anzeigen und „neu ausstellen“ lassen ihn ein Fach-Code mit seiner Dauer", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    // Einmal-Code für heute (etwa für eine Vertretung)
    const r = await w.json("POST", w.basis, w.lehrer(w.ids.t), { studentIds: [w.ids.kid] });
    assert.equal(r.status, 201);
    const heute = (await r.json()) as LoginCodeCreated;
    assert.equal(heute.reusable, false);
    const o = (await offen(w)).find((x) => x.studentId === w.ids.kid)!;
    assert.equal(o.wirdKontoCode, false);
    const gezeigt = (await (await w.json("POST", `${w.basis}/show`, w.lehrer(w.ids.t), { ids: [o.id] })).json()) as LoginCodeShown;
    assert.equal(gezeigt.ersetzt, undefined);
    assert.deepEqual(gezeigt.codes.map((c) => [c.code, !!c.alleFaecher, c.reusable]), [[heute.codes[0]!.code, false, false]]);
    assert.equal(w.zahl("konto__login_code"), 0, "kein Code für alle Fächer entstanden");
    const neu = (await (await w.json("POST", `${w.basis}/reissue`, w.lehrer(w.ids.t), { id: o.id })).json()) as LoginCodeCreated;
    assert.equal(neu.alleFaecher, undefined);
    assert.equal(neu.reusable, false, "wieder ein Einmal-Code für heute");
    assert.equal(w.zahl("konto__login_code"), 0);
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: heute.codes[0]!.code })).status, 400, "der alte gilt nicht mehr");
  });
});

test("Ersatz eines alten Fach-Codes schlägt fehl: der alte Code bleibt gültig", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    await fachDauercode(w, w.ids.kid);
    alsAlt(w);
    const id = (await offen(w)).find((o) => o.studentId === w.ids.kid)!.id;
    // die Konto-Codes lassen sich nicht schreiben (Fehler in der Konto-Schicht)
    w.roh().prepare("CREATE TRIGGER kein_code BEFORE INSERT ON konto__login_code BEGIN SELECT RAISE(ABORT, 'kaputt'); END").get();
    const r = await w.json("POST", `${w.basis}/show`, w.lehrer(w.ids.t), { ids: [id] });
    assert.equal(r.status, 503);
    const r2 = await w.json("POST", `${w.basis}/reissue`, w.lehrer(w.ids.t), { id });
    assert.equal(r2.status, 503);
    assert.ok(get(w.db, "SELECT 1 FROM login_codes WHERE id = ? AND revoked_at IS NULL", id), "alter Code nicht zurückgezogen");
  });
});

test("Code für alle Fächer auf der Anmeldeseite eines Fachs ohne Zuordnung des Kindes: Anmeldung, aber hier = false (die Seite springt zur Startseite)", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const code = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
    // die Zuordnung des Kindes liegt jetzt in einem anderen Fach
    const anderes = w.fach === "physik" ? "mathe" : "physik";
    w.roh().prepare("UPDATE konto__zuordnung SET fach = ? WHERE fach = ? AND user_id = ?").get(anderes, w.fach, w.ids.kid);
    const g = new Glas();
    const r = await w.json("POST", "/api/login-code", g, { code });
    assert.equal(r.status, 200, await r.clone().text());
    assert.deepEqual(await r.json(), { ok: true, faecher: [anderes], hier: false });
    assert.ok(g.wert(KONTO), "Konto-Sitzung für die anderen Fächer");
    assert.equal(await w.wer(g), null, "in diesem Fach keine Anmeldung");
  });
});

test("Zurückziehen eines alten Fach-Codes beendet die Konto-Sitzung und die Fach-Sitzung daraus", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const alt = await fachDauercode(w, w.ids.kid);
    const g = new Glas();
    const r = (await (await w.json("POST", "/api/login-code", g, { code: alt })).json()) as { faecher?: string[] };
    assert.deepEqual(r.faecher, [w.fach]);
    assert.ok(g.wert(KONTO), "Konto-Sitzung zum alten Code");
    assert.equal(await w.wer(g), w.ids.kid);
    const id = (await offen(w)).find((o) => o.studentId === w.ids.kid)!.id;
    assert.deepEqual(await (await w.json("POST", `${w.basis}/revoke`, w.lehrer(w.ids.t), { ids: [id] })).json(), { revoked: 1 });
    assert.equal(w.zahl("konto__sitzung"), 0, "Konto-Sitzung gelöscht");
    assert.equal(await w.wer(g), null, "auch die Fach-Sitzung im eigenen Fach ist verworfen");
  });
});

test("Karten als PDF: marke „merici“ mit Konto gibt Name „Merici“ und das Merici-Logo, ohne Konto bleibt die Fach-Marke", async () => {
  // Typst-Ersatz: schreibt die Daten der Karten als „PDF“ zurück
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "typst-ersatz-"));
  const bin = path.join(dir, "typst");
  fs.writeFileSync(bin, '#!/bin/sh\nfor a; do letzt="$a"; done\ncp "$3/daten.json" "$letzt"\n', { mode: 0o755 });
  const karte = { name: "Anna", zeile: "Klasse 5a", hinweis: "h", code: "ACDE-FH34-KMNP", gueltig: "x", url: "https://merici.example/anmelden#code=ACDE-FH34-KMNP" };
  const daten = async (env: Record<string, string | undefined>) => mitUmgebung({ ...env, TYPST_BIN: bin }, async () => {
    const w = welt();
    const r = await w.json("POST", "/api/login-codes/cards.pdf", w.lehrer(w.ids.t), { layout: "karten10", marke: "merici", cards: [karte] });
    assert.equal(r.status, 200, await r.clone().text());
    return JSON.parse(Buffer.from(await r.arrayBuffer()).toString("utf8")) as { app?: string; logo?: string };
  });
  try {
    const mit = await daten(MIT);
    assert.equal(mit.app, "Merici");
    assert.match(mit.logo ?? "", /^\s*(<\?xml[^>]*>\s*)?<svg\b/i, "Logo aus apps/merici-alle/start/merici-icon.svg gefunden");
    const ohne = await daten(OHNE);
    assert.notEqual(ohne.app, "Merici", "ohne Konto die Fach-Marke");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Sperre und Rückzug durch Plattform-Admins ziehen auch alte Fach-Codes zugeordneter Kinder zurück; Entsperren macht sie nicht wieder gültig", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const roh = w.roh() as unknown as KontoRoh;
    const person = (w.roh().prepare("SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?").get(w.fach, w.ids.kid) as { person_id: string }).person_id;
    const alt = await fachDauercode(w, w.ids.kid);
    const g = new Glas();
    assert.equal((await w.json("POST", "/api/login-code", g, { code: alt })).status, 200);
    assert.ok(g.wert(KONTO), "Konto-Sitzung zum alten Code");
    assert.equal(gueltigeKontoCodes(roh, person), 1, "der alte Fach-Code zählt in der Verwaltung mit");
    sperren(roh, person);
    entsperren(roh, person);
    assert.equal(gueltigeKontoCodes(roh, person), 0);
    assert.equal(w.zahl("konto__sitzung"), 0, "Konto-Sitzung beendet");
    assert.equal(await w.wer(g), null, "Fach-Sitzung aus dem alten Code verworfen");
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: alt })).status, 400, "nach dem Entsperren gilt der alte Code nicht wieder");

    // Rückzug durch Plattform-Admins (verlorene alte Karte): trifft alte Fach-Codes und Codes für alle Fächer
    const nochEiner = await fachDauercode(w, w.ids.kid);
    await w.alleFaecher(w.ids.t, [w.ids.kid]);
    assert.equal(gueltigeKontoCodes(roh, person), 2);
    assert.equal(zieheAlleKontoCodesZurueck(roh, person, { audit: true }), 2);
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: nochEiner })).status, 400);
  });
});

test("Anmeldung mit einem Code für alle Fächer setzt „zuletzt angemeldet“ der Fach-Person, sobald das Fach seine Sitzung ausstellt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    run(w.db, "UPDATE users SET has_logged_in = 0, last_login_at = NULL WHERE id = ?", w.ids.kid);
    const code = (await w.alleFaecher(w.ids.t, [w.ids.kid])).codes[0]!.code;
    const g = new Glas();
    assert.equal((await w.json("POST", "/api/login-code", g, { code })).status, 200);
    assert.equal(await w.wer(g), w.ids.kid);
    const u = get<{ has_logged_in: number; last_login_at: string | null }>(w.db, "SELECT has_logged_in, last_login_at FROM users WHERE id = ?", w.ids.kid)!;
    assert.equal(u.has_logged_in, 1);
    assert.ok(u.last_login_at, "zuletzt angemeldet gesetzt");
  });
});
