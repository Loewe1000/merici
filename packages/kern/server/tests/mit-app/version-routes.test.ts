// Verwaltung › Version (kern/server/version-routes.ts): nur Admins, eigene Version aus build-info.json, Vergleich mit den
// Releases (GitHub nachgestellt), Stand des Aktualisierers, UPDATE_HINWEIS=false.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/version-routes.test.ts   (in einer App; läuft in allen dreien)

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { config as appConfig } from "@app/server/config.ts";
import type { UserRow } from "@app/server/db.ts";
import { HttpError } from "../../errors.ts";
import { versionRoutes } from "../../version-routes.ts";
import type { VersionsStand } from "../../../src/shared/version.ts";

const dir = mkdtempSync(join(tmpdir(), "version-routes-"));
after(() => rmSync(dir, { recursive: true, force: true }));
writeFileSync(join(dir, "build-info.json"), JSON.stringify({ rev: "bbbbbbb", commitAt: "2026-12-05T10:00:00+01:00", deployedAt: "2026-12-05T11:00:00Z", quelle: "image" }));

const body = (rev: string, at: string, a: string) => `Änderungen:\n- ${a}\n\n<!-- merici-version {"rev":"${rev}","commitAt":"${at}"} -->`;
const RELEASES = [
  { tag_name: "stabil-2026-12-12", html_url: "https://github.com/Loewe1000/merici/releases/tag/stabil-2026-12-12", published_at: "2026-12-12T12:00:00Z", body: body("ccccccc", "2026-12-12T10:00:00+01:00", "Brüche: neue Tipps") },
  { tag_name: "stabil-2026-12-05", published_at: "2026-12-05T12:00:00Z", body: body("bbbbbbb", "2026-12-05T10:00:00+01:00", "Start") },
];

const user = (account: string, role: UserRow["role"] = "teacher") =>
  ({ id: account, sub: null, iserv_uuid: null, account, email_hash: null, name: account, role, origin: "local", has_logged_in: 1, created_at: "", last_login_at: null }) as UserRow;

function world(databasePath = join(dir, "mericimathe.sqlite")) {
  let anfragen = 0;
  const fetch = (async () => { anfragen++; return new Response(JSON.stringify(RELEASES)); }) as unknown as typeof globalThis.fetch;
  const config = { ...appConfig, demoMode: false, adminAccounts: ["chefin"], databasePath };
  const app = new Hono<AppEnv>();
  app.onError((error, c) => error instanceof HttpError ? c.json({ error: error.message }, error.status) : c.json({ error: String(error) }, 500));
  app.use("*", async (c, next) => { const who = c.req.header("x-wer"); c.set("user", who ? user(who, who === "kind" ? "student" : "teacher") : null); await next(); });
  app.route("/api/admin/version", versionRoutes({ config, appDir: dir, quelle: { repo: "beispiel/merici", fetch } }));
  const get = async (wer: string | null, url = "/api/admin/version") => app.request(url, { headers: wer ? { "x-wer": wer } : {} });
  return { get, anfragen: () => anfragen };
}

test("nur Admins", async () => {
  const w = world();
  assert.equal((await w.get(null)).status, 401);
  assert.equal((await w.get("kind")).status, 403);
  assert.equal((await w.get("lehrer")).status, 403);
  assert.equal((await w.get("chefin")).status, 200);
});

test("neuere Version: Anzahl, Änderungen, eigene Version aus dem Image, ohne Aktualisierer", async () => {
  const w = world();
  const d = await (await w.get("chefin")).json() as VersionsStand;
  assert.equal(d.stand, "neuer");
  assert.equal(d.neuer, 1);
  assert.deepEqual(d.aenderungen, ["Brüche: neue Tipps"]);
  assert.deepEqual(d.eigen, { rev: "bbbbbbb", commitAt: "2026-12-05T10:00:00+01:00", deployedAt: "2026-12-05T11:00:00Z", quelle: "image" });
  assert.equal(d.neueste?.rev, "ccccccc");
  assert.equal(d.aktualisierer, null);
  assert.equal(d.fehler, null);
  // zwischengespeichert; ?pruefen=1 direkt danach fragt nicht nochmal
  await w.get("chefin"); await w.get("chefin", "/api/admin/version?pruefen=1");
  assert.equal(w.anfragen(), 1);
});

test("Aktualisierer-Stand neben der Datenbank", async () => {
  const daten = join(dir, "daten");
  mkdirSync(join(daten, "aktualisierer"), { recursive: true });
  writeFileSync(join(daten, "aktualisierer", "status.json"), '{"zeit":"2026-12-06T03:00:20+01:00","ergebnis":"aktualisiert","meldung":"Merici wurde aktualisiert.","vorher":"aaaaaaa","nachher":"bbbbbbb","naechster":"Sonntag 03:00"}');
  const d = await (await world(join(daten, "mericimathe.sqlite")).get("chefin")).json() as VersionsStand;
  assert.equal(d.aktualisierer?.ergebnis, "aktualisiert");
  assert.equal(d.aktualisierer?.naechster, "Sonntag 03:00");
});

test("UPDATE_HINWEIS=false: keine Anfrage bei GitHub", async () => {
  process.env.UPDATE_HINWEIS = "false";
  try {
    const w = world();
    const d = await (await w.get("chefin")).json() as VersionsStand;
    assert.equal(d.stand, "aus");
    assert.equal(w.anfragen(), 0);
    assert.equal(d.eigen.rev, "bbbbbbb");
  } finally { delete process.env.UPDATE_HINWEIS; }
});
