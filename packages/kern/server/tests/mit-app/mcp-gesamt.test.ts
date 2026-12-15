// Ein MCP-Server für alle Fächer (Plan einheitliche Anmeldung, Paket 17.6) über die echte App: /mcp-gesamt (mcp/gesamt.ts), der zweite Anmeldeweg unter
// /mcp (mcp/access.ts authenticateIntern) und /api/verwaltung/mcp/schluessel. Zwei Fächer auf einer Gesamtdatei: das Wurzel-Fach im Prozess, das andere
// „über das Netz“ (dieselbe App mit dem Namensraum des zweiten Fachs hinter fetch, abschaltbar für den Ausfall). Den Verteiler selbst und echte
// Fächer mit verschiedenen Schemata prüft tests/mcp-gesamt-verteiler.test.ts.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/mcp-gesamt.test.ts   (in einer App; läuft in allen vieren)

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { get, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { MCP_SCOPES } from "@app/src/shared/api-types.ts";
import type { KontoRoh } from "../../konto/db.ts";
import { bereinigeKonto } from "../../konto/bereinigen.ts";
import { entfernePerson } from "../../konto/loeschkette.ts";
import { bildeMcpBeleg, legeMcpSchluesselAn, liesMcpBeleg, pruefeMcpSchluessel } from "../../konto/mcp-schluessel.ts";
import { mcpGesamtAdresse } from "../../konto/mcp-schluessel-routen.ts";
import { entsperren, sperren, trennen, zusammenfuehren } from "../../konto/operationen.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { bildeVerwaltungsBeleg } from "../../konto/verwaltung-recht.ts";
import { grantMcpRole, revokeMcpRole } from "../../mcp/access.ts";
import { fasseWerkzeugeZusammen, loeseWerkzeugname } from "../../mcp/gesamt.ts";
import { MCP_BEREICHE, MCP_GESAMT_MAX, type McpGesamtErstellt, type McpGesamtListe } from "../../../src/shared/mcp-gesamt-types.ts";
import { neueGesamtdatei } from "../konto-hilfe.ts";
import { fachSchluessel } from "../../fach-db/fach-database.ts";
import { profil } from "../../../src/shared/profil.ts";
import type { UserRow } from "@app/server/db.ts";

const GEHEIM = "mcp-gesamt-intern-geheimnis-0123456789abcdef";
const TAG = 24 * 60 * 60 * 1000;
delete process.env.MERICI_FACH;
const WURZEL = fachSchluessel(profil.key)!;
const ZWEITES = WURZEL === "physik" ? "mathe" : "physik";
Object.assign(process.env, {
  KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_VERWALTUNG: "an", FAECHER: `${WURZEL},${ZWEITES}`, KONTO_SITZUNG_FAECHER: `${WURZEL},${ZWEITES}`,
  KONTO_INTERN: GEHEIM, FACH_PORTS: `${WURZEL}:18921,${ZWEITES}:18922`,
});
delete process.env.KONTO_MCP_ABLAUF;

const block = (id: string, title: string) => ({ id, title, coverage: "taught", levels: { 1: "x" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a", "Übung a"), block("b", "Übung b")] }] }] } as never, () => ({ levels: [1] }) as never);
const roh = (db: Db) => (db as unknown as { roh(): KontoRoh }).roh();
const zahl = (db: Db, sql: string, ...p: string[]) => Number((roh(db).prepare(sql).get(...p) as { n: number }).n);

async function mitEnv<T>(name: string, wert: string | undefined, f: () => Promise<T>): Promise<T> {
  const alt = process.env[name];
  if (wert === undefined) delete process.env[name]; else process.env[name] = wert;
  try { return await f(); } finally { if (alt === undefined) delete process.env[name]; else process.env[name] = alt; }
}

interface Lage { aus?: boolean; haengt?: boolean; aendere?: (tools: Tool[]) => Tool[] }

function welt() {
  const datei = neueGesamtdatei("mcp-gesamt");
  const oeffne = (fach: string) => {
    process.env.MERICI_FACH = fach;
    try { return openDatabase(datei); } finally { delete process.env.MERICI_FACH; }
  };
  const db = { wurzel: oeffne(WURZEL), zweites: oeffne(ZWEITES) };
  const app = (d: Db, fach: string) => createApp({ db: d, config: { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: [], publicUrl: `http://localhost:3000/${fach}` }, secret: "geheim", catalog });
  // das Wurzel-Fach zuletzt: Die Quelle der Rollen (rollen-register.ts) gilt je Prozess, im Container hat jedes Fach seinen eigenen
  const zweites = app(db.zweites, ZWEITES);
  const apps = { wurzel: app(db.wurzel, WURZEL), zweites };
  const lage: Lage = {};
  const anfragen: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    assert.equal(u.port, "18922", "nur das zweite Fach liegt hinter dem Netz");
    anfragen.push(u.pathname);
    if (lage.aus) throw new TypeError("fetch failed");
    if (lage.haengt && u.pathname === "/mcp") return new Promise<Response>(() => undefined);
    const r = await apps.zweites.request(u.pathname + u.search, init);
    if (!lage.aendere || u.pathname !== "/mcp") return r;
    const j = await r.json() as { result?: { tools?: Tool[] } };
    if (j.result?.tools) j.result.tools = lage.aendere(j.result.tools);
    return Response.json(j, { status: r.status });
  }) as typeof fetch;

  const person = (n: string, rolle: "teacher" | "student", faecher: ("wurzel" | "zweites")[], mcp: ("wurzel" | "zweites")[] = []) => {
    for (const f of faecher) {
      run(db[f], "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES (?, ?, ?, ?, 'iserv', ?)", `${n}-${f}`, `sub-${n}`, `Name ${n}`, rolle, nowIso());
      kontoNachLogin(db[f], { userId: `${n}-${f}`, rolle, sub: `sub-${n}`, uuid: `uuid-${n}` });
      if (mcp.includes(f)) grantMcpRole(db[f], get<UserRow>(db[f], "SELECT * FROM users WHERE id = ?", `${n}-${f}`)!, null);
    }
    const f0 = faecher[0]!;
    return personDerFachPerson(roh(db[f0]), f0 === "wurzel" ? WURZEL : ZWEITES, `${n}-${f0}`)!;
  };
  const sitzung = async (id: string, angelegt = Date.now()) => {
    const h = new Hono();
    h.get("/", (c) => c.json({ ok: legeKontoSitzungAn(db.wurzel, c, id, { secure: config.cookieSecure, jetzt: angelegt }) }));
    return (await h.request("/")).headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
  };
  const api = (cookie: string, methode: string, pfad = "", body?: unknown) => apps.wurzel.request(`/api/verwaltung/mcp/schluessel${pfad}`, {
    method: methode, headers: { cookie, origin: "http://localhost:3000", "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const schluessel = (p: string, faecher = [WURZEL, ZWEITES], bereiche = [...MCP_BEREICHE]) => legeMcpSchluesselAn(roh(db.wurzel), p, { name: "Test", faecher, bereiche });
  const rpc = (token: string | null, methode = "tools/list", params: unknown = {}, kopf: Record<string, string> = {}) => apps.wurzel.request("/mcp-gesamt", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(token ? { authorization: `Bearer ${token}` } : {}), ...kopf },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: methode, params }),
  });
  const verbinde = async (token: string) => {
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp-gesamt"), {
      requestInit: { headers: { authorization: `Bearer ${token}` } }, fetch: async (url, init) => apps.wurzel.request(String(url), init as RequestInit),
    }));
    const rufe = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { text: string }[] };
      const text = r.content.map((c) => c.text).join("\n");
      return { fehler: r.isError === true, text, daten: r.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
    };
    return { client, rufe, liste: async () => (await client.listTools()).tools };
  };
  return { db, apps, lage, anfragen, person, sitzung, api, schluessel, rpc, verbinde };
}
const fachFeld = (t: Tool) => (t.inputSchema.properties!.fach as { enum: string[] }).enum;

test("Bereiche wie MCP_SCOPES des Fachs; Adresse ohne das Fach", () => {
  assert.deepEqual([...MCP_BEREICHE], [...MCP_SCOPES]);
  assert.equal(mcpGesamtAdresse("https://merici.example/mathe", "mathe"), "https://merici.example/mcp");
  assert.equal(mcpGesamtAdresse("https://merici.example/lernen/mathe/", "mathe"), "https://merici.example/lernen/mcp");
  assert.equal(mcpGesamtAdresse("https://mathe.example", "mathe"), "https://mathe.example/mcp");
});

test("Zusammenfassen: gleiches Schema ein Werkzeug, anderes Schema Namen mit Fach, Texte trennen nicht, eigener Parameter „fach“ fehlt mit Hinweis", () => {
  const t = (name: string, props: Record<string, unknown>, description = "Text", annotations = {}): Tool => ({ name, description, annotations, inputSchema: { type: "object", properties: props as never, required: Object.keys(props) } });
  const meldungen: string[] = [];
  const liste = fasseWerkzeugeZusammen([
    { fach: "mathe", tools: [t("gleich", { id: { type: "string", description: "Mathe-id" } }, "Für Mathe"), t("anders", { a: { type: "string" } }), t("nur", {}), t("quer", { fach: { type: "string" } }), t("hinweis", {}, "x", { readOnlyHint: true })] },
    { fach: "physik", tools: [t("gleich", { id: { type: "string", description: "Physik-id" } }, "Für Physik"), t("anders", { a: { type: "number" } }), t("hinweis", {}, "x", { destructiveHint: true })] },
    { fach: "musik", tools: [t("gleich", { id: { type: "string", description: "Mathe-id" } }, "Für Mathe"), t("anders", { a: { type: "string" } })] },
  ], (z) => meldungen.push(z));
  assert.deepEqual(liste.map((x) => [x.name, fachFeld(x)]), [
    ["gleich", ["mathe", "physik", "musik"]], ["anders_mathe_musik", ["mathe", "musik"]], ["anders_physik", ["physik"]], ["nur", ["mathe"]], ["hinweis_mathe", ["mathe"]], ["hinweis_physik", ["physik"]],
  ]);
  const gleich = liste[0]!;
  assert.deepEqual(gleich.inputSchema.required, ["fach", "id"]);
  assert.equal(gleich.description, "[Mathe, Musik] Für Mathe\n[Physik] Für Physik");
  assert.equal((gleich.inputSchema.properties!.id as { description: string }).description, "[Mathe, Musik] Mathe-id\n[Physik] Physik-id");
  assert.equal(liste[3]!.description, "Text", "ein Fach: Text unverändert");
  assert.equal(meldungen.length, 1);
  // ein Parameter, der selbst „description“ heißt, zählt zum Schema
  const p = fasseWerkzeugeZusammen([{ fach: "mathe", tools: [t("x", { description: { type: "string" } })] }, { fach: "physik", tools: [t("x", { description: { type: "number" } })] }]);
  assert.deepEqual(p.map((x) => x.name), ["x_mathe", "x_physik"]);

  const alle = ["mathe", "physik", "informatik", "musik"];
  assert.deepEqual(loeseWerkzeugname("katalog_lesen_mathe_musik", alle), { name: "katalog_lesen", faecher: ["mathe", "musik"] });
  assert.deepEqual(loeseWerkzeugname("katalog_lesen", alle), { name: "katalog_lesen", faecher: null });
});

test("Beleg: nur für sein Fach, 60 Sekunden, nicht verfälschbar, kein Beleg der Verwaltung", () => {
  const b = { person: "p", schluessel: "s", bereiche: ["lesen" as const], fach: "mathe" };
  const t0 = 1_800_000_000_000;
  const beleg = bildeMcpBeleg(b, process.env, t0)!;
  assert.deepEqual(liesMcpBeleg(beleg, "mathe", process.env, t0 + 59_000), b);
  assert.equal(liesMcpBeleg(beleg, "mathe", process.env, t0 + 61_000), null, "abgelaufen");
  assert.equal(liesMcpBeleg(beleg, "mathe", process.env, t0 - 60_000), null, "aus der Zukunft");
  assert.equal(liesMcpBeleg(beleg, "physik", process.env, t0), null, "anderes Fach");
  const mehr = Buffer.from(JSON.stringify(["mcp1", "p", "s", ["lesen", "verteilen"], "mathe", t0 + 60_000])).toString("base64url");
  assert.equal(liesMcpBeleg(`${mehr}.${beleg.split(".")[1]}`, "mathe", process.env, t0), null, "Inhalt verändert");
  assert.equal(liesMcpBeleg(beleg, "mathe", { KONTO_INTERN: "ein-anderes-geheimnis-0123456789" }, t0), null);
  assert.equal(liesMcpBeleg(bildeVerwaltungsBeleg({ person: "p", art: "rollen", ziel: "mathe" }, process.env, t0)!, "mathe", process.env, t0), null);
  assert.equal(bildeMcpBeleg(b, {}, t0), null, "ohne Geheimnis keiner");
});

test("tools/list: gleiches Schema ein Werkzeug mit fach-Aufzählung, abweichendes mit Fach im Namen, Fach ohne Rolle fehlt", async () => {
  const w = welt();
  const beide = w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel", "zweites"]);
  const c = await w.verbinde(w.schluessel(beide).token);
  assert.match(c.client.getInstructions() ?? "", /faecher_auflisten/);
  const liste = await c.liste();
  assert.equal(liste[0]!.name, "faecher_auflisten");
  const klassen = liste.find((t) => t.name === "klassen_auflisten")!;
  assert.deepEqual(fachFeld(klassen), [WURZEL, ZWEITES]);
  assert.ok(klassen.inputSchema.required!.includes("fach"));
  assert.ok(liste.every((t) => t.name.length <= 64 && t.name.length > 0));
  assert.equal(new Set(liste.map((t) => t.name)).size, liste.length);

  w.lage.aendere = (tools) => tools.map((t) => (t.name === "klassen_auflisten" ? { ...t, inputSchema: { ...t.inputSchema, properties: { ...t.inputSchema.properties, extra: { type: "string" } } } } : t));
  const namen = (await c.liste()).map((t) => t.name);
  assert.ok(namen.includes(`klassen_auflisten_${WURZEL}`) && namen.includes(`klassen_auflisten_${ZWEITES}`) && !namen.includes("klassen_auflisten"));
  // beide Formen des Namens gehen, der Zusatz begrenzt das Fach
  assert.equal((await c.rufe("klassen_auflisten", { fach: ZWEITES })).fehler, false);
  assert.equal((await c.rufe(`klassen_auflisten_${ZWEITES}`, { fach: ZWEITES })).fehler, false);
  assert.equal((await c.rufe(`klassen_auflisten_${ZWEITES}`, { fach: WURZEL })).fehler, true);
  w.lage.aendere = undefined;

  // Schlüssel für beide Fächer, Rolle nur im Wurzel-Fach
  const eine = w.person("eine", "teacher", ["wurzel", "zweites"], ["wurzel"]);
  const c2 = await w.verbinde(w.schluessel(eine).token);
  for (const t of (await c2.liste()).slice(1)) assert.deepEqual(fachFeld(t), [WURZEL], t.name);
  const r = await c2.rufe("klassen_auflisten", { fach: ZWEITES });
  assert.equal(r.fehler, true);
  assert.match(r.text, /Rolle „MCP“/);
  const f = (await c2.rufe("faecher_auflisten")).daten as { faecher: { fach: string; status: string; hinweise?: string }[] };
  assert.deepEqual(f.faecher.map((x) => [x.fach, x.status]), [[WURZEL, "ok"], [ZWEITES, "keine-rolle"]]);
  assert.match(f.faecher[0]!.hinweise!, /Lehrkraft/, "Hinweise des Fachs");
});

test("tools/call: landet im richtigen Fach, Protokoll mit konto:<id>, Rückgängig-Code gilt nur im Fach, Bereiche des Schlüssels begrenzen", async () => {
  const w = welt();
  const p = w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel", "zweites"]);
  for (const f of ["wurzel", "zweites"] as const) {
    run(w.db[f], "INSERT INTO classes (id, name, source, created_at, owner_id) VALUES (?, ?, 'manual', ?, ?)", `k-${f}`, `Klasse ${f}`, nowIso(), `lk-${f}`);
    run(w.db[f], "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'teacher', 'manual', ?)", `k-${f}`, `lk-${f}`, nowIso());
  }
  const s = w.schluessel(p);
  const c = await w.verbinde(s.token);
  const klassen = await c.rufe("klassen_auflisten", { fach: ZWEITES });
  assert.ok(klassen.text.includes("k-zweites") && !klassen.text.includes("k-wurzel"), klassen.text);
  assert.ok((await c.rufe("klassen_auflisten", { fach: WURZEL })).text.includes("k-wurzel"));

  const verteilt = await c.rufe("verteilen", { fach: ZWEITES, art: "freigeben", was: { uebungen: ["a"] }, klassen: ["k-zweites"] });
  assert.equal(verteilt.fehler, false, verteilt.text);
  const code = /R-[2-9A-Z]{6}/.exec(verteilt.text)![0];
  assert.equal(Number(get<{ n: number }>(w.db.zweites, "SELECT count(*) AS n FROM mcp_undo")!.n), 1);
  assert.equal(Number(get<{ n: number }>(w.db.wurzel, "SELECT count(*) AS n FROM mcp_undo")!.n), 0);
  assert.equal((await c.rufe("rueckgaengig", { fach: WURZEL, code })).fehler, true, "der Code gilt nur in seinem Fach");
  const zurueck = await c.rufe("rueckgaengig", { fach: ZWEITES, code });
  assert.equal(zurueck.fehler, false, zurueck.text);

  const protokoll = get<{ user_id: string; token_id: string; ids_json: string | null }>(w.db.zweites, "SELECT user_id, token_id, ids_json FROM mcp_audit WHERE tool = 'verteilen'")!;
  assert.deepEqual([protokoll.user_id, protokoll.token_id], ["lk-zweites", `konto:${s.info.id}`]);

  // Fehler und fehlende Angaben kommen als Werkzeugfehler zurück
  for (const [args, muster] of [[{}, /„fach“ fehlt/], [{ fach: "kunst" }, /geht hier nicht/]] as const) {
    const r = await c.rufe("klassen_auflisten", args);
    assert.equal(r.fehler, true);
    assert.match(r.text, muster);
  }

  const nurLesen = await w.verbinde(w.schluessel(p, [WURZEL, ZWEITES], ["lesen"]).token);
  const namen = (await nurLesen.liste()).map((t) => t.name);
  assert.ok(namen.some((n) => n.startsWith("katalog_lesen")) && !namen.some((n) => n.startsWith("verteilen")));
  // Schlüssel nur für ein Fach
  const nurEins = await w.verbinde(w.schluessel(p, [ZWEITES]).token);
  assert.equal((await nurEins.rufe("klassen_auflisten", { fach: WURZEL })).fehler, true);
});

test("Rolle „MCP“ entzogen: das Fach antwortet 403, fehlt in der Liste und lebt nach erneuter Vergabe im alten Schlüssel nicht wieder auf", async () => {
  const w = welt();
  const p = w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel", "zweites"]);
  const s = w.schluessel(p);
  const intern = (fach: string, app: typeof w.apps.wurzel, kopf: Record<string, string> = {}) => app.request("/mcp", {
    method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-konto-intern": GEHEIM, "x-konto-beleg": bildeMcpBeleg({ person: p, schluessel: s.info.id, bereiche: ["lesen"], fach })!, ...kopf },
  });
  assert.equal((await intern(ZWEITES, w.apps.zweites)).status, 200);
  revokeMcpRole(w.db.zweites, "lk-zweites");
  assert.equal((await intern(ZWEITES, w.apps.zweites)).status, 403);
  const c = await w.verbinde(s.token);
  assert.ok((await c.liste()).slice(1).every((t) => fachFeld(t).join() === WURZEL));
  grantMcpRole(w.db.zweites, get<UserRow>(w.db.zweites, "SELECT * FROM users WHERE id = 'lk-zweites'")!, null);
  assert.equal((await c.rufe("klassen_auflisten", { fach: ZWEITES })).fehler, true, "alter Schlüssel ohne das Fach");
  revokeMcpRole(w.db.wurzel, "lk-wurzel");
  assert.equal((await w.rpc(s.token)).status, 401, "ohne Fach ist der Schlüssel widerrufen");

  // zweiter Anmeldeweg: gefälschte Köpfe, fremdes Fach, ausgeschalteter Schalter, Schüler:in
  assert.equal((await intern(ZWEITES, w.apps.zweites, { "x-konto-intern": "geraten" })).status, 404);
  assert.equal((await intern(ZWEITES, w.apps.zweites, { "x-konto-beleg": "geraten" })).status, 404);
  assert.equal((await intern(WURZEL, w.apps.zweites)).status, 404, "Beleg für ein anderes Fach");
  await mitEnv("KONTO_VERWALTUNG", undefined, async () => assert.equal((await intern(ZWEITES, w.apps.zweites)).status, 401, "Schalter aus: die Köpfe zählen nicht, wie vorher"));
  run(w.db.zweites, "UPDATE users SET role = 'student' WHERE id = 'lk-zweites'");
  assert.equal((await intern(ZWEITES, w.apps.zweites)).status, 403, "keine Lehrkraft");
});

test("gesperrte Person: alle Aufrufe abgewiesen, auch nach dem Entsperren", async () => {
  const w = welt();
  const p = w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel", "zweites"]);
  const s = w.schluessel(p);
  assert.equal((await w.rpc(s.token)).status, 200);
  sperren(roh(w.db.wurzel), p);
  assert.equal((await w.rpc(s.token)).status, 401);
  // ein noch gültiger Beleg hilft nicht: das Fach prüft die Sperre selbst
  const r = await w.apps.zweites.request("/mcp", {
    method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-konto-intern": GEHEIM, "x-konto-beleg": bildeMcpBeleg({ person: p, schluessel: s.info.id, bereiche: ["lesen"], fach: ZWEITES })! },
  });
  assert.equal(r.status, 403);
  assert.throws(() => w.schluessel(p), /keinen MCP-Zugang/);
  entsperren(roh(w.db.wurzel), p);
  assert.equal((await w.rpc(s.token)).status, 401, "widerrufen bleibt widerrufen");
});

test("Trennen widerruft, Zusammenführen hängt um (höchstens fünf), Löschen entfernt, Aufräumen löscht alte", () => {
  const w = welt();
  const r = roh(w.db.wurzel);
  const p = w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel", "zweites"]);
  const gueltig = (x: string) => zahl(w.db.wurzel, "SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ? AND revoked_at IS NULL", x);
  w.schluessel(p);
  trennen(r, { fach: ZWEITES, userId: "lk-zweites" });
  assert.equal(gueltig(p), 0);

  const a = w.person("a", "teacher", ["wurzel"]);
  const b = w.person("b", "teacher", ["zweites"]);
  r.prepare("UPDATE konto__identitaet SET iserv_uuid = NULL WHERE user_id IN ('a-wurzel', 'b-zweites')").run();
  for (let i = 0; i < 3; i++) { w.schluessel(a); w.schluessel(b); }
  const e = zusammenfuehren(r, a, b, {});
  assert.equal(gueltig(e.ziel), MCP_GESAMT_MAX);
  assert.equal(zahl(w.db.wurzel, "SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ?", e.aufgegeben), 0);
  bereinigeKonto(r, { jetzt: new Date(Date.now() + 179 * TAG) });
  assert.equal(zahl(w.db.wurzel, "SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ?", e.ziel), 6);
  bereinigeKonto(r, { jetzt: new Date(Date.now() + 181 * TAG) });
  assert.equal(zahl(w.db.wurzel, "SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ?", e.ziel), MCP_GESAMT_MAX, "nur der seit 180 Tagen widerrufene ist weg");
  // Fach-Zeilen hängen an der Person: erst sie, dann die Person (wie die Löschkette)
  for (const t of ["zuordnung", "identitaet"]) r.prepare(`DELETE FROM konto__${t} WHERE person_id = ?`).run(e.ziel);
  entfernePerson(r, e.ziel);
  assert.equal(zahl(w.db.wurzel, "SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ?", e.ziel), 0);
});

test("Ablauf nach 90 Tagen nur mit KONTO_MCP_ABLAUF (Uhr gesetzt), gespeichert ist nur der Hash", () => {
  const w = welt();
  const p = w.person("lk", "teacher", ["wurzel"], ["wurzel"]);
  const r = roh(w.db.wurzel);
  const t0 = Date.parse("2026-12-01T08:00:00.000Z");
  const an = { KONTO_MCP_ABLAUF: "an" };
  const { token } = legeMcpSchluesselAn(r, p, { name: "x", faecher: [WURZEL], bereiche: ["lesen"] }, { jetzt: t0 });
  assert.match(token, /^mmg_[\w-]{43}$/);
  assert.ok(!JSON.stringify(r.prepare("SELECT * FROM konto__mcp_schluessel").all()).includes(token.slice(4)));
  const pruefe = (ms: number, env: Record<string, string>) => pruefeMcpSchluessel(r, `Bearer ${token}`, { jetzt: ms, env }) !== null;
  assert.equal(pruefe(t0 + 80 * TAG, an), true);
  assert.equal(pruefe(t0 + 169 * TAG, an), true, "gleitend ab der letzten Benutzung");
  assert.equal(pruefe(t0 + 400 * TAG, {}), true, "Schalter aus: kein Ablauf");
  assert.equal(pruefe(t0 + 490 * TAG, an), false);
  assert.equal(pruefe(t0 + 490 * TAG, {}), false, "abgelaufen heißt widerrufen");
  assert.equal(pruefeMcpSchluessel(r, "Bearer mmk_irgendwas"), null, "Fach-Schlüssel gelten hier nicht");
});

test("Ausstellen: nur Lehrkraft mit Konto-Sitzung, frisch, Rolle im Fach; höchstens fünf; nur eigene Schlüssel; Widerruf einzeln und alle", async () => {
  const w = welt();
  const p = w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel"]);
  const wunsch = { name: " Laptop ", faecher: [WURZEL], bereiche: ["lesen"] };
  assert.equal((await w.api("", "GET")).status, 403, "ohne Konto-Sitzung");
  const kind = await w.sitzung(w.person("k", "student", ["wurzel"]));
  for (const m of ["GET", "POST", "DELETE"]) assert.equal((await w.api(kind, m, "", m === "POST" ? wunsch : undefined)).status, 403, `Kind ${m}`);

  const alt = await w.sitzung(p, Date.now() - 16 * 60_000);
  const zuAlt = await w.api(alt, "POST", "", wunsch);
  assert.equal(zuAlt.status, 403);
  assert.equal(((await zuAlt.json()) as { code: string }).code, "konto-frisch", "auch ohne KONTO_MCP_ABLAUF");
  assert.equal(((await (await w.api(alt, "GET")).json()) as McpGesamtListe).frisch, false, "ansehen geht");

  const c = await w.sitzung(p);
  const neu = await w.api(c, "POST", "", wunsch);
  assert.equal(neu.status, 201, await neu.clone().text());
  const e = await neu.json() as McpGesamtErstellt;
  assert.equal(e.info.name, "Laptop");
  assert.equal(e.befehl, `claude mcp add --transport http merici http://localhost:3000/mcp --header "Authorization: Bearer ${e.token}"`);
  assert.equal((await w.rpc(e.token)).status, 200);
  const liste = await (await w.api(c, "GET")).json() as McpGesamtListe;
  assert.ok(!JSON.stringify(liste).includes(e.token), "der Schlüssel steht nie wieder in einer Antwort");
  assert.deepEqual(liste.faecher, [{ fach: WURZEL, rolle: true }, { fach: ZWEITES, rolle: false }]);
  assert.equal(liste.adresse, "http://localhost:3000/mcp");
  assert.ok(liste.schluessel[0]!.zuletzt, "zuletzt benutzt");

  const ohneRolle = await w.api(c, "POST", "", { ...wunsch, faecher: [WURZEL, ZWEITES] });
  assert.equal(ohneRolle.status, 403);
  assert.equal(((await ohneRolle.json()) as { code: string }).code, "keine-rolle");
  for (const falsch of [{ ...wunsch, name: "" }, { ...wunsch, faecher: [] }, { ...wunsch, bereiche: ["alles"] }]) assert.equal((await w.api(c, "POST", "", falsch)).status, 400);
  w.lage.aus = true;
  assert.equal((await w.api(c, "POST", "", { ...wunsch, faecher: [ZWEITES] })).status, 503, "Fach nicht erreichbar: nichts ausgestellt");
  w.lage.aus = false;

  const fremd = await w.sitzung(w.person("andere", "teacher", ["wurzel"], ["wurzel"]));
  assert.equal((await w.api(fremd, "DELETE", `/${e.info.id}`)).status, 404, "fremder Schlüssel");
  for (let i = 1; i < MCP_GESAMT_MAX; i++) assert.equal((await w.api(c, "POST", "", wunsch)).status, 201);
  assert.equal((await w.api(c, "POST", "", wunsch)).status, 409);
  assert.equal((await w.api(c, "DELETE", `/${e.info.id}`)).status, 200);
  assert.equal((await w.rpc(e.token)).status, 401);
  assert.deepEqual(await (await w.api(c, "DELETE")).json(), { ok: true, widerrufen: MCP_GESAMT_MAX - 1 });

  await mitEnv("KONTO_VERWALTUNG", undefined, async () => assert.equal((await w.api(c, "GET")).status, 404));
});

test("Schalter aus: /mcp-gesamt gibt es nicht; sonst nur POST, gültiger Schlüssel und eigene Herkunft", async () => {
  const w = welt();
  const s = w.schluessel(w.person("lk", "teacher", ["wurzel"], ["wurzel"]), [WURZEL]);
  for (const m of ["GET", "DELETE"]) {
    const r = await w.apps.wurzel.request("/mcp-gesamt", { method: m });
    assert.equal(r.status, 405);
    assert.equal(r.headers.get("allow"), "POST");
  }
  assert.equal((await w.rpc(null)).status, 401);
  assert.equal((await w.rpc("mmg_falsch")).status, 401);
  assert.equal((await w.rpc(s.token, "tools/list", {}, { origin: "https://boese.example" })).status, 403);
  assert.equal((await w.rpc(s.token)).headers.get("cache-control"), "no-store");
  assert.equal((await w.rpc(s.token, "tools/list", { x: "y".repeat(1024 * 1024) })).status, 413);
  await mitEnv("KONTO_VERWALTUNG", undefined, async () => assert.equal((await w.rpc(s.token)).status, 404));
  // der Schlüssel für alle Fächer gilt nicht am Zugang des Fachs
  assert.equal((await w.apps.wurzel.request("/mcp", { method: "POST", headers: { authorization: `Bearer ${s.token}`, "content-type": "application/json" }, body: "{}" })).status, 401);
});

test("Drossel: 120 Anfragen je Minute und Schlüssel", async () => {
  const w = welt();
  const p = w.person("lk", "teacher", ["wurzel"], ["wurzel"]);
  const a = w.schluessel(p, [WURZEL]);
  for (let i = 0; i < 120; i++) assert.equal((await w.rpc(a.token, "ping")).status, 200);
  const r = await w.rpc(a.token, "ping");
  assert.equal(r.status, 429);
  assert.equal(r.headers.get("retry-after"), "60");
  assert.equal((await w.rpc(w.schluessel(p, [WURZEL]).token, "ping")).status, 200, "ein anderer Schlüssel zählt für sich");
});

test("Ausfall eines Fachs: der Rest bleibt nutzbar, das Fach steht als nicht erreichbar; Hängen endet nach der Frist", async () => {
  const w = welt();
  const c = await w.verbinde(w.schluessel(w.person("lk", "teacher", ["wurzel", "zweites"], ["wurzel", "zweites"])).token);
  w.lage.aus = true;
  assert.deepEqual(fachFeld((await c.liste()).find((t) => t.name === "klassen_auflisten")!), [WURZEL]);
  assert.equal((await c.rufe("klassen_auflisten", { fach: WURZEL })).fehler, false);
  const r = await c.rufe("klassen_auflisten", { fach: ZWEITES });
  assert.equal(r.fehler, true);
  assert.match(r.text, /nicht erreichbar/);
  w.lage.aus = false;
  w.lage.haengt = true;
  const t0 = Date.now();
  const f = (await c.rufe("faecher_auflisten")).daten as { faecher: { fach: string; status: string }[] };
  assert.ok(Date.now() - t0 < 6_000);
  assert.deepEqual(f.faecher.map((x) => x.status), ["ok", "nicht-erreichbar"]);
});
