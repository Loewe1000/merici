// Läuft in einer App (die Routen lesen das Profil über @app): npx tsx --test ../../packages/kern/server/tests/mit-app/uebersicht-bogen.test.ts
// Gesprächsbögen (Paket 18, POST /api/verwaltung/uebersicht/bogen) mit einem Stub-Tor und einer echten Gesamtdatei für das Konto, Muster wie
// uebersicht-koordinator.test.ts: Rechte, Mitgliedschaft jedes gewählten Kindes, Protokoll vor der Antwort, Nachfragen nur mit gleicher Auswahl, Drosselung.
// Die echte App (CSRF-Schutz, Runde 3 mit echtem Fach) prüft kennzahlen-routen.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { FachKind, Gespraechsbogen } from "../../../src/shared/kennzahlen.ts";
import { VERBOTENE_FELDER } from "../../../src/shared/kennzahlen.ts";
import { Drossel } from "../../kennzahlen/drossel.ts";
import { kuerzelDesKindes, pruefeBeleg } from "../../kennzahlen/intern.ts";
import { uebersichtKoordinator, uebersichtRouten } from "../../kennzahlen/uebersicht-routen.ts";
import type { FachTor, TorAnfrage, TorAntwort } from "../../kennzahlen/koordinator.ts";
import { beantrageKlasse, trageKlasseEin, widerrufeKlasse } from "../../konto/klassenlehrkraft.ts";
import { kontoNachLogin, personDerFachPerson } from "../../konto/personen.ts";
import { vergibRecht } from "../../konto/recht.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "../konto-hilfe.ts";
import { echtesTypst, mitTypst, seitenZahl } from "../typst-attrappe.ts";
import { kind as fachKind } from "../uebersicht-hilfe.ts";

const ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";
const KL7B = "uuid:k7b";
const KL8A = "uuid:k8a";
const TEXT_NICHTS = "Dazu gibt es nichts zu sehen.";

async function welt() {
  const env: Record<string, string> = {
    ...KONTO_AN, FAECHER: "mathe,physik", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_VERWALTUNG: "an", KONTO_ADMIN_UUIDS: ADMIN_UUID, KONTO_INTERN: "nur-fuer-den-test-0123456789abcdef",
  };
  const mathe = fachMitKonto(neueGesamtdatei("uebersicht-bogen"), "mathe");
  const roh = rohVon(mathe);
  mathe.exec("CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))");
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, '${KL7B}'), ('c8a', '8a', 8, '${KL8A}')`);
  const login = (userId: string, rolle: "teacher" | "student", uuid = `u-${userId}`) => {
    legeFachPersonAn(mathe, userId, `Name ${userId}`, rolle);
    if (rolle === "teacher") for (const c of ["c7b", "c8a"]) mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES (?, ?, 'teacher', 'iserv')").run(c, userId);
    kontoNachLogin(mathe, { userId, rolle, sub: `s-${userId}`, uuid }, { env: KONTO_AN, jetzt: new Date().toISOString() });
    return personDerFachPerson(roh, "mathe", userId)!;
  };
  const p = {
    admin: login("admin", "teacher", ADMIN_UUID), l1: login("l1", "teacher"), l2: login("l2", "teacher"),
    k1: login("k1", "student"), k2: login("k2", "student"), k3: login("k3", "student"), fremd: login("fremd", "student"),
  };
  const eintrag = trageKlasseEin(roh, { personId: p.l1, gruppenKey: KL7B, von: p.admin, jetzt: Date.now() });

  // Die Fächer: verknüpfte Kinder k1 (beide), k2 (Mathe), k3 (Physik); ohne Konto u1 (Mathe) und u2 (Physik)
  const klasse: Record<string, { personen: string[]; ohne: string[] }> = { mathe: { personen: [p.k1, p.k2], ohne: ["u1"] }, physik: { personen: [p.k1, p.k3], ohne: ["u2"] } };
  const verhalten = { ausfall: new Set<string>(), rechnet: new Set<string>(), zaehlerAus: false, lehrkraftIn: [KL7B, KL8A], liefertMehr: false };
  const aufrufe: { fach: string; a: TorAnfrage }[] = [];
  const drossel = new Drossel();
  const antwort = (status: number, body: unknown, extra: Partial<TorAntwort> = {}): TorAntwort => ({ ok: status < 300 && status > 0, status, body: body as Record<string, unknown> | null, ...extra });
  const tor: FachTor = async (fach, a) => {
    aufrufe.push({ fach, a });
    if (a.pfad === "/drossel") {
      if (verhalten.zaehlerAus) return antwort(0, null, { grund: "zeit" });
      const b = a.body as { person: string; art: "ansicht" | "export"; nachfrage?: boolean; erstatten?: boolean };
      if (b.erstatten) { drossel.erstatte(b.person, b.art); return antwort(200, { erlaubt: true }); }
      const u = drossel.pruefe(b.person, b.art, b.nachfrage);
      return u.erlaubt ? antwort(200, { erlaubt: true }) : antwort(429, null, { retryAfter: u.warteSek });
    }
    if (verhalten.ausfall.has(fach)) return antwort(0, null, { grund: "verbindung" });
    if (a.pfad === "/ferien") return antwort(200, { fach, ferien: [] });
    const { personen, ohne } = klasse[fach]!;
    if (a.pfad.startsWith("/mitglieder/")) {
      const in7b = a.pfad.endsWith(encodeURIComponent(KL7B));
      const mitglieder = in7b ? [...personen.map((x) => ({ person: x, kuerzel: null })), ...ohne.map((u) => ({ person: null, kuerzel: kuerzelDesKindes(fach, u, env) }))] : [{ person: p.fremd, kuerzel: null }];
      return antwort(200, { fach, status: "ok", gruppe: "", mitglieder, nichtUeberIserv: 0, lehrkraftIn: verhalten.lehrkraftIn });
    }
    if (a.pfad === "/personen") {
      const b = a.body as { personen: string[]; kuerzel: string[]; gruppe: string; beleg: string };
      assert.equal(pruefeBeleg(b.beleg, { art: "liste", koordinator: "mathe", gruppen: [b.gruppe], personen: [...b.personen, ...b.kuerzel] }, env), "ok", "der Beleg gilt für genau diese Liste");
      if (verhalten.rechnet.has(fach)) return antwort(202, { fach, status: "wird-gerechnet", kinder: [] });
      const teil = { tage: ["2026-12-10"], staerken: ["A", "B", "C", "D"], luecken: ["E"] };
      const kinder: FachKind[] = [
        ...personen.filter((x) => verhalten.liefertMehr || b.personen.includes(x)).map((x) => fachKind(fach, `${fach}-${x}`, x, `Kind ${x}`, teil)),
        ...ohne.filter((u) => b.kuerzel.includes(kuerzelDesKindes(fach, u, env)!)).map((u) => fachKind(fach, u, null, `Ohne ${u}`, teil)),
      ];
      return antwort(200, { fach, status: kinder.length ? "ok" : "keine-daten", genutzt: { genutzt: true, zuweisungen: 1, kinderMitAktivitaet: 1 }, stand: 1_000, kinder });
    }
    return antwort(404, null);
  };

  const app = new Hono();
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid, env }) });
  });
  const teile = { db: mathe, secure: false, env, fach: "mathe", tor };
  const koordinator = uebersichtKoordinator(teile);
  app.route("/api/konto/uebersicht", uebersichtRouten({ ...teile, koordinator }));
  app.route("/api/verwaltung/uebersicht", uebersichtRouten({ ...teile, koordinator, verwaltung: true }));
  const sitzung = async (userId: keyof typeof p) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person: p[userId], uuid: userId === "admin" ? ADMIN_UUID : `u-${userId}` }) });
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const bogen = async (cookie: string | undefined, body: unknown, o: { nachfrage?: boolean } = {}) => {
    const r = await app.request(`/api/verwaltung/uebersicht/bogen${o.nachfrage ? "?nachfrage=1" : ""}`, {
      method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body),
    });
    return { status: r.status, kopf: r.headers, body: (await r.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  const druck = async (cookie: string | undefined, body: unknown, was = "bogen", basis = "verwaltung") => {
    const r = await app.request(`/api/${basis}/uebersicht/druck/${was}`, { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
    const pdf = r.headers.get("content-type") === "application/pdf";
    return { status: r.status, kopf: r.headers, pdf: pdf ? new Uint8Array(await r.arrayBuffer()) : null, body: (r.headers.get("content-type")?.includes("json") ? await r.json() : {}) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  const protokoll = () => (roh.prepare("SELECT person_id, art, gegenstand, zaehler FROM konto__zugriff ORDER BY gegenstand").all() as { person_id: string; art: string; gegenstand: string; zaehler: number }[]).map((z) => ({ ...z }));
  const datenAufrufe = () => aufrufe.filter((x) => x.a.pfad === "/personen");
  return { app, env, mathe, roh, p, eintrag, verhalten, aufrufe, sitzung, bogen, druck, protokoll, datenAufrufe };
}

type Welt = Awaited<ReturnType<typeof welt>>;
/** abgelehnt heißt immer auch: keine Daten geholt, nichts im Protokoll, keine Namen in der Antwort */
function ohneSpur(w: Welt, r: Awaited<ReturnType<Welt["bogen"]>>, status: number, code: string, was: string) {
  assert.deepEqual([r.status, r.body.code], [status, code], `${was}: ${JSON.stringify(r.body)}`);
  assert.equal(r.body.boegen, undefined, was);
  assert.equal(w.datenAufrufe().length, 0, `${was}: keine Daten geholt`);
  assert.deepEqual(w.protokoll(), [], `${was}: kein Protokolleintrag`);
}

test("Bogen: die eigene Klasse liefert genau die gewählten Kinder in der Reihenfolge der Anfrage, ohne Zwischenspeicher, je Kind eine Protokollzeile", async () => {
  const w = await welt();
  w.verhalten.liefertMehr = true; // ein Fach, das zu viel liefert, darf nichts durchreichen
  const r = await w.bogen(await w.sitzung("l1"), { gruppenKey: KL7B, kinder: ["mathe:u1", w.p.k1] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.kopf.get("cache-control"), "no-store");
  assert.deepEqual(r.body.klasse, { gruppenKey: KL7B, name: "7b", jahrgang: 7 });
  const [u1, k1] = r.body.boegen as Gespraechsbogen[];
  assert.equal(r.body.boegen.length, 2);
  assert.deepEqual([u1!.schluessel, u1!.name, u1!.nurFach, u1!.faecher.map((f) => f.fach)], ["mathe:u1", "Ohne u1", "mathe", ["mathe"]]);
  assert.deepEqual([k1!.schluessel, k1!.nurFach, k1!.faecher.map((f) => f.fach)], [w.p.k1, null, ["mathe", "physik"]]);
  assert.deepEqual(k1!.faecher[0]!.klappt, ["A", "B", "C"], "höchstens 3 Themen");
  const text = JSON.stringify(r.body);
  for (const fremd of [w.p.k2, w.p.k3, "u2"]) assert.ok(!text.includes(fremd), `${fremd} ist nicht gewählt`);
  // Runde 3 fragt nur nach den gewählten Kindern, das Kürzel geht nur an sein Fach
  assert.deepEqual(w.datenAufrufe().map((x) => [x.fach, (x.a.body as { personen: string[] }).personen, (x.a.body as { kuerzel: string[] }).kuerzel.length]), [["mathe", [w.p.k1], 1], ["physik", [w.p.k1], 0]]);
  assert.deepEqual(w.protokoll(), [
    { person_id: w.p.l1, art: "bogen", gegenstand: "kind-fach:mathe:u1", zaehler: 1 }, { person_id: w.p.l1, art: "bogen", gegenstand: `kind:${w.p.k1}`, zaehler: 1 },
  ].sort((a, b) => (a.gegenstand < b.gegenstand ? -1 : 1)));
});

test("Bogen: Feldnamen genau wie im Vertrag, keine verbotenen Felder, keine Aufgabenzahlen, Hinweise oder einzelnen Tage", async () => {
  const w = await welt();
  const r = await w.bogen(await w.sitzung("l1"), { gruppenKey: KL7B, kinder: [w.p.k1] });
  const felder = (x: object) => Object.keys(x).sort();
  assert.deepEqual(felder(r.body), ["boegen", "faecher", "heute", "klasse", "stand", "zeitraum"]);
  const b = r.body.boegen[0];
  assert.deepEqual(felder(b), ["faecher", "name", "nurFach", "ohneDaten", "schluessel", "verlauf"]);
  assert.deepEqual(felder(b.faecher[0]), ["fach", "hausaufgaben", "klappt", "kursLevel", "uebungstage", "weiter"]);
  assert.deepEqual(felder(b.faecher[0].hausaufgaben), ["offen", "puenktlich", "spaet", "versaeumt"]);
  assert.deepEqual(felder(b.verlauf[0]), ["ab", "ferien", "tage"]);
  assert.deepEqual(felder(r.body.faecher[0]), ["fach", "imEinsatz", "stand", "status"]);
  const alle: string[] = [];
  JSON.stringify(r.body, (k, v) => { if (k) alle.push(k); return v; });
  assert.deepEqual(alle.filter((k) => VERBOTENE_FELDER.test(k) || /^(aufgaben|hinweise|runden|richtig|letzte|kennzahlen)/.test(k)), []);
});

test("Bogen: Rechte. Fremd, beantragt, abgelaufen, widerrufen, Einzelkind und schulzahlen öffnen nichts; Plattform-Admin alle Klassen", async () => {
  const fall = async (was: string, vor: (w: Welt) => void, status: number, code: string, wer: "l1" | "l2" = "l2", gruppe = KL7B) => {
    const w = await welt();
    vor(w);
    ohneSpur(w, await w.bogen(await w.sitzung(wer), { gruppenKey: gruppe, kinder: [w.p.k1] }), status, code, was);
  };
  // auch ein Fach-Admin ist auf Konto-Ebene nur eine Lehrkraft ohne Recht an einer Klasse (kennzahlen-routen.test.ts prüft ihn in der echten App)
  await fall("Lehrkraft ohne Recht", () => undefined, 403, "keine-berechtigung");
  await fall("fremde Klasse", () => undefined, 404, "nicht-gefunden", "l1", KL8A);
  await fall("Recht an einer anderen Klasse", (w) => { trageKlasseEin(w.roh, { personId: w.p.l2, gruppenKey: KL8A, von: w.p.admin, jetzt: Date.now() }); }, 404, "nicht-gefunden");
  await fall("beantragt", (w) => { beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, antragstellerName: "L", jetzt: Date.now() }); }, 403, "keine-berechtigung");
  await fall("abgelaufen", (w) => { w.roh.prepare("UPDATE konto__klassenlehrkraft SET gueltig_bis = '2020-09-30T00:00:00.000Z'").run(); }, 403, "keine-berechtigung", "l1");
  await fall("widerrufen", (w) => { widerrufeKlasse(w.roh, w.eintrag.id, Date.now(), w.p.admin); }, 403, "keine-berechtigung", "l1");
  await fall("Einzelkind-Recht an genau diesem Kind", (w) => {
    w.roh.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, gesetzt_am, gueltig_bis) VALUES ('e1', ?, ?, 2026, 'aktiv', ?, '2099-09-30T00:00:00.000Z')").run(w.p.l2, w.p.k1, new Date().toISOString());
  }, 404, "nicht-gefunden");
  await fall("schulzahlen", (w) => { vergibRecht(w.roh, { personId: w.p.l2, recht: "schulzahlen", von: w.p.admin, jetzt: new Date().toISOString() }); }, 404, "nicht-gefunden");
  await fall("Anmeldung zu alt", (w) => { w.roh.prepare("UPDATE konto__zuordnung SET claims_stand = '2020-01-01T00:00:00.000Z'").run(); }, 403, "konto-frisch", "l1");
  await fall("Dauerprüfung: kein Fach sieht die Lehrkraft noch in der Klasse", (w) => { w.verhalten.lehrkraftIn = []; }, 404, "nicht-gefunden", "l1");

  const w = await welt();
  w.verhalten.lehrkraftIn = [];
  const admin = await w.sitzung("admin");
  assert.equal((await w.bogen(admin, { gruppenKey: KL7B, kinder: [w.p.k1] })).status, 200);
  assert.equal((await w.bogen(admin, { gruppenKey: KL8A, kinder: [w.p.fremd] })).status, 200);
  assert.equal((await w.bogen(admin, { gruppenKey: KL8A, kinder: [w.p.k1] })).status, 404, "auch ein Admin bekommt nur Kinder der genannten Klasse");
});

test("Bogen: Kind-Sitzung 403 auch bei kaputtem Körper, ohne Sitzung 403, Schalter aus und Fach-Pfad 404, ungültige Auswahl 400", async () => {
  const w = await welt();
  const kind = await w.sitzung("k1");
  for (const body of [{}, [], { gruppenKey: KL7B, kinder: [] }, { gruppenKey: KL7B, kinder: [w.p.k1] }]) ohneSpur(w, await w.bogen(kind, body), 403, "keine-berechtigung", "Kind-Sitzung");
  ohneSpur(w, await w.bogen(undefined, {}), 403, "konto-anmeldung", "ohne Sitzung");
  const l1 = await w.sitzung("l1");
  const gut = { gruppenKey: KL7B, kinder: [w.p.k1] };
  for (const kinder of [undefined, "x", [], [1], [""], ["x".repeat(251)], Array.from({ length: 61 }, (_, i) => `p${i}`)]) ohneSpur(w, await w.bogen(l1, { gruppenKey: KL7B, kinder }), 400, "ungueltig", JSON.stringify(kinder)?.slice(0, 40) ?? "fehlt");
  ohneSpur(w, await w.bogen(l1, { kinder: [w.p.k1] }), 400, "ungueltig", "ohne Klasse");
  // unter dem Fach-Pfad gibt es die Route gar nicht
  const amFach = await w.app.request("/api/konto/uebersicht/bogen", { method: "POST", headers: { "content-type": "application/json", cookie: l1 }, body: JSON.stringify(gut) });
  assert.equal(amFach.status, 404);
  w.env.KONTO_VERWALTUNG = "aus";
  ohneSpur(w, await w.bogen(l1, gut), 404, "verwaltung-aus", "ohne KONTO_VERWALTUNG");
  Object.assign(w.env, { KONTO_VERWALTUNG: "an", KONTO_UEBERSICHT: "aus" });
  ohneSpur(w, await w.bogen(l1, gut), 404, "uebersicht-aus", "ohne KONTO_UEBERSICHT");
  assert.equal(w.aufrufe.length, 0, "bis hierher wurde kein Fach gefragt");
});

test("Bogen: ein fremdes Kind in der Auswahl ergibt 404 für die ganze Anfrage, immer mit derselben Antwort", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const antworten = [];
  for (const fremd of [w.p.fremd, "gibt-es-nicht", "mathe:u2", "physik:u1", "mathe:fremd", "musik:u1", `mathe:${w.p.k1}`]) {
    const r = await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, fremd] });
    ohneSpur(w, r, 404, "nicht-gefunden", fremd);
    antworten.push(JSON.stringify(r.body));
  }
  assert.deepEqual([...new Set(antworten)], [JSON.stringify({ code: "nicht-gefunden", error: TEXT_NICHTS })]);
});

test("Bogen: ist ein Fach ausgefallen, bleiben prüfbare Kinder möglich; ein nicht prüfbares ergibt 503, ein sicher fremdes 404", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  w.verhalten.ausfall.add("physik");
  ohneSpur(w, await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k3] }), 503, "ueberlastet", "k3 steht nur in Physik");
  ohneSpur(w, await w.bogen(l1, { gruppenKey: KL7B, kinder: ["physik:u2"] }), 503, "ueberlastet", "nicht verknüpft in Physik");
  ohneSpur(w, await w.bogen(l1, { gruppenKey: KL7B, kinder: ["physik:u2", "mathe:weg"] }), 404, "nicht-gefunden", "Mathe hat geantwortet und kennt das Kind nicht");
  const r = await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, "mathe:u1"] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.faecher.map((f: { fach: string; status: string }) => [f.fach, f.status]), [["mathe", "ok"], ["physik", "nicht-erreichbar"]]);
  assert.deepEqual(r.body.boegen.map((b: Gespraechsbogen) => b.faecher.map((f) => f.fach)), [["mathe"], ["mathe"]]);
  w.verhalten.ausfall.add("mathe");
  assert.equal((await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1] })).status, 503);
});

test("Bogen: „wird-gerechnet“ steht sofort im Protokoll; eine Nachfrage zählt nur mit derselben Klasse und Auswahl nicht erneut", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  w.verhalten.rechnet.add("physik");
  const zaehler = (p: string) => w.protokoll().find((z) => z.gegenstand === `kind:${p}`)?.zaehler ?? 0;
  const gezaehlt = () => w.aufrufe.filter((x) => x.a.pfad === "/drossel" && !(x.a.body as { nachfrage: boolean }).nachfrage).length;
  const erste = await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2] });
  assert.equal(erste.body.faecher[1].status, "wird-gerechnet");
  assert.deepEqual([zaehler(w.p.k1), zaehler(w.p.k2), gezaehlt()], [1, 1, 1], "die erste Antwort enthält schon Namen");
  await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k2, w.p.k1] }, { nachfrage: true });
  assert.deepEqual([zaehler(w.p.k1), zaehler(w.p.k2), gezaehlt()], [1, 1, 1], "gleiche Auswahl, Reihenfolge egal");
  // ein weiteres Kind oder eine kleinere Auswahl ist eine neue Anfrage: protokolliert und gedrosselt
  await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2, "mathe:u1"] }, { nachfrage: true });
  assert.deepEqual([zaehler(w.p.k1), zaehler(w.p.k2), gezaehlt()], [2, 2, 2]);
  assert.ok(w.protokoll().some((z) => z.gegenstand === "kind-fach:mathe:u1"), "das nachgeladene Kind steht im Protokoll");
  await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1] }, { nachfrage: true });
  assert.equal(zaehler(w.p.k1), 3);
  // fertig: die letzte Nachfrage beendet den Auftrag
  w.verhalten.rechnet.clear();
  await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2] }, { nachfrage: true });
  assert.equal(zaehler(w.p.k1), 3);
  await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2] }, { nachfrage: true });
  assert.equal(zaehler(w.p.k1), 4);
});

test("Bogen: lässt sich eine Protokollzeile nicht schreiben, gibt es 503 ohne Daten, und keine der Zeilen bleibt stehen", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  w.roh.exec("CREATE TRIGGER test_sperre BEFORE INSERT ON konto__zugriff WHEN NEW.gegenstand LIKE 'kind-fach:%' BEGIN SELECT RAISE(ABORT, 'gesperrt'); END");
  const fehler = console.error;
  console.error = () => {};
  try {
    const r = await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, "mathe:u1"] });
    assert.deepEqual([r.status, r.body.code, r.body.boegen], [503, "ueberlastet", undefined]);
    assert.ok(!JSON.stringify(r.body).includes("Kind "), "kein Name");
    assert.deepEqual(w.protokoll(), [], "eine Transaktion: auch die Zeile von k1 gilt nicht");
    // auch eine Nachfrage kommt danach nicht ohne Eintrag an die Daten
    assert.equal((await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, "mathe:u1"] }, { nachfrage: true })).status, 503);
  } finally { console.error = fehler; }
  w.roh.exec("DROP TRIGGER test_sperre");
  assert.equal((await w.bogen(l1, { gruppenKey: KL7B, kinder: [w.p.k1, "mathe:u1"] })).status, 200);
});

test("Bogen: Drosselung. Ein Kind zählt als Ansicht, mehrere einmal als Export; ohne Zähler läuft ein Kind weiter, mehrere sind 503", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const eins = { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k1] };
  const zwei = { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2] };
  await w.bogen(l1, eins);
  await w.bogen(l1, zwei);
  assert.deepEqual(w.aufrufe.filter((x) => x.a.pfad === "/drossel").map((x) => (x.a.body as { art: string }).art), ["ansicht", "export"]);
  w.verhalten.zaehlerAus = true;
  assert.equal((await w.bogen(l1, eins)).status, 200);
  const vorher = w.protokoll();
  assert.equal((await w.bogen(l1, zwei)).status, 503);
  assert.deepEqual(w.protokoll(), vorher);
  w.verhalten.zaehlerAus = false;
  // ein Ausfall der Fächer verbraucht keinen der 30 Exporte je Stunde
  w.verhalten.ausfall = new Set(["mathe", "physik"]);
  for (let i = 0; i < 35; i++) assert.equal((await w.bogen(l1, zwei)).status, 503);
  w.verhalten.ausfall.clear();
  for (let i = 0; i < 29; i++) assert.equal((await w.bogen(l1, zwei)).status, 200, `Aufruf ${i + 2}`);
  const zu = await w.bogen(l1, zwei);
  assert.deepEqual([zu.status, zu.body.code], [429, "gedrosselt"]);
  assert.ok(Number(zu.kopf.get("retry-after")) >= 1);
});

// --- Druck als PDF (POST /druck/…) ------------------------------------------------------------------------------------------------------------------------

/** Zeichen mit Bedeutung in Typst, dazu Umbruch und Anführungszeichen */
const SONDER = '# $ [ ] * _ @ \\ ` < > ~ " #panic("x") #read("daten.json") // /* $x^2$ <a> @b';

test("Druck: Zahlen kommen vom Server, vom Browser nur Auswahl, Schalter und Texte; genau ein Eintrag „druck“, nichts bleibt liegen", () => mitTypst("attrappe", async (typst) => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const bemerkung = `${SONDER}\nZweite Zeile`;
  const r = await w.druck(l1, {
    gruppenKey: KL7B, kinder: [w.p.k1], bloecke: { verlauf: false, kind: true }, datum: "20.1.27", boegen: [{ name: "Erfunden", uebungstage: 99 }],
    aenderungen: { [w.p.k1]: { themen: { "klappt:mathe": ["Rechnet *sicher* [#x]"] }, bemerkung, vereinbarungen: "" } },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(["content-type", "cache-control", "content-disposition", "x-content-type-options"].map((k) => r.kopf.get(k)), ["application/pdf", "no-store", 'inline; filename="Gespraechsbogen-7b.pdf"', "nosniff"]);
  const d = typst.daten(), b = d.boegen[0];
  assert.equal(d.boegen.length, 1);
  assert.deepEqual([b.name, b.kopf.at(-1), b.kind, b.verlauf], [`Kind ${w.p.k1}`.replace(/\S{15}(?=\S)/g, "$&\u200b"), ["Gespräch am", "20.01.2027"], true, null]);
  assert.equal(b.bemerkung.replaceAll("\u200b", ""), bemerkung, "Sonderzeichen bleiben Text");
  assert.deepEqual(b.themen[0].faecher.map((f: { fach: string; themen: string[] }) => [f.fach, f.themen]), [["Mathe", ["Rechnet *sicher* [#x]"]], ["Physik", ["A", "B", "C"]]]);
  assert.doesNotMatch(JSON.stringify(d), /Erfunden|"99"/);
  // ohne vorherigen Aufruf der Seite kommt die Zeile des Bogens dazu, beim zweiten Druck zählt nur der Druck
  const zeilen = (n: number) => [{ person_id: w.p.l1, art: "bogen", gegenstand: `kind:${w.p.k1}`, zaehler: 1 }, { person_id: w.p.l1, art: "druck", gegenstand: `klasse:${KL7B}`, zaehler: n }];
  assert.deepEqual(w.protokoll(), zeilen(1));
  assert.equal((await w.druck(l1, { gruppenKey: KL7B, kinder: [w.p.k1] })).status, 200);
  assert.deepEqual(w.protokoll(), zeilen(2));
  assert.deepEqual(typst.reste(), []);
  // mehrere Kinder: ein PDF, ein Eintrag
  const alle = await w.druck(l1, { gruppenKey: KL7B, kinder: ["mathe:u1", w.p.k1] });
  assert.equal(alle.kopf.get("content-disposition"), 'inline; filename="Gespraechsboegen-7b.pdf"');
  assert.equal(typst.daten().boegen.length, 2);
  assert.equal(w.protokoll().find((z) => z.art === "druck")!.zaehler, 3);
}));

test("Druck: dieselben Rechte wie die Seite, ungültige Angaben und der Fach-Pfad ergeben nie ein PDF", () => mitTypst("attrappe", async (typst) => {
  const w = await welt();
  const l1 = await w.sitzung("l1"), k1 = w.p.k1;
  const nie = async (was: string, r: ReturnType<Welt["druck"]>, status: number) => { const x = await r; assert.deepEqual([x.status, x.pdf], [status, null], `${was}: ${JSON.stringify(x.body)}`); return x; };
  const gut = { gruppenKey: KL7B, kinder: [k1] };
  for (const was of ["bogen", "elternabend", "klasse"]) {
    await nie(`${was} ohne Sitzung`, w.druck(undefined, gut, was), 403);
    await nie(`${was} Kind-Sitzung`, w.druck(await w.sitzung("k1"), gut, was), 403);
    await nie(`${was} Lehrkraft ohne Recht`, w.druck(await w.sitzung("l2"), gut, was), 403);
    await nie(`${was} fremde Klasse`, w.druck(l1, { ...gut, gruppenKey: KL8A }, was), 404);
  }
  await nie("Kind einer anderen Klasse", w.druck(l1, { ...gut, kinder: [w.p.fremd] }), 404);
  await nie("Schule ohne Recht", w.druck(l1, {}, "schule"), 404);
  assert.equal((await w.druck(l1, gut, "bogen", "konto")).status, 404, "Gesprächsbögen nur in der Verwaltung");
  assert.equal((await w.druck(l1, gut, "elternabend", "konto")).status, 404);
  assert.equal((await w.druck(l1, { gegenstand: "klasse", gruppenKey: KL7B }, "")).status, 404, "die alte Zählroute gibt es nicht mehr");
  for (const [was, mehr] of Object.entries({
    "Bemerkung zu lang": { aenderungen: { [k1]: { bemerkung: "x".repeat(501) } } }, "Thema zu lang": { aenderungen: { [k1]: { themen: { "klappt:mathe": ["x".repeat(241)] } } } },
    "zu viele Themen": { aenderungen: { [k1]: { themen: { "klappt:mathe": ["a", "b", "c", "d", "e"] } } } }, "unbekanntes Fach": { aenderungen: { [k1]: { themen: { "klappt:kunst": ["a"] } } } },
    "Text für ein nicht gewähltes Kind": { aenderungen: { [w.p.k2]: { bemerkung: "x" } } }, "unbekannter Block": { bloecke: { geheim: true } }, "Text ist keine Zeichenkette": { aenderungen: { [k1]: { bemerkung: { a: 1 } } } },
    "Name für ein nicht gewähltes Kind": { namen: { [w.p.k2]: "x" } }, "keine Kinder": { kinder: [] }, "zu viele Kinder": { kinder: Array.from({ length: 61 }, (_, i) => `p${i}`) },
  })) await nie(was, w.druck(l1, { ...gut, ...mehr }), 400);
  await nie("unbekannte Ansicht", w.druck(l1, { gruppenKey: KL7B, ansicht: "alles" }, "klasse"), 400);
  await nie("Überschrift zu lang", w.druck(l1, { gruppenKey: KL7B, ueberschrift: "x".repeat(61) }, "elternabend"), 400);
  w.env.KONTO_VERWALTUNG = "";
  w.env.KONTO_UEBERSICHT = "";
  for (const was of ["bogen", "elternabend", "klasse", "kind", "schule"]) await nie(`Schalter aus, ${was}`, w.druck(l1, gut, was), 404);
  assert.equal(typst.laeufe(), 0);
  assert.deepEqual(w.protokoll(), []);
}));

test("Druck: rechnet ein Fach, sind es zu wenige Kinder oder scheitert Typst, gibt es kein PDF und keinen Eintrag; der Text steht nie im Protokoll des Servers", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const gut = { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2], aenderungen: { [w.p.k1]: { bemerkung: "Geheimer Text" } } };
  await mitTypst("attrappe", async (typst) => {
    w.verhalten.rechnet.add("physik");
    assert.deepEqual([(await w.druck(l1, gut)).status, (await w.druck(l1, gut, "klasse")).status], [409, 409]);
    w.verhalten.rechnet.clear();
    // Schutzschwelle des Klassenblatts: die Klasse hat hier nur zwei, drei Kinder je Fach
    const wenige = await w.druck(l1, { gruppenKey: KL7B }, "elternabend");
    assert.deepEqual([wenige.status, wenige.body.code], [409, "zu-wenige"]);
    assert.equal(typst.laeufe(), 0);
  });
  await mitTypst("fehler", async (typst) => {
    const echt = console.error, zeilen: string[] = [];
    console.error = (...x: unknown[]) => { zeilen.push(x.join(" ")); };
    try {
      const r = await w.druck(l1, gut);
      assert.deepEqual([r.status, r.body.error], [500, "Das PDF konnte nicht erstellt werden. Bitte später noch einmal versuchen."]);
    } finally { console.error = echt; }
    assert.deepEqual(zeilen.filter((z) => z.includes("uebersichtdruck")), ["[uebersichtdruck] Typst fehlgeschlagen: uebersicht-bogen.typ:3:4"]);
    assert.doesNotMatch(zeilen.join("\n"), /Geheim/);
    assert.deepEqual(typst.reste(), []);
  });
  assert.deepEqual(w.protokoll(), []);
  // kein Eintrag möglich: kein PDF
  await mitTypst("attrappe", async () => {
    w.roh.exec("CREATE TRIGGER zu BEFORE INSERT ON konto__zugriff BEGIN SELECT RAISE(ABORT, 'zu'); END");
    const echt = console.error;
    console.error = () => undefined;
    try { assert.deepEqual([(await w.druck(l1, gut)).status, (await w.druck(l1, gut)).pdf], [503, null]); } finally { console.error = echt; }
  });
});

test("Druck mehrerer Bögen: Anfragen mit einem fremden Kind zählen zu den 30 Exporten je Stunde, „wird gerechnet“ und Fehler des Servers nicht", () => mitTypst("attrappe", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const gut = { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2] };
  w.verhalten.rechnet.add("physik");
  for (let i = 0; i < 31; i++) assert.equal((await w.druck(l1, gut)).status, 409);
  w.verhalten.rechnet.clear();
  w.verhalten.ausfall = new Set(["mathe", "physik"]);
  for (let i = 0; i < 31; i++) assert.equal((await w.druck(l1, gut)).status, 503);
  w.verhalten.ausfall.clear();
  for (let i = 0; i < 30; i++) assert.equal((await w.druck(l1, { ...gut, kinder: [w.p.k1, w.p.fremd] })).status, 404, String(i));
  assert.equal((await w.druck(l1, gut)).status, 429);
}));

test("Druck: höchstens zwei PDFs zugleich, das dritte bekommt eine Meldung", () => mitTypst("attrappe", async () => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const stand = (await Promise.all([1, 2, 3, 4].map(() => w.druck(l1, { gruppenKey: KL7B, kinder: [w.p.k1] })))).map((r) => r.status);
  assert.ok(stand.filter((x) => x === 200).length >= 2 && stand.every((x) => x === 200 || x === 503), stand.join());
  assert.ok(stand.includes(503), stand.join());
  assert.equal((await w.druck(l1, { gruppenKey: KL7B, kinder: [w.p.k1] })).status, 200, "danach ist wieder Platz");
}));

test("Druck mit echtem Typst: Seiten je Kind, Sonderzeichen und Zeichen ohne Sinn brechen nichts, alle Ansichten", { skip: echtesTypst ? false : "typst nicht installiert" }, () => mitTypst("echt", async (typst) => {
  const w = await welt();
  const l1 = await w.sitzung("l1");
  const voll = (kind: string) => ({ [kind]: { bemerkung: SONDER, vereinbarungen: "\u202eabc\u0000 \ud800 😀", themen: { "weiter:mathe": [SONDER.slice(0, 80)] } } });
  const einer = await w.druck(l1, { gruppenKey: KL7B, kinder: [w.p.k1], aenderungen: voll(w.p.k1) });
  assert.deepEqual([einer.status, seitenZahl(einer.pdf!)], [200, 1]);
  const drei = await w.druck(l1, { gruppenKey: KL7B, kinder: [w.p.k1, w.p.k2, "mathe:u1"] });
  assert.deepEqual([drei.status, seitenZahl(drei.pdf!)], [200, 3]);
  for (const ansicht of ["hinweise", "matrix", "zusammenfassung"]) assert.equal((await w.druck(l1, { gruppenKey: KL7B, ansicht }, "klasse")).status, 200, ansicht);
  assert.deepEqual(typst.reste(), []);
}));
