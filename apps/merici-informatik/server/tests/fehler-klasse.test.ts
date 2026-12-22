// Tests: Häufige Fehler der Klasse und Liste der Codes (GET /api/classes/:id/lernstand/fehler, …/codes.xlsx): nur Kinder der Klasse,
// Zugriffsschutz, lesbare Aufgabe und Eingabe, eigenes Beispiel des Kindes – npx tsx --test server/tests/fehler-klasse.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { loadBlockCatalog, loadTaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, purgeOldLogs, run, type Db } from "../db.ts";
import { SESSION_COOKIE } from "@schule/kern/server/sessions.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { ClassErrorList } from "../../src/shared/lernstand.ts";
import { inputText } from "../mcp/tasktext.ts";
import { checkStep, collectGaps } from "../../src/content/check.ts";
import { mistakeCode } from "@schule/luecken/src/content/mistakeCode.ts";
import { stepsOf } from "@schule/luecken/src/logic/textfassung.ts";
import type { GapInput } from "@schule/luecken/src/content/types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = await loadBlockCatalog();
const makeTask = await loadTaskFactory();
const BLOCK = "jg9-hw-bauteil-aufgabe";

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "geheim", catalog, makeTask });
  const klasse = (n: number, name: string) => ({ [n]: { id: n, uuid: `grp-${name}`, act: `klasse.${name}`, name: `Klasse ${name}` } });
  const mk = (sub: string, name: string, account: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const a = klasse(1, "9a"), b = klasse(2, "9b");
  const ids = {
    teacher: mk("t", "Herr Lehrer", "herr.lehrer", true, a), other: mk("o", "Frau Fremd", "frau.fremd", true, b),
    s1: mk("s1", "Lina Kranich", "lina.kranich", false, a), s2: mk("s2", "Mats Beispielmann", "mats.beispielmann", false, a), s3: mk("s3", "Nora Nebenan", "nora.nebenan", false, b),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, p: string) => app.request(p, { method: "GET", headers: who ? { Cookie: cookie[who] } : {} });
  const classOf = (userId: string) => get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", userId)!.class_id;
  const classA = classOf(ids.s1), classB = classOf(ids.s3);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.teacher, classA);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, classB);
  return { db, ids, req, classA, classB };
}

/** Eine Runde mit einer falsch beantworteten Auswahl, so gespeichert, wie es die App tut */
function falscheRunde(db: Db, userId: string) {
  const task = makeTask(BLOCK, 1, 3)!;
  const step = stepsOf(task)![0];
  const gap = collectGaps(step)[0] as { answer: number[] };
  const falsch: GapInput = { kind: "choice", indices: [gap.answer[0] === 0 ? 1 : 0] };
  const verdict = checkStep(step, [falsch])[0];
  assert.equal(verdict.status, "error");
  const code = mistakeCode(verdict as Parameters<typeof mistakeCode>[0])!;
  assert.ok(code);
  const now = new Date().toISOString();
  const log = [{ task, outcome: "failed", log: { steps: [{ hintOpened: false, solutionShown: true, checks: [{ inputs: [falsch], status: ["error"], at: now, codes: [code], targeted: [true] }] }] } }];
  const mistakes = [{ code, tag: (verdict as { tag?: string }).tag ?? code, n: 1, fixed: 0 }];
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json, mistakes_json) VALUES (?, 'block', ?, 1, 0, 1, 0, ?, ?, ?, ?)",
    userId, BLOCK, now, JSON.stringify([{ level: 1, outcome: "failed" }]), JSON.stringify(log), JSON.stringify(mistakes));
  return { code, step, text: inputText(collectGaps(step)[0], falsch) };
}

test("Häufige Fehler: nur Kinder der Klasse, Fehlerart mit Namen, Aufgabe und Eingabe lesbar", async () => {
  const w = world();
  const { code, step, text } = falscheRunde(w.db, w.ids.s1);
  falscheRunde(w.db, w.ids.s2);
  falscheRunde(w.db, w.ids.s3);
  const res = await w.req("teacher", `/api/classes/${w.classA}/lernstand/fehler`);
  assert.equal(res.status, 200);
  const list = (await res.json()) as ClassErrorList;
  assert.equal(list.groups.length, 1);
  const [group] = list.groups;
  assert.equal(group.code, code);
  assert.notEqual(group.tag, code, "Name statt Kennung");
  assert.deepEqual(group.kids.map((kid) => kid.name), ["Lina Kranich", "Mats Beispielmann"]);
  assert.ok(text && group.example?.wrong === text, "die gewählte Antwort in Worten");
  assert.ok(group.example!.task.startsWith(step.instruction.replace(/\*\*/g, "").slice(0, 20)));
  const none = (await (await w.req("teacher", `/api/classes/${w.classA}/lernstand/fehler?uebung=gibt-es-nicht`)).json()) as ClassErrorList;
  assert.equal(none.groups.length, 0);
});

test("Häufige Fehler und Codes: fremde Lehrkraft, Kind und ohne Anmeldung kommen nicht heran", async () => {
  const w = world();
  for (const path of ["lernstand/fehler", "codes.xlsx"]) {
    assert.equal((await w.req("teacher", `/api/classes/${w.classA}/${path}`)).status, 200, path);
    for (const who of ["other", "s1", null] as const) assert.ok([401, 403, 404].includes((await w.req(who, `/api/classes/${w.classA}/${path}`)).status), `${path} ${who}`);
  }
});

test("Stärken und Fehler: das Kind sieht sein eigenes Beispiel", async () => {
  const w = world();
  const { code } = falscheRunde(w.db, w.ids.s1);
  falscheRunde(w.db, w.ids.s1);
  const data = (await (await w.req("s1", "/api/me/rounds")).json()) as { mistakes: { blockId: string; code: string }[] };
  assert.equal(data.mistakes[0]?.code, code);
  const { example } = (await (await w.req("s1", `/api/me/mistakes/${data.mistakes[0].blockId}/${encodeURIComponent(code)}`)).json()) as { example: { step: number; check: number; gap: number } | null };
  assert.deepEqual(example && [example.step, example.check, example.gap], [0, 0, 0]);
});

test("Ohne Protokoll keine Fehlerzeilen (Aufbewahrungsfrist)", async () => {
  const w = world();
  falscheRunde(w.db, w.ids.s1);
  await w.req("teacher", `/api/classes/${w.classA}/lernstand/fehler`);
  const zahl = () => get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM input_errors")!.n;
  assert.equal(zahl(), 1);
  run(w.db, "UPDATE results SET created_at = '2020-01-01T00:00:00.000Z'");
  purgeOldLogs(w.db, 30);
  assert.equal(zahl(), 0);
});

test("Getippte Wörter und Programme erscheinen nicht als Eingabe", () => {
  const eingabe = (aufgabe: unknown, e: unknown) => inputText({ gap: "kodier", aufgabe } as never, { kind: "kodier", e } as never);
  assert.equal(eingabe({ format: "T" }, { text: "Lina" }), null);
  assert.equal(eingabe({ format: "P" }, { programm: "x = 1" }), null);
});
