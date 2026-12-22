// Ganze App des Fachs in jsdom mit nachgebautem Server (Paket 19): Kontowechsel in einem anderen Tab und Abmelden von Hand leeren Adresse und Verlauf,
// ein gescheitertes Abmelden täuscht keines vor. Erfundene Daten, kein Netz.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/leerlauf-app.test.ts   (in einer App)
import { after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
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
const dialogProto = dom.window.HTMLDialogElement.prototype as HTMLDialogElement;
dialogProto.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
dialogProto.close ??= function (this: HTMLDialogElement) { this.open = false; };
const { default: App } = await import("@app/src/App");
const { navigate } = await import("@app/src/ui/router");
const { profil } = await import("../../../src/shared/profil.ts");

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const warte = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const verlauf = () => sessionStorage.getItem(`${profil.storage.dot}.nav`) ?? "";
const seite = () => document.body.textContent ?? "";
const knopf = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent!.trim() === text) as HTMLButtonElement | undefined;

/** Klassenblatt für den Elternabend, erfunden */
const blatt = {
  klasse: { name: "Klasse7a", jahrgang: 7 }, heute: "2026-12-15", stand: Date.UTC(2026, 11, 15), zeitraum: { von: "2026-08-13", bis: "2026-12-15" }, faecher: [{ fach: "mathe", status: "ok" }],
  uebung: [{ fach: "mathe", kinder: 27, geuebt28: "haelfte", kapitel: ["Brüche"], verlauf: [{ ab: "2026-12-07", ferien: false, stufe: "wenige" }] }],
};
/** Server: person = wer laut Cookie angemeldet ist; alles Übrige antwortet mit 503 (die Seiten zeigen dann ihren Fehlerkasten) */
const server = { person: "anna" as string | null, konto: true, ohneNetz: false, abgemeldet: 0, stand: { an: false } as object, leitung: false, anfragen: [] as string[] };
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
  if (url.endsWith("/api/verwaltung/ich")) return json(200, { angemeldet: true, lehrkraft: true, plattformAdmin: false, ansichtAdmin: false, schulzahlen: false, klassenleitungen: server.leitung ? ["g1"] : [], einzelkinder: 0, frisch: true, zweitbestaetigung: false, menue: server.leitung ? ["uebersicht", "mein-zugang"] : ["mein-zugang"], faecher: [] });
  if (url.endsWith("/elternabend")) return json(200, blatt);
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
  await warte(400);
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
  await warte(300);
  assert.deepEqual(ziele, []);
  assert.match(seite(), /Abmelden hat nicht geklappt/);
  server.ohneNetz = false;
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(220);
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
  const { Pauser } = await import("../../../src/ui/player/pause.tsx");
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

const verlust = () => document.querySelector("dialog.leerlauf-verlust");

test("Verwaltung: geänderte Texte eines Blatts stehen in „Sind Sie noch da?“; beide Knöpfe „Abmelden“ fragen nach, „Zurück“ lässt alles stehen", async () => {
  const { default: VerwaltungsApp } = await import("../../../src/ui/verwaltung/VerwaltungsApp.tsx");
  const { configLaden } = await import("../../../src/api-basis.ts");
  const ziele: string[] = [];
  Object.assign(server, { person: "anna", konto: true, ohneNetz: false, abgemeldet: 0, leitung: true, stand: frist(100), anfragen: [] });
  try {
    await configLaden();
    await act(async () => { navigate("#/uebersicht/elternabend/g1"); });
    wurzel = createRoot(document.getElementById("root")!);
    await act(async () => { wurzel!.render(React.createElement(VerwaltungsApp, { wechsle: (z: string) => void ziele.push(z) })); });
    await warte(300);
    const frage = () => document.querySelector("dialog.leerlauf-frage:not(.leerlauf-verlust)")!;
    assert.equal(frage().querySelector(".leerlauf-offen")!.textContent, "", "ohne Änderung kein Hinweis");
    server.stand = frist(2000);
    await act(async () => { (frage().querySelector(".leerlauf-weiter") as HTMLButtonElement).click(); });
    await warte(50);
    assert.equal(frage(), null);

    const feld = document.querySelector(".gb-schirm textarea, .gb-seite textarea") as HTMLTextAreaElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, "value")!.set!.call(feld, "Mein eigener Text");
      feld.dispatchEvent(new w.Event("input", { bubbles: true }));
    });
    await act(async () => { knopf("Abmelden")!.click(); });
    await warte(300);
    assert.match(verlust()!.textContent!, /Trotzdem abmelden\?Die geänderten Texte des Blatts sind nirgends gespeichert und gehen verloren\./);
    assert.equal(document.activeElement!.textContent, "Zurück");
    await act(async () => { knopf("Zurück")!.click(); });
    await warte(20);
    assert.deepEqual([verlust(), server.abgemeldet, ziele.length, feld.value], [null, 0, 0, "Mein eigener Text"]);
    assert.equal(knopf("Abmelden")!.disabled, false, "noch einmal möglich");

    server.stand = frist(100);
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    await warte(300);
    if (!frage()) { await warte(3000); await act(async () => { window.dispatchEvent(new Event("focus")); }); await warte(300); }
    assert.match(frage().querySelector(".leerlauf-offen")!.textContent!, /Texte des Blatts sind nirgends gespeichert.*zuerst „Angemeldet bleiben“ wählen, danach drucken/);
    await act(async () => { (frage().querySelector(".leerlauf-ab") as HTMLButtonElement).click(); });
    await warte(300);
    assert.ok(verlust() && server.abgemeldet === 0);
    await act(async () => { knopf("Trotzdem abmelden")!.click(); });
    await warte(50);
    assert.deepEqual([server.abgemeldet, ziele], [1, ["/"]]);
    assert.doesNotMatch(JSON.stringify([{ ...localStorage }, { ...sessionStorage }]), /Mein eigener Text/, "nirgends gespeichert");
  } finally { server.leitung = false; }
});

test("Endet die Anmeldung während der Rückfrage, verschwindet sie und meldet niemanden ab", async () => {
  const { starteWaechter, meldeUngespeichert, vorAbmelden } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  const weg = meldeUngespeichert("Ein Text geht verloren.");
  let stand: object = frist(2000);
  const enden: string[] = [];
  const wa = starteWaechter({ frage: async () => stand as never, abmelden() {}, ende: (g) => void enden.push(g) });
  await warte(20);
  const antwort = vorAbmelden();
  await warte(250);
  assert.ok(verlust());
  stand = { weg: "leerlauf" };
  const k = new BroadcastChannel("merici-anmeldung");
  k.postMessage("anderer-tab");
  assert.equal(await antwort, false);
  k.close();
  assert.deepEqual([enden, verlust()], [["leerlauf"], null]);
  wa.stopp();
  weg();
});

test("Abmelden in einem anderen Tab oder auf der Startseite: offene Übungen sichern vorher, ungespeicherte Texte dort werden genannt", async () => {
  const { starteWaechter, beiSichern, fragAndereTabs, meldeUngespeichert, KANAL } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  assert.deepEqual(await fragAndereTabs(), [], "ohne andere Tabs");
  let gesichert = 0;
  const ab = beiSichern(() => new Promise<void>((r) => setTimeout(() => { gesichert += 1; r(); }, 300)));
  let gefragt = 0;
  const wa = starteWaechter({ frage: async () => { gefragt += 1; return frist(2000) as never; }, abmelden() {}, ende() {} });
  await warte(20);
  const texte: string[] = [];
  // der andere Tab: dieselbe Nachricht, aber mit fremder Kennung
  const anderer = async (sichern: boolean) => {
    const k = new BroadcastChannel(KANAL);
    const log: string[] = [];
    k.onmessage = (e) => { if (e.data.an === "n1") { log.push(e.data.art); if (e.data.art === "da") texte.push(...e.data.offen); } };
    k.postMessage({ art: "sichern", nr: "n1", von: "fremd", sichern });
    await warte(50);
    const frueh = [...log];
    await warte(350);
    k.close();
    return [frueh, log];
  };
  assert.deepEqual(await anderer(true), [["da"], ["da", "fertig"]], "„fertig“ erst nach dem Sichern");
  assert.equal(gesichert, 1);
  const weg = meldeUngespeichert("Ein Text geht verloren.");
  assert.deepEqual(await anderer(false), [["da", "fertig"], ["da", "fertig"]]);
  assert.deepEqual([gesichert, texte], [1, ["Ein Text geht verloren."]], "nur gefragt: nichts gesichert");
  assert.equal(gefragt, 1, "die Nachricht gilt nicht als Ruf zum Nachsehen");
  weg();
  wa.stopp();
  ab();

  // Gegenseite: wartet auf das Sichern, höchstens die gesetzte Zeit
  const k = new BroadcastChannel(KANAL);
  k.onmessage = (e) => { if (e.data.art !== "sichern") return; k.postMessage({ art: "da", an: e.data.nr, von: "b", offen: ["Dort."] }); setTimeout(() => k.postMessage({ art: "fertig", an: e.data.nr, von: "b" }), 400); };
  let t = Date.now();
  assert.deepEqual(await fragAndereTabs(), ["Dort."]);
  assert.ok(Date.now() - t >= 390);
  t = Date.now();
  await fragAndereTabs({ hoechstens: 250 });
  assert.ok(Date.now() - t < 390);
  k.close();
});

test("Gerät wird zugeklappt: Mit Frist sichert die Seite schon beim Verschwinden, ohne Frist (Haken, App, Schalter aus) wie vorher nicht", async () => {
  const { starteWaechter, beiSichern } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  let gesichert = 0;
  const ab = beiSichern(() => { gesichert += 1; });
  const verstecke = (wert: string) => { Object.defineProperty(document, "visibilityState", { configurable: true, value: wert }); document.dispatchEvent(new Event("visibilitychange")); };
  for (const [stand, erwartet] of [[frist(2000), 1], [{ ...frist(0), geraet: "bleiben", restSekunden: null }, 0], [{ an: false }, 0]] as const) {
    gesichert = 0;
    const wa = starteWaechter({ frage: async () => stand as never, abmelden() {}, ende() {} });
    await warte(20);
    verstecke("hidden");
    verstecke("visible");
    await warte(20);
    assert.equal(gesichert, erwartet, JSON.stringify(stand));
    wa.stopp();
    verstecke("hidden");
    assert.equal(gesichert, erwartet, "nach dem Ende hört niemand mehr zu");
    verstecke("visible");
  }
  ab();
});

test("Gerät meldet das Zuklappen nicht: 30 Sekunden nach der letzten Eingabe ist gesichert, jede Eingabe verschiebt das, ohne Frist nie", async () => {
  const { starteWaechter, beiSichern, PAUSE_MS } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  let gesichert = 0;
  const ab = beiSichern(() => { gesichert += 1; });
  // echte Eingaben (isTrusted) kann jsdom nicht auslösen: Hörer und Wecker abgreifen
  const echt = { add: w.addEventListener, set: w.setTimeout, clear: w.clearTimeout };
  const wecker = new Map<number, () => void>();
  let nr = 1e6;
  let tippe = (_e: unknown) => {};
  w.addEventListener = ((art: string, f: never, o: never) => { if (art === "keydown") tippe = f; echt.add.call(w, art, f, o); }) as never;
  w.setTimeout = ((f: () => void, ms: number) => { if (ms !== PAUSE_MS) return echt.set.call(w, f, ms); wecker.set(++nr, f); return nr; }) as never;
  w.clearTimeout = ((t: number) => { if (!wecker.delete(t)) echt.clear.call(w, t); }) as never;
  try {
    for (const [stand, erwartet] of [[frist(2000), 1], [{ an: false }, 0]] as const) {
      gesichert = 0;
      const wa = starteWaechter({ frage: async () => stand as never, abmelden() {}, ende() {} });
      await warte(20);
      tippe({ isTrusted: true });
      tippe({ isTrusted: true });
      tippe({ isTrusted: false });
      assert.equal(wecker.size, erwartet);
      for (const f of [...wecker.values()]) f();
      wecker.clear();
      assert.equal(gesichert, erwartet);
      tippe({ isTrusted: true });
      wa.stopp();
      assert.equal(wecker.size, 0, "mit dem Wächter endet auch der Wecker");
    }
  } finally { Object.assign(w, { addEventListener: echt.add, setTimeout: echt.set, clearTimeout: echt.clear }); ab(); }
});

test("Anmeldeseite eines Fachs ohne Zuordnung: „Mit IServ anmelden“ behält Haken oder App der laufenden Anmeldung", async () => {
  const { LoginScreen } = await import("../../../src/ui/Login.tsx");
  const basis = await import("../../../src/api-basis.ts");
  const echt = globalThis.fetch;
  const konfig = { schoolName: "Testschule", sso: { enabled: true, label: "Mit IServ anmelden" }, demo: false, kontoSitzung: true, leerlaufMinuten: 45 };
  let geraet: string | null = null;
  let liste: object[] | null = [{ fach: "mathe", rolle: "student", hier: false, pfad: "/mathe/" }];
  globalThis.fetch = (async (u: string) => {
    const url = String(u);
    if (url.endsWith("/api/config")) return json(200, konfig);
    if (url.endsWith("/api/me")) return json(401, liste ? { error: "x", code: "no-assignment", faecher: liste } : { error: "x", code: "signed-out" });
    if (url.endsWith("/api/konto/aktivitaet")) return json(200, { ...frist(2000), geraet, restSekunden: geraet ? null : 2000 });
    return json(503, {});
  }) as typeof fetch;
  const adresse = async () => {
    await basis.configLaden();
    await basis.meLaden();
    wurzel = createRoot(document.getElementById("root")!);
    // Hinweis wie nach einer gescheiterten stillen Anmeldung: kein automatischer Versuch
    await act(async () => { wurzel!.render(React.createElement(LoginScreen, { config: konfig, configError: null, notice: "Bitte melde dich an.", onRetryConfig() {}, onLogin() {} } as never)); });
    await warte(50);
    const href = document.querySelector(".login-button")!.getAttribute("href")!;
    const haken = document.querySelectorAll(".geraet-haken").length;
    await act(async () => { wurzel!.unmount(); });
    return [href.replace(/^.*\/auth/, "/auth"), haken];
  };
  try {
    geraet = "bleiben";
    assert.deepEqual(await adresse(), ["/auth/iserv/login?geraet=bleiben", 0]);
    geraet = "app";
    assert.deepEqual(await adresse(), ["/auth/iserv/login?geraet=app", 0]);
    geraet = null;
    assert.deepEqual(await adresse(), ["/auth/iserv/login", 0], "ohne Haken bleibt es dabei");
    // niemand angemeldet: Haken steht da, nichts geht still mit
    liste = null;
    geraet = "bleiben";
    assert.deepEqual(await adresse(), ["/auth/iserv/login", 1]);
  } finally { globalThis.fetch = echt; }
});

test("Sicherung im Browser (Werkstatt, Serie, Plan), auch bei geschlossenem Editor: Abmelden von Hand fragt nach, „Zurück“ lässt sie liegen; die einer anderen Person wird nicht genannt", async () => {
  // die Werkstatt gibt es nur in Mathe und Physik
  const werkstatt = existsSync("src/content/workshop");
  const schluessel = (person: string) => [`${profil.storage.dash}-editor-${person}-series-s1`, `${profil.storage.dash}-editor-${person}-plan-neu`, ...(werkstatt ? [`${profil.storage.dash}-ws-draft:${person}:b1`] : [])];
  for (const k of schluessel("anna")) localStorage.setItem(k, JSON.stringify({ draft: { titel: "Geheimer Titel" }, at: 1 }));
  await oeffne();
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(400);
  assert.match(verlust()?.textContent ?? "", /Aufgabenserie oder einem Trainingsplan/);
  assert.equal(/Übung in der Werkstatt/.test(verlust()!.textContent!), werkstatt);
  assert.doesNotMatch(verlust()!.textContent!, /Geheimer Titel/, "nie der Inhalt");
  assert.equal(server.abgemeldet, 0);
  await act(async () => { knopf("Zurück")!.click(); });
  await warte(50);
  assert.equal(server.abgemeldet, 0);
  assert.ok(schluessel("anna").every((k) => localStorage.getItem(k)), "alles liegt noch da");
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(400);
  await act(async () => { knopf("Trotzdem abmelden")!.click(); });
  await warte(300);
  assert.equal(server.abgemeldet, 1);
  assert.ok(schluessel("anna").every((k) => localStorage.getItem(k) === null), "geteiltes Gerät: nichts bleibt liegen");
  await act(async () => { wurzel!.unmount(); });

  for (const k of schluessel("ben")) localStorage.setItem(k, "{}");
  await oeffne();
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(600);
  assert.deepEqual([verlust(), server.abgemeldet], [null, 1]);
  await act(async () => { wurzel!.unmount(); });

  // Schalter aus: keine Rückfrage, wie vorher
  localStorage.setItem(schluessel("anna")[0]!, "{}");
  await oeffne(false);
  await act(async () => { knopf("Abmelden")!.click(); });
  await warte(100);
  assert.deepEqual([verlust(), server.abgemeldet, localStorage.getItem(schluessel("anna")[0]!)], [null, 1, null]);
});

test("Serie oder Plan: Nur was sich nicht speichern lässt, wird genannt (gesperrt, Fehler, Konflikt); was beim Abmelden noch gespeichert wird, nicht", async () => {
  const { useAutoSave } = await import("../../../src/ui/editor/autosave.ts");
  const { offeneTexte, vorAbmelden } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  const { ApiError } = await import("@app/src/api");
  type D = { text: string };
  let antwort: () => Promise<{ id: string; version: string }> = async () => ({ id: "s1", version: "2" });
  let auto!: ReturnType<typeof useAutoSave<D>>;
  let setze!: (d: D) => void;
  const Editor = () => {
    const [draft, setDraft] = React.useState<D | null>(null);
    setze = setDraft;
    auto = useAutoSave<D>({ kind: "series", draft, empty: (d) => d.text === "", problem: (d) => (d.text === "gesperrt" ? "Adresse ungültig" : null), create: () => antwort(), update: () => antwort(), remove: async () => undefined, onCreated() {} });
    return null;
  };
  const zeige = async () => {
    wurzel = createRoot(document.getElementById("root")!);
    await act(async () => { wurzel!.render(React.createElement(Editor)); });
    const geladen = { text: "alt" };
    await act(async () => { auto.load(geladen, { id: "s1", version: "1" }); setze(geladen); });
  };
  /** gleich nach der Eingabe abmelden, lange bevor die verzögerte Speicherung läuft */
  const abmelden = async (text: string) => {
    await act(async () => { setze({ text }); });
    let ja: boolean | null = null;
    await act(async () => { void vorAbmelden().then((j) => { ja = j; }); await new Promise((r) => setTimeout(r, 300)); });
    const gefragt = verlust()?.textContent ?? "";
    if (gefragt) await act(async () => { knopf("Zurück")!.click(); });
    await warte(0);
    return [/Aufgabenserie oder einem Trainingsplan/.test(gefragt), ja];
  };
  await zeige();
  assert.deepEqual(offeneTexte(), []);
  assert.deepEqual(await abmelden("neu"), [false, true], "gespeichert, keine Frage");
  assert.deepEqual(await abmelden("gesperrt"), [true, false]);
  assert.deepEqual(await abmelden(""), [false, true], "leer: nichts zu verlieren");
  antwort = async () => { throw new TypeError("fetch failed"); };
  assert.deepEqual(await abmelden("ohne Netz"), [true, false]);
  antwort = async () => { throw new ApiError("x", 409); };
  assert.deepEqual(await abmelden("Konflikt"), [true, false]);
  await act(async () => { auto.stop(); });
  assert.deepEqual(offeneTexte(), [], "gelöscht: nichts mehr offen");
  await act(async () => { wurzel!.unmount(); });
  wurzel = null;
  assert.deepEqual(offeneTexte(), []);
  localStorage.clear();
});

test("Anderer Tab: Nach dem Sichern gilt sein neuer Stand, ein älterer Stand ohne ihn behält den ersten", async () => {
  const { starteWaechter, beiSichern, fragAndereTabs, meldeUngespeichert, KANAL } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  for (const [spaeter, erwartet] of [[{ offen: ["Neu."] }, ["Neu."]], [{ offen: [] }, []], [{}, ["Alt."]]] as const) {
    const k = new BroadcastChannel(KANAL);
    k.onmessage = (e) => { if (e.data.art !== "sichern") return; k.postMessage({ art: "da", an: e.data.nr, von: "b", offen: ["Alt."] }); k.postMessage({ art: "fertig", an: e.data.nr, von: "b", ...spaeter }); };
    assert.deepEqual(await fragAndereTabs(), erwartet);
    k.close();
  }
  // dieser Tab antwortet selbst: erst beim Sichern zeigt sich, dass etwas nicht zu speichern ist
  let gescheitert = false;
  const ab = beiSichern(() => { gescheitert = true; });
  const weg = meldeUngespeichert(() => (gescheitert ? "Nicht zu speichern." : null));
  const wa = starteWaechter({ frage: async () => frist(2000) as never, abmelden() {}, ende() {} });
  await warte(20);
  const gehoert: unknown[] = [];
  const k = new BroadcastChannel(KANAL);
  k.onmessage = (e) => { if (e.data.an === "n2") gehoert.push([e.data.art, e.data.offen]); };
  k.postMessage({ art: "sichern", nr: "n2", von: "fremd", sichern: true });
  await warte(60);
  k.close();
  assert.deepEqual(gehoert, [["da", []], ["fertig", ["Nicht zu speichern."]]]);
  wa.stopp();
  weg();
  ab();
});

test("Verwaltung, freigeschaltete Adressen: geändert = genannt, gespeichert oder zurückgenommen = nicht", async () => {
  const { AdminCodeIps } = await import("../../../src/ui/AdminCodeIps.tsx");
  const { offeneTexte } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
  const vorher = globalThis.fetch;
  let ips = ["203.0.113.7"];
  globalThis.fetch = (async (_u: string, i?: RequestInit) => {
    if (i?.method === "PUT") ips = (JSON.parse(String(i.body)) as { ips: string[] }).ips;
    return json(200, { ips, yourIp: "203.0.113.9", yourIpTrusted: false, yourIpLooksLikeProxy: false, limits: { perIp: 10, perTrustedIp: 100, minutes: 10 } });
  }) as typeof fetch;
  try {
    wurzel = createRoot(document.getElementById("root")!);
    await act(async () => { wurzel!.render(React.createElement(AdminCodeIps)); });
    await warte(20);
    assert.deepEqual(offeneTexte(), []);
    await act(async () => { knopf("hinzufügen")!.click(); });
    assert.equal(offeneTexte().length, 1);
    await act(async () => { knopf("Speichern")!.click(); });
    await warte(20);
    assert.deepEqual([offeneTexte(), ips], [[], ["203.0.113.7", "203.0.113.9"]]);
  } finally { globalThis.fetch = vorher; }
});
