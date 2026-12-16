// Ganze App des Fachs in jsdom mit nachgebautem Server (Paket 19): Kontowechsel in einem anderen Tab und Abmelden von Hand leeren Adresse und Verlauf,
// ein gescheitertes Abmelden täuscht keines vor. Erfundene Daten, kein Netz.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/leerlauf-app.test.ts   (in einer App)
import { after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { JSDOM } from "jsdom";

// Vite-Eigenheiten für Node: Stile, Bilder und Adressen leer, import.meta.env wie im fertigen Bau
registerHooks({
  load: (url, kontext, weiter) => {
    if (/\.(css|svg|png|webp|woff2|mp3)$/.test(url.split("?")[0]!) || /\?(url|worker|raw|inline)/.test(url)) return { format: "module", source: "export default \"\";", shortCircuit: true };
    const r = weiter(url, kontext);
    if (!/node_modules/.test(url) && r.source && String(r.source).includes("import.meta.")) return { ...r, source: String(r.source).replaceAll("import.meta.env", "({ DEV: false, PROD: true, BASE_URL: \"/\" })").replace(/import\.meta\.glob\([^)]*\)/g, "({})") };
    return r;
  },
});
const dom = new JSDOM("<!doctype html><title>App</title><body><div id=\"root\"></div></body>", { url: "http://merici.example/fach/#/lehrkraft/aufgaben", pretendToBeVisual: true });
const w = dom.window as unknown as Window & typeof globalThis;
w.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
w.scrollTo = (() => {}) as never;
for (const name of Object.getOwnPropertyNames(dom.window)) if (!(name in globalThis) && !/^(webkit|on)/.test(name)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: (dom.window as never)[name] });
Object.assign(globalThis, { window: w, document: w.document, Event: w.Event, CustomEvent: w.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true });
class Beobachter { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
Object.assign(globalThis, { ResizeObserver: Beobachter, IntersectionObserver: Beobachter });
/** Wie im Browser: erreicht jedes andere Kanal-Objekt gleichen Namens, auch im selben Tab, nur nicht sich selbst */
class Kanal {
  static alle = new Set<Kanal>();
  onmessage: ((e: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) { Kanal.alle.add(this); }
  postMessage(data: unknown) { for (const k of [...Kanal.alle]) if (k !== this && k.name === this.name) setTimeout(() => { if (Kanal.alle.has(k)) k.onmessage?.({ data }); }, 0); }
  close() { Kanal.alle.delete(this); }
}
Object.assign(globalThis, { BroadcastChannel: Kanal });
Object.assign(w, { ResizeObserver: Beobachter, IntersectionObserver: Beobachter, BroadcastChannel: Kanal });

const React = await import("react");
const { act } = React;
(globalThis as { React?: unknown }).React = React;
const { createRoot } = await import("react-dom/client");
const { default: App } = await import("@app/src/App");
const { navigate } = await import("@app/src/ui/router");
const { profil } = await import("../../../src/shared/profil.ts");

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const warte = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const verlauf = () => sessionStorage.getItem(`${profil.storage.dot}.nav`) ?? "";
const seite = () => document.body.textContent ?? "";
const knopf = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent!.trim() === text) as HTMLButtonElement | undefined;

/** Server: person = wer laut Cookie angemeldet ist; alles Übrige antwortet mit 503 (die Seiten zeigen dann ihren Fehlerkasten) */
const server = { person: "anna" as string | null, konto: true, ohneNetz: false, abgemeldet: 0, stand: { an: false } as object, anfragen: [] as string[] };
globalThis.fetch = (async (u: string, i?: RequestInit) => {
  const url = String(u);
  const wer = ((i?.headers ?? {}) as Record<string, string>)["X-MM-User"];
  server.anfragen.push(`${i?.method ?? "GET"} ${url}`);
  if (url.endsWith("/api/config")) return json(200, { schoolName: "Testschule", sso: { enabled: true, label: "Mit IServ anmelden" }, demo: false, ...(server.konto ? { kontoSitzung: true } : {}) });
  if (url.endsWith("/api/me")) return server.person ? json(200, { id: server.person, name: "Anna Muster", role: "teacher", settings: {} }) : json(401, { error: "x", code: "signed-out" });
  if (server.ohneNetz && url.endsWith("/api/logout")) throw new TypeError("fetch failed");
  if (wer && wer !== server.person) return json(401, { error: "x", code: server.person ? "other-account" : "signed-out" });
  if (url.endsWith("/api/logout")) { server.person = null; server.abgemeldet += 1; return json(200, { ok: true }); }
  if (url.endsWith("/api/konto/aktivitaet")) return json(200, server.stand);
  if (url.endsWith("/api/verwaltung/ich")) return json(200, { angemeldet: true, lehrkraft: true, plattformAdmin: false, ansichtAdmin: false, schulzahlen: false, klassenleitungen: [], einzelkinder: 0, frisch: true, zweitbestaetigung: false, menue: ["mein-zugang"], faecher: [] });
  if (url.includes("/api/paused")) { await new Promise((r) => setTimeout(r, 60)); server.anfragen.push(`fertig ${url}`); return json(200, { ok: true }); }
  if (url.endsWith("/api/konto/me")) return json(200, { schicht: true, sitzungAn: true, angemeldet: true, faecher: [] });
  return json(503, { error: "gerade nicht" });
}) as typeof fetch;

let wurzel: ReturnType<typeof createRoot> | null = null;
/** Lehrkraft war auf „Aufgaben“ und steht jetzt auf „Mein Konto“ */
async function oeffne(konto = true) {
  Object.assign(server, { person: "anna", konto, ohneNetz: false, abgemeldet: 0, stand: { an: false }, anfragen: [] });
  navigate("#/lehrkraft/aufgaben");
  await warte(20);
  wurzel = createRoot(document.getElementById("root")!);
  await act(async () => { wurzel!.render(React.createElement(App)); });
  await warte(30);
  await act(async () => { navigate("#/konto"); });
  await warte(400);
  assert.match(verlauf(), /lehrkraft\/aufgaben/, "Verlauf ist gemerkt");
}
afterEach(async () => { await act(async () => { wurzel?.unmount(); }); wurzel = null; });
// Uhren der App und der Seite enden mit dem Fenster
after(() => { dom.window.close(); setTimeout(() => process.exit(), 50).unref(); });

test("Kontowechsel in einem anderen Tab: die Karte steht da, Adresse und Verlauf der vorigen Person sind schon vor dem Neuladen leer", async () => {
  await oeffne();
  server.person = "ben";
  await act(async () => { window.dispatchEvent(new Event("focus")); document.dispatchEvent(new Event("visibilitychange")); });
  // irgendeine Anfrage der alten Seite
  const { request } = await import("../../../src/api-basis.ts");
  await act(async () => { await request("GET", "/api/classes").catch(() => undefined); });
  await warte(400);
  assert.match(seite(), /inzwischen ein anderes Konto angemeldet/);
  assert.equal(location.hash, "#/");
  assert.doesNotMatch(verlauf(), /lehrkraft|konto/);
});

test("Abmelden ohne Verbindung: Fehler auf „Mein Konto“, die Seite bleibt angemeldet; danach klappt es und der Verlauf ist leer", async () => {
  await oeffne();
  server.ohneNetz = true;
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(100);
  assert.equal(location.hash, "#/konto");
  assert.ok(knopf("Abmelden") && !knopf("Abmelden")!.disabled, "noch einmal möglich");
  assert.match(document.querySelector(".konto-aktionen [role=alert]")?.textContent ?? "", /\S/, "der Fehler steht bei den Knöpfen");
  server.ohneNetz = false;
  // liegengebliebener Haken der Startseite (leerlauf-kern, HAKEN_SCHLUESSEL): darf die Anmeldeseite für die nächste Person nicht vorbelegen
  sessionStorage.setItem("merici.geraet-bleibt", String(Date.now()));
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(400);
  assert.equal(sessionStorage.getItem("merici.geraet-bleibt"), null);
  assert.equal(server.abgemeldet, 1);
  assert.match(seite(), /Mit IServ anmelden/);
  assert.equal(location.hash, "#/");
  assert.doesNotMatch(verlauf(), /lehrkraft|konto/);
});

test("Abmelden, während schon jemand anderes angemeldet ist: dessen Anmeldung bleibt, die Seite zeigt die Karte", async () => {
  await oeffne();
  server.person = "ben";
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(400);
  assert.equal(server.person, "ben");
  assert.match(seite(), /inzwischen ein anderes Konto angemeldet/);
});

test("Ohne Konto-Sitzung wie vorher: der Tab meldet sich auch ohne Antwort des Servers ab", async () => {
  await oeffne(false);
  server.ohneNetz = true;
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(100);
  assert.match(seite(), /Mit IServ anmelden/);
});

const frist = (restSekunden: number) => ({ an: true, angemeldet: true, minuten: 45, meldeAbstandSekunden: 20, geraet: null, restSekunden });

test("Verwaltung: „Abmelden“ führt zur Startseite, auch wenn andere Tabs gleich danach rufen; nach dem Ablauf zurück auf ihre Anmeldeseite", async () => {
  const { default: VerwaltungsApp } = await import("../../../src/ui/verwaltung/VerwaltungsApp.tsx");
  const { rufeAndereTabs, KANAL } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  const { configLaden } = await import("../../../src/api-basis.ts");
  const ziele: string[] = [];
  const zeige = async () => {
    Object.assign(server, { person: "anna", konto: true, ohneNetz: false, abgemeldet: 0, stand: frist(2000), anfragen: [] });
    await configLaden();
    ziele.length = 0;
    wurzel = createRoot(document.getElementById("root")!);
    await act(async () => { wurzel!.render(React.createElement(VerwaltungsApp, { wechsle: (z: string) => void ziele.push(z) })); });
    await warte(100);
  };
  const andererTab = async () => { const k = new BroadcastChannel(KANAL); k.postMessage("anderer-tab"); await warte(60); k.close(); };
  await zeige();
  const gefragt = () => server.anfragen.filter((a) => a.endsWith("/aktivitaet")).length;
  assert.equal(gefragt(), 1, "beim Start fragt der Tab nur einmal, der eigene Ruf zählt nicht");
  rufeAndereTabs();
  await warte(60);
  assert.equal(gefragt(), 1, "auch ein neues Kanal-Objekt im selben Tab weckt den eigenen Wächter nicht");
  await andererTab();
  assert.equal(gefragt(), 2);
  server.ohneNetz = true;
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(60);
  assert.deepEqual(ziele, []);
  assert.match(seite(), /Abmelden hat nicht geklappt/);
  server.ohneNetz = false;
  await act(async () => { knopf("Abmelden")!.click(); });
  await andererTab();
  assert.deepEqual(ziele, ["/"]);
  await act(async () => { wurzel!.unmount(); });

  await zeige();
  server.person = null;
  await andererTab();
  assert.deepEqual(ziele, ["/verwaltung/"]);
});

test("Runde ohne geprüfte Aufgabe: vor der Frage gesichert; „Aufhören“ danach verwirft sie wieder, ohne Sicherung ändert sich nichts", async () => {
  const { PracticeRound } = await import("../../../src/ui/player/RoundFrame.tsx");
  const { registerExerciseView } = await import("../../../src/ui/player/registry.tsx");
  const { sichere } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  registerExerciseView("probe-art", ({ onDraft }) => React.createElement("button", { type: "button", onClick: () => onDraft?.(["7"]) }, "Tippen"));
  const log: string[] = [];
  let gesendet = false;
  const pause = {
    resume: null, save: (s: { v: number }) => void log.push(`stand:${s.v}`), draftInputs: (d: unknown) => void log.push(`entwurf:${JSON.stringify(d)}`), onPause() {}, onDiscard: () => void log.push("verworfen"),
    begin() {}, watchStale: () => () => {}, gesendet: async () => { await new Promise((r) => setTimeout(r, 30)); gesendet = true; },
  };
  const zeige = async () => {
    log.length = 0;
    wurzel = createRoot(document.getElementById("root")!);
    const aufgabe = { kind: "probe-art", key: "a1", blockId: "probe", level: 1 };
    const quelle = { count: 3, next: () => ({ task: aufgabe, adjustment: null, index: 0 }), record: () => null };
    await act(async () => { wurzel!.render(React.createElement(PracticeRound, { source: quelle, title: "Probe", pause, noReport: true, onFinish() {}, onQuit: () => void log.push("zu") } as never)); });
  };
  const aufhoeren = async () => { await act(async () => { (document.querySelector(".quit-button") as HTMLButtonElement).click(); }); if (knopf("Aufhören")) await act(async () => { knopf("Aufhören")!.click(); }); };
  await zeige();
  await aufhoeren();
  assert.deepEqual(log, ["zu"]);
  await act(async () => { wurzel!.unmount(); });

  await zeige();
  await act(async () => { knopf("Tippen")!.click(); });
  await act(async () => { await sichere(window); });
  assert.deepEqual(log, ["stand:2", "entwurf:[\"7\"]"]);
  assert.equal(gesendet, true, "das Abmelden wartet, bis gesendet ist");
  await aufhoeren();
  assert.deepEqual(log.slice(2), ["verworfen"]);
});

test("Abmelden wartet auf Stand und Eingaben der Runde: die Eingaben gehen erst nach dem Stand hinaus, das Abmelden danach", async () => {
  const { Pauser } = await import("@app/src/ui/pause");
  const { beiSichern } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  const { meldeAbImFach } = await import("../../../src/ui/leerlauf.ts");
  const { configLaden } = await import("../../../src/api-basis.ts");
  Object.assign(server, { person: "anna", konto: true, anfragen: [] });
  await configLaden();
  const p = new Pauser("block:probe");
  const weg = beiSichern(() => { p.save({ href: "#/", title: "", count: 3, done: 0, pos: {}, state: {} } as never); p.draft([] as never, {} as never); return p.gesendet(); });
  server.anfragen.length = 0;
  const lauf = () => meldeAbImFach({ ueberall: false, angemeldet: true, ergebnisse: async () => {}, hier: async () => { server.anfragen.push("abmelden"); } });
  assert.equal(await lauf(), true);
  assert.deepEqual(server.anfragen, ["PUT /api/paused", "fertig /api/paused", "PUT /api/paused/draft", "fertig /api/paused/draft", "abmelden"]);
  // Schalter aus: wie vorher, ohne Sicherung
  server.konto = false;
  await configLaden();
  server.anfragen.length = 0;
  await lauf();
  assert.deepEqual(server.anfragen, ["abmelden"]);
  weg();
});

test("Anmeldeseite eines Fachs ohne Zuordnung: erkennt Ablauf, Abmelden und eine andere Person", async () => {
  const { frageStandOhneFach } = await import("../../../src/ui/leerlauf.ts");
  const liste = [{ fach: "mathe", rolle: "student", hier: false, pfad: "/mathe/" }];
  const echt = globalThis.fetch;
  let me: Response;
  globalThis.fetch = (async (u: string) => (String(u).endsWith("/api/me") ? me : json(200, frist(100)))) as typeof fetch;
  const frage = () => frageStandOhneFach(JSON.stringify(liste), null);
  try {
    me = json(401, { error: "x", code: "no-assignment", faecher: liste });
    assert.deepEqual(await frage(), frist(100));
    me = json(401, { error: "x", code: "no-assignment", faecher: [] });
    assert.deepEqual(await frage(), { weg: "anderes-konto" });
    me = json(200, { id: "ben" });
    assert.deepEqual(await frage(), { weg: "anderes-konto" });
    me = json(401, { error: "x", code: "leerlauf" });
    assert.deepEqual(await frage(), { weg: "leerlauf" });
    me = json(401, { error: "x", code: "signed-out" });
    assert.deepEqual(await frage(), { weg: "abgemeldet" });
    me = json(503, {});
    await assert.rejects(frage(), "Ausfall ist kein Ende der Anmeldung");
  } finally { globalThis.fetch = echt; }
});
