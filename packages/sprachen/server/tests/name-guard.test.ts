// Tests: Namenssperre für Aufgaben (src/content/names.ts, server/name-guard.ts) – npx tsx --test server/tests/name-guard.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { nameGuardForClasses, nameGuardForStudent, personNamesOfClasses } from "@schule/kern/server/name-guard.ts";
import { FICTIONAL_NAMES } from "@schule/kern/src/content/names.ts";
import type { Level } from "../../src/content/types.ts";
import type { User } from "../../src/shared/api-types.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const book = { chapters: [{ number: "1", sections: [{ number: "1.1", blocks: [{ id: "daten-a", coverage: "taught", levels: { 1: "x" } }] }] }] };
const catalog = buildCatalog(book, (id) => (id === "daten-a" ? { levels: [1] as Level[] } : undefined));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g = {
    "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" },
    "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" },
  };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Tina Weber", true, g),
    other: mk("o", "Andere Lehrkraft", true, {}),
    s5: mk("s5", "Timm Lang", false, { "1": g["1"] }),
    s6: mk("s6", "Kaya, Frieda", false, { "2": g["2"] }),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string) => app.request(p, { method, headers: { Cookie: cookie[who] } });
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  return { db, req, ids, k5a, k6b };
}

test("Namenssperre: Menge aus Mitgliedern und Lehrkräften der Klassen, ähnliche Schreibweisen, nur fiktive Namen", () => {
  const { db, ids, k5a, k6b } = world();
  assert.deepEqual(personNamesOfClasses(db, [k5a]).sort(), ["Timm Lang", "Tina Weber"]);
  const g5 = nameGuardForClasses(db, [k5a]);
  assert.ok(g5.includes("Tim"), "Timm → Tim");
  assert.ok(g5.includes("Weber"), "Nachname der Lehrkraft");
  assert.ok(g5.includes("Lina") && g5.includes("Nina") === false, "Tina ~ Lina (Abstand 1, ≥ 4 Buchstaben)");
  assert.ok(!g5.includes("Kaya") && !g5.includes("Frieda"), "andere Klasse zählt nicht");
  const g6 = nameGuardForStudent(db, ids.s6);
  assert.ok(g6.includes("Frieda") && g6.includes("Frida") && g6.includes("Kaya"), "„Nachname, Vorname“ und Frieda/Frida");
  assert.ok(g6.includes("Weber"), "Lehrkraft beider Klassen");
  assert.ok(!g6.includes("Tim"));
  for (const name of [...g5, ...g6]) assert.ok(FICTIONAL_NAMES.has(name), `${name} ist ein fiktiver Name`);
  // Owner und geteilte Lehrkräfte zählen mit
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, k6b);
  run(db, "UPDATE users SET name = 'Levi Sommer' WHERE id = ?", ids.other);
  assert.ok(nameGuardForClasses(db, [k6b]).includes("Levi"));
  assert.deepEqual(nameGuardForClasses(db, []), []);
});

test("Namenssperre: /api/me (Kinder) und /api/classes/:id/name-guard (Lehrkräfte) – ohne echte Namen", async () => {
  const { req, k5a, k6b } = world();
  const me = (await (await req("s5", "GET", "/api/me")).json()) as User;
  assert.ok(me.nameGuard?.includes("Tim") && me.nameGuard.includes("Weber"));
  assert.ok(!JSON.stringify(me.nameGuard).match(/Timm|Tina|Lang/), "keine echten Namen");
  const teacherMe = (await (await req("t", "GET", "/api/me")).json()) as User;
  assert.equal(teacherMe.nameGuard, undefined, "Lehrkräfte: je Klasse");

  const res = await req("t", "GET", `/api/classes/${k6b}/name-guard`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { names: string[] };
  assert.ok(body.names.includes("Frieda") && body.names.includes("Kaya"));
  assert.ok(!JSON.stringify(body).includes("Lang"));
  assert.equal((await req("t", "GET", `/api/classes/${k5a}/name-guard`)).status, 200);
  assert.equal((await req("other", "GET", `/api/classes/${k5a}/name-guard`)).status, 404, "fremde Klasse");
  assert.equal((await req("s5", "GET", `/api/classes/${k5a}/name-guard`)).status, 403, "nur Lehrkräfte");
});

test("Namenssperre: alle Namenslisten der Generatoren stehen in names.ts", () => {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../src/content");
  // Wörter in Namenslisten, die keine Personennamen sind (Orte, Regeln, Figuren)
  const notNames = new Set(["Max", "Min", "Robbi", "Wolf", "Lange", "Bauer", "Keller"]);
  const missing = new Set<string>();
  for (const file of fs.readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts"))) {
    const source = fs.readFileSync(path.join(dir, file), "utf8");
    for (const match of source.matchAll(/\[\s*("[^"\n]*"\s*,\s*)+"[^"\n]*"\s*,?\s*\]/g)) {
      const items = [...match[0].matchAll(/"([^"\n]*)"/g)].map((m) => m[1]);
      const known = items.filter((item) => FICTIONAL_NAMES.has(item)).length;
      if (known < 2) continue; // keine Namensliste
      for (const item of items) if (/^[A-ZÄÖÜ][a-zäöüß]+$/.test(item) && !FICTIONAL_NAMES.has(item) && !notNames.has(item)) missing.add(`${item} (${file})`);
    }
  }
  assert.deepEqual([...missing], [], "Namen fehlen in src/content/names.ts");
});
