// Läuft in einer App (die Routen lesen das Profil über @app): npx tsx --test ../../packages/kern/server/tests/mit-app/uebersicht-koordinator.test.ts
// Koordinator und Routen der fachübergreifenden Ansichten (Paket 11a) einzeln mit einem Stub-Tor: ohne Verteiler und ohne Worker, mit einer echten
// Gesamtdatei für das Konto (Sitzung, Rechte, Zugriffsprotokoll) und einer echten Drosselung hinter dem Tor.
// Geprüft wird, was die Tests mit vier Workern (merici-alle.test.ts) nur grob sehen: Cookie-Weitergabe (nur das Konto-Cookie), Drosselung mit
// 429 und Retry-After, Ausfall des Zählers (Ansicht fail-open, Export 503), Dauerprüfung 404, der Beleg „Anker: Fach X“, Nachfragen zu „wird-gerechnet“
// (gelten nur nach einer Antwort mit „wird-gerechnet“), Konto-Personen nach merged_into, Kind-Sitzung 403 und das Tor zu den Fächern.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { FachKind, FachSchule, KinderAntwort, MitgliederAntwort, AnkerAntwort, UebersichtStatus } from "../../../src/shared/kennzahlen.ts";
import { Drossel } from "../../kennzahlen/drossel.ts";
import { ANKER_KOPF, BELEG_KOPF, INTERN_KOPF, KOORDINATOR_KOPF, pruefeBeleg } from "../../kennzahlen/intern.ts";
import { Koordinator, NACHFRAGE_FRIST_MS, NACHFRAGE_MAX, erzeugeTor, klassenDesKindes, type FachTor, type TorAnfrage, type TorAntwort } from "../../kennzahlen/koordinator.ts";
import { uebersichtRouten } from "../../kennzahlen/uebersicht-routen.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../../konto/personen.ts";
import { beantrageKlasse, trageKlasseEin } from "../../konto/klassenlehrkraft.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { HttpError } from "../../errors.ts";
import type { FachDatabase } from "../../fach-db/fach-database.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "../konto-hilfe.ts";
import { kind as fachKind } from "../uebersicht-hilfe.ts";
import { mitTypst } from "../typst-attrappe.ts";

const ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";
const KL7B = "uuid:k7b";
const GEHEIM = "nur-fuer-den-test-0123456789abcdef";
const ENV: Record<string, string> = { ...KONTO_AN, FAECHER: "mathe,physik", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_ADMIN_UUIDS: ADMIN_UUID, KONTO_INTERN: GEHEIM };

interface Aufruf { fach: string; a: TorAnfrage }

/** Was die Fächer in diesem Test antworten; die Tests stellen es um */
interface Verhalten {
  /** Fächer, die nicht antworten */
  ausfall: Set<string>;
  /** Fächer, die für die Daten „wird-gerechnet“ melden */
  rechnet: Set<string>;
  /** Klassen der Lehrkraft, die das Fach noch als Mitglied sieht (Dauerprüfung) */
  lehrkraftIn: Record<string, string[]>;
  /** Antwort der Anker-Runde je Fach */
  anker: Record<string, "ja" | "nein" | "keine-daten">;
  /** Klassen, die das Fach in der Anker-Runde zum Kind meldet (fehlt: Feld fehlt; echte Fächer senden es bei „ja“ über den Klassenweg immer) */
  ankerGruppen: Record<string, string[]>;
  /** Der Zähler der Drosselung (erstes Fach) antwortet nicht */
  zaehlerAus: boolean;
}

function stubTor(personVonKind: string, uhr: () => number) {
  const aufrufe: Aufruf[] = [];
  const drossel = new Drossel(uhr);
  const verhalten: Verhalten = {
    ausfall: new Set(), rechnet: new Set(), lehrkraftIn: { mathe: [KL7B], physik: [KL7B] }, anker: { mathe: "ja", physik: "ja" }, ankerGruppen: { mathe: [KL7B], physik: [KL7B] }, zaehlerAus: false,
  };
  const antwort = (status: number, body: Record<string, unknown> | null, extra: Partial<TorAntwort> = {}): TorAntwort => ({ ok: status >= 200 && status < 300, status, body, ...extra });
  const kinder = (fach: string, personen: readonly string[]): FachKind[] => personen.map((p) => fachKind(fach, `${fach}-${p}`, p, "Kim Kind", { tage: ["2026-12-10"] }));
  const tor: FachTor = async (fach, a) => {
    aufrufe.push({ fach, a });
    if (verhalten.ausfall.has(fach)) return antwort(0, null, { grund: "verbindung" });
    if (a.pfad === "/drossel") {
      if (verhalten.zaehlerAus) return antwort(0, null, { grund: "zeit" });
      const b = a.body as { person: string; art: "ansicht" | "live" | "export"; nachfrage: boolean; erstatten?: boolean };
      if (b.erstatten) { drossel.erstatte(b.person, b.art); return antwort(200, { erlaubt: true }); }
      const u = drossel.pruefe(b.person, b.art, b.nachfrage);
      return u.erlaubt ? antwort(200, { ok: true }) : antwort(429, null, { retryAfter: u.warteSek });
    }
    if (a.pfad === "/ferien") return antwort(200, { fach, ferien: [] });
    if (a.pfad.startsWith("/mitglieder/")) {
      const m: MitgliederAntwort = { fach, status: "ok", gruppe: decodeURIComponent(a.pfad.slice("/mitglieder/".length)), mitglieder: [{ person: personVonKind, kuerzel: null }], nichtUeberIserv: 0, lehrkraftIn: verhalten.lehrkraftIn[fach] ?? [] };
      return antwort(200, m as unknown as Record<string, unknown>);
    }
    if (a.pfad === "/personen") {
      const personen = (a.body as { personen: string[] }).personen;
      const rechnet = verhalten.rechnet.has(fach);
      const k: KinderAntwort = rechnet ? { fach, status: "wird-gerechnet", kinder: [] } : { fach, status: "ok", genutzt: { genutzt: true, zuweisungen: 2, kinderMitAktivitaet: 1 }, stand: 1_000, kinder: kinder(fach, personen) };
      return antwort(rechnet ? 202 : 200, k as unknown as Record<string, unknown>);
    }
    if (a.pfad.startsWith("/kind-fach/")) {
      if (a.query?.modus === "anker") return antwort(200, { fach, status: "ok", anker: "ja", lehrkraftIn: verhalten.lehrkraftIn[fach] ?? [], gruppen: [KL7B] });
      return antwort(200, { fach, status: "ok", genutzt: { genutzt: true, zuweisungen: 2, kinderMitAktivitaet: 1 }, stand: 1_000, kinder: kinder(fach, ["x"]) });
    }
    if (a.pfad.startsWith("/kind/")) {
      const person = decodeURIComponent(a.pfad.slice("/kind/".length));
      if (a.query?.modus === "anker") {
        const gruppen = verhalten.ankerGruppen[fach];
        const k: AnkerAntwort = { fach, status: "ok", anker: verhalten.anker[fach] ?? "keine-daten", lehrkraftIn: verhalten.lehrkraftIn[fach] ?? [], ...(gruppen ? { gruppen } : {}) };
        return antwort(200, k as unknown as Record<string, unknown>);
      }
      const rechnet = verhalten.rechnet.has(fach);
      const k: KinderAntwort = rechnet ? { fach, status: "wird-gerechnet", kinder: [] } : { fach, status: "ok", genutzt: { genutzt: true, zuweisungen: 2, kinderMitAktivitaet: 1 }, stand: 1_000, kinder: kinder(fach, [personVonKind || person]) };
      return antwort(rechnet ? 202 : 200, k as unknown as Record<string, unknown>);
    }
    if (a.pfad === "/schule") {
      if (verhalten.rechnet.has(fach)) return antwort(202, { fach, status: "wird-gerechnet" });
      const leer: FachSchule = { fach, zeitraum: { von: "2025-12-15", bis: "2026-12-14" }, stufe: a.query?.stufe === "2" ? 2 : 1, klassen: [], klassenZahl: { gesamt: 0, imEinsatz: 0 } };
      return antwort(200, { fach, status: "ok", stand: 1_000, schule: leer });
    }
    if (a.pfad === "/namen") return antwort(200, { fach, namen: {} });
    return antwort(404, null);
  };
  return { tor, aufrufe, verhalten, drossel };
}

async function welt() {
  const datei = neueGesamtdatei("uebersicht-koordinator");
  const mathe = fachMitKonto(datei, "mathe");
  const roh = rohVon(mathe);
  const uhr = { versatz: 0 };
  const jetzt = () => Date.now() + uhr.versatz;
  mathe.exec("CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))");
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, '${KL7B}')`);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student"; name?: string }) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, l.name ?? `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: new Date().toISOString() });
    return personDerFachPerson(roh, db.fach, userId)!;
  };
  const mitglied = (userId: string, rolle: "teacher" | "student") => mathe.prepare("INSERT OR REPLACE INTO memberships (class_id, user_id, role, source) VALUES ('c7b', ?, ?, 'iserv')").run(userId, rolle);
  mitglied("l1", "teacher");
  mitglied("k1", "student");
  const p = {
    ta: login(mathe, "ta", { rolle: "teacher", uuid: ADMIN_UUID, name: "Anna Admin" }),
    l1: login(mathe, "l1", { rolle: "teacher", uuid: "u-l1", name: "Lena Lehrer" }),
    /** zweite Konto-Person der Lehrkraft, später in l1 zusammengeführt */
    l1alt: login(mathe, "l1alt", { rolle: "teacher", uuid: "u-l1alt", name: "Lena Lehrer" }),
    l2: login(mathe, "l2", { rolle: "teacher", uuid: "u-l2", name: "Lars Lehrer" }),
    k1: login(mathe, "k1", { uuid: "u-k1", name: "Kim Kind" }),
    k1alt: login(mathe, "k1alt", { uuid: "u-k1alt", name: "Kim Kind" }),
  };
  // die Klasse ins Konto: Lehrkraft-Login nach der Mitgliedschaft (schreibt konto__klasse)
  kontoNachLogin(mathe, { userId: "l1", rolle: "teacher", sub: "s-l1", uuid: "u-l1" }, { env: KONTO_AN, jetzt: new Date().toISOString() });
  trageKlasseEin(roh, { personId: p.l1, gruppenKey: KL7B, von: p.ta, jetzt: Date.now() });

  const stub = stubTor(p.k1, jetzt);
  const app = new Hono();
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env: ENV }) });
  });
  app.route("/api/konto/uebersicht", uebersichtRouten({ db: mathe, secure: false, env: ENV, fach: "mathe", tor: stub.tor, uhr: jetzt }));
  const sitzung = async (person: string, uuid: string | null) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const ruf = (pfad: string, o: { cookie?: string; methode?: string; body?: unknown; kopf?: Record<string, string> } = {}) =>
    app.request(`/api/konto/uebersicht${pfad}`, {
      method: o.methode ?? "GET",
      headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json", origin: "http://localhost" } : {}), ...(o.kopf ?? {}) },
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
    });
  const zaehler = (person: string, art: string, gegenstand: string): number => {
    const z = roh.prepare("SELECT zaehler FROM konto__zugriff WHERE person_id = ? AND art = ? AND gegenstand = ?").get(person, art, gegenstand) as { zaehler: number } | undefined;
    return z?.zaehler ?? 0;
  };
  const drosselAufrufe = () => stub.aufrufe.filter((x) => x.a.pfad === "/drossel").map((x) => (x.a.body as { nachfrage: boolean }).nachfrage);
  return { mathe, roh, p, uhr, stub, app, sitzung, ruf, zaehler, drosselAufrufe };
}

const klasse = encodeURIComponent(KL7B);
const KLASSE_PFAD = `/klasse/${klasse}`;
const status = async (r: Response) => ({ status: r.status, body: (await r.json()) as Record<string, any> }); // eslint-disable-line @typescript-eslint/no-explicit-any

test("Cookie-Weitergabe: an die Fächer geht nur das Konto-Cookie, nie ein Fach-Cookie; ohne Konto-Cookie 403 und kein Aufruf", async () => {
  const w = await welt();
  // nur Fach-Cookies (sie werden nie gelesen): 403 mit Code, kein Teilaufruf
  const nur = await status(await w.ruf(KLASSE_PFAD, { cookie: "mm_session=aaaa; ae_session=bbbb; nutrotto_session=cccc; mu_session=dddd" }));
  assert.equal(nur.status, 403);
  assert.equal(nur.body.code, "konto-anmeldung");
  assert.equal(w.stub.aufrufe.length, 0, "ohne Konto-Sitzung wird kein Fach gefragt");

  const konto = await w.sitzung(w.p.l1, "u-l1");
  const r = await status(await w.ruf(KLASSE_PFAD, { cookie: `${konto}; mm_session=aaaa; ae_session=bbbb; mu_session=dddd` }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const teil = w.stub.aufrufe.filter((x) => x.a.pfad !== "/drossel");
  assert.ok(teil.length >= 4, "Runde 1 und Runde 3 je Fach");
  for (const x of teil) {
    assert.equal(x.a.header?.cookie, konto, `${x.fach} ${x.a.pfad}: genau das Konto-Cookie`);
    assert.doesNotMatch(JSON.stringify(x.a.header), /mm_session|ae_session|nutrotto_session|mu_session/);
  }
  // der Zähler der Drosselung bekommt gar kein Cookie (nur Person und Art)
  assert.ok(w.stub.aufrufe.filter((x) => x.a.pfad === "/drossel").every((x) => x.a.header === undefined));
  // die Antwort setzt nie ein Cookie (es entsteht keine Fach-Sitzung)
  const res = await w.ruf(KLASSE_PFAD, { cookie: konto });
  assert.doesNotMatch(res.headers.get("set-cookie") ?? "", /session/);
});

test("Drosselung: 20 Ansichten je Minute, dann 429 mit Retry-After im Kopf und im Körper; der Zähler läuft im ersten Fach", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  for (let i = 0; i < 20; i++) assert.equal((await w.ruf(KLASSE_PFAD, { cookie: konto })).status, 200, `Aufruf ${i + 1}`);
  const zu = await w.ruf(KLASSE_PFAD, { cookie: konto });
  assert.equal(zu.status, 429);
  const warte = Number(zu.headers.get("retry-after"));
  assert.ok(Number.isInteger(warte) && warte >= 1 && warte <= 60, `Retry-After ${warte}`);
  const b = await zu.json();
  assert.equal(b.code, "gedrosselt");
  assert.equal(b.retryAfter, warte, "die Oberfläche liest die Wartezeit aus dem Körper");
  assert.ok(w.stub.aufrufe.filter((x) => x.a.pfad === "/drossel").every((x) => x.fach === "mathe"), "gezählt wird immer im ersten Fach");
  // eine 429-Antwort fragt kein Fach nach Daten
  const vorher = w.stub.aufrufe.length;
  await w.ruf(KLASSE_PFAD, { cookie: konto });
  assert.equal(w.stub.aufrufe.length - vorher, 1, "nur die Frage an den Zähler");
  // eine andere Lehrkraft ist unabhängig davon
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  assert.equal((await w.ruf(KLASSE_PFAD, { cookie: admin })).status, 200);
});

test("Ausfall des Zählers: Ansichten laufen weiter (Notzähler mit derselben Grenze), ein Export wird mit 503 abgelehnt", async () => {
  const w = await welt();
  w.stub.verhalten.zaehlerAus = true;
  const konto = await w.sitzung(w.p.l1, "u-l1");
  for (let i = 0; i < 20; i++) assert.equal((await w.ruf(KLASSE_PFAD, { cookie: konto })).status, 200, `Aufruf ${i + 1} ohne Zähler`);
  const zu = await w.ruf(KLASSE_PFAD, { cookie: konto });
  assert.equal(zu.status, 429, "auch ohne den Zähler im ersten Fach gilt die Grenze (lokaler Notzähler)");
  assert.ok(Number(zu.headers.get("retry-after")) >= 1);
  // Export: fail-closed
  const k = new Koordinator({ tor: w.stub.tor, eigenesFach: "mathe", env: ENV });
  await assert.rejects(() => k.drosseln(w.p.l1, "export", false), (e: unknown) => e instanceof HttpError && e.status === 503 && (e.extra as { code?: string })?.code === "ueberlastet");
  // der Zähler ist wieder da: der Export läuft
  w.stub.verhalten.zaehlerAus = false;
  assert.equal(await k.drosseln(w.p.l1, "export", false), null);
});

test("Dauerprüfung: sieht kein Fach die Lehrkraft noch als Lehrkraft der Klasse, gibt es 404; ein Fach genügt", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [] };
  const weg = await status(await w.ruf(KLASSE_PFAD, { cookie: konto }));
  assert.equal(weg.status, 404);
  assert.equal(weg.body.code, "nicht-gefunden");
  assert.equal(w.stub.aufrufe.filter((x) => x.a.pfad === "/personen").length, 0, "es werden keine Daten geholt");
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [KL7B] };
  assert.equal((await w.ruf(KLASSE_PFAD, { cookie: konto })).status, 200);
  // Kind über den Klassenweg: dieselbe Prüfung mit den Klassen des Rechts
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [] };
  assert.equal((await w.ruf(`/kind/${w.p.k1}`, { cookie: konto })).status, 404);
  w.stub.verhalten.lehrkraftIn = { mathe: [KL7B], physik: [] };
  assert.equal((await w.ruf(`/kind/${w.p.k1}`, { cookie: konto })).status, 200);
  // Plattform-Admins haben keine Klassen: für sie gibt es die Dauerprüfung nicht
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [] };
  assert.equal((await w.ruf(KLASSE_PFAD, { cookie: admin })).status, 200);
});

test("Verknüpftes Kind, Lehrkraft mit zwei Klassenleitungen: aus der Klasse des Kindes entfernt gibt es 404 für Ansicht und Druck, die andere Klasse zählt nicht; Mitgliedschaft nur in einem anderen Fach genügt", () => mitTypst("attrappe", async () => {
  const w = await welt();
  const KL7C = "uuid:k7c";
  w.mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7c', '7c', 7, '${KL7C}')`);
  w.mathe.exec("INSERT INTO memberships (class_id, user_id, role, source) VALUES ('c7c', 'l1', 'teacher', 'iserv')");
  kontoNachLogin(w.mathe, { userId: "l1", rolle: "teacher", sub: "s-l1", uuid: "u-l1" }, { env: KONTO_AN, jetzt: new Date().toISOString() });
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: KL7C, von: w.p.ta, jetzt: Date.now() });
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const ansicht = () => w.ruf(`/kind/${w.p.k1}`, { cookie: konto });
  const druck = () => w.ruf("/druck/kind", { cookie: konto, methode: "POST", body: { personId: w.p.k1 } });
  // das Kind ist nur in Mathe Mitglied der 7b, die Lehrkraft leitet überall nur noch die 7c
  w.stub.verhalten.anker = { mathe: "ja", physik: "nein" };
  w.stub.verhalten.ankerGruppen = { mathe: [KL7B] };
  w.stub.verhalten.lehrkraftIn = { mathe: [KL7C], physik: [KL7C] };
  const weg = await status(await ansicht());
  assert.equal(weg.status, 404);
  assert.equal(weg.body.code, "nicht-gefunden");
  assert.equal((await druck()).status, 404);
  assert.equal(w.stub.aufrufe.filter((x) => x.a.pfad.startsWith("/kind/") && x.a.query?.modus !== "anker").length, 0, "es werden keine Daten geholt");
  assert.equal(w.zaehler(w.p.l1, "druck", `kind:${w.p.k1}`), 0);
  // Lehrkraft der 7b nur noch in Physik, wo das Kind nicht Mitglied ist
  w.stub.verhalten.lehrkraftIn = { mathe: [KL7C], physik: [KL7B, KL7C] };
  const da = await status(await ansicht());
  assert.equal(da.status, 200, JSON.stringify(da.body));
  assert.equal(da.body.klasse.gruppenKey, KL7B);
  assert.equal((await druck()).status, 200);
}));

test("Kind nur eines Fachs: dieselbe Dauerprüfung; ohne bestätigte Klasse 404 für Ansicht und Vorschlag, eine Mitgliedschaft nur in einem anderen Fach genügt", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const pfad = "/kind-fach/mathe/k9";
  const vorschlag = () => w.ruf("/vorschlag", { cookie: konto, methode: "POST", body: { gruppenKey: KL7B, fach: "mathe", kindId: "k9" } });
  // die Lehrkraft leitet noch eine andere Klasse: Die zählt für dieses Kind nicht
  w.stub.verhalten.lehrkraftIn = { mathe: ["uuid:andere"], physik: [] };
  assert.equal((await w.ruf(pfad, { cookie: konto })).status, 404);
  assert.equal((await vorschlag()).status, 404);
  assert.equal(w.stub.aufrufe.filter((x) => x.a.pfad.startsWith("/kind-fach/") && x.a.query?.modus !== "anker").length, 0, "es werden keine Daten geholt");
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [KL7B] };
  assert.equal((await w.ruf(pfad, { cookie: konto })).status, 200);
  assert.notEqual((await vorschlag()).status, 404);
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [] };
  assert.equal((await w.ruf(pfad, { cookie: await w.sitzung(w.p.ta, ADMIN_UUID) })).status, 200, "Plattform-Admins ausgenommen");
  w.stub.verhalten.ausfall = new Set(["mathe"]);
  assert.equal((await w.ruf(pfad, { cookie: konto })).status, 503);
});

test("Kind über den Klassenweg: Anker-Runde, gehört das Kind in keinem Fach dazu, 404; sonst der Beleg „Anker: Fach X“ mit dem Fach, das „ja“ sagte", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  w.stub.verhalten.anker = { mathe: "nein", physik: "nein" };
  assert.equal((await w.ruf(`/kind/${w.p.k1}`, { cookie: konto })).status, 404);
  assert.equal(w.stub.aufrufe.filter((x) => x.a.query?.modus !== "anker" && x.a.pfad.startsWith("/kind/")).length, 0, "ohne Anker keine Daten");

  w.stub.aufrufe.length = 0;
  w.stub.verhalten.anker = { mathe: "nein", physik: "ja" };
  const r = await status(await w.ruf(`/kind/${w.p.k1}`, { cookie: konto }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const daten = w.stub.aufrufe.filter((x) => x.a.pfad.startsWith("/kind/") && x.a.query?.modus !== "anker");
  assert.deepEqual(daten.map((x) => x.fach).sort(), ["mathe", "physik"]);
  for (const x of daten) {
    assert.equal(x.a.header?.[KOORDINATOR_KOPF], "mathe");
    assert.equal(x.a.header?.[ANKER_KOPF], "physik", "das Fach, das in der Anker-Runde „ja“ gesagt hat");
    const beleg = x.a.header?.[BELEG_KOPF];
    assert.equal(pruefeBeleg(beleg, { art: "anker", koordinator: "mathe", gruppen: [KL7B], personen: [w.p.k1], anker: "physik" }, ENV), "ok");
    assert.equal(pruefeBeleg(beleg, { art: "anker", koordinator: "mathe", gruppen: [KL7B], personen: [w.p.k1], anker: "mathe" }, ENV), "ungueltig", "ein anderes Anker-Fach passt nicht");
    assert.equal(pruefeBeleg(beleg, { art: "anker", koordinator: "mathe", gruppen: [KL7B], personen: ["anderes-kind"], anker: "physik" }, ENV), "ungueltig", "ein anderes Kind passt nicht");
  }
  // Plattform-Admin: keine Anker-Runde, kein Beleg
  w.stub.aufrufe.length = 0;
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  assert.equal((await w.ruf(`/kind/${w.p.k1}`, { cookie: admin })).status, 200);
  assert.equal(w.stub.aufrufe.filter((x) => x.a.query?.modus === "anker").length, 0);
  assert.ok(w.stub.aufrufe.filter((x) => x.a.pfad.startsWith("/kind/")).every((x) => !(BELEG_KOPF in (x.a.header ?? {}))));
});

test("Nachfrage: ?nachfrage=1 als erster Aufruf ist eine ganz normale Ansicht (zählt gegen die Drosselung, steht im Zugriffsprotokoll)", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const g = `klasse:${KL7B}`;
  for (let i = 1; i <= 3; i++) {
    assert.equal((await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: konto })).status, 200);
    assert.equal(w.zaehler(w.p.l1, "klasse", g), i, "jeder Aufruf steht im Protokoll");
  }
  assert.deepEqual(w.drosselAufrufe(), [false, false, false], "der Zähler der Drosselung sieht nie eine Nachfrage");
  // dieselbe Umgehung mit dem Kind
  assert.equal((await w.ruf(`/kind/${w.p.k1}?nachfrage=1`, { cookie: konto })).status, 200);
  assert.equal(w.zaehler(w.p.l1, "kind", `kind:${w.p.k1}`), 1);
  // und die Grenze von 20 je Minute gilt: dauerhaftes ?nachfrage=1 bringt kein unbegrenztes Lesen
  let abgelehnt = 0;
  for (let i = 0; i < 30; i++) if ((await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: konto })).status === 429) abgelehnt++;
  assert.ok(abgelehnt >= 10, `${abgelehnt} abgelehnt`);
});

test("Nachfrage: nach „wird-gerechnet“ zählt sie nicht, nur für diese Person und Ansicht, mit Frist und Kontingent, endet mit der fertigen Ansicht", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  const g = `klasse:${KL7B}`;
  w.stub.verhalten.rechnet.add("physik");
  const erste = await status(await w.ruf(KLASSE_PFAD, { cookie: konto }));
  assert.equal(erste.status, 200);
  assert.equal(erste.body.faecher.find((f: { fach: string }) => f.fach === "physik").status, "wird-gerechnet");
  assert.equal(w.zaehler(w.p.l1, "klasse", g), 1);
  // Nachfragen: nicht im Protokoll, nicht in der Drosselung
  for (let i = 0; i < 5; i++) assert.equal((await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: konto })).status, 200);
  assert.equal(w.zaehler(w.p.l1, "klasse", g), 1);
  assert.deepEqual(w.drosselAufrufe(), [false, true, true, true, true, true]);
  // dieselbe Nachfrage einer anderen Person oder für eine andere Ansicht ist eine normale Ansicht
  assert.equal((await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: admin })).status, 200);
  assert.equal(w.zaehler(w.p.ta, "klasse", g), 1);
  assert.equal((await w.ruf(`/kind/${w.p.k1}?nachfrage=1`, { cookie: konto })).status, 200);
  assert.equal(w.zaehler(w.p.l1, "kind", `kind:${w.p.k1}`), 1);
  // fertig: die Nachfrage liefert die vollständige Ansicht und beendet den Auftrag, die nächste ist wieder eine normale Ansicht
  w.stub.verhalten.rechnet.clear();
  const fertig = await status(await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: konto }));
  assert.equal(fertig.body.faecher.find((f: { fach: string }) => f.fach === "physik").status, "ok");
  assert.equal(w.zaehler(w.p.l1, "klasse", g), 1);
  await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: konto });
  assert.equal(w.zaehler(w.p.l1, "klasse", g), 2, "ohne offenen Auftrag zählt das Flag nicht mehr");

  // Frist: nach zwei Minuten gilt der Auftrag nicht mehr
  w.stub.verhalten.rechnet.add("physik");
  await w.ruf(KLASSE_PFAD, { cookie: konto });
  assert.equal(w.zaehler(w.p.l1, "klasse", g), 3);
  w.uhr.versatz = NACHFRAGE_FRIST_MS + 1000;
  await w.ruf(`${KLASSE_PFAD}?nachfrage=1`, { cookie: konto });
  assert.equal(w.zaehler(w.p.l1, "klasse", g), 4, "abgelaufen: normale Ansicht");
  w.uhr.versatz = 0;
});

test("Nachfrage: das Kontingent eines Auftrags ist begrenzt (danach eine normale Ansicht)", async () => {
  const k = new Koordinator({ tor: async () => ({ ok: false, status: 0, body: null }), eigenesFach: "mathe", env: ENV, uhr: () => 1_000_000 });
  assert.equal(k.nachfrageGilt("p", "klasse:x", true), false, "ohne Auftrag nie");
  k.merkeAuftrag("p", "klasse:x", true, false);
  assert.equal(k.nachfrageGilt("p", "klasse:x", false), false, "ohne das Flag nie");
  for (let i = 0; i < NACHFRAGE_MAX; i++) assert.equal(k.nachfrageGilt("p", "klasse:x", true), true, `Nachfrage ${i + 1}`);
  assert.equal(k.nachfrageGilt("p", "klasse:x", true), false, "Kontingent aufgebraucht");
  k.merkeAuftrag("p", "klasse:x", true, false);
  assert.equal(k.nachfrageGilt("p", "klasse:x", true), true, "eine neue Ansicht bekommt ein neues Kontingent");
  k.merkeAuftrag("p", "klasse:x", false, true);
  assert.equal(k.nachfrageGilt("p", "klasse:x", true), false, "fertig: kein Auftrag mehr");
});

test("Konto-Personen nach merged_into: Sitzung und Recht der zusammengeführten Person gelten als die Zielperson, das Protokoll steht unter ihr", async () => {
  const w = await welt();
  // die alte Konto-Person der Lehrkraft und des Kindes wurden in die Zielpersonen zusammengeführt
  w.roh.prepare("UPDATE konto__person SET merged_into = ? WHERE id = ?").run(w.p.l1, w.p.l1alt);
  w.roh.prepare("UPDATE konto__person SET merged_into = ? WHERE id = ?").run(w.p.k1, w.p.k1alt);
  const alt = await w.sitzung(w.p.l1alt, "u-l1alt");
  const r = await status(await w.ruf(KLASSE_PFAD, { cookie: alt }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(w.zaehler(w.p.l1, "klasse", `klasse:${KL7B}`), 1, "das Protokoll steht unter der Zielperson");
  assert.equal(w.zaehler(w.p.l1alt, "klasse", `klasse:${KL7B}`), 0);
  // die Zeilen der Ansicht tragen die Zielperson des Kindes (das Fach liefert sie schon aufgelöst); es gibt keine zweite Zeile für die alte Person
  assert.deepEqual(r.body.zeilen.map((z: { personId: string }) => z.personId), [w.p.k1]);
  // ein Kind unter seiner alten Konto-Person wird als das Zielkind angesehen: Recht, Anker-Runde und Protokollzeile
  const k = await status(await w.ruf(`/kind/${w.p.k1alt}`, { cookie: alt }));
  assert.equal(k.status, 200, JSON.stringify(k.body));
  assert.equal(w.zaehler(w.p.l1, "kind", `kind:${w.p.k1}`), 1, "der Gegenstand heißt nach der Zielperson, damit die Löschkette des Kindes ihn findet");
  assert.equal(w.zaehler(w.p.l1, "kind", `kind:${w.p.k1alt}`), 0);
  // das Einzelkind-Recht über die Zielperson: l2 hat das Recht für k1 nicht, ein fremdes Kind bleibt 404
  const l2 = await w.sitzung(w.p.l2, "u-l2");
  const fremd = await w.ruf(`/kind/${w.p.k1alt}`, { cookie: l2 });
  assert.ok([403, 404].includes(fremd.status), String(fremd.status));
});

test("Kind-Sitzung: 403 auf allen Routen, auch bei /vorschlag mit unvollständigem Körper (kein 400 vor der Rechteprüfung)", async () => {
  const w = await welt();
  const kind = await w.sitzung(w.p.k1, "u-k1");
  for (const pfad of ["/meine", KLASSE_PFAD, `/kind/${w.p.k1}`, "/kind-fach/mathe/k1"]) {
    const r = await status(await w.ruf(pfad, { cookie: kind }));
    assert.equal(r.status, 403, pfad);
    assert.equal(r.body.code, "keine-berechtigung", pfad);
  }
  for (const body of [{}, { gruppenKey: KL7B }, { gruppenKey: KL7B, fach: "mathe", kindId: "k1", text: "x" }]) {
    const r = await status(await w.ruf("/vorschlag", { cookie: kind, methode: "POST", body }));
    assert.equal(r.status, 403, JSON.stringify(body));
  }
  assert.equal(w.stub.aufrufe.length, 0, "eine Kind-Sitzung löst nie einen Teilaufruf aus");
});

test("Teilausfall über die Route: ein Fach fällt aus, der Rest bleibt; fällt jedes Fach aus, 503 mit Code ueberlastet", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  w.stub.verhalten.ausfall.add("physik");
  const r = await status(await w.ruf(KLASSE_PFAD, { cookie: konto }));
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.faecher.map((f: { fach: string; status: UebersichtStatus }) => [f.fach, f.status]), [["mathe", "ok"], ["physik", "nicht-erreichbar"]]);
  assert.equal(r.body.zeilen.length, 1);
  assert.equal(r.body.zeilen[0].zellen[1], null);
  assert.equal(r.body.hinweiseUnvollstaendig, true);
  assert.equal(r.body.reichweite, null);
  w.stub.verhalten.ausfall.add("mathe");
  const alle = await status(await w.ruf(KLASSE_PFAD, { cookie: konto }));
  assert.equal(alle.status, 503);
  assert.equal(alle.body.code, "ueberlastet");
});

test("Tor zu den Fächern: nur Fächer aus FAECHER, das Geheimnis in jedem Aufruf, das eigene Fach im Prozess, Zeitüberschreitung und Ausfall als Grund", async () => {
  const gesehen: { url: string; kopf: Record<string, string> }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    gesehen.push({ url, kopf: init.headers as Record<string, string> });
    if (url.includes("/haengt")) return new Promise<Response>(() => undefined);
    if (url.includes("/kaputt")) return new Response(JSON.stringify({ x: 1 }), { status: 503, headers: { "retry-after": "7" } });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as unknown as typeof fetch;
  const eigene = new Hono();
  eigene.get("/mitglieder/:g", (c) => c.json({ eigen: true, kopf: c.req.header(INTERN_KOPF) === GEHEIM }));
  const env = { ...ENV, FACH_PORTS: "mathe:8801,physik:8802" };
  const tor = erzeugeTor({ eigenesFach: "mathe", eigeneRouten: eigene, env, fetchFn });

  const fremd = await tor("physik", { methode: "GET", pfad: "/mitglieder/x", header: { cookie: "mer_session=abc" }, fristMs: 500 });
  assert.equal(fremd.status, 200);
  assert.equal(gesehen[0]!.url, "http://127.0.0.1:8802/api/konto/kennzahlen/mitglieder/x");
  assert.equal(gesehen[0]!.kopf[INTERN_KOPF], GEHEIM);
  assert.equal(gesehen[0]!.kopf.cookie, "mer_session=abc");

  const eigen = await tor("mathe", { methode: "GET", pfad: "/mitglieder/x", fristMs: 500 });
  assert.deepEqual(eigen.body, { eigen: true, kopf: true });
  assert.equal(gesehen.length, 1, "das eigene Fach läuft im Prozess, nicht über das Netz");

  assert.equal((await tor("informatik", { methode: "GET", pfad: "/mitglieder/x", fristMs: 500 })).grund, "verbindung", "nicht in FAECHER");
  assert.equal((await erzeugeTor({ eigenesFach: "mathe", eigeneRouten: null, env: { ...ENV, FAECHER: "mathe,physik,musik", FACH_PORTS: "mathe:8801" }, fetchFn })("musik", { methode: "GET", pfad: "/x", fristMs: 500 })).grund, "verbindung", "ohne Port");
  const haengt = await tor("physik", { methode: "GET", pfad: "/haengt", fristMs: 30 });
  assert.deepEqual([haengt.ok, haengt.status, haengt.grund], [false, 0, "zeit"]);
  const kaputt = await tor("physik", { methode: "GET", pfad: "/kaputt", fristMs: 500 });
  assert.deepEqual([kaputt.ok, kaputt.status, kaputt.retryAfter], [false, 503, 7]);
  const ohneGeheimnis = erzeugeTor({ eigenesFach: "mathe", eigeneRouten: eigene, env: { ...env, KONTO_INTERN: "" }, fetchFn });
  assert.equal((await ohneGeheimnis("physik", { methode: "GET", pfad: "/mitglieder/x", fristMs: 500 })).grund, "geheimnis");
  assert.equal(gesehen.length, 3, "ohne Geheimnis geht kein Aufruf hinaus");
});

test("Export: rechnet noch ein Fach, gibt es 409 ohne Datei und ohne Protokoll, und der Versuch verbraucht keinen der 30 Exporte je Stunde", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const adresse = `${KLASSE_PFAD}/export?format=csv`;
  w.stub.verhalten.rechnet.add("physik");
  for (let i = 0; i < 35; i++) {
    const zu = await status(await w.ruf(adresse, { cookie: konto }));
    assert.equal(zu.status, 409, `Versuch ${i + 1}`);
    assert.equal(zu.body.code, "wird-gerechnet");
  }
  assert.equal(w.zaehler(w.p.l1, "export", `klasse:${KL7B}`), 0, "kein Protokolleintrag ohne Datei");
  // das Fach ist fertig: der Export geht, obwohl es 35 Versuche gab (mehr als 30 je Stunde)
  w.stub.verhalten.rechnet.clear();
  const ok = await w.ruf(adresse, { cookie: konto });
  assert.equal(ok.status, 200);
  assert.equal(w.zaehler(w.p.l1, "export", `klasse:${KL7B}`), 1);
  // die Schulübersicht: ein Fach in Stufe 1 in Arbeit, ebenfalls 409
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  w.stub.verhalten.rechnet.add("mathe");
  assert.equal((await w.ruf("/schule/export?format=xlsx", { cookie: admin })).status, 409);
});

test("Export: ist der Zähler der Drosselung nicht erreichbar, gibt es 503 ohne Datei, ohne Protokoll und ohne Aufruf an ein Fach; die Ansicht läuft weiter", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  w.stub.verhalten.zaehlerAus = true;
  const vorher = w.stub.aufrufe.filter((x) => x.a.pfad !== "/drossel").length;
  const zu = await w.ruf(`${KLASSE_PFAD}/export?format=csv`, { cookie: konto });
  assert.equal(zu.status, 503);
  assert.doesNotMatch(zu.headers.get("content-type") ?? "", /csv/);
  assert.equal((await zu.json()).code, "ueberlastet");
  assert.equal(w.zaehler(w.p.l1, "export", `klasse:${KL7B}`), 0);
  assert.equal(w.stub.aufrufe.filter((x) => x.a.pfad !== "/drossel").length, vorher, "es wurden keine Daten geholt");
  assert.equal((await w.ruf(KLASSE_PFAD, { cookie: konto })).status, 200, "Ansichten laufen fail-open weiter");
  w.stub.verhalten.zaehlerAus = false;
  assert.equal((await w.ruf(`${KLASSE_PFAD}/export?format=csv`, { cookie: konto })).status, 200);
});

test("Export: fällt ein Fach aus (nicht erreichbar), nennt die Kopfzeile das fehlende Fach statt einer scheinbar vollständigen Datei", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const gut = await (await w.ruf(`${KLASSE_PFAD}/export?format=csv`, { cookie: konto })).text();
  assert.doesNotMatch(gut, /ohne Fach/);
  w.stub.verhalten.ausfall.add("physik");
  const teil = await w.ruf(`${KLASSE_PFAD}/export?format=csv`, { cookie: konto });
  assert.equal(teil.status, 200);
  assert.match(await teil.text(), /ohne Fach Physik \(nicht erreichbar oder ohne Daten\)/);
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  const schule = await w.ruf("/schule/export?format=csv", { cookie: admin });
  assert.equal(schule.status, 200);
  assert.match(await schule.text(), /ohne Fach Physik/);
});

test("Druck eines Kindes: der Eintrag „druck“ mit kind:<Person> folgt demselben Recht wie die Ansicht (Anker-Runde, Dauerprüfung), Kind-Sitzung 403", () => mitTypst("attrappe", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const druck = (cookie: string | undefined, personId: string) => w.ruf("/druck/kind", { cookie, methode: "POST", body: { personId } });
  w.stub.verhalten.anker = { mathe: "nein", physik: "nein" };
  assert.equal((await druck(konto, w.p.k1)).status, 404, "gehört in keinem Fach zur Klasse: kein Eintrag, kein Orakel");
  assert.equal(w.zaehler(w.p.l1, "druck", `kind:${w.p.k1}`), 0);
  w.stub.verhalten.anker = { mathe: "nein", physik: "ja" };
  assert.equal((await druck(konto, w.p.k1)).status, 200);
  assert.equal(w.zaehler(w.p.l1, "druck", `kind:${w.p.k1}`), 1);
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [] };
  assert.equal((await druck(konto, w.p.k1)).status, 404, "Dauerprüfung wie in der Ansicht");
  assert.equal(w.zaehler(w.p.l1, "druck", `kind:${w.p.k1}`), 1);
  // der Eintrag enthält nur die Konto-Person, nie einen Namen
  const zeilen = w.roh.prepare("SELECT gegenstand FROM konto__zugriff WHERE art = 'druck'").all() as { gegenstand: string }[];
  assert.deepEqual(zeilen.map((z) => z.gegenstand), [`kind:${w.p.k1}`]);
  assert.equal((await druck(undefined, w.p.k1)).status, 403);
  assert.equal((await druck(await w.sitzung(w.p.k1, "u-k1"), w.p.k1)).status, 403, "Kind-Sitzung");
  // Plattform-Admins brauchen keine Anker-Runde
  assert.equal((await druck(await w.sitzung(w.p.ta, ADMIN_UUID), w.p.k1)).status, 200);
}));

test("Klassen des Kindes: nur Klassen des Rechts, die ein Fach mit „ja“ meldet; Fächer mit „nein“ oder ohne Feld zählen nicht", () => {
  assert.deepEqual(klassenDesKindes([KL7B, "uuid:k8a"], [{ anker: "nein", gruppen: ["uuid:k8a"] }, { anker: "ja", gruppen: [KL7B] }]), [KL7B]);
  assert.deepEqual(klassenDesKindes([KL7B, "uuid:k8a"], [{ anker: "ja", gruppen: ["uuid:k8a"] }, { anker: "ja", gruppen: [KL7B] }]), [KL7B, "uuid:k8a"], "Reihenfolge des Rechts");
  assert.deepEqual(klassenDesKindes([KL7B], [{ anker: "ja" }]), [], "ohne Feld");
  assert.deepEqual(klassenDesKindes([KL7B], [{ anker: "ja", gruppen: ["uuid:fremd"] }]), [], "nur Klassen des eigenen Rechts");
  assert.deepEqual(klassenDesKindes([], [{ anker: "ja", gruppen: [KL7B] }]), []);
});

test("Kind über den Klassenweg: die Antwort nennt die Klasse für den Rückweg („Klasse 7b“), der Plattform-Admin bekommt keine", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  w.stub.verhalten.ankerGruppen = { mathe: [KL7B] };
  const r = await status(await w.ruf(`/kind/${w.p.k1}`, { cookie: konto }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.klasse, { gruppenKey: KL7B, name: "7b", jahrgang: 7 });
  w.stub.verhalten.ankerGruppen = {};
  assert.equal((await w.ruf(`/kind/${w.p.k1}`, { cookie: konto })).status, 404, "ohne gemeldete Klasse ist nichts bestätigt");
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  assert.equal((await status(await w.ruf(`/kind/${w.p.k1}`, { cookie: admin }))).body.klasse, null);
});

test("Auswahl „Alle Fächer“: ?zahlen=1 bringt Kinderzahl und Fächer der eigenen Klassen (gedrosselt), ohne den Parameter kein Aufruf an die Fächer", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l1, "u-l1");
  const ohne = await status(await w.ruf("/meine", { cookie: konto }));
  assert.equal(ohne.status, 200);
  assert.deepEqual(ohne.body.klassen, [{ gruppenKey: KL7B, name: "7b", jahrgang: 7 }]);
  assert.equal(w.stub.aufrufe.filter((x) => x.a.pfad.startsWith("/mitglieder/")).length, 0, "der Menüeintrag fragt keine Fächer");
  const mit = await status(await w.ruf("/meine?zahlen=1", { cookie: konto }));
  assert.deepEqual(mit.body.klassen, [{ gruppenKey: KL7B, name: "7b", jahrgang: 7, kinder: 1, faecher: ["mathe", "physik"] }]);
  assert.equal(w.drosselAufrufe().length, 1, "zählt wie eine Ansicht");
  assert.equal(mit.body.antragOffen, undefined);
  // Teilausfall: keine Zahlen statt halber Zahlen
  w.stub.verhalten.ausfall.add("physik");
  const teil = await status(await w.ruf("/meine?zahlen=1", { cookie: konto }));
  assert.equal(teil.status, 200);
  assert.equal(teil.body.klassen[0].kinder, undefined);
  w.stub.verhalten.ausfall.clear();
  // Dauerprüfung: sieht kein Fach die Lehrkraft mehr in der Klasse, keine Zahlen
  w.stub.verhalten.lehrkraftIn = { mathe: [], physik: [] };
  assert.equal((await status(await w.ruf("/meine?zahlen=1", { cookie: konto }))).body.klassen[0].kinder, undefined);
  // Plattform-Admin: nie Zahlen (alle Klassen der Schule)
  w.stub.aufrufe.length = 0;
  const admin = await w.sitzung(w.p.ta, ADMIN_UUID);
  const a = await status(await w.ruf("/meine?zahlen=1", { cookie: admin }));
  assert.equal(a.status, 200);
  assert.ok(a.body.klassen.every((k: { kinder?: number }) => k.kinder === undefined));
  assert.equal(w.stub.aufrufe.filter((x) => x.a.pfad.startsWith("/mitglieder/")).length, 0);
});

test("Auswahl „Alle Fächer“ mit offenem Antrag: ohne Recht leere Auswahl mit antragOffen statt 403; ohne Antrag weiter 403", async () => {
  const w = await welt();
  const konto = await w.sitzung(w.p.l2, "u-l2");
  assert.equal((await w.ruf("/meine", { cookie: konto })).status, 403);
  w.mathe.prepare("INSERT OR REPLACE INTO memberships (class_id, user_id, role, source) VALUES ('c7b', 'l2', 'teacher', 'iserv')").run();
  beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, antragstellerName: "Lars Lehrer", jetzt: Date.now() });
  const r = await status(await w.ruf("/meine", { cookie: konto }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.antragOffen, true);
  assert.deepEqual(r.body.klassen, []);
  assert.equal(r.body.admin, false);
  // eine Kind-Sitzung bleibt bei 403
  const kind = await w.sitzung(w.p.k1, "u-k1");
  assert.equal((await w.ruf("/meine", { cookie: kind })).status, 403);
});
