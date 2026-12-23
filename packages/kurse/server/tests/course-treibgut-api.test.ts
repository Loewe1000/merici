// Treibgut-API: Zugang, Speichern mit Revision, erster Stapellauf löst das Level, Übersicht der Lehrkraft.
import { publishCourseDrafts } from "./course-entwurf-helfer.ts";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { legeAn } from "../../src/treibgut/programme.ts";
import { neuerStand } from "../../src/treibgut/stand.ts";

const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
function welt(frei = true, veroeffentlicht = true) {
  const db = openDatabase(":memory:");
  if (veroeffentlicht) publishCourseDrafts(db);
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: frei }, secret: "s", catalog: buildCatalog({ chapters: [] }, () => undefined) });
  const mk = (sub: string, name: string, lehrer: boolean, klasse = "5a") => {
    const id = provisionUser(db, { sub, name, ...(lehrer ? { roles: ["Lehrer"] } : {}), groups: { [klasse]: { id: klasse === "5a" ? 1 : 2, uuid: `uuid-${klasse}`, act: `klasse.${klasse}`, name: `Klasse ${klasse}` } } }, options).user.id;
    const sitzung = crypto.randomBytes(32).toString("base64url");
    const jetzt = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(sitzung).digest("hex"), id, jetzt, "2999-01-01T00:00:00.000Z", jetzt);
    return { id, cookie: `nutrotto_session=${sitzung}` };
  };
  const wer = { lehrer: mk("t", "Frau Lehrer", true), fremd: mk("t2", "Herr Fremd", true, "6b"), a: mk("s1", "Zoe Eins", false), b: mk("s2", "Anton Zwei", false) };
  const req = async (w: keyof typeof wer | null, method: string, pfad: string, body?: unknown) => {
    const r = await app.request(`/api/treibgut${pfad === "/" ? "" : pfad}`, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(w ? { Cookie: wer[w].cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: (await r.json()) as any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  return { db, wer, req };
}

test("Zugang: nur angemeldet, freigegeben und veröffentlicht", async () => {
  assert.equal((await welt().req(null, "GET", "/")).status, 401);
  assert.equal((await welt(false).req("a", "GET", "/")).status, 403);
  assert.equal((await welt(true, false).req("a", "GET", "/")).status, 403);
  assert.deepEqual((await welt().req("a", "GET", "/")).body, { stand: null, revision: 0 });
});

test("Speichern: Revision schützt vor zwei Fenstern, jedes Konto hat seinen Stand", async () => {
  const { req } = welt();
  const s = neuerStand();
  s.werft.lager.holz = 7;
  assert.deepEqual((await req("a", "PUT", "/", { stand: s, revision: 0 })).body, { revision: 1 });
  const alt = await req("a", "PUT", "/", { stand: neuerStand(), revision: 0 });
  assert.deepEqual([alt.status, alt.body.revision, alt.body.stand.werft.lager.holz], [409, 1, 7]);
  assert.equal((await req("b", "GET", "/")).body.stand, null);
  assert.equal((await req("a", "PUT", "/", { stand: { v: 9 }, revision: 1 })).status, 400);
  assert.equal((await req("a", "PUT", "/", { stand: s })).status, 400);
});

test("Der erste Stapellauf löst das Level einmal, vorher nicht", async () => {
  const { req, db, wer } = welt();
  const s = neuerStand();
  await req("a", "PUT", "/", { stand: s, revision: 0 });
  const level = () => get<{ completed_at: string }>(db, "SELECT completed_at FROM course_progress WHERE user_id = ? AND task_id = 'treibgut-fluss'", wer.a.id);
  assert.equal(level(), undefined);
  for (const id of ["schienen", "kescher", "schleife", "zaehler", "auge", "weiche", "fernrohr", "merker", "befehle", "jolle"]) s.werft.ab[id] = 5;
  await req("a", "PUT", "/", { stand: s, revision: 1 });
  const wann = level()!.completed_at;
  assert.ok(wann);
  await req("a", "PUT", "/", { stand: s, revision: 2 });
  assert.equal(level()!.completed_at, wann);
});

test("Lehrkraft: alphabetische Übersicht der eigenen Klasse, ohne Programmtexte", async () => {
  const { req, db, wer } = welt();
  const s = neuerStand();
  s.werft.ab.schienen = 6;
  s.geschafft = ["start-1", "start-2"];
  s.programme = legeAn([], { art: "greifer", sprache: "python", code: "greife()" }, 1)!.liste;
  await req("a", "PUT", "/", { stand: s, revision: 0 });
  const klasse = get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", wer.a.id)!.class_id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", wer.lehrer.id, klasse);
  const { status, body } = await req("lehrer", "GET", `/klasse/${klasse}`);
  assert.equal(status, 200);
  assert.deepEqual(body.kinder.map((k: { name: string }) => k.name), ["Anton Zwei", "Zoe Eins"]);
  assert.deepEqual([body.kinder[1].ausbauten, body.kinder[1].auftraege, body.kinder[1].programme, body.kinder[0].zuletzt], [["schienen"], 2, 1, null]);
  assert.doesNotMatch(JSON.stringify(body), /greife/);
  assert.equal((await req("a", "GET", `/klasse/${klasse}`)).status, 403);
  assert.equal((await req("fremd", "GET", `/klasse/${klasse}`)).status, 404);
});
