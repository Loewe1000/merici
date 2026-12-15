// Fachunabhängige Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 und 17.4): Recht ohne Fach (konto/verwaltung-recht.ts), Routen unter
// /api/verwaltung (konto/verwaltung-routen.ts), interne Route rollen-der-person je Fach und die Übersichten mit pruefeVerwaltungsAnsichtRecht.
// Geprüft wird die Matrix der Rollen (Plattform-Admin, der nur in einem anderen Fach als dem Wurzel-Fach Lehrkraft ist, Fach-Admin,
// Klassenlehrkraft, Lehrkraft, Kind, Fach-Cookie ohne Konto-Sitzung, gesperrte Person), Frische und Zweitbestätigung über die neuen Pfade,
// Fachgrenzen der internen Route (Beleg je Fach, ohne Geheimnis nichts) und der Ausfall eines Fachs in der Rollenübersicht.
// Schalter aus: alles 404 wie vorher. Alles auf temporären Gesamtdateien mit zwei Fach-Verbindungen, ohne Netz.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/verwaltung-recht.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono, type Context } from "hono";
import { HttpError } from "../../errors.ts";
import type { FachDatabase } from "../../fach-db/fach-database.ts";
import { pruefeVerwaltungsAnsichtRecht } from "../../konto/ansicht-recht.ts";
import { beantrageEinzelkind, bestaetigeEinzelkind, trageKlasseEin } from "../../konto/klassenlehrkraft.ts";
import { sperren } from "../../konto/operationen.ts";
import { vergibRecht } from "../../konto/recht.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../../konto/personen.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { ART_KOPF, bildeVerwaltungsBeleg, PERSON_KOPF, pruefeVerwaltungsBeleg, verwaltungInternRouten, verwaltungsTor } from "../../konto/verwaltung-recht.ts";
import { verwaltungsMenue, verwaltungsRouten } from "../../konto/verwaltung-routen.ts";
import { BELEG_KOPF, INTERN_KOPF } from "../../kennzahlen/intern.ts";
import type { VerwaltungIch } from "../../../src/shared/verwaltung-types.ts";
import { sichtbareFaecher } from "../../../src/ui/verwaltung/rollen-logik.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "../konto-hilfe.ts";

const T0 = Date.parse("2026-12-14T08:00:00.000Z");
const MIN = 60_000;
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const GEHEIM = "verwaltung-intern-geheimnis-0123456789abcdef";
const KL7B = "uuid:klasse-7b";
const iso = (ms: number) => new Date(ms).toISOString();

const ENV: Record<string, string> = {
  ...KONTO_AN, FAECHER: "mathe,physik", KONTO_SITZUNG: "an", KONTO_VERWALTUNG: "an", KONTO_UEBERSICHT: "an",
  KONTO_ADMIN_UUIDS: `${ADMIN_A}, ${ADMIN_B}`, KONTO_INTERN: GEHEIM, FACH_PORTS: "mathe:18901,physik:18902",
};

type Ich = VerwaltungIch;

function welt(o: { env?: Record<string, string>; physikAus?: boolean } = {}) {
  const env = o.env ?? ENV;
  const datei = neueGesamtdatei("verwaltung");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  const zeit = { ms: T0 };
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, '${KL7B}')`);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student" } = {}) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: iso(zeit.ms) });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    // Plattform-Admin, Lehrkraft nur in Physik (das Wurzel-Fach ist Mathe)
    admin: login(physik, "pa", { rolle: "teacher", uuid: ADMIN_A }),
    admin2: login(mathe, "pb", { rolle: "teacher", uuid: ADMIN_B }),
    fachAdmin: login(mathe, "fa", { rolle: "teacher", uuid: "u-fa" }),
    klassenleitung: login(mathe, "kl", { rolle: "teacher", uuid: "u-kl" }),
    lehrkraft: login(mathe, "lk", { rolle: "teacher", uuid: "u-lk" }),
    kind: login(mathe, "k1", { uuid: "u-k1" }),
  };
  login(physik, "lkp", { rolle: "teacher", uuid: "u-lk" }); // dieselbe Lehrkraft auch in Physik
  mathe.prepare("INSERT OR REPLACE INTO memberships (class_id, user_id, role, source) VALUES ('c7b', 'kl', 'teacher', 'iserv')").run();
  kontoNachLogin(mathe, { userId: "kl", rolle: "teacher", sub: "s-kl", uuid: "u-kl" }, { env: KONTO_AN, jetzt: iso(zeit.ms) });
  trageKlasseEin(roh, { personId: p.klassenleitung, gruppenKey: KL7B, von: p.admin2, jetzt: zeit.ms });

  const admins = { mathe: new Set(["fa", "pb"]), physik: new Set<string>() };
  const internMathe = verwaltungInternRouten({ db: mathe, istAdmin: (id) => admins.mathe.has(id), env, jetzt: () => zeit.ms });
  const internPhysik = verwaltungInternRouten({ db: physik, istAdmin: (id) => admins.physik.has(id), env, jetzt: () => zeit.ms });
  // das andere Fach „über das Netz“: der Aufruf geht an die Routen der Physik; mit physikAus antwortet sie nie
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    if (o.physikAus) return new Promise<Response>(() => undefined);
    const u = new URL(String(url));
    return internPhysik.request(u.pathname.replace("/api/konto/intern/verwaltung", "") + u.search, init);
  }) as typeof fetch;
  const tor = verwaltungsTor({ eigenesFach: "mathe", eigeneRouten: internMathe, env, fetchFn });

  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    const perCode = b.perCode === true ? { code: { codeId: "code-1", bis: iso((b.jetzt ?? zeit.ms) + 60 * MIN) } } : {};
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: b.jetzt ?? zeit.ms, ...perCode }) });
  });
  app.route("/api/verwaltung", verwaltungsRouten({
    db: mathe, secure: false, intern: internMathe, env, jetzt: () => zeit.ms, tor,
    version: (pruefer) => new Hono().get("/", (c) => { pruefer(c); return c.json({ stand: "gleich" }); }),
  }));
  app.get("/recht/:art", (c: Context) => {
    const art = c.req.param("art");
    const gegenstand = art === "klasse" ? { art: "klasse" as const, gruppenKey: c.req.query("g") ?? "" } : { art: art as "schule" | "irgendeine" };
    return c.json(pruefeVerwaltungsAnsichtRecht(mathe, c, gegenstand, { secure: false, env, jetzt: zeit.ms }));
  });
  const sitzung = async (person: string, uuid: string | null, angelegt = zeit.ms, perCode = false) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid, jetzt: angelegt, perCode }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const aufruf = (methode: string, pfad: string, o2: { cookie?: string; body?: unknown } = {}) =>
    app.request(pfad, {
      method: methode,
      headers: { "content-type": "application/json", ...(o2.cookie ? { cookie: o2.cookie } : {}) },
      body: o2.body === undefined ? undefined : JSON.stringify(o2.body),
    });
  const ich = async (cookie?: string): Promise<Ich> => {
    const r = await aufruf("GET", "/api/verwaltung/ich", { cookie });
    assert.equal(r.status, 200, await r.clone().text());
    return (await r.json()) as Ich;
  };
  return { mathe, physik, roh, p, zeit, app, sitzung, aufruf, ich, internMathe, internPhysik, admins };
}

/** Lehrkraft in Mathe ohne weitere Rechte */
function legeLehrkraft(w: ReturnType<typeof welt>): string {
  legeFachPersonAn(w.mathe, "einfach", "Name einfach", "teacher");
  kontoNachLogin(w.mathe, { userId: "einfach", rolle: "teacher", sub: "s-einfach", uuid: "u-einfach" }, { env: KONTO_AN, jetzt: iso(w.zeit.ms) });
  return personDerFachPerson(w.roh, "mathe", "einfach")!;
}

const code = async (r: Response) => ((await r.json()) as { code?: string }).code;

test("Plattform-Admin, der nur in Physik Lehrkraft ist: Verwaltung im Wurzel-Fach Mathe mit vollem Menü, Konten und Version", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const ich = await w.ich(c);
  assert.equal(ich.angemeldet, true);
  assert.equal(ich.plattformAdmin, true, "Plattform-Admin ohne Fach-Person im Wurzel-Fach");
  assert.equal(ich.frisch, true);
  assert.equal(ich.zweitbestaetigung, true, "zwei Plattform-Admins");
  assert.deepEqual(ich.menue, ["konten", "klassenleitung", "uebersicht", "fach", "schuljahr", "einstellungen", "mein-zugang", "version"]);
  const physik = ich.faecher.find((f) => f.fach === "physik")!;
  const mathe = ich.faecher.find((f) => f.fach === "mathe")!;
  assert.deepEqual([physik.status, physik.zugeordnet, physik.lehrkraft, physik.admin], ["ok", true, true, false]);
  assert.deepEqual([mathe.status, mathe.zugeordnet, mathe.lehrkraft, mathe.admin], ["ok", false, false, false]);
  assert.ok(mathe.zahlen && physik.zahlen, "Plattform-Admins sehen die offenen Rückmeldungen aller Fächer");
  const personen = await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: c });
  assert.equal(personen.status, 200, await personen.clone().text());
  assert.equal((await w.aufruf("GET", "/api/verwaltung/konto/klassenlehrkraft/plattform/klassenleitung", { cookie: c })).status, 200);
  assert.equal((await w.aufruf("GET", "/api/verwaltung/version", { cookie: c })).status, 200);
  // Übersichten: Plattform-Admins dürfen die Schule sehen
  assert.equal((await w.aufruf("GET", "/recht/schule", { cookie: c })).status, 200);
});

test("Fach-Admin: Fach-Teil und Konten nur für sein Fach, keine plattformweiten Konten, keine Version, keine Übersicht ohne Recht", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.fachAdmin, "u-fa");
  const ich = await w.ich(c);
  assert.equal(ich.plattformAdmin, false);
  assert.deepEqual(ich.menue, ["konten", "fach", "einstellungen", "mein-zugang"]);
  assert.deepEqual(sichtbareFaecher(ich).map((f) => f.fach), ["mathe"], "#/fach zeigt nur das eigene Fach");
  const mathe = ich.faecher.find((f) => f.fach === "mathe")!;
  const physik = ich.faecher.find((f) => f.fach === "physik")!;
  assert.equal(mathe.admin, true);
  assert.deepEqual(mathe.zahlen, { meldungen: 0, vorschlaege: 0, feedback: 0, pruefungen: 0 });
  assert.equal(physik.zugeordnet, false);
  assert.equal(physik.zahlen, undefined, "keine Zahlen eines Fachs, in dem die Person kein Admin ist");
  const r = await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: c });
  assert.equal(r.status, 403);
  assert.equal(await code(r), "kein-plattform-admin");
  assert.equal((await w.aufruf("GET", "/api/verwaltung/version", { cookie: c })).status, 403);
  assert.equal((await w.aufruf("GET", "/recht/schule", { cookie: c })).status, 403);
});

test("Klassenlehrkraft: Übersicht ihrer Klasse, keine Konten; Lehrkraft: nur „Mein Zugang“, Rollen in beiden Fächern", async () => {
  const w = welt();
  const ck = await w.sitzung(w.p.klassenleitung, "u-kl");
  const ik = await w.ich(ck);
  assert.deepEqual(ik.klassenleitungen, [KL7B]);
  assert.deepEqual(ik.menue, ["uebersicht", "mein-zugang"]);
  assert.equal((await w.aufruf("GET", `/recht/klasse?g=${encodeURIComponent(KL7B)}`, { cookie: ck })).status, 200);
  assert.equal((await w.aufruf("GET", "/recht/schule", { cookie: ck })).status, 404, "die Schule nicht (wie in den Fach-Übersichten ohne Hinweis)");
  assert.equal((await w.aufruf("GET", "/recht/klasse?g=uuid%3Aandere", { cookie: ck })).status, 404, "keine fremde Klasse");
  assert.equal((await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: ck })).status, 403);

  const cl = await w.sitzung(w.p.lehrkraft, "u-lk");
  const il = await w.ich(cl);
  assert.deepEqual(il.menue, ["mein-zugang"]);
  assert.deepEqual(il.faecher.map((f) => [f.fach, f.lehrkraft, f.admin]), [["mathe", true, false], ["physik", true, false]]);
  assert.ok(il.faecher.every((f) => f.zahlen === undefined));
  assert.equal((await w.aufruf("GET", "/api/verwaltung/konto/klassenlehrkraft/plattform/klassenleitung", { cookie: cl })).status, 403);
});

test("Kind, Code-Sitzung, Fach-Cookie ohne Konto-Sitzung und gesperrte Person: keine Verwaltung", async () => {
  const w = welt();
  const ck = await w.sitzung(w.p.kind, "u-k1");
  const kind = await w.ich(ck);
  assert.deepEqual([kind.angemeldet, kind.lehrkraft, kind.menue, kind.faecher], [true, false, [], []], "Kinder bekommen weder Menü noch Fächer");
  assert.equal((await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: ck })).status, 403);

  // Code-Sitzung (nur für Kinder ausgestellt) zählt nie
  const code1 = await w.sitzung(w.p.kind, null, T0, true);
  const ohneKonto = async (cookie: string, grund: string) => {
    const r = await w.aufruf("GET", "/api/verwaltung/ich", { cookie });
    assert.equal(r.status, 401, grund);
    assert.equal(await code(r), "konto-anmeldung", grund);
  };
  await ohneKonto(code1, "Code-Sitzung");

  // nur ein Fach-Cookie, keine Konto-Sitzung
  await ohneKonto("mathe_session=irgendwas", "nur ein Fach-Cookie");
  const r = await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: "mathe_session=irgendwas" });
  assert.equal(r.status, 403);

  // gesperrte Person: die Sitzung gilt nicht mehr
  const cl = await w.sitzung(w.p.lehrkraft, "u-lk");
  assert.equal((await w.ich(cl)).angemeldet, true);
  sperren(w.roh, w.p.lehrkraft);
  await ohneKonto(cl, "gesperrt");
});

test("Ohne Konto-Sitzung antwortet jede Route unter /api/verwaltung mit 401 oder 403, auch eine, die es nicht gibt", async () => {
  const w = welt();
  // die Liste kommt aus der App selbst: Eine neue Route ist ohne Zutun dabei
  const routen = [...new Set(w.app.routes.filter((r) => r.method !== "ALL" && r.path.startsWith("/api/verwaltung")).map((r) => `${r.method} ${r.path}`))];
  for (const muss of ["GET /api/verwaltung/ich", "GET /api/verwaltung/konto/admin/status", "GET /api/verwaltung/konto/fach/:fach/zuordnungen", "POST /api/verwaltung/konto/fach/:fach/trennen", "GET /api/verwaltung/version", "GET /api/verwaltung/rollen", "GET /api/verwaltung/mcp/schluessel"]) {
    assert.ok(routen.includes(muss), `${muss} fehlt in ${routen.join(", ")}`);
  }
  const codeSitzung = await w.sitzung(w.p.kind, null, T0, true);
  for (const zeile of [...routen, "GET /api/verwaltung/gibt-es-nicht"]) {
    const [methode, muster] = zeile.split(" ") as [string, string];
    const pfad = muster.replace(/:fach/g, "mathe").replace(/:[a-zA-Z]+(\{[^}]*\})?/g, "x");
    for (const cookie of [undefined, "mathe_session=irgendwas", codeSitzung]) {
      const r = await w.aufruf(methode, pfad, { cookie, ...(methode === "GET" ? {} : { body: {} }) });
      assert.ok(r.status === 401 || r.status === 403, `${zeile}: ${r.status} ${await r.clone().text()}`);
      assert.equal(await code(r), "konto-anmeldung", zeile);
    }
  }
  for (const art of ["schule", "irgendeine", "klasse"]) {
    const r = await w.aufruf("GET", `/recht/${art}`, { cookie: "mathe_session=irgendwas" });
    assert.ok(r.status === 401 || r.status === 403, `Übersicht ${art}: ${r.status}`);
  }
});

test("Rechte-Matrix: Plattform-Admin, Fach-Admin (auch außerhalb des Wurzel-Fachs), Klassenlehrkraft, Lehrkraft", async () => {
  const w = welt();
  w.admins.physik.add("lkp"); // Fach-Admin nur in Physik; das Wurzel-Fach ist Mathe, dort ist dieselbe Person nur Lehrkraft
  const rollen = {
    plattform: await w.sitzung(w.p.admin, ADMIN_A),
    fachMathe: await w.sitzung(w.p.fachAdmin, "u-fa"),
    fachPhysik: await w.sitzung(w.p.lehrkraft, "u-lk"),
    klasse: await w.sitzung(w.p.klassenleitung, "u-kl"),
    lehrkraft: "",
  };
  const einfache = legeLehrkraft(w);
  rollen.lehrkraft = await w.sitzung(einfache, "u-einfach");
  const menue = async (c: string) => { const i = await w.ich(c); return [i.menue, sichtbareFaecher(i).map((f) => f.fach)]; };
  assert.deepEqual(await menue(rollen.plattform), [["konten", "klassenleitung", "uebersicht", "fach", "schuljahr", "einstellungen", "mein-zugang", "version"], ["mathe", "physik"]]);
  assert.deepEqual(await menue(rollen.fachMathe), [["konten", "fach", "einstellungen", "mein-zugang"], ["mathe"]]);
  assert.deepEqual(await menue(rollen.fachPhysik), [["konten", "fach", "einstellungen", "mein-zugang"], ["physik"]]);
  assert.deepEqual(await menue(rollen.klasse), [["uebersicht", "mein-zugang"], []]);
  assert.deepEqual(await menue(rollen.lehrkraft), [["mein-zugang"], []]);

  const matrix: [pfad: string, plattform: number, fachMathe: number, fachPhysik: number, klasse: number, lehrkraft: number][] = [
    ["/api/verwaltung/konto/admin/plattform/personen", 200, 403, 403, 403, 403],
    ["/api/verwaltung/konto/klassenlehrkraft/plattform/klassenleitung", 200, 403, 403, 403, 403],
    ["/api/verwaltung/version", 200, 403, 403, 403, 403],
    ["/api/verwaltung/konto/fach/mathe/zuordnungen", 403, 200, 403, 403, 403],
    ["/api/verwaltung/konto/fach/physik/zuordnungen", 403, 403, 200, 403, 403],
    ["/api/verwaltung/konto/fach/musik/zuordnungen", 403, 403, 403, 403, 403],
    ["/recht/schule", 200, 403, 403, 404, 403],
    [`/recht/klasse?g=${encodeURIComponent(KL7B)}`, 200, 403, 403, 200, 403],
  ];
  for (const [pfad, ...soll] of matrix) {
    for (const [i, [rolle, cookie]] of Object.entries(rollen).entries()) {
      const r = await w.aufruf("GET", pfad, { cookie });
      assert.equal(r.status, soll[i], `${rolle}: ${pfad} ${await r.text()}`);
    }
  }
});

test("Fach-Zuordnungen in der Verwaltung: nur Felder des eigenen Fachs, Trennen mit frischer Anmeldung, immer dieselbe Antwort", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.fachAdmin, "u-fa");
  const pfad = "/api/verwaltung/konto/fach/mathe";
  const liste = (await (await w.aufruf("GET", `${pfad}/zuordnungen?suche=${encodeURIComponent("Name lk")}`, { cookie: c })).json()) as { personen: unknown[]; gesamt: number };
  assert.deepEqual(liste.personen, [{ userId: "lk", name: "Name lk", rolle: "teacher" }], "kein Hinweis auf die Zuordnung in Physik");
  assert.equal((await w.aufruf("GET", `${pfad}/zuordnungen?suche=${"x".repeat(101)}`, { cookie: c })).status, 400);

  const person = (db: FachDatabase, id: string) => personDerFachPerson(rohVon(db), db.fach, id);
  const trenne = (cookie: string, userId: unknown, fach = "mathe") => w.aufruf("POST", `/api/verwaltung/konto/fach/${fach}/trennen`, { cookie, body: { userId } });
  const alt = await w.sitzung(w.p.fachAdmin, "u-fa", T0 - 16 * MIN);
  const r = await trenne(alt, "lk");
  assert.deepEqual([r.status, await code(r)], [403, "konto-frisch"]);
  assert.equal((await trenne(c, "lkp", "physik")).status, 403, "kein fremdes Fach");
  assert.equal(person(w.mathe, "lk"), person(w.physik, "lkp"), "noch verbunden");
  const verbunden = await trenne(c, "lk");
  const einzeln = await trenne(c, "k1");
  assert.deepEqual([verbunden.status, await verbunden.json()], [200, { ok: true }]);
  assert.deepEqual([einzeln.status, await einzeln.json()], [200, { ok: true }], "nichts zu trennen: dieselbe Antwort");
  assert.notEqual(person(w.mathe, "lk"), person(w.physik, "lkp"), "getrennt");
  const eintraege = w.roh.prepare("SELECT von_person_id FROM konto__audit WHERE art = 'getrennt'").all() as { von_person_id: string | null }[];
  assert.deepEqual(eintraege.map((z) => z.von_person_id), [w.p.fachAdmin], "im Protokoll steht der Fach-Admin");
  assert.equal((await trenne(c, "lkp")).status, 404, "Fach-Person eines anderen Fachs gibt es hier nicht");
  assert.equal((await trenne(c, 5)).status, 400);

  // entzogenes Recht wirkt sofort
  w.admins.mathe.delete("fa");
  assert.equal((await w.aufruf("GET", `${pfad}/zuordnungen`, { cookie: c })).status, 403);
});

test("Fach-Zuordnungen bei ausgefallenem Fach: 503 nur für dessen Lehrkräfte, sonst wie ein fremdes Fach; der Fach-Teil nennt es nur ihnen", async () => {
  const w = welt({ physikAus: true });
  const lk = await w.sitzung(w.p.lehrkraft, "u-lk");
  const fa = await w.sitzung(w.p.fachAdmin, "u-fa");
  const ruf = (cookie: string) => w.aufruf("GET", "/api/verwaltung/konto/fach/physik/zuordnungen", { cookie });
  const [a, b] = await Promise.all([ruf(lk), ruf(fa)]);
  assert.deepEqual([a.status, await code(a)], [503, "nicht-erreichbar"]);
  assert.deepEqual([b.status, await code(b)], [403, "kein-fach-admin"]);
  const [il, ifa] = await Promise.all([w.ich(lk), w.ich(fa)]);
  assert.deepEqual(sichtbareFaecher(il).map((f) => [f.fach, f.status]), [["physik", "nicht-erreichbar"]]);
  assert.deepEqual(sichtbareFaecher(ifa).map((f) => [f.fach, f.status]), [["mathe", "ok"]], "kein Hinweis auf ein fremdes Fach");
});

test("Frische und Zweitbestätigung über die neuen Pfade: alte Anmeldung darf lesen, nicht sperren; Entsperren wartet auf die zweite Person", async () => {
  const w = welt();
  const alt = await w.sitzung(w.p.admin, ADMIN_A, T0 - 16 * MIN);
  assert.equal((await w.ich(alt)).frisch, false);
  assert.equal((await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: alt })).status, 200, "Lesen ohne frische Anmeldung");
  const r = await w.aufruf("POST", "/api/verwaltung/konto/admin/plattform/sperren", { cookie: alt, body: { person: w.p.kind } });
  assert.equal(r.status, 403);
  assert.equal(await code(r), "konto-frisch");

  const a = await w.sitzung(w.p.admin, ADMIN_A);
  const b = await w.sitzung(w.p.admin2, ADMIN_B);
  assert.equal((await w.aufruf("POST", "/api/verwaltung/konto/admin/plattform/sperren", { cookie: a, body: { person: w.p.kind } })).status, 200);
  const e = await w.aufruf("POST", "/api/verwaltung/konto/admin/plattform/entsperren", { cookie: a, body: { person: w.p.kind } });
  assert.equal(e.status, 202, "wartet auf die zweite Person");
  const id = ((await e.json()) as { freigabe: { id: string } }).freigabe.id;
  assert.equal((await w.aufruf("POST", `/api/verwaltung/konto/admin/plattform/freigaben/${id}/bestaetigen`, { cookie: a })).status, 403, "nicht dieselbe Person");
  assert.equal((await w.aufruf("POST", `/api/verwaltung/konto/admin/plattform/freigaben/${id}/bestaetigen`, { cookie: b })).status, 200);
});

test("Interne Route rollen-der-person: nur mit Geheimnis und Beleg für genau dieses Fach, sonst 404 ohne Unterschied", async () => {
  const w = welt();
  const person = w.p.lehrkraft;
  const beleg = (ziel: string, art: "rollen" | "rollen-plattform" = "rollen", jetzt = T0) => bildeVerwaltungsBeleg({ person, art, ziel }, ENV, jetzt)!;
  const frage = (routen: Hono, kopf: Record<string, string>) => routen.request("/rollen-der-person", { headers: kopf });
  const gut = { [INTERN_KOPF]: GEHEIM, [PERSON_KOPF]: person, [ART_KOPF]: "rollen", [BELEG_KOPF]: beleg("mathe") };
  const ok = await frage(w.internMathe, gut);
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { fach: "mathe", zugeordnet: true, lehrkraft: true, admin: false });
  for (const [grund, kopf] of [
    ["ohne Geheimnis", { ...gut, [INTERN_KOPF]: "" }],
    ["falsches Geheimnis", { ...gut, [INTERN_KOPF]: "x".repeat(GEHEIM.length) }],
    ["Beleg für Physik in Mathe", { ...gut, [BELEG_KOPF]: beleg("physik") }],
    ["andere Person", { ...gut, [PERSON_KOPF]: w.p.kind }],
    ["andere Art", { ...gut, [ART_KOPF]: "rollen-plattform" }],
    ["abgelaufen", { ...gut, [BELEG_KOPF]: beleg("mathe", "rollen", T0 - 2 * MIN) }],
    ["ohne Beleg", { ...gut, [BELEG_KOPF]: "" }],
  ] as const) {
    const r = await frage(w.internMathe, kopf);
    assert.equal(r.status, 404, grund);
    assert.deepEqual(await r.json(), { error: "Nicht gefunden.", code: "nicht-gefunden" }, grund);
  }
  assert.equal((await frage(w.internPhysik, { ...gut, [BELEG_KOPF]: beleg("physik") })).status, 200, "derselbe Aufbau in Physik mit eigenem Beleg");
  assert.equal(pruefeVerwaltungsBeleg(beleg("mathe"), { person, art: "rollen", ziel: "mathe" }, { KONTO_INTERN: "" }, T0), "ungueltig", "ohne Geheimnis nie gültig");
  assert.equal(bildeVerwaltungsBeleg({ person, art: "rollen", ziel: "mathe" }, {}, T0), null);
  assert.equal((await w.internMathe.request("/anderes", { headers: gut })).status, 404);
});

test("Ausfall eines Fachs: die Rollenübersicht zeigt es als „nicht-erreichbar“ nach höchstens drei Sekunden, der Rest bleibt bedienbar", async () => {
  const w = welt({ physikAus: true });
  const c = await w.sitzung(w.p.lehrkraft, "u-lk");
  const t0 = Date.now();
  const ich = await w.ich(c);
  const dauer = Date.now() - t0;
  assert.ok(dauer < 4500, `${dauer} ms`);
  assert.deepEqual(ich.faecher.map((f) => [f.fach, f.status]), [["mathe", "ok"], ["physik", "nicht-erreichbar"]]);
  assert.deepEqual(ich.menue, ["mein-zugang"]);
});

test("Schuljahr und Änderungen: nur Plattform-Admins; Fach-Admin, Klassenlehrkraft, Schulleitung, Lehrkraft, Kind und ohne Sitzung nicht; Schalter aus: 404", async () => {
  const pfade = ["/api/verwaltung/schuljahr", "/api/verwaltung/konto/admin/plattform/aenderungen"];
  const w = welt();
  vergibRecht(w.roh, { personId: w.p.lehrkraft, recht: "schulzahlen", von: w.p.admin2, jetzt: iso(T0) });
  const cAdmin = await w.sitzung(w.p.admin, ADMIN_A);
  const schritt = await w.aufruf("GET", pfade[0]!, { cookie: cAdmin });
  assert.equal(schritt.status, 200, await schritt.clone().text());
  assert.equal(schritt.headers.get("cache-control"), "no-store");
  assert.equal(((await schritt.json()) as { punkte: unknown[] }).punkte.length, 7);
  assert.equal((await w.aufruf("GET", pfade[1]!, { cookie: cAdmin })).status, 200);
  const andere: [string, string | undefined, number][] = [
    ["Fach-Admin", await w.sitzung(w.p.fachAdmin, "u-fa"), 403], ["Klassenlehrkraft", await w.sitzung(w.p.klassenleitung, "u-kl"), 403],
    ["Schulleitung", await w.sitzung(w.p.lehrkraft, "u-lk"), 403], ["Lehrkraft", await w.sitzung(legeLehrkraft(w), "u-einfach"), 403],
    ["Kind", await w.sitzung(w.p.kind, "u-k1"), 403], ["ohne Sitzung", undefined, 401],
  ];
  for (const [wer, cookie, status] of andere) for (const pfad of pfade) {
    const r = await w.aufruf("GET", pfad, { cookie });
    assert.ok(status === 403 ? r.status === 403 : r.status === 401 || r.status === 403, `${wer} ${pfad}: ${r.status}`);
  }
  const aus = welt({ env: { ...ENV, KONTO_VERWALTUNG: "aus" } });
  const cAus = await aus.sitzung(aus.p.admin, ADMIN_A);
  for (const pfad of pfade) assert.equal((await aus.aufruf("GET", pfad, { cookie: cAus })).status, 404, pfad);
  const ohne = welt({ env: { ...ENV, KONTO_UEBERSICHT: "aus" } });
  const cOhne = await ohne.sitzung(ohne.p.admin, ADMIN_A);
  for (const pfad of pfade) {
    const r = await ohne.aufruf("GET", pfad, { cookie: cOhne });
    assert.deepEqual([r.status, await code(r)], [404, "uebersicht-aus"], pfad);
  }
});

test("Schalter aus: /api/verwaltung, die interne Route und die Übersichten der Verwaltung antworten mit 404, die Menüs sind leer", async () => {
  const env = { ...ENV, KONTO_VERWALTUNG: "aus" };
  const w = welt({ env });
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  for (const pfad of ["/api/verwaltung/ich", "/api/verwaltung/konto/admin/plattform/personen", "/api/verwaltung/konto/klassenlehrkraft/plattform/klassenleitung", "/api/verwaltung/version"]) {
    const r = await w.aufruf("GET", pfad, { cookie: c });
    assert.equal(r.status, 404, pfad);
    assert.equal(await code(r), "verwaltung-aus", pfad);
  }
  const r = await w.aufruf("GET", "/recht/schule", { cookie: c });
  assert.equal(r.status, 404);
  assert.equal(await code(r), "verwaltung-aus");
  const beleg = bildeVerwaltungsBeleg({ person: w.p.admin, art: "rollen", ziel: "mathe" }, env, T0)!;
  const intern = await w.internMathe.request("/rollen-der-person", { headers: { [INTERN_KOPF]: GEHEIM, [PERSON_KOPF]: w.p.admin, [ART_KOPF]: "rollen", [BELEG_KOPF]: beleg } });
  assert.equal(intern.status, 404);
});

test("verwaltungsMenue: Klassenleitung und Übersicht nur mit KONTO_UEBERSICHT, Kinder nichts", () => {
  const sicht = { personId: "p", uuid: "", angelegt: iso(T0), frisch: true, lehrkraft: true, plattformAdmin: true, ansichtAdmin: false, schulzahlen: false, klassenleitungen: [], einzelkinder: [], offenerAntrag: false };
  assert.deepEqual(verwaltungsMenue(sicht, [], { KONTO_UEBERSICHT: "aus" }), ["konten", "fach", "einstellungen", "mein-zugang", "version"]);
  assert.deepEqual(verwaltungsMenue({ ...sicht, plattformAdmin: false, schulzahlen: true }, [], { KONTO_UEBERSICHT: "an" }), ["uebersicht", "mein-zugang"]);
  assert.deepEqual(verwaltungsMenue({ ...sicht, lehrkraft: false, plattformAdmin: false }, [], { KONTO_UEBERSICHT: "an" }), []);
  assert.deepEqual(verwaltungsMenue({ ...sicht, plattformAdmin: false }, [{ fach: "mathe", status: "ok", zugeordnet: true, lehrkraft: true, admin: true }], {}), ["konten", "fach", "einstellungen", "mein-zugang"]);
  // „Alle Fächer“ nach derselben Regel wie die Prüfung der Ansichten: auch mit Einzelkind-Recht, nicht schon mit einem offenen Antrag
  const lk = { ...sicht, plattformAdmin: false };
  assert.deepEqual(verwaltungsMenue({ ...lk, einzelkinder: ["kind"] }, [], { KONTO_UEBERSICHT: "an" }), ["uebersicht", "mein-zugang"]);
  assert.deepEqual(verwaltungsMenue({ ...lk, offenerAntrag: true }, [], { KONTO_UEBERSICHT: "an" }), ["mein-zugang"]);
  assert.deepEqual(verwaltungsMenue({ ...lk, einzelkinder: ["kind"] }, [], { KONTO_UEBERSICHT: "aus" }), ["mein-zugang"]);
});

test("Offener Antrag: nur „Mein Zugang“ mit Hinweis; erst das bestätigte Einzelkind-Recht bringt „Alle Fächer“ ins Menü und lässt die Person ein", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.lehrkraft, "u-lk");
  const ohne = await w.ich(c);
  assert.deepEqual([ohne.menue, ohne.antragOffen], [["mein-zugang"], undefined], "ohne Recht und ohne Antrag nicht");
  const antrag = beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.lehrkraft, kindPersonId: w.p.kind, begruendung: "Förderplan", jetzt: w.zeit.ms });
  const offen = await w.ich(c);
  assert.deepEqual([offen.menue, offen.antragOffen], [["mein-zugang"], true], "offener Antrag: nur der Hinweis in „Mein Zugang“");
  assert.equal((await w.aufruf("GET", "/recht/irgendeine", { cookie: c })).status, 403, "der Antrag allein öffnet nichts");
  bestaetigeEinzelkind(w.roh, antrag.id, w.p.admin2, w.zeit.ms);
  const ich = await w.ich(c);
  assert.deepEqual(ich.menue, ["uebersicht", "mein-zugang"]);
  assert.equal(ich.einzelkinder, 1);
  assert.equal(ich.antragOffen, undefined, "der Antrag ist entschieden");
  assert.equal((await w.aufruf("GET", "/recht/irgendeine", { cookie: c })).status, 200, "dieselbe Regel wie das Menü");
});

test("Plattform-Admin nur mit Bestätigung eines Fachs: veraltete Rolle in konto__zuordnung reicht nicht", async () => {
  const w = welt();
  // in Physik ist die Fach-Person keine Lehrkraft mehr (users.role), die Zuordnung im Konto sagt noch teacher
  w.physik.prepare("UPDATE users SET role = 'student' WHERE id = 'pa'").run();
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const ich = await w.ich(c);
  assert.equal(ich.lehrkraft, true, "Vorauswahl aus der Zuordnung");
  assert.equal(ich.plattformAdmin, false, "kein Fach bestätigt die Lehrkraft");
  assert.ok(!ich.menue.includes("konten") && !ich.menue.includes("version"));
  const r = await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: c });
  assert.equal(r.status, 403);
  assert.equal(await code(r), "kein-plattform-admin");
  assert.equal((await w.aufruf("GET", "/api/verwaltung/version", { cookie: c })).status, 403);
});

test("Plattform-Admin ohne erreichbares Fach: keine Konten (fail-closed)", async () => {
  const w = welt({ physikAus: true });
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const ich = await w.ich(c);
  assert.equal(ich.plattformAdmin, false, "die einzige Lehrkraft-Zuordnung liegt im ausgefallenen Fach");
  assert.equal((await w.aufruf("GET", "/api/verwaltung/konto/admin/plattform/personen", { cookie: c })).status, 403);
});

test("Klassenleitung in der Verwaltung: Einmal-Übernahme bietet die Admins aller Fächer an und vergibt nur an sie", async () => {
  const w = welt();
  w.admins.physik.add("lkp"); // die Lehrkraft ist in Physik Admin
  const c = await w.sitzung(w.p.admin, ADMIN_A);
  const r = await w.aufruf("GET", "/api/verwaltung/konto/klassenlehrkraft/plattform/klassenleitung", { cookie: c });
  assert.equal(r.status, 200, await r.clone().text());
  const daten = (await r.json()) as { uebernahme: { personId: string }[] };
  assert.deepEqual(daten.uebernahme.map((u) => u.personId).sort(), [w.p.fachAdmin, w.p.lehrkraft].sort(), "Mathe und Physik; Plattform-Admins aus der Liste nicht");
  const fremd = await w.aufruf("POST", "/api/verwaltung/konto/klassenlehrkraft/plattform/rechte/uebernahme", { cookie: c, body: { personen: [w.p.klassenleitung] } });
  assert.equal(fremd.status, 404, "keine Person, die in keinem Fach Admin ist");
  const ok = await w.aufruf("POST", "/api/verwaltung/konto/klassenlehrkraft/plattform/rechte/uebernahme", { cookie: c, body: { personen: [w.p.lehrkraft] } });
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal(((await ok.json()) as { angefragt: number }).angefragt, 1, "wartet auf die zweite Plattform-Admin-Person");
});

test("Interne Route fach-admins: nur mit Beleg der Art fach-admins für genau dieses Fach", async () => {
  const w = welt();
  const person = w.p.admin;
  const beleg = (art: "fach-admins" | "rollen", ziel = "mathe") => bildeVerwaltungsBeleg({ person, art, ziel }, ENV, T0)!;
  const gut = { [INTERN_KOPF]: GEHEIM, [PERSON_KOPF]: person, [ART_KOPF]: "fach-admins", [BELEG_KOPF]: beleg("fach-admins") };
  const ok = await w.internMathe.request("/fach-admins", { headers: gut });
  assert.equal(ok.status, 200);
  const body = (await ok.json()) as { fach: string; personen: string[] };
  assert.equal(body.fach, "mathe");
  assert.deepEqual(body.personen.sort(), [w.p.admin2, w.p.fachAdmin].sort());
  for (const kopf of [{ ...gut, [BELEG_KOPF]: beleg("rollen") }, { ...gut, [ART_KOPF]: "rollen" }, { ...gut, [BELEG_KOPF]: beleg("fach-admins", "physik") }, { ...gut, [INTERN_KOPF]: "" }]) {
    assert.equal((await w.internMathe.request("/fach-admins", { headers: kopf })).status, 404);
  }
});
