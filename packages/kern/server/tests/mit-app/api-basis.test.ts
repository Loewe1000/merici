// Gemeinsamer Client-Kern (src/api-basis.ts): Zustand „Konto-Sitzung ohne Zuordnung“ aus /api/me, Fehlerübersetzung, Konfiguration zur
// Laufzeit (kontoSitzung, startUrl). fetch wird ersetzt, kein Server nötig.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/api-basis.test.ts   (in einer App; läuft in allen vieren)

import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  ApiError, aktuelleKeineZuordnung, abmeldenUeberall, bumpSessionEpoch, configLaden, currentSessionEpoch, faecherAusKeineZuordnung, kontoMeLaden,
  kontoSitzungAktiv, meLaden, onKeineZuordnung, setExamActiveHandler, setNichtGefundenHandler, setUnauthorizedHandler, setzeKeineZuordnung, starteStilleAnmeldung,
} from "../../../src/api-basis.ts";
import { startUrl } from "../../../src/shared/start.ts";

const echtesFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = echtesFetch; setzeKeineZuordnung(null); setUnauthorizedHandler(null); setExamActiveHandler(null); setNichtGefundenHandler(null); });

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const stub = (f: (url: string, init?: RequestInit) => Response | Promise<Response>) => { globalThis.fetch = (async (u: string, i?: RequestInit) => f(String(u), i)) as typeof fetch; };
const FAECHER = [{ fach: "mathe", rolle: "student", hier: true, pfad: "/mathe/" }, { fach: "physik", rolle: "student", hier: false, pfad: "/physik/" }];

test("me: 401 mit Code no-assignment merkt die Fächer, meldet niemanden an und ruft den 401-Handler nicht", async () => {
  let handler = 0;
  setUnauthorizedHandler(() => { handler += 1; });
  stub(() => json(401, { error: "Du bist angemeldet …", code: "no-assignment", faecher: FAECHER }));
  const epoche = currentSessionEpoch();
  assert.equal(await meLaden(), null);
  assert.deepEqual(aktuelleKeineZuordnung(), FAECHER);
  assert.equal(handler, 0, "quiet401: kein Handler");
  assert.equal(currentSessionEpoch(), epoche + 1, "401 erhöht wie bisher die Sitzungs-Epoche");
});

test("me: gewöhnliches 401 (alter Server, nicht angemeldet) löscht den Zustand; erfolgreiche Antwort auch", async () => {
  setzeKeineZuordnung(FAECHER as never);
  stub(() => json(401, { error: "Du bist nicht angemeldet. Bitte melde dich an." }));
  assert.equal(await meLaden(), null);
  assert.equal(aktuelleKeineZuordnung(), null);
  setzeKeineZuordnung(FAECHER as never);
  stub(() => json(200, { id: "u1" }));
  assert.deepEqual(await meLaden(), { id: "u1" });
  assert.equal(aktuelleKeineZuordnung(), null);
});

test("me: andere Fehler werden weitergereicht und lassen den Zustand stehen", async () => {
  setzeKeineZuordnung(FAECHER as never);
  stub(() => json(503, { error: "gerade nicht" }));
  await assert.rejects(meLaden(), (e) => e instanceof ApiError && e.status === 503);
  assert.deepEqual(aktuelleKeineZuordnung(), FAECHER);
});

test("404 ohne Meldung des Servers ruft den Handler (Sprach-Apps), eine 404 mit Meldung oder ein anderer Fehler nicht", async () => {
  let gerufen = 0;
  setNichtGefundenHandler(() => { gerufen += 1; });
  for (const antwort of [() => json(404, { error: "Nicht gefunden." }), () => json(503, { error: "gerade nicht" })]) {
    stub(antwort);
    await assert.rejects(meLaden());
  }
  assert.equal(gerufen, 0);
  stub(() => new Response("Nicht gefunden.", { status: 404 }));
  await assert.rejects(meLaden(), (e) => e instanceof ApiError && e.status === 404);
  assert.equal(gerufen, 1);
});

test("faecherAusKeineZuordnung: nur Code no-assignment mit Liste, kaputte Einträge fallen weg", () => {
  assert.equal(faecherAusKeineZuordnung(undefined), null);
  assert.equal(faecherAusKeineZuordnung({ code: "signed-out", faecher: FAECHER }), null);
  assert.equal(faecherAusKeineZuordnung({ code: "no-assignment" }), null);
  assert.deepEqual(faecherAusKeineZuordnung({ code: "no-assignment", faecher: [...FAECHER, null, { fach: 3 }, { fach: "x" }] }), FAECHER);
});

test("Hörer des Zustands werden bei Änderung gerufen, nicht bei Gleichheit", () => {
  let n = 0;
  const ab = onKeineZuordnung(() => { n += 1; });
  setzeKeineZuordnung(FAECHER as never);
  setzeKeineZuordnung(FAECHER as never);
  setzeKeineZuordnung(null);
  ab();
  setzeKeineZuordnung(FAECHER as never);
  assert.equal(n, 2);
});

test("401 mit anderem Code reicht den Code an den Handler (other-account, signed-out)", async () => {
  const codes: (string | undefined)[] = [];
  setUnauthorizedHandler((c) => codes.push(c));
  stub(() => json(401, { error: "x", code: "other-account" }));
  const { apiRequest } = await import("../../../src/api-basis.ts");
  await assert.rejects(apiRequest("GET", "/api/classes"));
  assert.deepEqual(codes, ["other-account"]);
  void bumpSessionEpoch;
});

test("Testmodus: 423 exam-active ruft den Handler der App", async () => {
  const gesehen: string[] = [];
  setExamActiveHandler((id) => gesehen.push(id));
  stub(() => json(423, { error: "Test", code: "exam-active", examId: "e1" }));
  const { apiRequest } = await import("../../../src/api-basis.ts");
  await assert.rejects(apiRequest("GET", "/api/home"));
  assert.deepEqual(gesehen, ["e1"]);
});

test("configLaden: kontoSitzung und startUrl gelten danach; ohne Felder wie vorher", async () => {
  const bauwert = startUrl();
  stub(() => json(200, { sso: { enabled: true, label: "x" }, kontoSitzung: true, startUrl: "https://start.example.org/" }));
  await configLaden();
  assert.equal(kontoSitzungAktiv(), true);
  assert.equal(startUrl(), "https://start.example.org/");
  stub(() => json(200, { sso: { enabled: true, label: "x" } }));
  await configLaden();
  assert.equal(kontoSitzungAktiv(), false);
  assert.equal(startUrl(), bauwert);
});

test("Konto-Anfragen: Pfade und Methoden; Stille Anmeldung liefert nur eine http(s)-Adresse, sonst null (Rückfall auf normale Anmeldung)", async () => {
  const gesehen: string[] = [];
  stub((u, i) => { gesehen.push(`${i?.method} ${u}`); return json(200, u.includes("stille") ? { url: "https://iserv.example.org/auth" } : { ok: true, schicht: false, sitzungAn: false, angemeldet: false, faecher: [] }); });
  await kontoMeLaden();
  await abmeldenUeberall();
  assert.equal(await starteStilleAnmeldung(), "https://iserv.example.org/auth");
  assert.deepEqual(gesehen, ["GET /api/konto/me", "POST /api/konto/abmelden-ueberall", "POST /auth/iserv/stille-anmeldung"]);
  stub(() => json(200, { url: "javascript:alert(1)" }));
  assert.equal(await starteStilleAnmeldung(), null);
  stub(() => json(404, { error: "gibt es nicht" }));
  assert.equal(await starteStilleAnmeldung(), null);
  stub(() => { throw new Error("offline"); });
  assert.equal(await starteStilleAnmeldung(), null);
});
