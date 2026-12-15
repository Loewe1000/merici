// Zugriffsprotokoll zum Lesen (Paket 12): GET /api/konto/admin/plattform/zugriffe nur für Plattform-Admins, Namen erst bei der Anfrage aufgelöst,
// Filter (Tage, Art, Lehrkraft, Kind), Art „druck“, Frist 180 Tage. Das Schreiben (eine Zeile je Lehrkraft, Art, Gegenstand und Tag) prüft
// mit-app/uebersicht-schule.test.ts am Koordinator. npx tsx --test packages/kern/server/tests/konto-zugriffe.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { kontoAdminRouten } from "../konto/admin-routes.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { legeKontoSitzungAn } from "../konto/sitzung.ts";
import { bereinigeZugriffe, leseZugriffe, protokolliereZugriff, ZUGRIFF_TAGE } from "../konto/zugriff.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { liesZugriffe } from "../../src/shared/konto-admin-types.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "./konto-hilfe.ts";

const T0 = Date.parse("2026-12-10T08:00:00.000Z");
const TAG = 86_400_000;
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ENV = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: ADMIN_A };
const nowIso = new Date(T0).toISOString();

function welt() {
  const datei = neueGesamtdatei("zugriffe");
  const mathe = fachMitKonto(datei, "mathe");
  const roh = rohVon(mathe);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student"; name?: string }) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, l.name ?? `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: nowIso });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    ta: login(mathe, "ta", { rolle: "teacher", uuid: ADMIN_A, name: "Anna Admin" }),
    l1: login(mathe, "l1", { rolle: "teacher", uuid: "u-l1", name: "Lena Lehrer" }),
    k1: login(mathe, "k1", { uuid: "u-k1", name: "Kim Kind" }),
  };
  roh.prepare("INSERT INTO konto__klasse (gruppen_key, name, jahrgang, zuletzt_gesehen) VALUES ('uuid:k7b', '7b', 7, ?)").run(nowIso);
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env: ENV, jetzt: T0 }) });
  });
  app.route("/api/konto/admin", kontoAdminRouten({
    db: mathe, secure: false, env: ENV, jetzt: () => T0,
    fachUser: (c) => {
      const id = c.req.header("x-user");
      return (id ? (mathe.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as { id: string; role: string } | undefined) : undefined) ?? null;
    },
    istFachAdmin: () => false,
    fachCookie: () => undefined,
  }));
  const sitzung = async (person: string, uuid: string) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0]!;
  };
  const lies = async (pfad: string, o: { cookie?: string; user?: string } = {}) => {
    const r = await app.request(`/api/konto/admin${pfad}`, { headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.user ? { "x-user": o.user } : {}) } });
    return { status: r.status, json: (await r.json()) as Record<string, unknown> };
  };
  return { mathe, roh, p, sitzung, lies };
}

test("Zugriffsprotokoll: nur Plattform-Admins lesen es; eine Lehrkraft und ein Aufruf ohne Sitzung bekommen 403", async () => {
  const w = welt();
  protokolliereZugriff(w.roh, w.p.l1, "schule", "schule", T0);
  const admin = await w.sitzung(w.p.ta, ADMIN_A);
  assert.equal((await w.lies("/plattform/zugriffe", { cookie: admin, user: "ta" })).status, 200);
  const lehr = await w.sitzung(w.p.l1, "u-l1");
  assert.equal((await w.lies("/plattform/zugriffe", { cookie: lehr, user: "l1" })).status, 403);
  assert.equal((await w.lies("/plattform/zugriffe", { user: "ta" })).status, 403, "ohne Konto-Sitzung nie");
});

test("Zugriffsprotokoll: Zeilen je Lehrkraft, Art, Gegenstand und Tag; Namen der Lehrkraft, der Klasse und des Kindes erst bei der Anfrage, Art „druck“ und Filter", async () => {
  const w = welt();
  protokolliereZugriff(w.roh, w.p.l1, "klasse", "klasse:uuid:k7b", T0);
  protokolliereZugriff(w.roh, w.p.l1, "klasse", "klasse:uuid:k7b", T0 + 1000);
  protokolliereZugriff(w.roh, w.p.l1, "druck", "klasse:uuid:k7b", T0);
  protokolliereZugriff(w.roh, w.p.l1, "export", "schule", T0 + TAG);
  protokolliereZugriff(w.roh, w.p.ta, "kind", `kind:${w.p.k1}`, T0 - 2 * TAG);
  protokolliereZugriff(w.roh, w.p.ta, "schule", "schule", T0 - 40 * TAG);
  const admin = await w.sitzung(w.p.ta, ADMIN_A);
  const alle = await w.lies("/plattform/zugriffe", { cookie: admin, user: "ta" });
  const zeilen = liesZugriffe(alle.json);
  assert.equal(alle.json.gesamt, 5);
  assert.deepEqual(zeilen.map((z) => [z.tag, z.art, z.zaehler]), [
    ["2026-12-11", "export", 1], ["2026-12-10", "druck", 1], ["2026-12-10", "klasse", 2], ["2026-12-08", "kind", 1], ["2026-10-31", "schule", 1],
  ]);
  const klasse = zeilen.find((z) => z.art === "klasse")!;
  assert.equal(klasse.zaehler, 2, "zwei Aufrufe am selben Tag sind eine Zeile mit Zähler 2");
  assert.equal(klasse.lehrkraft.name, "Lena Lehrer");
  assert.deepEqual(klasse.gegenstand, { art: "klasse", name: "7b" });
  assert.equal(zeilen.find((z) => z.art === "druck")!.gegenstand.name, "7b");
  const kind = zeilen.find((z) => z.art === "kind")!;
  assert.equal(kind.gegenstand.name, "Kim Kind");
  assert.equal(kind.gegenstand.person, w.p.k1);
  assert.equal(zeilen.find((z) => z.art === "export")!.gegenstand.art, "schule");
  // Filter: Art, Tage (die Zeile vor 40 Tagen fällt bei 30 Tagen heraus), Lehrkraft, Kind
  assert.deepEqual(liesZugriffe((await w.lies("/plattform/zugriffe?art=druck", { cookie: admin, user: "ta" })).json).map((z) => z.art), ["druck"]);
  assert.equal(liesZugriffe((await w.lies("/plattform/zugriffe?tage=30", { cookie: admin, user: "ta" })).json).length, 4);
  assert.equal(liesZugriffe((await w.lies(`/plattform/zugriffe?lehrkraft=${w.p.ta}`, { cookie: admin, user: "ta" })).json).length, 2);
  assert.equal(liesZugriffe((await w.lies(`/plattform/zugriffe?kind=${w.p.k1}`, { cookie: admin, user: "ta" })).json).length, 1);
  assert.equal((await w.lies("/plattform/zugriffe?art=gibtesnicht", { cookie: admin, user: "ta" })).status, 400);
  assert.equal((await w.lies("/plattform/zugriffe?tage=x", { cookie: admin, user: "ta" })).status, 400);
  // keine Inhalte: die Antwort kennt nur Tag, Art, Zähler, Lehrkraft und Gegenstand
  for (const z of alle.json.zugriffe as Record<string, unknown>[]) assert.deepEqual(Object.keys(z).sort(), ["art", "gegenstand", "lehrkraft", "tag", "zaehler"]);
});

test("Zugriffsprotokoll: ein Kind ohne Verbindung („kind-fach:…“) steht mit Namen da, ein gelöschtes ohne", async () => {
  const w = welt();
  const userId = (w.roh.prepare("SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = 'mathe'").get(w.p.k1) as { user_id: string }).user_id;
  protokolliereZugriff(w.roh, w.p.ta, "kind", `kind-fach:mathe:${userId}`, T0);
  protokolliereZugriff(w.roh, w.p.ta, "kind", "kind-fach:mathe:weg", T0 - TAG);
  const admin = await w.sitzung(w.p.ta, ADMIN_A);
  const zeilen = liesZugriffe((await w.lies("/plattform/zugriffe", { cookie: admin, user: "ta" })).json);
  assert.deepEqual(zeilen.map((z) => z.gegenstand), [{ art: "kind", name: "Kim Kind" }, { art: "kind", name: "" }]);
});

test("Zugriffsprotokoll: 180 Tage, danach gelöscht; die Abfrage reicht nie weiter zurück", () => {
  const w = welt();
  protokolliereZugriff(w.roh, w.p.l1, "schule", "schule", T0);
  protokolliereZugriff(w.roh, w.p.l1, "druck", "schule", T0);
  assert.equal(ZUGRIFF_TAGE, 180);
  assert.equal(leseZugriffe(w.roh, { jetztMs: T0 + 10 * TAG, tage: 365, limit: 50, offset: 0 }).gesamt, 2);
  assert.equal(leseZugriffe(w.roh, { jetztMs: T0 + 182 * TAG, tage: 365, limit: 50, offset: 0 }).gesamt, 0, "älter als 180 Tage wird auch auf Wunsch nicht gezeigt");
  assert.equal(bereinigeZugriffe(w.roh, T0 + 179 * TAG), 0);
  assert.equal(bereinigeZugriffe(w.roh, T0 + 182 * TAG), 2);
});

test("Zugriffsprotokoll: die Art „bogen“ ist lesbar und filterbar, der Gegenstand ist das Kind", async () => {
  const w = welt();
  protokolliereZugriff(w.roh, w.p.l1, "bogen", `kind:${w.p.k1}`, T0);
  protokolliereZugriff(w.roh, w.p.l1, "kind", `kind:${w.p.k1}`, T0);
  const admin = await w.sitzung(w.p.ta, ADMIN_A);
  const r = await w.lies("/plattform/zugriffe?art=bogen", { cookie: admin, user: "ta" });
  assert.equal(r.status, 200);
  assert.deepEqual(liesZugriffe(r.json).map((z) => [z.art, z.gegenstand.art, z.gegenstand.name]), [["bogen", "kind", "Kim Kind"]]);
});
