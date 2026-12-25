// Crypto-Castle: Zugang, Speichern mit Revision, geschaffter Bereich löst das Level, Übersicht und Weiterhelfen der Lehrkraft, Auslieferung des Spiels.
import { publishCourseDrafts } from "./course-entwurf-helfer.ts";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { BURG_BEREICHE } from "../../src/burg/aufgaben.generated.ts";
import { schalteBereich, schalteHoehle } from "../../src/burg/schalten.ts";
import { BURG_IDS, burgPlan, leseBurgWahl, STANDARD_WAHL, type BurgBereichId, type BurgTeil } from "../../src/burg/stand.ts";
import { tasks } from "../../src/course/tasks.ts";
import { activities } from "@schule/kern/server/activity-registry.ts";
import { courseIdOf } from "../course-access.ts";
import { kursKennzahlenQuelle } from "../course-kennzahlen.ts";
import { courseMastery } from "../course-points.ts";
import { kidTaskStands } from "../course-teacher-homework.ts";

const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
function welt({ frei = true, veroeffentlicht = true, isProduction = false } = {}) {
  const db = openDatabase(":memory:");
  if (veroeffentlicht) publishCourseDrafts(db);
  const app = createApp({ db, config: { ...config, isProduction, demoMode: false, logRequests: false, coursesOpenByDefault: frei }, secret: "s", catalog: buildCatalog({ chapters: [] }, () => undefined) });
  const mk = (sub: string, name: string, lehrer: boolean, klasse = "5a") => {
    const id = provisionUser(db, { sub, name, ...(lehrer ? { roles: ["Lehrer"] } : {}), groups: { [klasse]: { id: klasse === "5a" ? 1 : 2, uuid: `uuid-${klasse}`, act: `klasse.${klasse}`, name: `Klasse ${klasse}` } } }, options).user.id;
    const sitzung = crypto.randomBytes(32).toString("base64url");
    const jetzt = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(sitzung).digest("hex"), id, jetzt, "2999-01-01T00:00:00.000Z", jetzt);
    return { id, cookie: `nutrotto_session=${sitzung}` };
  };
  const wer = { lehrer: mk("t", "Frau Lehrer", true), fremd: mk("t2", "Herr Fremd", true, "6b"), a: mk("s1", "Zoe Eins", false), b: mk("s2", "Anton Zwei", false), c: mk("s3", "Carla Drei", false, "6b") };
  const roh = (w: keyof typeof wer | null, method: string, pfad: string, body?: unknown, kopf: Record<string, string> = {}) =>
    app.request(pfad, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(w ? { Cookie: wer[w].cookie } : {}), ...kopf }, body: body ? JSON.stringify(body) : undefined });
  /** Beim Speichern nennt das Spiel sein Konto; ohne Angabe ist es das angemeldete */
  const req = async (w: keyof typeof wer | null, method: string, pfad: string, body?: object) => {
    const r = await roh(w, method, `/api/burg${pfad}`, method === "PUT" && w ? { konto: wer[w].id, ...body } : body);
    return { status: r.status, body: (await r.json()) as any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  const klasse = () => {
    const id = get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", wer.a.id)!.class_id;
    run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", wer.lehrer.id, id);
    return id;
  };
  return { db, wer, req, roh, klasse };
}
const aufgaben = (id: BurgBereichId, wahl = STANDARD_WAHL) => burgPlan(id, wahl).aufgaben;
/** Spielstand, in dem die ersten n Aufgaben gelöst sind */
const stand = (id: BurgBereichId, n: number, wahl = STANDARD_WAHL) => {
  const los = aufgaben(id, wahl).slice(0, n).flatMap((a) => a.loest);
  return { solved: los.filter((d) => !d.startsWith("frag:")), frags: los.filter((d) => d.startsWith("frag:")).map((d) => d.slice(5)), read: [], time: 125, memo: "mein Geheimnis", flags: {}, pos: [1, 2, 3] };
};
const alle = (id: BurgBereichId) => aufgaben(id).length;

test("Zugang: nur angemeldet, freigegeben, veröffentlicht und nur bekannte Bereiche", async () => {
  assert.equal((await welt().req(null, "GET", "/burg-turm")).status, 401);
  const zu = await welt({ frei: false }).req("a", "GET", "/burg-turm");
  assert.deepEqual([zu.status, zu.body.code], [403, "locked"]);
  assert.equal((await welt({ veroeffentlicht: false }).req("a", "GET", "/burg-turm")).status, 403);
  assert.deepEqual((await welt({ veroeffentlicht: false }).req("a", "GET", "")).body.staende, {});
  assert.equal((await welt().req("a", "GET", "/treibgut-fluss")).status, 404);
  assert.equal((await welt().req("a", "GET", "/constructor")).status, 404);
  const { body } = await welt().req("a", "GET", "/burg-hof");
  assert.deepEqual([body.wahl, body.stand, body.revision, body.lehrkraft], [{ k: "s124", g: "" }, null, 0, false]);
  assert.equal((await welt().req("lehrer", "GET", "/burg-hof")).body.lehrkraft, true);
});

test("Speichern: Revision schützt vor zwei Fenstern, jeder Bereich und jedes Konto für sich", async () => {
  const { req } = welt();
  assert.deepEqual((await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 0 })).body, { revision: 1 });
  const alt = await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 1), revision: 0 });
  assert.deepEqual([alt.status, alt.body.revision, alt.body.stand.solved.length], [409, 1, 2]);
  assert.equal((await req("b", "GET", "/burg-turm")).body.stand, null);
  assert.equal((await req("a", "GET", "/burg-hof")).body.stand, null);
  const wieder = (await req("a", "GET", "/burg-turm")).body;
  assert.deepEqual([wieder.stand.pos, wieder.stand.memo], [[1, 2, 3], "mein Geheimnis"]);
  for (const body of [{ stand: { v: 9 }, revision: 1 }, { stand: stand("burg-turm", 1) }, { revision: 1 }, { stand: stand("burg-turm", 1), revision: 1.5 }]) assert.equal((await req("a", "PUT", "/burg-turm", body)).status, 400);
  assert.equal((await req("a", "PUT", "/burg-turm", { stand: { ...stand("burg-turm", 1), mech: { x: "y".repeat(300_000) } }, revision: 1 })).status, 413);
});

test("Ein Tab, in dem noch das Konto davor offen ist, speichert nichts", async () => {
  const { req, wer } = welt();
  await req("b", "PUT", "/burg-turm", { stand: stand("burg-turm", 1), revision: 0 });
  for (const konto of [wer.a.id, undefined]) {
    const { status, body } = await req("b", "PUT", "/burg-turm", { konto, stand: stand("burg-turm", 2), revision: 1 });
    assert.deepEqual([status, body.code], [403, "konto"]);
  }
  assert.equal((await req("b", "GET", "/burg-turm")).body.stand.solved.length, 1);
});

test("Angefangen: ab der ersten gelösten Aufgabe zählt das Level in Lernstand und Hausaufgabe als begonnen", async () => {
  const { req, db, wer } = welt();
  const da = () => kidTaskStands(db, [wer.a.id], ["burg-turm"]).get(wer.a.id)?.get("burg-turm");
  await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 0), revision: 0 });
  assert.equal(da(), undefined);
  await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 1), revision: 1 });
  assert.deepEqual(da(), { solved: false, solvedAt: null, started: true });
});

test("Die Kurs-Abgabe löst kein Level der Burg", async () => {
  const { roh } = welt();
  for (const weg of ["world", "preview", "submit"]) assert.equal((await roh("a", "POST", `/api/course/${weg}`, { taskId: "burg-hoehle", version: 1 })).status, 400, weg);
});

test("Neu beginnen: der Stand ist weg, die Revision zählt weiter", async () => {
  const { req } = welt();
  await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 0 });
  assert.deepEqual((await req("a", "PUT", "/burg-turm", { stand: null, revision: 1 })).body, { revision: 2 });
  const { body } = await req("a", "GET", "/burg-turm");
  assert.deepEqual([body.stand, body.revision, body.durchgang], [null, 2, 1]);
  await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 1), revision: 2 });
  assert.equal((await req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 1 })).body.durchgang, 1);
  await req("a", "PUT", "/burg-turm", { stand: null, revision: 3 });
  assert.equal((await req("a", "GET", "")).body.staende["burg-turm"].zuletzt, null);
});

test("Ein Level ist gelöst, wenn alle Aufgaben des Bereichs gelöst sind; Neu beginnen nimmt es nicht zurück", async () => {
  for (const id of BURG_IDS) {
    const { req, db, wer } = welt();
    const level = () => get<{ completed_at: string }>(db, "SELECT completed_at FROM course_progress WHERE user_id = ? AND task_id = ?", wer.a.id, id);
    await req("a", "PUT", `/${id}`, { stand: stand(id, alle(id) - 1), revision: 0 });
    assert.equal(level()!.completed_at, null); // angefangen
    await req("a", "PUT", `/${id}`, { stand: stand(id, alle(id)), revision: 1 });
    const wann = level()!.completed_at;
    assert.ok(wann);
    assert.equal((await req("a", "GET", "")).body.staende[id].geschafft, true);
    await req("a", "PUT", `/${id}`, { stand: null, revision: 2 });
    assert.equal(level()!.completed_at, wann);
  }
});

test("Lehrkraft: alphabetische Übersicht der eigenen Klasse, ohne Notizen", async () => {
  const w = welt(), klasse = w.klasse();
  await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 0 });
  const { status, body } = await w.req("lehrer", "GET", `/klasse/${klasse}`);
  assert.equal(status, 200);
  assert.deepEqual(body.kinder.map((k: { name: string }) => k.name), ["Anton Zwei", "Zoe Eins"]);
  assert.deepEqual(body.kinder[0].bereiche, {});
  const { geloest, von, dran, minuten } = body.kinder[1].bereiche["burg-turm"];
  assert.deepEqual([geloest, von, dran, minuten], [2, alle("burg-turm"), aufgaben("burg-turm")[2].name, 2]);
  assert.doesNotMatch(JSON.stringify(body), /Geheimnis/);
  assert.equal((await w.req("a", "GET", `/klasse/${klasse}`)).status, 403);
  assert.equal((await w.req("fremd", "GET", `/klasse/${klasse}`)).status, 404);
});

test("Weiterhelfen: genau die genannte Aufgabe, nur in der eigenen Klasse; das offene Fenster des Kindes bekommt 409", async () => {
  const w = welt(), klasse = w.klasse(), dritte = aufgaben("burg-turm")[2];
  const hilf = (wer: "lehrer" | "fremd" | "a", kind: string, aufgabe = dritte.name) => w.req(wer, "POST", `/klasse/${klasse}/weiter`, { kind, bereich: "burg-turm", aufgabe });
  assert.equal((await hilf("lehrer", w.wer.a.id)).status, 409); // noch nicht gespielt
  await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 0 });
  assert.equal((await hilf("a", w.wer.a.id)).status, 403);
  assert.equal((await hilf("fremd", w.wer.a.id)).status, 404);
  assert.equal((await hilf("lehrer", w.wer.c.id)).status, 404); // Kind einer anderen Klasse
  assert.equal((await hilf("lehrer", w.wer.a.id, aufgaben("burg-turm")[1].name)).status, 409); // schon weiter
  run(w.db, "UPDATE burg_staende SET updated_at = '2026-01-05T10:00:00.000Z' WHERE user_id = ?", w.wer.a.id);
  const danach = (await hilf("lehrer", w.wer.a.id)).body.stand;
  assert.deepEqual([danach.geloest, danach.zuletzt], [3, "2026-01-05"]); // „Zuletzt“ meint das Kind, nicht den Klick
  const konflikt = await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 1 });
  assert.equal(konflikt.status, 409);
  assert.ok(dritte.loest.every((d) => konflikt.body.stand.solved.includes(d)));
  assert.equal(konflikt.body.stand.memo, "mein Geheimnis");
});

const wahl = (themen: string, hoehle: BurgTeil[] = ["c", "s", "a"]) => ({ themen: themen.split(" "), hoehle });
const NUR_GRUND = wahl("c1 s1 a1"), OHNE_VIGENERE = wahl("c1 c2 s1 s2 a1");

test("Themen: Vigenère gehört zur Vorgabe und ist eine Aufgabe wie jede andere", () => {
  const namen = aufgaben("burg-hof").map((a) => a.name);
  assert.deepEqual(namen.slice(-2), ["Vigenère-Truhe", "Eulen-Wappen"]);
});

test("Themen wählen: gilt für Spiel, Levelseite und Übersicht der Klasse, nur in dieser Klasse", async () => {
  const w = welt(), klasse = w.klasse(), pfad = `/klasse/${klasse}/themen`;
  const vorher = (await w.req("lehrer", "GET", pfad)).body;
  assert.deepEqual([vorher.wahl, vorher.vorgabe], [STANDARD_WAHL, STANDARD_WAHL]);
  assert.deepEqual(vorher.bereiche.map((b: { id: string; titel: string }) => [b.id, b.titel]), [["burg-turm", "Der Turm"], ["burg-hof", "Der Burghof"], ["burg-gruft", "Die Gruft"]]);
  const antwort = await w.req("lehrer", "PUT", pfad, { wahl: wahl("s1 c2 c1 a1", ["s", "c"]) });
  assert.deepEqual([antwort.status, antwort.body.wahl], [200, { themen: ["c1", "c2", "s1", "a1"], hoehle: ["c", "s"] }]);
  assert.deepEqual((await w.req("lehrer", "GET", pfad)).body.wahl, antwort.body.wahl);
  assert.deepEqual((await w.req("a", "GET", "/burg-hof")).body.wahl, { k: "s1", g: "" });
  assert.deepEqual((await w.req("a", "GET", "/burg-hoehle")).body.wahl, { k: "c12-s1-f2", g: "cs" });
  assert.deepEqual((await w.req("lehrer", "GET", "/burg-hof")).body.wahl, { k: "s1", g: "" }); // die Lehrkraft spielt, was ihre Klasse spielt
  assert.deepEqual((await w.req("c", "GET", "/burg-hof")).body.wahl, { k: "s124", g: "" });
  const { plaene, staende } = (await w.req("a", "GET", "")).body;
  assert.deepEqual([plaene["burg-hof"].themen, plaene["burg-hof"].fundstuecke, staende["burg-hof"].von], [["Transposition, Caesar, Schlüsselraum"], ["F3d"], 7]);
  await w.req("a", "PUT", "/burg-hof", { stand: stand("burg-hof", 2), revision: 0 });
  assert.equal((await w.req("lehrer", "GET", `/klasse/${klasse}`)).body.kinder[1].bereiche["burg-hof"].von, 7);
});

test("Themen wählen: nur Lehrkräfte der Klasse, nur gültige Auswahlen, nicht im Entwurf", async () => {
  const w = welt(), pfad = `/klasse/${w.klasse()}/themen`;
  assert.equal((await w.req("a", "GET", pfad)).status, 403);
  assert.equal((await w.req("a", "PUT", pfad, { wahl: NUR_GRUND })).status, 403);
  assert.equal((await w.req("fremd", "GET", pfad)).status, 404);
  assert.equal((await w.req("fremd", "PUT", pfad, { wahl: NUR_GRUND })).status, 404);
  const falsch: unknown[] = [undefined, null, "c1", { themen: ["c1"] }, { themen: [], hoehle: [] }, wahl("c1 s1"), wahl("c1 s2 a1"), wahl("c1 s1 s4 a1"), wahl("c1 s1 a1 x9"), { themen: ["c1", "s1", "a1"], hoehle: ["x"] }, { themen: ["c1", "s1", "a1", 5], hoehle: ["c"] }];
  for (const x of falsch) assert.equal((await w.req("lehrer", "PUT", pfad, { wahl: x })).status, 400, JSON.stringify(x));
  assert.deepEqual((await w.req("lehrer", "GET", pfad)).body.wahl, STANDARD_WAHL);
  const entwurf = welt({ veroeffentlicht: false }), p2 = `/klasse/${entwurf.klasse()}/themen`;
  assert.equal((await entwurf.req("lehrer", "PUT", p2, { wahl: NUR_GRUND })).status, 403);
});

test("Klasse ohne Lehrkraft: Themen ansehen geht, Speichern übernimmt sie", async () => {
  const w = welt(), klasse = w.klasse(), pfad = `/klasse/${klasse}/themen`, chef = () => get<{ owner_id: string | null }>(w.db, "SELECT owner_id FROM classes WHERE id = ?", klasse)!.owner_id;
  run(w.db, "UPDATE classes SET owner_id = NULL WHERE id = ?", klasse);
  assert.deepEqual([(await w.req("lehrer", "GET", pfad)).status, chef(), (await w.req("fremd", "GET", pfad)).status], [200, null, 404]);
  assert.deepEqual([(await w.req("lehrer", "PUT", pfad, { wahl: NUR_GRUND })).status, chef()], [200, w.wer.lehrer.id]);
});

test("Lehrkraft mit zwei Klassen spielt die Themen beider, die Vorgabe zählt erst mit der Freigabe", async () => {
  const w = welt(), erste = w.klasse(), zweite = get<{ class_id: string }>(w.db, "SELECT class_id FROM memberships WHERE user_id = ?", w.wer.c.id)!.class_id;
  run(w.db, "UPDATE classes SET owner_id = ? WHERE id = ?", w.wer.lehrer.id, zweite);
  await w.req("lehrer", "PUT", `/klasse/${erste}/themen`, { wahl: wahl("c1 s1 s3 a1") });
  const k = async () => (await w.req("lehrer", "GET", "/burg-hof")).body.wahl.k;
  assert.equal(await k(), "s13");
  run(w.db, "INSERT INTO course_releases (class_id, scope, target_id, student_id, created_by, created_at) VALUES (?, 'course', 'burg', NULL, NULL, '2026-01-01')", zweite);
  assert.equal(await k(), "s1234");
});

test("Themen später ändern: Gelöstes bleibt, Neues ist offen, wer schon alles hat, hat den Bereich geschafft", async () => {
  const w = welt(), pfad = `/klasse/${w.klasse()}/themen`, fertig = () => get<{ completed_at: string | null }>(w.db, "SELECT completed_at FROM course_progress WHERE user_id = ? AND task_id = 'burg-hof'", w.wer.a.id)?.completed_at ?? null;
  await w.req("lehrer", "PUT", pfad, { wahl: OHNE_VIGENERE });
  const da = async () => (await w.req("a", "GET", "")).body.staende["burg-hof"];
  await w.req("a", "PUT", "/burg-hof", { stand: stand("burg-hof", 99, OHNE_VIGENERE), revision: 0 });
  assert.equal((await da()).geschafft, true);
  const wann = fertig();
  assert.ok(wann);
  await w.req("lehrer", "PUT", pfad, { wahl: STANDARD_WAHL });
  assert.deepEqual([(await da()).geschafft, (await da()).dran, fertig()], [false, "Vigenère-Truhe", wann]);
  // umgekehrt: Kind b hat alles bis auf Vigenère, dann fällt Vigenère weg
  const fertigB = () => get<{ completed_at: string | null }>(w.db, "SELECT completed_at FROM course_progress WHERE user_id = ? AND task_id = 'burg-hof'", w.wer.b.id)!.completed_at;
  await w.req("b", "PUT", "/burg-hof", { stand: stand("burg-hof", 99, OHNE_VIGENERE), revision: 0 });
  assert.equal(fertigB(), null);
  await w.req("lehrer", "PUT", pfad, { wahl: OHNE_VIGENERE });
  assert.ok(fertigB());
});

test("Weiterhelfen richtet sich nach den Themen der Klasse", async () => {
  const w = welt(), klasse = w.klasse();
  await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: NUR_GRUND });
  const letzte = aufgaben("burg-hof", NUR_GRUND).at(-1)!.name;
  await w.req("a", "PUT", "/burg-hof", { stand: stand("burg-hof", 6, NUR_GRUND), revision: 0 });
  const { status, body } = await w.req("lehrer", "POST", `/klasse/${klasse}/weiter`, { kind: w.wer.a.id, bereich: "burg-hof", aufgabe: letzte });
  assert.deepEqual([letzte, status, body.stand.geschafft], ["Eulen-Wappen", 200, true]);
});

test("Kind in zwei Klassen: Es zählen die Klassen, die den Bereich freigegeben haben, zusammen", async () => {
  const w = welt({ frei: false }), erste = w.klasse();
  const zweite = get<{ class_id: string }>(w.db, "SELECT class_id FROM memberships WHERE user_id = ?", w.wer.c.id)!.class_id;
  run(w.db, "UPDATE classes SET owner_id = ? WHERE id = ?", w.wer.fremd.id, zweite);
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', '2026-01-01')", zweite, w.wer.a.id);
  const frei = (klasse: string, scope: string, ziel: string, kind: string | null = null) => run(w.db, "INSERT INTO course_releases (class_id, scope, target_id, student_id, created_by, created_at) VALUES (?, ?, ?, ?, NULL, '2026-01-01')", klasse, scope, ziel, kind);
  const k = async (kind: "a" | "b" = "a") => (await w.req(kind, "GET", "/burg-hof")).body.wahl?.k;
  await w.req("lehrer", "PUT", `/klasse/${erste}/themen`, { wahl: NUR_GRUND });
  frei(erste, "task", "burg-hof");
  assert.equal(await k(), "s1");
  await w.req("fremd", "PUT", `/klasse/${zweite}/themen`, { wahl: wahl("c1 s1 s3 a1") });
  assert.equal(await k(), "s1"); // dort noch nicht freigegeben
  frei(zweite, "course", "burg", w.wer.a.id);
  assert.equal(await k(), "s13");
  assert.equal(await k("b"), "s1");
  run(w.db, "DELETE FROM burg_auswahl WHERE class_id = ?", zweite);
  assert.equal(await k(), "s124"); // ohne Wahl gilt dort die Vorgabe
});

const OHNE_TURM = wahl("s1 s2 s4 a1", ["s", "a"]), OHNE_HOEHLE = wahl("c1 s1 a1", []);
const kapitelFrei = (w: ReturnType<typeof welt>, klasse: string, scope = "course", ziel = "burg") =>
  run(w.db, "INSERT INTO course_releases (class_id, scope, target_id, student_id, created_by, created_at) VALUES (?, ?, ?, NULL, NULL, '2026-01-01')", klasse, scope, ziel);
const json = async (r: Response | Promise<Response>) => (await (await r).json()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any

test("Abgewählter Bereich: für die Kinder nicht da, auch wenn der ganze Kurs frei oder alles offen ist; Gelöstes bleibt", async () => {
  for (const frei of [false, true]) {
    const w = welt({ frei }), klasse = w.klasse();
    if (!frei) kapitelFrei(w, klasse);
    await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 0 });
    assert.equal((await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_TURM })).status, 200);
    const turm = await w.req("a", "GET", "/burg-turm");
    assert.deepEqual([turm.status, turm.body.code], [403, "locked"]);
    assert.equal((await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 3), revision: 1 })).status, 403);
    assert.deepEqual((await w.req("a", "GET", "/burg-hoehle")).body.wahl.g, "sa");
    const uebersicht = (await w.req("a", "GET", "")).body;
    assert.deepEqual([Object.keys(uebersicht.plaene), uebersicht.abgewaehlt], [["burg-hof", "burg-gruft", "burg-hoehle"], []]);
    const { access } = await json(w.roh("a", "GET", "/api/course/progress"));
    assert.ok(!access.unlockedTaskIds.includes("burg-turm") && !access.releasedTaskIds.includes("burg-turm") && access.unlockedTaskIds.includes("burg-hof"));
    assert.deepEqual(access.abgewaehlt, ["burg-turm"]);
    if (frei) assert.equal((await w.req("c", "GET", "/burg-turm")).status, 200); // andere Klasse
    await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: STANDARD_WAHL });
    assert.equal((await w.req("a", "GET", "/burg-turm")).body.stand.solved.length, stand("burg-turm", 2).solved.length);
  }
});

test("Abgewählter Bereich: Die Lehrkraft kann ihn ausprobieren und sieht, dass er abgewählt ist", async () => {
  const w = welt(), klasse = w.klasse();
  await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_TURM });
  assert.deepEqual((await w.req("lehrer", "GET", "/burg-turm")).body.wahl.k, burgPlan("burg-turm", STANDARD_WAHL).k);
  const { body } = await w.req("lehrer", "GET", "");
  assert.deepEqual([body.abgewaehlt, Object.keys(body.plaene).length], [["burg-turm"], 4]);
  const { access } = await json(w.roh("lehrer", "GET", "/api/course/progress"));
  assert.deepEqual([access.abgewaehlt, access.unlockedTaskIds.includes("burg-turm")], [["burg-turm"], true]);
});

test("Schatzhöhle abgewählt: Sie fehlt den Kindern, die anderen Bereiche bleiben", async () => {
  const w = welt({ frei: false }), klasse = w.klasse();
  kapitelFrei(w, klasse, "chapter", "welt-burg");
  assert.deepEqual((await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_HOEHLE })).body.wahl, OHNE_HOEHLE);
  assert.deepEqual((await w.req("lehrer", "GET", `/klasse/${klasse}/themen`)).body.wahl, OHNE_HOEHLE);
  assert.deepEqual([(await w.req("a", "GET", "/burg-hoehle")).status, (await w.req("a", "GET", "/burg-gruft")).status], [403, 200]);
});

test("Kind in zwei Klassen: Ein Bereich ist da, wenn eine Klasse ihn freigegeben hat und er dort dabei ist", async () => {
  const w = welt({ frei: false }), erste = w.klasse(), zweite = get<{ class_id: string }>(w.db, "SELECT class_id FROM memberships WHERE user_id = ?", w.wer.c.id)!.class_id;
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', '2026-01-01')", zweite, w.wer.a.id);
  kapitelFrei(w, erste);
  await w.req("lehrer", "PUT", `/klasse/${erste}/themen`, { wahl: OHNE_TURM });
  const turm = async () => (await w.req("a", "GET", "/burg-turm")).status;
  assert.equal(await turm(), 403); // die zweite Klasse hat nichts freigegeben
  kapitelFrei(w, zweite, "task", "burg-turm");
  assert.equal(await turm(), 200);
});

test("Freigeben und Aufgeben: abgewählte Level gehen einzeln nicht, der ganze Kurs schon", async () => {
  const w = welt({ frei: false }), klasse = w.klasse();
  await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_TURM });
  const freigeben = (scope: string, targetIds: string[]) => w.roh("lehrer", "POST", `/api/classes/${klasse}/course/releases`, { scope, targetIds });
  const nein = await freigeben("task", ["burg-hof", "burg-turm"]), text = await json(nein);
  assert.deepEqual([nein.status, text.code], [409, "abgewaehlt"]);
  assert.match(JSON.stringify(text), /„Der Turm“|Turm/);
  assert.ok((await freigeben("task", ["burg-hof"])).ok && (await freigeben("course", ["burg"])).ok);
  assert.deepEqual((await json(w.roh("lehrer", "GET", `/api/classes/${klasse}/course/releases`))).abgewaehlt, ["burg-turm"]);
  const aufgeben = (taskIds: string[]) => w.roh("lehrer", "POST", "/api/course/homework", { classId: klasse, taskIds, dueDate: "2999-01-01" });
  assert.equal((await aufgeben(["burg-turm"])).status, 409);
});

test("Hausaufgabe: Was abgewählt wird, zählt nicht mehr mit; ganz abgewählt sieht das Kind sie nicht mehr", async () => {
  const w = welt(), klasse = w.klasse(), pfad = `/klasse/${klasse}/themen`;
  const neu = await w.roh("lehrer", "POST", "/api/course/homework", { classId: klasse, taskIds: ["burg-turm", "burg-hof"], dueDate: "2999-01-01" });
  assert.equal(neu.status, 201, await neu.clone().text());
  await w.roh("lehrer", "POST", "/api/course/homework", { classId: klasse, taskIds: ["burg-turm"], dueDate: "2999-01-02" });
  const kind = async () => JSON.stringify(await json(w.roh("a", "GET", "/api/me/course-homework")));
  assert.equal((await kind()).split("burg-turm").length - 1 >= 2, true, await kind());
  await w.req("lehrer", "PUT", pfad, { wahl: OHNE_TURM });
  const danach = await kind();
  assert.ok(!danach.includes("burg-turm") && danach.includes("burg-hof") && !danach.includes("2999-01-02"), danach);
});

test("Lehrkraft mit zwei Klassen: abgewählt ist nur, was in keiner Klasse dabei ist", async () => {
  const w = welt(), klasse = w.klasse(), zweite = get<{ class_id: string }>(w.db, "SELECT class_id FROM memberships WHERE user_id = ?", w.wer.c.id)!.class_id;
  await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_TURM });
  const aus = async () => (await w.req("lehrer", "GET", "")).body.abgewaehlt;
  assert.deepEqual(await aus(), ["burg-turm"]);
  run(w.db, "UPDATE classes SET owner_id = ? WHERE id = ?", w.wer.lehrer.id, zweite);
  assert.deepEqual(await aus(), []); // dort gilt die Vorgabe mit Turm
});

test("Abgewählter Bereich zählt nirgends mit: Lernstand, Überblick, offene Hausaufgaben, Kennzahlen, Duell", async () => {
  const w = welt({ frei: false }), klasse = w.klasse(), heute = new Date().toLocaleDateString("sv-SE");
  kapitelFrei(w, klasse, "task", "burg-turm");
  const stellen = async (taskIds: string[], dueDate: string) => assert.equal((await w.roh("lehrer", "POST", "/api/course/homework", { classId: klasse, taskIds, dueDate })).status, 201);
  await stellen(["burg-turm"], "2999-01-01");
  await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", alle("burg-turm")), revision: 0 });
  const offen = (kind: string) => activities().find((a) => a.id === "kurse")!.offeneHausaufgaben!(w.db, kind, heute);
  const zusatz = () => kursKennzahlenQuelle.zusatz(w.db, [w.wer.b.id], { from: heute, to: heute } as never, new Date()).get(w.wer.b.id)?.kurse?.offeneKursHA ?? 0;
  const welten = async () => (await json(w.roh("lehrer", "GET", `/api/classes/${klasse}/course/overview`))).releasedWorlds.length;
  const spalten = async () => (await json(w.roh("lehrer", "GET", `/api/classes/${klasse}/course/progress?world=burg`))).chapters[0].tasks.map((t: { id: string }) => t.id);
  assert.deepEqual([offen(w.wer.b.id), zusatz(), await welten(), await spalten(), [...courseMastery.fehlen!(w.db, klasse)]], [1, 1, 1, [...BURG_IDS], []]);
  await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_TURM });
  assert.deepEqual([offen(w.wer.b.id), zusatz(), await welten(), await spalten(), [...courseMastery.fehlen!(w.db, klasse)]], [0, 0, 0, BURG_IDS.filter((id) => id !== "burg-turm"), ["kurs:burg-turm"]]);
  const matrix = await json(w.roh("lehrer", "GET", `/api/classes/${klasse}/course/progress?world=burg`));
  assert.deepEqual([matrix.students.find((s: { id: string }) => s.id === w.wer.a.id).solved, matrix.worlds.find((x: { id: string }) => x.id === "burg").solved], [0, 0]);
});

test("Hausaufgabe ganz abgewählt: Die Lehrkraft sieht den Hinweis, niemand hat sie versäumt", async () => {
  const w = welt(), klasse = w.klasse();
  await w.roh("lehrer", "POST", "/api/course/homework", { classId: klasse, taskIds: ["burg-turm"], dueDate: "2999-01-01" });
  const liste = async () => (await json(w.roh("lehrer", "GET", `/api/classes/${klasse}/course/homework?today=2999-02-01`)))[0];
  assert.deepEqual([(await liste()).counts.missed, (await liste()).abgewaehlt], [2, undefined]);
  await w.req("lehrer", "PUT", `/klasse/${klasse}/themen`, { wahl: OHNE_TURM });
  assert.deepEqual([(await liste()).counts.missed, (await liste()).counts.open, (await liste()).abgewaehlt], [0, 2, true]);
});

test("Fundstücke gibt es passend zur Auswahl", () => {
  const blaetter = (themen: string, hoehle: string, id: "burg-hof" | "burg-hoehle") => burgPlan(id, leseBurgWahl(themen, hoehle)!).fundstuecke;
  assert.deepEqual(["s1", "s13", "s12", "s123"].map((s) => blaetter(s, "", "burg-hof").find((nr) => nr.startsWith("F3"))), ["F3d", "F3c", "F3b", "F3"]);
  assert.deepEqual([["c1-s1-a1", "csa"], ["c1-s1-a1", "sa"], ["s1", "s"]].map(([k, g]) => blaetter(k, g, "burg-hoehle")), [["F6"], ["F6sa"], ["F6s"]]);
});

test("Bereiche umschalten: Themen kommen zurück, die Schatzhöhle folgt den Bereichen", () => {
  const ohne = schalteBereich(STANDARD_WAHL, "c", false, []);
  assert.deepEqual([ohne.themen.some((id) => id.startsWith("c")), ohne.hoehle], [false, ["s", "a"]]);
  const wieder = schalteBereich(ohne, "c", true, STANDARD_WAHL.themen);
  assert.deepEqual([[...wieder.themen].sort(), wieder.hoehle], [[...STANDARD_WAHL.themen].sort(), ["c", "s", "a"]]);
  const zu = schalteHoehle(wieder, false);
  assert.deepEqual([zu.hoehle, schalteBereich(zu, "c", false, []).hoehle, schalteHoehle(zu, true).hoehle], [[], [], ["c", "s", "a"]]);
});

test("Jede Auswahl hat in jedem Bereich einen Plan", () => {
  const teile = (["c", "s", "a"] as const).map((teil, i) => BURG_BEREICHE[(["burg-turm", "burg-hof", "burg-gruft"] as const)[i]].plaene.flatMap((p) => p.wahlen.split(" ")).map((x) => [...x.slice(1)].map((n) => teil + n)));
  let n = 0;
  for (const c of teile[0]) for (const s of teile[1]) for (const a of teile[2]) for (let b = 1; b < 8; b++) {
    const x = { themen: [...c, ...s, ...a], hoehle: (["c", "s", "a"] as const).filter((_, i) => (b >> i) & 1) };
    assert.ok(burgPlan("burg-hoehle", x).aufgaben.length);
    n++;
  }
  assert.equal(n, 14 * 6 * 3 * 7);
});

test("Lösungen nur für Lehrkräfte, nicht unter der Adresse des Spiels", async () => {
  const { roh } = welt();
  assert.equal((await roh(null, "GET", "/api/burg/loesungen.pdf")).status, 401);
  assert.equal((await roh("a", "GET", "/api/burg/loesungen.pdf")).status, 403);
  const pdf = await roh("lehrer", "GET", "/api/burg/loesungen.pdf");
  assert.deepEqual([pdf.status, pdf.headers.get("content-type")], [200, "application/pdf"]);
  for (const pfad of ["../lehrkraft/loesungen.pdf", "%2e%2e/lehrkraft/loesungen.pdf", "..%2flehrkraft%2floesungen.pdf", "lehrkraft/loesungen.pdf"])
    assert.equal((await roh("lehrer", "GET", `/burg/dev/${pfad}`)).status, 404, pfad);
});

test("Das Spiel: Fassung in der Adresse, lange haltbar, eigener Schutzkopf, alte Adressen führen zur neuen Fassung", async () => {
  const { roh, req } = welt({ isProduction: true });
  const { ordner } = (await req("a", "GET", "")).body as { ordner: string };
  assert.match(ordner, /^burg\/[0-9a-f]{10}\/$/);
  const seite = await roh(null, "GET", `/${ordner}index.html?konto=burg-turm`), html = await seite.text(), csp = seite.headers.get("content-security-policy")!;
  assert.equal(seite.headers.get("cache-control"), "no-cache");
  const skript = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html)![1];
  assert.ok(csp.includes(`'sha256-${crypto.createHash("sha256").update(skript).digest("base64")}'`));
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe/);
  const js = await roh(null, "GET", `/${ordner}src/main.js`, undefined, { "Accept-Encoding": "gzip" });
  assert.deepEqual([js.status, js.headers.get("cache-control"), js.headers.get("content-encoding")], [200, "public, max-age=31536000, immutable", "gzip"]);
  assert.equal((await roh(null, "GET", `/${ordner}src/main.js`)).headers.get("content-encoding"), null);
  const alt = await roh(null, "GET", "/burg/0123456789/fund/F1.pdf?x=1");
  assert.equal(new URL(alt.headers.get("location")!, "https://a.example/informatik/burg/0123456789/fund/F1.pdf").href, `https://a.example/informatik/${ordner}fund/F1.pdf?x=1`);
  assert.equal((await roh(null, "GET", "/burg/0123456789/src/main.js")).status, 404);
  assert.equal((await roh(null, "GET", `/${ordner}gibtsnicht.js`)).status, 404);
});

test("Die Aufgabenliste passt zum Spiel, jeder Bereich ist ein Level", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("../../../crypto-castle/aufgaben.mjs", import.meta.url)), "--pruefe"], { stdio: "pipe" });
  for (const id of BURG_IDS) {
    const task = tasks.find((x) => x.id === id);
    assert.deepEqual([task?.chapterId, task && courseIdOf(task)], ["welt-burg", "burg"]); // so steht es fest in burg-wahl.ts
    assert.equal(new Set(BURG_BEREICHE[id].aufgaben.map((a) => a.name)).size, BURG_BEREICHE[id].aufgaben.length);
  }
});
