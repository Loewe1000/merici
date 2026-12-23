// Fächer nur für Plattform-Admins (FAECHER_NUR_ADMIN) in den Übersichten über mehrere Fächer (konto/sichtbare-faecher.ts): Mein Konto, 401 ohne
// Zuordnung, Verwaltung (/ich, Rollen, Einstellungen, MCP-Schlüssel), Verknüpfungs-Antrag, „Alle Fächer“, Mitteilungen und der MCP-Server für
// alle Fächer. Die Lehrkraft und das Kind hier haben Zuordnungen im gesperrten Fach (wie nach dem Sperren eines offenen Fachs) und die
// Lehrkraft ist dort sogar Fach-Admin: Trotzdem nennt ihnen nichts das Fach. Die Sperre im Verteiler prüft tests/nur-admin.test.ts.
//   cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/nur-admin-uebersichten.test.ts

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HttpError } from "../../errors.ts";
import type { FachDatabase } from "../../fach-db/fach-database.ts";
import { kontoAdminRouten } from "../../konto/admin-routes.ts";
import { legeMcpSchluesselAn } from "../../konto/mcp-schluessel.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { kontoAbosFuerVersand, sendeKontoMitteilung, speichereKontoAbo, kontoVapid, schluesselKennung } from "../../konto/push-konto.ts";
import { trageKlasseEin } from "../../konto/klassenlehrkraft.ts";
import { kontoRouten, werfeKeineZuordnung } from "../../konto/routen.ts";
import { ensureKontoSchema } from "../../konto/schema.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { zaehlerFach } from "../../konto/sichtbare-faecher.ts";
import { verwaltungsRouten } from "../../konto/verwaltung-routen.ts";
import { verwaltungInternRouten, verwaltungsTor } from "../../konto/verwaltung-recht.ts";
import { uebersichtKoordinator, uebersichtRouten } from "../../kennzahlen/uebersicht-routen.ts";
import type { FachTor, TorAntwort } from "../../kennzahlen/koordinator.ts";
import { mcpGesamtHandler } from "../../mcp/gesamt.ts";
import { MCP_BEREICHE } from "../../../src/shared/mcp-gesamt-types.ts";
import { fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon } from "../konto-hilfe.ts";

const ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";
const KL = "uuid:k7b";
const FAECHER = ["mathe", "physik", "latein"];
const ENV: Record<string, string> = {
  KONTO_SCHICHT: "an", FAECHER: FAECHER.join(","), FAECHER_NUR_ADMIN: "latein", KONTO_SITZUNG: "an", KONTO_SITZUNG_FAECHER: FAECHER.join(","), KONTO_VERWALTUNG: "an",
  KONTO_UEBERSICHT: "an", KONTO_ADMIN_UUIDS: ADMIN_UUID, KONTO_INTERN: "nur-admin-intern-geheimnis-0123456789abcdef", FACH_PORTS: "mathe:18931,physik:18932,latein:18933",
  KONTO_CODE_GEHEIMNIS: "k".repeat(40), PUBLIC_URL: "https://merici.example/mathe",
};
const gespeichert = { ...process.env };
Object.assign(process.env, ENV);
after(() => {
  for (const k of Object.keys(process.env)) if (!(k in gespeichert)) delete process.env[k];
  Object.assign(process.env, gespeichert);
});

type Wer = "admin" | "lehrkraft" | "kind";
const antwort = (status: number, body: unknown): TorAntwort => ({ ok: status < 300, status, body: body as Record<string, unknown> });

function welt() {
  const datei = neueGesamtdatei("nur-admin-uebersichten");
  const db = Object.fromEntries(FAECHER.map((f) => { const d = fachVerbindung(datei, f); assert.ok(ensureKontoSchema(d, ENV)); return [f, d]; })) as Record<string, FachDatabase>;
  const mathe = db.mathe!;
  const roh = rohVon(mathe);
  mathe.exec("CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))");
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, '${KL}')`);
  const uuid: Record<Wer, string> = { admin: ADMIN_UUID, lehrkraft: "uuid-lehrkraft", kind: "uuid-kind" };
  const person = (wer: Wer) => {
    const rolle = wer === "kind" ? "student" : "teacher";
    for (const f of ["mathe", "latein"]) {
      legeFachPersonAn(db[f]!, wer, `Name ${wer}`, rolle);
      // vor dem Login, damit er die Klasse im Konto anlegt
      if (wer === "lehrkraft" && f === "mathe") mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES ('c7b', 'lehrkraft', 'teacher', 'iserv')").run();
      kontoNachLogin(db[f]!, { userId: wer, rolle, sub: `sub-${wer}`, uuid: uuid[wer] }, { env: ENV, jetzt: new Date().toISOString() });
    }
    return personDerFachPerson(roh, "mathe", wer)!;
  };
  const p: Record<Wer, string> = { admin: person("admin"), lehrkraft: person("lehrkraft"), kind: person("kind") };
  trageKlasseEin(roh, { personId: p.lehrkraft, gruppenKey: KL, von: p.admin, jetzt: Date.now() });

  // die Lehrkraft ist in Mathe UND im gesperrten Fach Fach-Admin
  const intern = Object.fromEntries(FAECHER.map((f) => [f, verwaltungInternRouten({ db: db[f]!, istAdmin: (id) => id === "lehrkraft" })]));
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    const fach = FAECHER[Number(u.port) - 18931]!;
    return intern[fach]!.request(u.pathname.replace("/api/konto/intern/verwaltung", "") + u.search, init);
  }) as typeof fetch;
  const rollenGefragt: string[] = [];
  const rollenTor: FachTor = async (fach) => {
    rollenGefragt.push(fach);
    return antwort(200, { fach, katalog: [], zeilen: [], adminZahl: 0, ohnePerson: 0 });
  };
  const uebersichtGefragt: string[] = [];
  const uebersichtTor: FachTor = async (fach, a) => {
    if (a.pfad === "/drossel") return antwort(200, { erlaubt: true });
    uebersichtGefragt.push(fach);
    return antwort(200, { fach, status: "ok", gruppe: "", mitglieder: [{ person: p.kind, kuerzel: null }], nichtUeberIserv: 0, lehrkraftIn: [KL], ferien: [], kinder: [] });
  };

  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden/:wer", (c) => {
    const wer = c.req.param("wer") as Wer;
    return c.json({ ok: legeKontoSitzungAn(mathe, c, p[wer], { secure: false, uuid: uuid[wer] }) });
  });
  app.route("/api/konto", kontoRouten({ db: mathe, secure: false, userId: () => null, beendeSitzung: () => {} }));
  app.get("/api/ohne-zuordnung", (c) => { werfeKeineZuordnung(db.physik!, c, false); return c.json({}); });
  app.route("/api/verwaltung", verwaltungsRouten({
    db: mathe, secure: false, intern: intern.mathe!, tor: verwaltungsTor({ eigenesFach: "mathe", eigeneRouten: intern.mathe!, fetchFn }), rollenTor, publicUrl: ENV.PUBLIC_URL,
    einstellungen: { arten: () => [], fachFerien: () => [], schulnameFach: () => null, ferienGeaendert: () => {} },
  }));
  app.route("/api/fach-konto", kontoAdminRouten({
    db: mathe, secure: false, fachUser: (c) => ({ id: c.req.header("x-wer")!, role: "teacher" }), istFachAdmin: () => true, fachCookie: () => undefined,
  }));
  const teile = { db: mathe, secure: false, fach: "mathe", tor: uebersichtTor };
  app.route("/api/uebersicht", uebersichtRouten(teile));

  const sitzung = async (wer: Wer) => (await app.request(`/anmelden/${wer}`, { method: "POST" })).headers.get("set-cookie")!.split(";")[0]!;
  const hole = async (wer: Wer, pfad: string, o: { methode?: string; body?: unknown } = {}) => {
    const r = await app.request(pfad, {
      method: o.methode ?? "GET", headers: { cookie: await sitzung(wer), "content-type": "application/json", "x-wer": wer },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
    const text = await r.text();
    return { status: r.status, text, body: JSON.parse(text) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  return { db, roh, p, app, hole, rollenGefragt, uebersichtGefragt, teile };
}

const OHNE = /latein/i;
const faecherVon = (liste: { fach: string }[] | string[]) => liste.map((x) => (typeof x === "string" ? x : x.fach));

test("Mein Konto, 401 ohne Zuordnung und Mitteilungen der Merici-App nennen das gesperrte Fach nur dem Plattform-Admin", async () => {
  const w = welt();
  const me = (await w.hole("admin", "/api/konto/me")).body;
  assert.deepEqual(faecherVon(me.faecher), ["latein", "mathe"]);
  assert.deepEqual(me.laufend, FAECHER);
  assert.deepEqual(faecherVon((await w.hole("admin", "/api/ohne-zuordnung")).body.faecher), ["latein", "mathe"]);
  for (const wer of ["lehrkraft", "kind"] as const) {
    for (const pfad of ["/api/konto/me", "/api/ohne-zuordnung", "/api/konto/push"]) {
      const r = await w.hole(wer, pfad);
      assert.doesNotMatch(r.text, OHNE, `${wer} ${pfad}`);
      assert.match(r.text, /mathe/, `${wer} ${pfad}`);
    }
  }
});

test("Verwaltung: Liste, Menü, Rollen, Einstellungen und MCP-Schlüssel ohne das gesperrte Fach, auch für dessen Fach-Admin", async () => {
  const w = welt();
  const pfade = ["/api/verwaltung/ich", "/api/verwaltung/rollen", "/api/verwaltung/einstellungen", "/api/verwaltung/mcp/schluessel"];
  for (const pfad of pfade) {
    const chef = await w.hole("admin", pfad);
    assert.equal(chef.status, 200, `${pfad} ${chef.text}`);
    assert.match(chef.text, OHNE, pfad);
  }
  legeMcpSchluesselAn(w.roh, w.p.lehrkraft, { name: "Alt", faecher: ["mathe", "latein"], bereiche: [...MCP_BEREICHE] });
  w.rollenGefragt.length = 0;
  for (const pfad of pfade) {
    const r = await w.hole("lehrkraft", pfad);
    assert.equal(r.status, 200, `${pfad} ${r.text}`);
    assert.doesNotMatch(r.text, OHNE, pfad);
    assert.match(r.text, /mathe/, pfad);
  }
  assert.deepEqual(w.rollenGefragt, ["mathe", "physik"]);
  // gezielt angesprochen verhält sich das Fach wie ein unbekanntes
  const rolle = await w.hole("lehrkraft", "/api/verwaltung/rollen", { methode: "PUT", body: { fach: "latein", person: w.p.kind, rolle: "mcp", vergeben: true } });
  assert.deepEqual([rolle.status, rolle.body.error], [400, "Dieses Fach gibt es nicht."]);
  // auch mit unvollständigen Angaben nicht von einem unbekannten Fach zu unterscheiden
  for (const fach of ["latein", "kunst"]) {
    const halb = await w.hole("lehrkraft", "/api/verwaltung/rollen", { methode: "PUT", body: { fach } });
    assert.deepEqual([halb.status, halb.body.error], [400, "Dieses Fach gibt es nicht."], fach);
  }
  const zelle = await w.hole("lehrkraft", "/api/verwaltung/einstellungen", { methode: "PUT", body: { schluessel: "email-standard", fach: "latein", art: "x", wahl: "an" } });
  assert.deepEqual([zelle.status, zelle.body.code], [400, "fach-unbekannt"]);
  assert.equal((await w.hole("lehrkraft", "/api/verwaltung/konto/fach/latein/zuordnungen")).status, 403);
  const neu = await w.hole("lehrkraft", "/api/verwaltung/mcp/schluessel", { methode: "POST", body: { name: "Neu", faecher: ["latein"], bereiche: [MCP_BEREICHE[0]] } });
  assert.equal(neu.status, 403);
  assert.doesNotMatch(neu.text, /Latein/);
});

test("Antrag auf Verknüpfung: in ein gesperrtes Fach nur für Plattform-Admins", async () => {
  const w = welt();
  const antrag = (wer: Wer) => w.hole(wer, "/api/fach-konto/antrag", { methode: "POST", body: { kindUserId: "kind", zielFach: "latein" } });
  const nein = await antrag("lehrkraft");
  assert.deepEqual([nein.status, nein.body.error], [400, "Ungültige Angabe: Fach."]);
  const ja = await antrag("admin");
  assert.equal(ja.status, 200, ja.text);
});

test("Alle Fächer: das gesperrte Fach wird für andere weder genannt noch gefragt; gezählt wird nie in ihm", async () => {
  const w = welt();
  assert.deepEqual(uebersichtKoordinator(w.teile).faecher(), ["mathe", "physik"], "ohne Angabe fehlt es");
  const meine = await w.hole("lehrkraft", "/api/uebersicht/meine?zahlen=1");
  assert.equal(meine.status, 200, meine.text);
  assert.deepEqual(meine.body.faecher, ["mathe", "physik"]);
  const klasse = await w.hole("lehrkraft", `/api/uebersicht/klasse/${encodeURIComponent(KL)}`);
  assert.equal(klasse.status, 200, klasse.text);
  assert.doesNotMatch(meine.text + klasse.text, OHNE);
  assert.ok(w.uebersichtGefragt.length > 0 && !w.uebersichtGefragt.includes("latein"), w.uebersichtGefragt.join(","));
  assert.deepEqual((await w.hole("admin", "/api/uebersicht/meine")).body.faecher, FAECHER);
  assert.equal(zaehlerFach({ FAECHER: "latein,mathe", FAECHER_NUR_ADMIN: "latein" }), "mathe");
  assert.equal(zaehlerFach({ FAECHER: "latein,mathe" }), "latein");
});

test("Mitteilung mit dem Fach im Titel und MCP-Server für alle Fächer: gesperrtes Fach nur mit Plattform-Recht", async () => {
  const w = welt();
  const gesendet: string[] = [];
  for (const [i, wer] of (["admin", "lehrkraft"] as const).entries()) {
    speichereKontoAbo(w.roh, w.p[wer], { endpoint: `https://push.example/${i}`, p256dh: "p", auth: "a", device: null, schluessel: schluesselKennung(kontoVapid()!.publicKey) }, ["latein"]);
    await sendeKontoMitteilung(w.roh, w.p[wer], "latein", { body: "x" }, { send: async () => { gesendet.push(wer); return { ok: true } as never; } });
  }
  assert.deepEqual(gesendet, ["admin"]);
  // auch der Versandlauf des Fachs (push/store.ts) findet nur für den Admin Geräte der Merici-App; die Abos bleiben
  assert.equal(kontoAbosFuerVersand(w.db.latein!, "admin")!.abos.length, 1);
  assert.deepEqual(kontoAbosFuerVersand(w.db.latein!, "lehrkraft")!.abos, []);
  assert.equal(rohVon(w.db.mathe!).prepare("SELECT count(*) AS n FROM konto__push_abo").get()!.n, 2);

  const mcp = mcpGesamtHandler({
    db: w.db.mathe!, publicUrl: ENV.PUBLIC_URL!, eigenerHandler: new Hono().all("*", (c) => c.json({ jsonrpc: "2.0", id: 1, result: {} })),
    fetchFn: (async () => Response.json({ jsonrpc: "2.0", id: 1, result: {} })) as typeof fetch,
  });
  const liste = async (wer: Wer) => {
    const { token } = legeMcpSchluesselAn(w.roh, w.p[wer], { name: "Test", faecher: ["mathe", "latein"], bereiche: [...MCP_BEREICHE] });
    const r = await mcp.request("/", {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "faecher_auflisten", arguments: {} } }),
    });
    return r.text();
  };
  assert.match(await liste("admin"), /Latein/);
  const andere = await liste("lehrkraft");
  assert.match(andere, /Mathe/);
  assert.doesNotMatch(andere, OHNE);
});
