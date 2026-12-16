// Läuft in einer App (die Routen lesen das Profil über @app): npx tsx --test ../../packages/kern/server/tests/mit-app/uebersicht-elternabend.test.ts
// Klassenblatt für den Elternabend (Paket 18, GET /api/verwaltung/uebersicht/klasse/<G>/elternabend) mit Stub-Tor und echter Gesamtdatei für das Konto:
// Rechte wie die Klassenansicht, Schalter aus, Protokoll, Nachfragen, Drosselung, keine Namen und Kennungen. Das Verdecken selbst: elternabend.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { Drossel } from "../../kennzahlen/drossel.ts";
import { uebersichtKoordinator, uebersichtRouten } from "../../kennzahlen/uebersicht-routen.ts";
import type { FachTor, TorAnfrage, TorAntwort } from "../../kennzahlen/koordinator.ts";
import { beantrageKlasse, trageKlasseEin, widerrufeKlasse } from "../../konto/klassenlehrkraft.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { vergibRecht } from "../../konto/recht.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "../konto-hilfe.ts";
import { kind as fachKind } from "../uebersicht-hilfe.ts";
import { mitTypst } from "../typst-attrappe.ts";

const ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";
const KL7B = "uuid:k7b";
const KL8A = "uuid:k8a";
const JETZT = Date.now();
const vorTagen = (n: number) => new Date(JETZT - n * 86_400_000).toLocaleDateString("sv-SE");

async function welt() {
  const env: Record<string, string> = {
    ...KONTO_AN, FAECHER: "mathe,physik", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_VERWALTUNG: "an", KONTO_ADMIN_UUIDS: ADMIN_UUID, KONTO_INTERN: "nur-fuer-den-test-0123456789abcdef",
  };
  const mathe = fachMitKonto(neueGesamtdatei("uebersicht-elternabend"), "mathe");
  const roh = rohVon(mathe);
  mathe.exec("CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))");
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, '${KL7B}'), ('c8a', '8a', 8, '${KL8A}')`);
  const login = (userId: string, rolle: "teacher" | "student", uuid = `u-${userId}`) => {
    legeFachPersonAn(mathe, userId, `Name ${userId}`, rolle);
    if (rolle === "teacher") for (const c of ["c7b", "c8a"]) mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES (?, ?, 'teacher', 'iserv')").run(c, userId);
    kontoNachLogin(mathe, { userId, rolle, sub: `s-${userId}`, uuid }, { env: KONTO_AN, jetzt: new Date().toISOString() });
    return personDerFachPerson(roh, "mathe", userId)!;
  };
  const p = { admin: login("admin", "teacher", ADMIN_UUID), l1: login("l1", "teacher"), l2: login("l2", "teacher"), k1: login("k1", "student") };
  const eintrag = trageKlasseEin(roh, { personId: p.l1, gruppenKey: KL7B, von: p.admin, jetzt: Date.now() });

  // Mathe: 12 Kinder, 7 mit Übung; Physik: 11 Kinder, 3 mit Übung
  const personen = [p.k1, ...Array.from({ length: 11 }, (_, i) => `person-geheim-${i}`)];
  const groesse: Record<string, [number, number]> = { mathe: [12, 7], physik: [11, 3] };
  const verhalten = { ausfall: new Set<string>(), rechnet: new Set<string>(), lehrkraftIn: [KL7B, KL8A] };
  const aufrufe: { fach: string; a: TorAnfrage }[] = [];
  const drossel = new Drossel();
  const antwort = (status: number, body: unknown, extra: Partial<TorAntwort> = {}): TorAntwort => ({ ok: status < 300 && status > 0, status, body: body as Record<string, unknown> | null, ...extra });
  const tor: FachTor = async (fach, a) => {
    aufrufe.push({ fach, a });
    if (a.pfad === "/drossel") {
      const b = a.body as { person: string; art: "ansicht" | "export"; nachfrage?: boolean };
      const u = drossel.pruefe(b.person, b.art, b.nachfrage);
      return u.erlaubt ? antwort(200, { erlaubt: true }) : antwort(429, null, { retryAfter: u.warteSek });
    }
    if (verhalten.ausfall.has(fach)) return antwort(0, null, { grund: "verbindung" });
    if (a.pfad === "/ferien") return antwort(200, { fach, ferien: [] });
    const [n, aktiv] = groesse[fach]!;
    if (a.pfad.startsWith("/mitglieder/")) return antwort(200, { fach, status: "ok", gruppe: "", mitglieder: personen.slice(0, n).map((person) => ({ person, kuerzel: null })), nichtUeberIserv: 0, lehrkraftIn: verhalten.lehrkraftIn });
    if (a.pfad === "/personen") {
      if (verhalten.rechnet.has(fach)) return antwort(202, { fach, status: "wird-gerechnet", kinder: [] });
      const kinder = personen.slice(0, n).map((x, i) => fachKind(fach, `uid-geheim-${i}`, x, `Kindname ${i}`, {
        tage: i < aktiv ? [vorTagen(3)] : [], kapitel: [{ schluessel: "k", titel: "Brüche", sicher: 0, gesamt: 4, geuebt: i < aktiv ? 1 : 0, stand: "weg" }],
      }));
      return antwort(200, { fach, status: "ok", genutzt: { genutzt: true, zuweisungen: 1, kinderMitAktivitaet: aktiv }, stand: 1_000, kinder });
    }
    return antwort(404, null);
  };
  const app = new Hono();
  app.post("/anmelden", async (c) => { const b = await c.req.json(); return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid, env }) }); });
  const teile = { db: mathe, secure: false, env, fach: "mathe", tor };
  const koordinator = uebersichtKoordinator(teile);
  app.route("/api/konto/uebersicht", uebersichtRouten({ ...teile, koordinator }));
  app.route("/api/verwaltung/uebersicht", uebersichtRouten({ ...teile, koordinator, verwaltung: true }));
  const sitzung = async (userId: keyof typeof p) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person: p[userId], uuid: userId === "admin" ? ADMIN_UUID : `u-${userId}` }) });
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const hole = async (cookie: string | undefined, o: { gruppe?: string; ende?: string; basis?: string } = {}) => {
    const r = await app.request(`/api/${o.basis ?? "verwaltung"}/uebersicht/klasse/${encodeURIComponent(o.gruppe ?? KL7B)}${o.ende ?? "/elternabend"}`, { headers: cookie ? { cookie } : {} });
    return { status: r.status, kopf: r.headers, body: (r.headers.get("content-type")?.includes("json") ? await r.json() : {}) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  const druck = (cookie: string | undefined, body: unknown) => app.request("/api/verwaltung/uebersicht/druck/elternabend", { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
  const protokoll = () => (roh.prepare("SELECT person_id, art, gegenstand, zaehler FROM konto__zugriff ORDER BY gegenstand").all() as Record<string, unknown>[]).map((z) => ({ ...z }));
  return { app, env, roh, p, personen, eintrag, verhalten, aufrufe, sitzung, hole, druck, protokoll };
}
type Welt = Awaited<ReturnType<typeof welt>>;

test("Elternabend: verdeckte Zahlen ohne Namen und Kennungen, ohne Zwischenspeicher, ein Eintrag der Art „elternabend“", async () => {
  const w = await welt();
  const r = await w.hole(await w.sitzung("l1"));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.kopf.get("cache-control"), "no-store");
  assert.deepEqual(r.body.klasse, { name: "7b", jahrgang: 7 });
  assert.deepEqual(r.body.uebung.map((f: Record<string, unknown>) => [f.fach, f.kinder, f.geuebt28, f.kapitel]), [["mathe", 12, "haelfte", ["Brüche"]], ["physik", 11, "wenige", []]]);
  const geheim = [...w.personen, ...Object.values(w.p), "geheim", "Kindname", "Name l1", KL7B];
  const gehe = (x: unknown) => {
    if (typeof x === "string") for (const g of geheim) assert.ok(!x.includes(g), `${x} enthält ${g}`);
    if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { assert.doesNotMatch(k, /person|kindId|schluessel|hausaufgaben|aufgaben|genutzt/i); gehe(v); }
  };
  gehe(r.body);
  assert.deepEqual(w.protokoll(), [{ person_id: w.p.l1, art: "elternabend", gegenstand: `klasse:${KL7B}`, zaehler: 1 }]);
});

test("Elternabend: dieselben Rechte wie die Klassenansicht", async () => {
  const faelle: [string, (w: Welt) => void, keyof Welt["p"] | null, string?][] = [
    ["eigene Klasse", () => undefined, "l1"],
    ["Plattform-Admin", (w) => { w.verhalten.lehrkraftIn = []; }, "admin"],
    ["ohne Sitzung", () => undefined, null],
    ["Kind", () => undefined, "k1"],
    ["Lehrkraft ohne Recht", () => undefined, "l2"],
    ["fremde Klasse", () => undefined, "l1", KL8A],
    ["kein Klassenschlüssel", () => undefined, "admin", "name:7b"],
    ["beantragt", (w) => { beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, antragstellerName: "L", jetzt: Date.now() }); }, "l2"],
    ["abgelaufen", (w) => { w.roh.prepare("UPDATE konto__klassenlehrkraft SET gueltig_bis = '2020-09-30T00:00:00.000Z'").run(); }, "l1"],
    ["widerrufen", (w) => { widerrufeKlasse(w.roh, w.eintrag.id, Date.now(), w.p.admin); }, "l1"],
    ["schulzahlen", (w) => { vergibRecht(w.roh, { personId: w.p.l2, recht: "schulzahlen", von: w.p.admin, jetzt: new Date().toISOString() }); }, "l2"],
    ["Anmeldung zu alt", (w) => { w.roh.prepare("UPDATE konto__zuordnung SET claims_stand = '2020-01-01T00:00:00.000Z'").run(); }, "l1"],
    ["Dauerprüfung", (w) => { w.verhalten.lehrkraftIn = []; }, "l1"],
  ];
  for (const [was, vor, wer, gruppe] of faelle) {
    const w = await welt();
    vor(w);
    const cookie = wer ? await w.sitzung(wer) : undefined;
    const blatt = await w.hole(cookie, { gruppe });
    const erlaubt = was === "eigene Klasse" || was === "Plattform-Admin";
    assert.equal(blatt.status === 200, erlaubt, `${was}: ${blatt.status}`);
    if (!erlaubt) {
      assert.ok([403, 404].includes(blatt.status), was);
      assert.equal(blatt.body.uebung, undefined, was);
      assert.deepEqual(w.protokoll(), [], `${was}: kein Protokolleintrag`);
      assert.equal(w.aufrufe.filter((x) => x.a.pfad === "/personen").length, 0, `${was}: keine Daten geholt`);
    }
    const klasse = await w.hole(cookie, { gruppe, ende: "" });
    assert.deepEqual([blatt.status, blatt.body.code], [klasse.status, klasse.body.code], `${was}: wie die Klassenansicht`);
  }
});

test("Elternabend: Schalter aus und Fach-Pfad ergeben 404, ohne ein Fach zu fragen", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  assert.equal((await w.hole(l1, { basis: "konto" })).status, 404);
  for (const schalter of ["KONTO_VERWALTUNG", "KONTO_UEBERSICHT"]) {
    w.env[schalter] = "aus";
    assert.equal((await w.hole(l1)).status, 404, schalter);
    w.env[schalter] = "an";
  }
  assert.equal(w.aufrufe.length, 0);
  assert.deepEqual(w.protokoll(), []);
});

test("Elternabend: Nachfragen zählen nicht erneut und öffnen die Klassenansicht nicht frei; ausgefallenes Fach bleibt als Status", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const zaehler = () => w.protokoll().reduce((n, z) => n + Number(z.zaehler), 0);
  assert.equal((await w.hole(l1, { ende: "/elternabend?nachfrage=1" })).status, 200);
  assert.equal(zaehler(), 1, "das Flag allein genügt nie");
  w.verhalten.rechnet.add("physik");
  const r = await w.hole(l1);
  assert.deepEqual(r.body.faecher, [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "wird-gerechnet" }]);
  assert.equal(zaehler(), 2);
  await w.hole(l1, { ende: "?nachfrage=1" });
  assert.equal(zaehler(), 3, "die Klassenansicht mit Namen ist eine eigene Ansicht");
  w.verhalten.rechnet.clear();
  assert.equal((await w.hole(l1, { ende: "/elternabend?nachfrage=1" })).body.uebung.length, 2);
  assert.equal(zaehler(), 3);
  w.verhalten.ausfall.add("physik");
  assert.deepEqual((await w.hole(l1)).body.faecher[1], { fach: "physik", status: "nicht-erreichbar" });
  w.verhalten.ausfall.add("mathe");
  assert.equal((await w.hole(l1)).status, 503);
});

test("Elternabend: gedrosselt als Ansicht, zusammen mit der Klassenansicht", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  let letzte = await w.hole(l1, { ende: "" });
  for (let i = 0; i < 30 && letzte.status === 200; i++) letzte = await w.hole(l1);
  assert.deepEqual([letzte.status, letzte.body.code], [429, "gedrosselt"]);
  assert.deepEqual([...new Set(w.aufrufe.filter((x) => x.a.pfad === "/drossel").map((x) => (x.a.body as { art: string }).art))], ["ansicht"]);
});

test("Elternabend als PDF: verdeckte Zahlen wie auf der Seite, keine Namen und Kennungen in den Daten der Vorlage, genau ein Eintrag „druck“", () => mitTypst("attrappe", async (typst) => {
  const w = await welt();
  const r = await w.druck(await w.sitzung("l1"), { gruppenKey: KL7B, ueberschrift: "Unser #Halbjahr [x]", unterstuetzen: "", uebung: [{ fach: "mathe", kinder: 99 }] });
  assert.deepEqual([r.status, r.headers.get("content-disposition"), r.headers.get("cache-control")], [200, 'inline; filename="Elternabend-7b.pdf"', "no-store"]);
  const d = typst.daten(), text = JSON.stringify(d);
  assert.deepEqual([d.ueberschrift, d.unterstuetzen], ["Unser #Halbjahr [x]", ""]);
  assert.deepEqual(d.faecher.map((f: { name: string; satz: string }) => [f.name, f.satz]), [["Mathe", "In den letzten 28 Tagen haben mindestens die Hälfte der 12 Kinder geübt."], ["Physik", "In den letzten 28 Tagen haben weniger als 5 der 11 Kinder geübt."]]);
  for (const geheim of [...w.personen, ...Object.values(w.p), "geheim", "Kindname", "Name l1", KL7B]) assert.ok(!text.includes(geheim), geheim);
  assert.deepEqual(w.protokoll(), [{ person_id: w.p.l1, art: "druck", gegenstand: `klasse:${KL7B}`, zaehler: 1 }]);
  assert.deepEqual(typst.reste(), []);
}));
