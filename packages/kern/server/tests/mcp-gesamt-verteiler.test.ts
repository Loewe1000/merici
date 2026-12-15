// Ein MCP-Server für alle Fächer (Paket 17.6) im echten Verteiler mit zwei Fach-Workern (Informatik, Musik) über einer Gesamtdatei: <Wurzel>/mcp nur mit
// KONTO_VERWALTUNG, interne Köpfe und Pfade von außen 404, Werkzeuge zweier verschiedener Fächer zusammengefasst, Aufruf im richtigen Fach, Ausstellen und
// Entzug der Rolle über die Verwaltung (interne Wege über das Netz, auch die Rollen-Routen aus Paket 17.2), Ausfall eines Fachs.
//   npx tsx --test packages/kern/server/tests/mcp-gesamt-verteiler.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { FachDatabase } from "../fach-db/fach-database.ts";
import { legeMcpSchluesselAn } from "../konto/mcp-schluessel.ts";
import { kontoNachLogin, personDerFachPerson } from "../konto/personen.ts";
import { legeKontoSitzungAn } from "../konto/sitzung.ts";
import type { McpGesamtErstellt, McpGesamtListe } from "../../src/shared/mcp-gesamt-types.ts";
import { fachPort, fachPortsUmgebung } from "./fach-ports.ts";

const ALLE_DIR = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.."), "apps/merici-alle");
const UUID = "cccccccc-1111-2222-3333-444444444444";
const UUID2 = "dddddddd-1111-2222-3333-444444444444";
const KONTO_ENV = { KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER: "informatik,musik" };

async function mitVerteiler(port: number, extra: Record<string, string>, f: (w: { dir: string; log: () => string }) => Promise<void>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-mcp-vt-"));
  const kind = spawn(process.execPath, [path.join(ALLE_DIR, "verteiler.mjs")], {
    cwd: ALLE_DIR,
    env: {
      ...process.env, DATA_DIR: dir, PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, TRUST_PROXY_HOPS: "0", MERICI_TEST_PRAEFIX: "", NODE_ENV: "production",
      SESSION_SECRET: "mcp-verteiler-geheimnis-0123456789abcdef", KONTO_CODE_GEHEIMNIS: "mcp-verteiler-codes-0123456789abcdefgh", MCP_ENABLED: "true", KONTO_ADMIN_UUIDS: `${UUID},${UUID2}`,
      ...KONTO_ENV, ...fachPortsUmgebung(port), ...extra,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  kind.stdout.on("data", (d) => (log += d));
  kind.stderr.on("data", (d) => (log += d));
  const ende = new Promise<number | null>((r) => kind.once("exit", r));
  try {
    let gesund: Record<string, unknown> = {};
    for (let i = 0; i < 240 && !(gesund.informatik && gesund.musik); i++) {
      await new Promise((r) => setTimeout(r, 250));
      try { gesund = await (await fetch(`http://127.0.0.1:${port}/healthz`)).json() as Record<string, unknown>; } catch { /* noch nicht offen */ }
    }
    assert.ok(gesund.informatik && gesund.musik, log);
    await f({ dir, log: () => log });
  } finally {
    kind.kill("SIGTERM");
    await ende;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Anfrage mit genau diesen Köpfen (fetch ließe manche nicht zu) */
function roh(port: number, methode: string, pfad: string, kopf: Record<string, string> = {}, body?: unknown): Promise<{ status: number; text: string; json: Record<string, unknown>; kopf: http.IncomingHttpHeaders }> {
  return new Promise((ok, nein) => {
    const text = body === undefined ? undefined : JSON.stringify(body);
    const r = http.request({ host: "127.0.0.1", port, method: methode, path: pfad, headers: { host: `localhost:${port}`, "content-type": "application/json", ...kopf, ...(text ? { "content-length": String(Buffer.byteLength(text)) } : {}) } }, (a) => {
      let t = "";
      a.setEncoding("utf8");
      a.on("data", (d) => (t += d));
      a.on("end", () => { let json = {}; try { json = JSON.parse(t); } catch { /* kein JSON */ } ok({ status: a.statusCode!, text: t, json, kopf: a.headers }); });
    });
    r.on("error", nein);
    r.end(text);
  });
}

test("<Wurzel>/mcp mit KONTO_VERWALTUNG: Ausstellen, auflisten, aufrufen, Rolle entziehen; interne Köpfe und Pfade von außen 404", { timeout: 240_000 }, async () => {
  const port = 18845;
  await mitVerteiler(port, { KONTO_VERWALTUNG: "an" }, async ({ dir, log }) => {
    const oeffne = (fach: string) => { const d = new FachDatabase(path.join(dir, "merici.sqlite"), fach); d.exec("PRAGMA busy_timeout = 20000"); return d; };
    const dbs = { informatik: oeffne("informatik"), musik: oeffne("musik") };
    const jetzt = new Date().toISOString();
    const person = (n: string, uuid: string) => {
      for (const [fach, db] of Object.entries(dbs)) {
        db.prepare("INSERT INTO users (id, sub, name, role, origin, created_at) VALUES (?, ?, ?, 'teacher', 'iserv', ?)").run(`${n}-${fach}`, `sub-${n}`, `Lehrkraft ${n}`, jetzt);
        kontoNachLogin(db, { userId: `${n}-${fach}`, rolle: "teacher", sub: `sub-${n}`, uuid }, { env: KONTO_ENV });
      }
      return personDerFachPerson(dbs.musik.roh(), "musik", `${n}-musik`)!;
    };
    const admin = person("admin", UUID);
    const lk = person("lk", "eeeeeeee-1111-2222-3333-444444444444");
    const sitzung = async (id: string, uuid: string | null) => {
      const h = new Hono();
      h.get("/", (c) => c.json({ ok: legeKontoSitzungAn(dbs.musik, c, id, { secure: false, uuid, env: KONTO_ENV }) }));
      return (await h.request("/")).headers.get("set-cookie")!.split(";")[0]!;
    };
    const herkunft = { origin: `http://localhost:${port}`, referer: `http://localhost:${port}/verwaltung/` };
    const alsAdmin = { ...herkunft, cookie: await sitzung(admin, UUID) };
    const alsLk = { ...herkunft, cookie: await sitzung(lk, null) };

    // Rolle „MCP“ über die Verwaltung vergeben: die interne Rollen-Route des anderen Fachs über das Netz
    for (const fach of ["informatik", "musik"]) {
      const r = await roh(port, "PUT", "/api/verwaltung/rollen", alsAdmin, { fach, person: lk, rolle: "mcp", vergeben: true });
      assert.equal(r.status, 200, `${fach}: ${r.text}\n${log()}`);
    }
    const liste = (await roh(port, "GET", "/api/verwaltung/mcp/schluessel", alsLk)).json as unknown as McpGesamtListe;
    assert.deepEqual(liste.faecher, [{ fach: "informatik", rolle: true }, { fach: "musik", rolle: true }]);
    const neu = await roh(port, "POST", "/api/verwaltung/mcp/schluessel", alsLk, { name: "Laptop", faecher: ["informatik", "musik"], bereiche: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] });
    assert.equal(neu.status, 201, neu.text);
    const e = neu.json as unknown as McpGesamtErstellt;
    assert.ok(e.befehl.includes(` http://localhost:${port}/mcp --header `), e.befehl);

    const kopf = { authorization: `Bearer ${e.token}`, accept: "application/json, text/event-stream" };
    const rpc = (methode: string, params: unknown = {}, mehr: Record<string, string> = {}) => roh(port, "POST", "/mcp", { ...kopf, ...mehr }, { jsonrpc: "2.0", id: 1, method: methode, params });
    type Werkzeug = { name: string; inputSchema: { properties: { fach?: { enum: string[] } }; required?: string[] } };
    const werkzeuge = async () => ((await rpc("tools/list")).json.result as { tools: Werkzeug[] }).tools.filter((t) => t.name !== "faecher_auflisten");
    const alle = await werkzeuge();
    assert.deepEqual(alle.find((t) => t.name === "klassen_auflisten")!.inputSchema.properties.fach!.enum, ["informatik", "musik"]);
    assert.equal(new Set(alle.map((t) => t.name)).size, alle.length, "eindeutige Namen");
    for (const t of alle) assert.ok(/^[a-z_]{1,64}$/.test(t.name) && t.inputSchema.required!.includes("fach"), t.name);
    const aufruf = await rpc("tools/call", { name: "klassen_auflisten", arguments: { fach: "informatik" } });
    assert.equal((aufruf.json.result as { isError?: boolean }).isError, undefined, aufruf.text);
    const protokoll = (db: FachDatabase) => db.prepare("SELECT user_id, token_id FROM mcp_audit").all().map((z) => ({ ...z }));
    assert.deepEqual(protokoll(dbs.informatik), [{ user_id: "lk-informatik", token_id: `konto:${e.info.id}` }]);
    assert.deepEqual(protokoll(dbs.musik), []);

    // nur POST, auch mit Referer aus einem Fach
    for (const m of ["GET", "DELETE"]) {
      const r = await roh(port, m, "/mcp", { ...kopf, referer: `http://localhost:${port}/musik/` });
      assert.equal(r.status, 405);
      assert.equal(r.kopf.allow, "POST");
    }
    assert.equal((await roh(port, "POST", "/mcp", { accept: kopf.accept }, {})).status, 401);
    // interne Köpfe und der interne Pfad von außen
    for (const k of ["x-konto-intern", "X-Konto-Beleg"]) assert.equal((await rpc("tools/list", {}, { [k]: "geraten" })).status, 404, k);
    for (const p of ["/mcp-gesamt", "/informatik/mcp-gesamt", "/musik/mcp-gesamt", "/musik//mcp-gesamt/", "/verwaltung/mcp-gesamt", "/musik/%6dcp-gesamt"]) {
      assert.equal((await roh(port, "POST", p, { ...kopf, ...herkunft }, {})).status, 404, p);
    }
    const gefaelscht = await roh(port, "POST", "/informatik/mcp", { accept: kopf.accept, "x-konto-intern": "geraten", "x-konto-beleg": "geraten.00" }, { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
    assert.equal(gefaelscht.status, 404);
    assert.equal((await roh(port, "POST", "/informatik/mcp", kopf, {})).status, 401, "der Zugang des Fachs nimmt nur seine eigenen Schlüssel");
    // selbst mit direktem Zugang zum internen Port: ohne Geheimnis nichts
    assert.equal((await roh(fachPort(port, 2), "POST", "/mcp", { accept: kopf.accept, "x-konto-intern": "geraten", "x-konto-beleg": "geraten.00" }, {})).status, 404);

    // Entzug über die Verwaltung wirkt sofort
    assert.equal((await roh(port, "PUT", "/api/verwaltung/rollen", alsAdmin, { fach: "musik", person: lk, rolle: "mcp", vergeben: false })).status, 200);
    assert.ok((await werkzeuge()).every((t) => t.inputSchema.properties.fach!.enum.join() === "informatik"));
    assert.equal((await roh(port, "DELETE", "/api/verwaltung/mcp/schluessel", alsLk)).status, 200);
    assert.equal((await rpc("tools/list")).status, 401);
    for (const db of Object.values(dbs)) db.close();
  });
});

test("Ein Fach fällt aus (antwortet mit Fehler oder gar nicht): Rollen, Menü und tools/list nennen es als nicht erreichbar, der Rest ist nach höchstens drei Sekunden bedienbar", { timeout: 480_000 }, async () => {
  // Musik ist ausgefallen, Informatik ist Wurzel-Fach. Ein einzelner Worker lässt sich nicht stoppen (der Verteiler startet ihn neu), deshalb der Testhaken
  for (const [port, ausfall] of [[18847, "musik"], [18848, "musik:haengt"]] as const) {
    await mitVerteiler(port, { KONTO_VERWALTUNG: "an", KONTO_UEBERSICHT: "an", TESTSYSTEM_HINWEIS: "Testsystem", KONTO_TEST_AUSFALL: ausfall }, async ({ dir, log }) => {
      const oeffne = (fach: string) => { const d = new FachDatabase(path.join(dir, "merici.sqlite"), fach); d.exec("PRAGMA busy_timeout = 20000"); return d; };
      const dbs = { informatik: oeffne("informatik"), musik: oeffne("musik") };
      const jetzt = new Date().toISOString();
      for (const [fach, db] of Object.entries(dbs)) {
        db.prepare("INSERT INTO users (id, sub, name, role, origin, created_at) VALUES (?, 'sub-a', 'Lehrkraft A', 'teacher', 'iserv', ?)").run(`a-${fach}`, jetzt);
        db.prepare("INSERT INTO user_roles (user_id, role, granted_at) VALUES (?, 'mcp', ?)").run(`a-${fach}`, jetzt);
        kontoNachLogin(db, { userId: `a-${fach}`, rolle: "teacher", sub: "sub-a", uuid: UUID }, { env: KONTO_ENV });
      }
      const admin = personDerFachPerson(dbs.informatik.roh(), "informatik", "a-informatik")!;
      const h = new Hono();
      h.get("/", (c) => c.json({ ok: legeKontoSitzungAn(dbs.informatik, c, admin, { secure: false, uuid: UUID, env: KONTO_ENV }) }));
      const cookie = (await h.request("/")).headers.get("set-cookie")!.split(";")[0]!;
      const { token } = legeMcpSchluesselAn(dbs.informatik.roh(), admin, { name: "x", faecher: ["informatik", "musik"], bereiche: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] });
      for (const db of Object.values(dbs)) db.close();
      const kopf = { origin: `http://localhost:${port}`, referer: `http://localhost:${port}/verwaltung/`, cookie };
      const rechtzeitig = async <T,>(was: string, f: () => Promise<T>): Promise<T> => {
        const t0 = Date.now();
        const r = await f();
        // 3 Sekunden Teilfrist und etwas Luft für den Rest der Anfrage auf einem belasteten Rechner
        assert.ok(Date.now() - t0 < 4_500, `${ausfall}, ${was}: ${Date.now() - t0} ms`);
        return r;
      };

      const rollen = await rechtzeitig("Rollen", () => roh(port, "GET", "/api/verwaltung/rollen", kopf));
      assert.equal(rollen.status, 200, `${rollen.text}\n${log()}`);
      const matrix = rollen.json as unknown as { faecher: { fach: string; status: string }[]; personen: { zellen: Record<string, unknown> }[] };
      assert.deepEqual(matrix.faecher.map((f) => [f.fach, f.status]), [["informatik", "ok"], ["musik", "nicht-erreichbar"]]);
      assert.deepEqual(matrix.personen.map((p) => Object.keys(p.zellen)), [["informatik"]], "die Zeilen des anderen Fachs bleiben");

      const ich = (await rechtzeitig("ich", () => roh(port, "GET", "/api/verwaltung/ich", kopf))).json as unknown as { plattformAdmin: boolean; faecher: { fach: string; status: string }[] };
      assert.equal(ich.plattformAdmin, true, "Informatik bestätigt die Lehrkraft");
      assert.deepEqual(ich.faecher.map((f) => [f.fach, f.status]), [["informatik", "ok"], ["musik", "nicht-erreichbar"]]);

      const schule = await rechtzeitig("Schulübersicht", () => roh(port, "GET", "/api/verwaltung/uebersicht/schule", kopf));
      assert.equal(schule.status, 200, schule.text);
      assert.equal((schule.json as { faecher: { fach: string; status: string }[] }).faecher.find((f) => f.fach === "musik")!.status, "nicht-erreichbar", schule.text);

      const rpc = (methode: string, params: unknown = {}) => roh(port, "POST", "/mcp", { authorization: `Bearer ${token}`, accept: "application/json, text/event-stream" }, { jsonrpc: "2.0", id: 1, method: methode, params });
      const liste = await rechtzeitig("tools/list", () => rpc("tools/list"));
      const tools = (liste.json.result as { tools: { name: string; description: string; inputSchema: { properties: { fach?: { enum: string[] } } } }[] }).tools;
      assert.match(tools.find((t) => t.name === "faecher_auflisten")!.description, /^Gerade nicht erreichbar: Musik\./);
      const uebrige = tools.filter((t) => t.name !== "faecher_auflisten");
      assert.ok(uebrige.length > 10, "die Werkzeuge von Informatik bleiben");
      assert.ok(uebrige.every((t) => t.inputSchema.properties.fach!.enum.join() === "informatik"));
      const aufruf = await rechtzeitig("tools/call", () => rpc("tools/call", { name: "klassen_auflisten", arguments: { fach: "informatik" } }));
      assert.equal((aufruf.json.result as { isError?: boolean }).isError, undefined, aufruf.text);
    });
  }
});

test("ohne KONTO_VERWALTUNG: /mcp an der Wurzel gibt es nicht, der Zugang je Fach bleibt", { timeout: 240_000 }, async () => {
  const port = 18846;
  await mitVerteiler(port, {}, async ({ dir }) => {
    const db = new FachDatabase(path.join(dir, "merici.sqlite"), "musik");
    db.prepare("INSERT INTO users (id, sub, name, role, origin, created_at) VALUES ('x', 'sub-x', 'X', 'teacher', 'iserv', ?)").run(new Date().toISOString());
    kontoNachLogin(db, { userId: "x", rolle: "teacher", sub: "sub-x", uuid: UUID }, { env: KONTO_ENV });
    const { token } = legeMcpSchluesselAn(db.roh(), personDerFachPerson(db.roh(), "musik", "x")!, { name: "x", faecher: ["musik"], bereiche: ["lesen"] });
    db.close();
    const kopf = { authorization: `Bearer ${token}`, accept: "application/json, text/event-stream" };
    for (const m of ["GET", "POST", "DELETE"]) assert.equal((await roh(port, m, "/mcp", kopf, m === "POST" ? {} : undefined)).status, 404, m);
    assert.equal((await roh(port, "POST", "/musik/mcp", kopf, {})).status, 401);
    const id = crypto.randomUUID();
    assert.equal((await roh(port, "DELETE", `/api/verwaltung/mcp/schluessel/${id}`, { origin: `http://localhost:${port}`, referer: `http://localhost:${port}/musik/` })).status, 404);
  });
});
