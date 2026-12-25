// Tests: Kurs-Oberfläche (src/ui/course/model.ts) gegen die echte Kurs-API – Welten nach Bereich, Kapitel, Level-Zustände,
// „Weiter“-Logik, „Weiter im Kurs“ der Startseite. npx tsx --test server/tests/course-ui-model.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { openDatabase, run, nowIso, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { COURSE_TASKS as TASKS } from "../course-access.ts";
import type { CourseCatalog, CourseStanding } from "../../src/shared/course-types.ts";
import {
  cardIdOfChapter, cardIdOfTask, cardsOfArea, chapterLabel, completedIds, isPflicht, levelState, lockedText, nextLevelAfter, nextOpenLevel,
  positionOf, worldCards,
  pruefText,
} from "../../src/ui/course/model.ts";
import { isPlayable } from "../../src/course/playable.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalogStub = buildCatalog({ chapters: [] }, () => undefined);
const g5a = { "20001": { id: 20001, uuid: "uuid-5a", act: "klasse.5a", name: "Klasse 5a" } };
const sessionFor = (db: Db, userId: string) => {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
};
function world(open = true) {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: open }, secret: "s", catalog: catalogStub });
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { teacher: mk("t", "Frau Lehrer", true), kid: mk("k", "Kind Eins", false) };
  const cookie = { teacher: sessionFor(db, ids.teacher), kid: sessionFor(db, ids.kid) };
  const req = (who: "teacher" | "kid", method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), Cookie: cookie[who] }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T = any>(response: Response): Promise<T> => (await response.json()) as T; // eslint-disable-line @typescript-eslint/no-explicit-any
  const load = async (who: "teacher" | "kid" = "kid") => ({
    catalog: await json<CourseCatalog>(await req(who, "GET", "/api/course?summary=1")),
    standing: await json<CourseStanding>(await req(who, "GET", "/api/course/progress")),
  });
  const solve = async (taskId: string) => {
    const task = TASKS.find((item) => item.id === taskId)!;
    const { worldToken } = await json<{ worldToken: string }>(await req("kid", "POST", "/api/course/world", { taskId, version: task.version ?? 1 }));
    const response = await json<any>(await req("kid", "POST", "/api/course/submit", { taskId, version: task.version ?? 1, language: "blocks", program: task.solution, worldToken })); // eslint-disable-line @typescript-eslint/no-explicit-any
    assert.equal(response.attempt.status, "success", taskId);
  };
  const release = (scope: string, target: string) =>
    run(db, "INSERT INTO course_releases (class_id, scope, target_id, created_by, created_at) SELECT class_id, ?, ?, ?, ? FROM memberships WHERE user_id = ?", scope, target, ids.teacher, nowIso(), ids.kid);
  return { db, req, json, load, solve, release };
}

const garden = TASKS.filter((task) => !task.universe && task.chapterId?.startsWith("kapitel-"));

test("Abgewählte Level: für Kinder nicht in der Welt, Lehrkräfte sehen sie mit Hinweis", async () => {
  const { load } = world(), weg = garden[0].id;
  const zaehle = async (who: "kid" | "teacher") => {
    const { catalog, standing } = await load(who);
    const tiles = (abgewaehlt?: string[]) => worldCards(catalog, { ...standing, access: { ...standing.access, abgewaehlt } }).flatMap((card) => card.chapters.flatMap((chapter) => chapter.tiles));
    const mit = tiles([weg]);
    return [tiles().length - mit.length, mit.filter((tile) => tile.abgewaehlt).length];
  };
  assert.deepEqual([await zaehle("kid"), await zaehle("teacher")], [[1, 0], [0, 1]]);
});

test("Welten nach Bereich: Garten, vier Anwenden-Welten, Vertiefen-Themen – ohne die Codierwerkstatt", async () => {
  const { load } = world();
  const { catalog, standing } = await load();
  const cards = worldCards(catalog, standing);
  const ids = (area: "erarbeiten" | "anwenden" | "vertiefen") => cardsOfArea(cards, area).map((card) => card.id);
  assert.deepEqual(ids("erarbeiten"), ["garten"]);
  assert.deepEqual(ids("anwenden").sort(), ["musik", "pixel", "rakete", "turtle"]);
  for (const id of ["lager", "archiv", "automat", "fraktale", "funk", "dunkel"]) assert.ok(ids("vertiefen").includes(id), id);
  assert.ok(!cards.some((card) => card.id === "kodier" || card.id === "werkstatt"));
  const garten = cards.find((card) => card.id === "garten")!;
  assert.ok(garten.playable && garten.chapters.length >= 11);
  assert.ok(garten.pflicht > 50 && garten.pflichtDone === 0);
  // seit P4 lässt sich jede Welt spielen (Garten, Anwenden-Welten, Vertiefen-Themen, „Im Dunkeln“)
  assert.deepEqual(cards.filter((card) => !card.playable).map((card) => card.id), []);
  for (const card of cards) assert.ok(card.title && card.tagline && card.image.endsWith(".webp"), card.id);
});

test("Freigaben: nur Welten mit freigegebenen Leveln erscheinen, nur die freigegebenen Kapitel", async () => {
  const { load, release } = world(false);
  const none = await load();
  assert.deepEqual(worldCards(none.catalog, none.standing), []);
  release("chapter", "kapitel-2");
  const some = await load();
  const cards = worldCards(some.catalog, some.standing);
  assert.deepEqual(cards.map((card) => card.id), ["garten"]);
  assert.deepEqual(cards[0].chapters.map((row) => row.chapter.id), ["kapitel-2"]);
  assert.equal(nextOpenLevel(some.catalog, some.standing)?.chapterId, "kapitel-2");
});

test("Level-Zustände: erstes Level offen, danach Pflichtfolge; Kür-Level erst nach den Pflicht-Leveln des Kapitels", async () => {
  const { load, solve } = world();
  let { catalog, standing } = await load();
  const chapter = garden.filter((task) => task.chapterId === "kapitel-1");
  const done = () => completedIds(catalog.tasks, standing.progress);
  const state = (id: string) => levelState(catalog.tasks.find((task) => task.id === id)!, done(), standing.access);
  assert.equal(state(chapter[0].id).kind, "open");
  const second = state(chapter[1].id);
  assert.equal(second.kind, "locked");
  assert.equal((second as { reason: string }).reason, "sequence");
  assert.match((second as { text: string }).text, /Pflicht/);
  await solve(chapter[0].id);
  ({ catalog, standing } = await load());
  assert.equal(state(chapter[0].id).kind, "done");
  assert.equal(state(chapter[1].id).kind, "open");
  // Kür/Knobel: nicht Pflicht
  const kuer = chapter.find((task) => task.role !== "core" || task.knobel)!;
  assert.ok(!isPflicht(catalog.tasks.find((task) => task.id === kuer.id)!));
  assert.equal(state(kuer.id).kind, "locked");
  // andere Welten sind spielbar, nie „kommt bald“
  const rocket = catalog.tasks.find((task) => task.universe === "rakete")!;
  assert.notEqual(levelState(rocket, done(), standing.access).kind, "soon");
});

test("Weiter: das nächste offene Pflicht-Level derselben Welt, nie eine andere Welt; Startseite „Weiter im Kurs“", async () => {
  const { load, solve, req, json } = world();
  let { catalog, standing } = await load();
  const chapter = catalog.tasks.filter((task) => task.chapterId === "kapitel-1");
  assert.equal(nextOpenLevel(catalog, standing)?.id, chapter[0].id);
  assert.equal(nextLevelAfter(catalog, chapter[0], standing), undefined, "ohne Erfolg ist das nächste Level noch zu");
  await solve(chapter[0].id);
  ({ catalog, standing } = await load());
  assert.equal(nextLevelAfter(catalog, chapter[0], standing)?.id, chapter[1].id);
  assert.equal(nextOpenLevel(catalog, standing)?.id, chapter[1].id);
  const next = await json<{ next: { taskId: string; title: string; chapterTitle: string; number: number } | null }>(await req("kid", "GET", "/api/course/next"));
  assert.equal(next.next?.taskId, chapter[1].id);
  assert.equal(next.next?.number, 1);
  for (const task of catalog.tasks.filter((item) => item.universe)) {
    const after = nextLevelAfter(catalog, task, standing);
    assert.ok(!after || cardIdOfTask(catalog, after) === cardIdOfTask(catalog, task), "„Weiter“ bleibt in derselben Welt");
  }
});

test("„Weiter im Kurs“: ohne offenen Kurs kommt nichts", async () => {
  const { req, json } = world(false);
  assert.equal((await json<{ next: unknown }>(await req("kid", "GET", "/api/course/next"))).next, null);
});

test("Beschriftungen: Kapitel, Position, Welt eines Levels, Sperrgrund Anwenden", async () => {
  const { load } = world();
  const { catalog } = await load();
  const first = catalog.tasks.find((task) => task.chapterId === "kapitel-1")!;
  const position = positionOf(catalog, first);
  assert.equal(position.number, 1);
  assert.ok(position.total >= 8);
  assert.match(chapterLabel(position.chapter), /^Kapitel 1 · /);
  assert.equal(cardIdOfTask(catalog, first), "garten");
  const funk = catalog.chapters.find((chapter) => chapter.id === "welt-rakete-funk")!;
  assert.equal(cardIdOfChapter(funk), "funk");
  assert.equal(cardIdOfChapter(catalog.chapters.find((chapter) => chapter.id === "welt-garten-dunkel")!), "dunkel");
  const rocket = catalog.tasks.find((task) => task.universe === "rakete" && task.anwendenNach !== undefined)!;
  assert.match(lockedText(rocket, "sequence"), /Kapitel \d+ im Garten/);
  assert.equal(lockedText(first, "not_released"), "Noch nicht freigegeben");
  assert.ok(catalog.tasks.every((task) => isPlayable(task)), "alle Level des Katalogs sind spielbar (Kodier- und Werkstatt-Level sind kein Kurs)");
});

test("Prüfhinweis nennt, worin geprüft wird", () => {
  assert.equal(pruefText("garten", 5), "Geprüft in 5 Welten");
  assert.equal(pruefText("archiv", 3), "Geprüft mit 3 Datenständen");
  assert.equal(pruefText("automat", 11), "Geprüft mit 11 Bändern");
});
