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
import { BURG_IDS, burgBereich, pflichtAufgaben, type BurgBereichId } from "../../src/burg/stand.ts";
import { tasks } from "../../src/course/tasks.ts";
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
/** Spielstand, in dem die ersten n Aufgaben gelöst sind */
const stand = (id: BurgBereichId, n: number) => {
  const los = pflichtAufgaben(id).slice(0, n).flatMap((a) => a.loest);
  return { solved: los.filter((d) => !d.startsWith("frag:")), frags: los.filter((d) => d.startsWith("frag:")).map((d) => d.slice(5)), read: [], time: 125, memo: "mein Geheimnis", flags: {}, pos: [1, 2, 3] };
};
const alle = (id: BurgBereichId) => pflichtAufgaben(id).length;

test("Zugang: nur angemeldet, freigegeben, veröffentlicht und nur bekannte Bereiche", async () => {
  assert.equal((await welt().req(null, "GET", "/burg-turm")).status, 401);
  const zu = await welt({ frei: false }).req("a", "GET", "/burg-turm");
  assert.deepEqual([zu.status, zu.body.code], [403, "locked"]);
  assert.equal((await welt({ veroeffentlicht: false }).req("a", "GET", "/burg-turm")).status, 403);
  assert.deepEqual((await welt({ veroeffentlicht: false }).req("a", "GET", "")).body.staende, {});
  assert.equal((await welt().req("a", "GET", "/treibgut-fluss")).status, 404);
  assert.equal((await welt().req("a", "GET", "/constructor")).status, 404);
  const { body } = await welt().req("a", "GET", "/burg-hof");
  assert.deepEqual([body.wahl, body.stand, body.revision, body.lehrkraft], [{ k: "s12", g: "" }, null, 0, false]);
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
  assert.deepEqual([geloest, von, dran, minuten], [2, alle("burg-turm"), pflichtAufgaben("burg-turm")[2].name, 2]);
  assert.doesNotMatch(JSON.stringify(body), /Geheimnis/);
  assert.equal((await w.req("a", "GET", `/klasse/${klasse}`)).status, 403);
  assert.equal((await w.req("fremd", "GET", `/klasse/${klasse}`)).status, 404);
});

test("Weiterhelfen: genau die genannte Aufgabe, nur in der eigenen Klasse; das offene Fenster des Kindes bekommt 409", async () => {
  const w = welt(), klasse = w.klasse(), dritte = pflichtAufgaben("burg-turm")[2];
  const hilf = (wer: "lehrer" | "fremd" | "a", kind: string, aufgabe = dritte.name) => w.req(wer, "POST", `/klasse/${klasse}/weiter`, { kind, bereich: "burg-turm", aufgabe });
  assert.equal((await hilf("lehrer", w.wer.a.id)).status, 409); // noch nicht gespielt
  await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 0 });
  assert.equal((await hilf("a", w.wer.a.id)).status, 403);
  assert.equal((await hilf("fremd", w.wer.a.id)).status, 404);
  assert.equal((await hilf("lehrer", w.wer.c.id)).status, 404); // Kind einer anderen Klasse
  assert.equal((await hilf("lehrer", w.wer.a.id, pflichtAufgaben("burg-turm")[1].name)).status, 409); // schon weiter
  run(w.db, "UPDATE burg_staende SET updated_at = '2026-01-05T10:00:00.000Z' WHERE user_id = ?", w.wer.a.id);
  const danach = (await hilf("lehrer", w.wer.a.id)).body.stand;
  assert.deepEqual([danach.geloest, danach.zuletzt], [3, "2026-01-05"]); // „Zuletzt“ meint das Kind, nicht den Klick
  const konflikt = await w.req("a", "PUT", "/burg-turm", { stand: stand("burg-turm", 2), revision: 1 });
  assert.equal(konflikt.status, 409);
  assert.ok(dritte.loest.every((d) => konflikt.body.stand.solved.includes(d)));
  assert.equal(konflikt.body.stand.memo, "mein Geheimnis");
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
    assert.equal(tasks.find((task) => task.id === id)?.chapterId, "welt-burg");
    assert.equal(new Set(burgBereich(id).aufgaben.map((a) => a.name)).size, burgBereich(id).aufgaben.length);
  }
});
