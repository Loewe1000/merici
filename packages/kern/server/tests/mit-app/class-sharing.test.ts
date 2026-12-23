// Klasse teilen und übergeben (server/class-sharing.ts): betreuende Lehrkraft wie bisher und ohne Protokoll, Admin in fremden Klassen mit Protokoll
// (Konto-Schicht: konto__audit, sonst auth_audit), alle anderen 403 oder 404.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/class-sharing.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { kontoFach } from "../../konto/db.ts";
import type { ClassInfo, ClassSharing } from "@app/src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const FAECHER = ALLE_MIT_EIGENEM;
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_VERWALTUNG: "an", KONTO_UEBERSICHT: "an", KONTO_SITZUNG: undefined, FAECHER };
const OHNE = { MERICI_TEST_PRAEFIX: undefined, KONTO_SCHICHT: undefined, KONTO_VERWALTUNG: undefined, KONTO_UEBERSICHT: undefined, KONTO_SITZUNG: undefined, FAECHER };

async function mitUmgebung(env: Record<string, string | undefined>, f: () => Promise<void>) {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };

/** t betreut 5a, kol ist Mitglied der Klassengruppe, neu und admin haben mit der Klasse nichts zu tun */
function welt() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, logRequests: false, adminAccounts: ["admin"] }, secret: "geheim", catalog });
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => {
    const id = provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
    if (kontoFach(db as never) && process.env.KONTO_SCHICHT) kontoNachLogin(db, { userId: id, rolle: teacher ? "teacher" : "student", sub, uuid: `uuid-${sub}` });
    return id;
  };
  const ids = { t: mk("t", "Lena Lehrer", true, g5a), kol: mk("kol", "Kai Kollege", true, g5a), neu: mk("neu", "Nora Neu", true, {}), admin: mk("admin", "Ada Admin", true, {}), kid: mk("kid", "Anna Eins", false, g5a) };
  type Wer = keyof typeof ids;
  const klasse = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, klasse);
  const cookies = Object.fromEntries(Object.entries(ids).map(([k, userId]) => {
    const id = crypto.randomBytes(32).toString("base64url");
    const jetzt = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, jetzt, "2999-01-01T00:00:00.000Z", jetzt);
    return [k, `${SESSION_COOKIE}=${id}`];
  })) as Record<Wer, string>;
  const req = async (wer: Wer | null, method: string, teil: string, body?: unknown) => {
    const r = await app.request(`/api/classes/${klasse}/${teil}`, { method, headers: { "Content-Type": "application/json", Origin: config.publicUrl, ...(wer ? { Cookie: cookies[wer] } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, data: (await r.json()) as unknown };
  };
  const besitzer = () => get<{ owner_id: string | null }>(db, "SELECT owner_id FROM classes WHERE id = ?", klasse)!.owner_id;
  const freigabe = (wer: Wer) => get<{ access: string }>(db, "SELECT access FROM class_shares WHERE class_id = ? AND teacher_id = ?", klasse, ids[wer])?.access ?? null;
  const roh = () => (db as unknown as { roh(): { prepare(s: string): { all(...p: unknown[]): Record<string, unknown>[] } } }).roh();
  const kontoEintraege = () => roh().prepare("SELECT art, person_id, von_person_id, fach, rolle FROM konto__audit WHERE art LIKE 'klasse-%' ORDER BY id").all().map((z) => ({ ...z }));
  const person = (wer: Wer) => personDerFachPerson(roh() as never, kontoFach(db as never)!, ids[wer]);
  const fachEintraege = () => all<{ actor_id: string; action: string; detail: string }>(db, "SELECT actor_id, action, detail FROM auth_audit WHERE action LIKE 'klasse-%' ORDER BY id").map((z) => ({ ...z }));
  const ohnePerson = (wer: Wer) => { (roh() as unknown as { prepare(s: string): { run(...p: unknown[]): void } }).prepare("DELETE FROM konto__zuordnung WHERE user_id = ?").run(ids[wer]); };
  return { db, ids, klasse, req, besitzer, freigabe, kontoEintraege, fachEintraege, person, ohnePerson };
}

test("betreuende Lehrkraft: teilen, übergeben, nichts im Protokoll; die anderen dürfen nicht", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    for (const [wer, status] of [["kol", 403], ["neu", 404], ["kid", 403], [null, 401]] as const) {
      assert.equal((await w.req(wer, "GET", "sharing")).status, status, `${wer} sieht`);
      assert.equal((await w.req(wer, "PUT", "sharing", { teacherId: w.ids.neu, access: "edit" })).status, status, `${wer} teilt`);
      assert.equal((await w.req(wer, "POST", "transfer", { teacherId: w.ids.neu })).status, status, `${wer} übergibt`);
    }
    assert.equal((await w.req("t", "PUT", "sharing", { teacherId: w.ids.kol, access: "edit" })).status, 200);
    // geteilt mit Bearbeiten reicht nicht zum Teilen oder Übergeben
    assert.equal((await w.req("kol", "POST", "transfer", { teacherId: w.ids.kol })).status, 403);
    assert.equal((await w.req("kol", "GET", "sharing")).status, 403);
    assert.equal((await w.req("t", "POST", "transfer", { teacherId: w.ids.t })).status, 400);
    assert.equal((await w.req("t", "POST", "transfer", { teacherId: w.ids.kid })).status, 400);
    assert.equal(w.besitzer(), w.ids.t);
    const danach = await w.req("t", "POST", "transfer", { teacherId: w.ids.kol });
    assert.equal(danach.status, 200);
    assert.equal((danach.data as ClassInfo).access, "none");
    assert.deepEqual([w.besitzer(), w.freigabe("kol")], [w.ids.kol, null]);
    assert.deepEqual([w.kontoEintraege(), w.fachEintraege()], [[], []]);
  });
});

test("Admin mit Konto-Schicht: teilt und übergibt eine fremde Klasse, jeder Schritt steht einmal im Protokoll", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const sicht = (await w.req("admin", "GET", "sharing")).data as ClassSharing;
    assert.equal(sicht.owner?.teacherId, w.ids.t);
    assert.deepEqual(sicht.candidates.map((k) => k.teacherId).sort(), [w.ids.kol, w.ids.neu, w.ids.admin].sort(), "auch der Admin selbst, nicht die betreuende Lehrkraft");
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.t, access: "view" })).status, 400);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.neu, access: "alles" })).status, 400);
    assert.deepEqual(sicht.candidates.filter((k) => k.self).map((k) => k.teacherId), [w.ids.admin]);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.admin, access: "view" })).status, 400, "nicht mit sich selbst: Die Freigabe nähme ihm Admin-Rechte");
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.neu, access: "edit" })).status, 200);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.neu, access: "edit" })).status, 200, "unverändert: kein zweiter Eintrag");
    assert.equal(w.freigabe("neu"), "edit");
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.neu, access: null })).status, 200);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.kol, access: "view" })).status, 200);
    const info = (await w.req("admin", "POST", "transfer", { teacherId: w.ids.neu })).data as ClassInfo;
    assert.deepEqual([info.ownerName, info.manageAsAdmin], ["Nora Neu", true]);
    assert.deepEqual([w.besitzer(), w.freigabe("kol")], [w.ids.neu, "view"], "andere Freigaben bleiben");
    assert.equal((await w.req("t", "GET", "progress")).status, 403, "bisherige Lehrkraft sieht nichts mehr");
    assert.equal((await w.req("admin", "POST", "transfer", { teacherId: w.ids.neu })).status, 400);
    const e = (art: string, wer: Parameters<typeof w.person>[0]) => ({ art, person_id: w.person(wer), von_person_id: w.person("admin"), fach: kontoFach(w.db as never), rolle: "Klasse 5a" });
    assert.ok(w.person("admin") && w.person("neu"));
    assert.deepEqual(w.kontoEintraege(), [e("klasse-geteilt", "neu"), e("klasse-teilen-beendet", "neu"), e("klasse-geteilt", "kol"), e("klasse-uebergeben", "neu"), e("klasse-abgenommen", "t")]);
    assert.deepEqual(w.fachEintraege(), []);
  });
});

test("Admin ohne Konto-Schicht: Protokoll im Fach; Klasse ohne Lehrkraft erst übergeben, dann teilen", async () => {
  await mitUmgebung(OHNE, async () => {
    const w = welt();
    run(w.db, "UPDATE classes SET owner_id = NULL WHERE id = ?", w.klasse);
    assert.equal(((await w.req("admin", "GET", "sharing")).data as ClassSharing).owner, null);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.kol, access: "view" })).status, 409);
    assert.equal((await w.req("admin", "POST", "transfer", { teacherId: w.ids.neu })).status, 200);
    assert.deepEqual(w.fachEintraege(), [{ actor_id: w.ids.admin, action: "klasse-uebergeben", detail: "Klasse 5a, Nora Neu" }]);
  });
});

test("Fehlt einer Lehrkraft die Konto-Person oder ist die Verwaltung aus, steht der Vorgang mit Namen zusätzlich im Protokoll des Fachs", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    w.ohnePerson("admin");
    assert.equal((await w.req("admin", "POST", "transfer", { teacherId: w.ids.neu })).status, 200);
    assert.deepEqual(w.kontoEintraege().map((z) => [z.art, z.person_id === null, z.von_person_id]), [["klasse-uebergeben", false, null], ["klasse-abgenommen", false, null]]);
    assert.deepEqual(w.fachEintraege(), [
      { actor_id: w.ids.admin, action: "klasse-uebergeben", detail: "Klasse 5a, Nora Neu" }, { actor_id: w.ids.admin, action: "klasse-abgenommen", detail: "Klasse 5a, Lena Lehrer" },
    ]);
  });
  await mitUmgebung({ ...MIT, KONTO_UEBERSICHT: undefined }, async () => {
    const w = welt();
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.kol, access: "view" })).status, 200);
    assert.deepEqual([w.kontoEintraege().length, w.fachEintraege().map((z) => z.detail)], [1, ["Klasse 5a, Kai Kollege"]]);
  });
});

test("Admin mit eigener Freigabe: kann sie ändern und beenden und hat danach wieder seine Admin-Rechte", async () => {
  await mitUmgebung(OHNE, async () => {
    const w = welt();
    assert.equal((await w.req("t", "PUT", "sharing", { teacherId: w.ids.admin, access: "view" })).status, 200);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.admin, access: "edit" })).status, 200);
    assert.equal((await w.req("admin", "PUT", "sharing", { teacherId: w.ids.admin, access: null })).status, 200);
    assert.equal(((await w.req("admin", "GET", "progress")).data as { classInfo: ClassInfo }).classInfo.adminAccess, true);
  });
});

test("Admin mit bloßer Einsicht oder eigener Klasse: übergeben geht, eigene Klasse ohne Protokoll", async () => {
  await mitUmgebung(OHNE, async () => {
    const w = welt();
    assert.equal((await w.req("t", "PUT", "sharing", { teacherId: w.ids.admin, access: "view" })).status, 200);
    assert.equal((await w.req("admin", "POST", "transfer", { teacherId: w.ids.admin })).status, 200, "Admin übernimmt die Vertretung selbst");
    assert.deepEqual([w.besitzer(), w.freigabe("admin")], [w.ids.admin, null]);
    assert.equal(w.fachEintraege().length, 2);
    const info = (await w.req("admin", "POST", "transfer", { teacherId: w.ids.t })).data as ClassInfo;
    assert.equal(info.ownerName, "Lena Lehrer");
    assert.equal(w.fachEintraege().length, 2, "als betreuende Lehrkraft: kein Eintrag");
  });
});
