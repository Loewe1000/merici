// Oberfläche zum Abmelden nach Inaktivität (Paket 19) im Client-Kern der Apps: Schalter aus = nichts, Gerätewahl, Hinweis nach dem Ablauf, Frage im Dialog.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/leerlauf-ui.test.ts   (in einer App)
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { JSDOM } from "jsdom";

registerHooks({ load: (url, kontext, weiter) => (url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : weiter(url, kontext)) });
const dom = new JSDOM("<!doctype html><title>App</title><body></body>", { url: "https://merici.example/mathe/" });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, location: dom.window.location, sessionStorage: dom.window.sessionStorage, localStorage: dom.window.localStorage, Event: dom.window.Event });

const basis = await import("../../../src/api-basis.ts");
const ui = await import("../../../src/ui/leerlauf.ts");
const { erzeugeFrage, frageUeberall, meldeUngespeichert } = await import("../../../src/leerlauf/leerlauf-kern.mjs");
const { kannUeberall } = await import("../../../src/ui/AbmeldenEintraege.tsx");
const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { GeraetHaken } = await import("../../../src/ui/GeraetHaken.tsx");

const echt = globalThis.fetch;
afterEach(() => { globalThis.fetch = echt; basis.setRequestUser(null); });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const stub = (f: (url: string, kopf: Record<string, string>) => Response) => { globalThis.fetch = (async (u: string, i?: RequestInit) => f(String(u), (i?.headers ?? {}) as Record<string, string>)) as typeof fetch; };
const konfig = async (c: object) => { stub(() => json(200, c)); await basis.configLaden(); };

test("Schalter aus: keine Gerätewahl in den Anfragen, kein Haken, Hinweistext wie vorher", async () => {
  for (const c of [{}, { leerlaufMinuten: 45 }, { kontoSitzung: true }]) {
    await konfig(c);
    assert.equal(basis.leerlaufMinuten(), 0);
    assert.equal(ui.geraetWert(true), undefined);
    assert.equal(renderToStaticMarkup(createElement(GeraetHaken, { an: false, setze: () => {} })), "");
  }
  await konfig({});
  const texte: string[] = [];
  ui.hinweisNachEnde("signed-out", "Abgelaufen.", null, (t) => texte.push(t));
  ui.hinweisNachEnde("signed-out", "Abgelaufen.", "Gesichert.", (t) => texte.push(t));
  assert.deepEqual(texte, ["Abgelaufen.", "Gesichert."]);
});

test("Mit Frist: Haken gibt geraet=bleiben, ohne Haken nichts; Adresse mit und ohne Abfrage", async () => {
  await konfig({ kontoSitzung: true, leerlaufMinuten: 45 });
  assert.equal(ui.geraetWert(true), "bleiben");
  assert.equal(ui.geraetWert(false), undefined);
  assert.equal(ui.mitGeraet("/auth/iserv/login", "bleiben"), "/auth/iserv/login?geraet=bleiben");
  assert.equal(ui.mitGeraet("/auth/iserv/login?nach=verwaltung", "app"), "/auth/iserv/login?nach=verwaltung&geraet=app");
  assert.equal(ui.mitGeraet("/auth/iserv/login", undefined), "/auth/iserv/login");
});

test("Ende: Grund kommt vom Server, auch wenn zuerst eine gewöhnliche Anfrage 401 bekam", async () => {
  await konfig({ kontoSitzung: true, leerlaufMinuten: 45 });
  basis.setRequestUser("anna");
  stub((_u, kopf) => (kopf["X-MM-User"] ? json(401, { error: "x", code: "signed-out" }) : json(200, { an: true, angemeldet: false, abgelaufen: true, restSekunden: null, minuten: 45, geraet: null, meldeAbstandSekunden: 20 })));
  assert.deepEqual(await ui.frageStand(null), { weg: "leerlauf" });
  const texte: string[] = [];
  ui.hinweisNachEnde("signed-out", "Abgelaufen.", "Deine Runde ist gesichert.", (t) => texte.push(t));
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(texte, ["Deine Runde ist gesichert.", `${ui.LEERLAUF_HINWEIS} Deine Runde ist gesichert.`]);
  // ohne gesicherte Runde (Lehrkraft, Übersicht) derselbe Satz wie auf der Startseite; offene Texte werden ehrlich genannt
  texte.length = 0;
  ui.hinweisNachEnde("leerlauf", "Abgelaufen.", null, (t) => texte.push(t));
  const weg = meldeUngespeichert("Ein Text geht verloren.");
  ui.hinweisNachEnde("leerlauf", "Abgelaufen.", "Deine Runde ist gesichert.", (t) => texte.push(t));
  weg();
  assert.deepEqual(texte, [ui.LEERLAUF_SEITE, `${ui.LEERLAUF_HINWEIS} Deine Runde ist gesichert. Texte, die noch nicht gespeichert oder gesendet waren, können fehlen.`]);
  const start = new JSDOM(readFileSync(new URL("../../../../../apps/merici-alle/start/index.html", import.meta.url), "utf8"));
  const hinweis = start.window.document.getElementById("leerlauf-hinweis")!;
  assert.deepEqual([hinweis.textContent, hinweis.querySelector("strong")!.textContent], [ui.LEERLAUF_SEITE, ui.LEERLAUF_HINWEIS], "Startseite: gleicher Wortlaut");
  stub(() => json(401, { error: "x", code: "other-account" }));
  assert.deepEqual(await ui.frageStand({ eingabe: true }), { weg: "anderes-konto" });
  stub(() => json(503, { error: "x" }));
  await assert.rejects(ui.frageStand(null), "Ausfall ist kein Ende der Anmeldung");
});

test("Neuladen nach dem Ablauf: /api/me mit Code leerlauf merkt den Hinweis, öffnet kein Fach; nach der Anmeldung ist er weg", async () => {
  stub(() => json(401, { error: "x", code: "leerlauf" }));
  assert.equal(await basis.meLaden(), null);
  assert.equal(basis.endeteDurchLeerlauf(), true);
  assert.equal(basis.aktuelleKeineZuordnung(), null);
  stub(() => json(200, { id: "ben" }));
  await basis.meLaden();
  assert.equal(basis.endeteDurchLeerlauf(), false);
});

test("Frage: Name der angemeldeten Person, Fokus auf „Weiter üben“, Esc gilt als Weiter, Fehler bleibt stehen; Titel kommt zurück", async () => {
  const proto = dom.window.HTMLDialogElement.prototype as HTMLDialogElement;
  proto.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  proto.close ??= function (this: HTMLDialogElement) { this.open = false; };
  let weiter = 0, ab = 0;
  const f = erzeugeFrage(dom.window.document, { name: "Anna", weiter: () => { weiter += 1; return weiter > 1; }, abmelden: () => { ab += 1; } });
  f.zeige(Date.now() + 119_500);
  const d = dom.window.document.querySelector("dialog")!;
  assert.equal(d.getAttribute("role"), "alertdialog");
  assert.match(d.textContent!, /Bist du noch da\?Hier ist Anna angemeldet\./);
  assert.match(d.textContent!, /Noch (2 Minuten|1 Minute 59 Sekunden)/);
  assert.equal(dom.window.document.activeElement!.textContent, "Weiter üben");
  assert.equal(dom.window.document.title, "Bist du noch da?");
  d.dispatchEvent(new dom.window.Event("cancel", { cancelable: true }));
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(weiter, 1);
  assert.match(d.querySelector(".leerlauf-fehler")!.textContent!, /Internetverbindung/);
  (d.querySelector(".leerlauf-ab") as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(ab, 1);
  f.schliesse();
  assert.equal(dom.window.document.querySelector("dialog"), null);
  assert.equal(dom.window.document.title, "App");
  const l = erzeugeFrage(dom.window.document, { name: "Frau Muster", lehrkraft: true, weiter: () => true, abmelden: () => true });
  l.zeige(Date.now() + 1000);
  assert.match(dom.window.document.querySelector("dialog")!.textContent!, /^Bist du noch da\?Hier ist Frau Muster angemeldet\..*offene Notizen und Kommentare nicht\./);
  l.schliesse();
  const v = erzeugeFrage(dom.window.document, { name: "Frau Muster", lehrkraft: true, verwaltung: true, weiter: () => true, abmelden: () => true });
  v.zeige(Date.now() + 1000);
  assert.match(dom.window.document.querySelector("dialog")!.textContent!, /^Sind Sie noch da\?/);
  assert.ok(!/\b(du|dich|dein|bist)\b/i.test(dom.window.document.querySelector("dialog")!.textContent!), "Verwaltung: Sie");
  v.schliesse();
});

test("Rückfrage „Überall abmelden?“: Abbrechen zuerst und mit Fokus, IServ nur wenn es angemeldet bleibt, Tippen schließt kein Menü darunter", async () => {
  const doc = dom.window.document;
  let getippt = 0;
  const hoerer = () => { getippt += 1; };
  doc.addEventListener("pointerdown", hoerer);
  for (const [knopf, erwartet] of [["Abbrechen", false], ["Überall abmelden", true]] as const) {
    const antwort = frageUeberall(doc, { iserv: erwartet });
    const d = doc.querySelector("dialog")!;
    assert.deepEqual([...d.querySelectorAll("button")].map((b) => b.textContent), ["Abbrechen", "Überall abmelden"]);
    assert.equal(doc.activeElement!.textContent, "Abbrechen");
    assert.equal(/IServ bleibt/.test(d.textContent!), erwartet);
    d.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true }));
    [...d.querySelectorAll("button")].find((b) => b.textContent === knopf)!.click();
    assert.equal(await antwort, erwartet);
    assert.equal(doc.querySelector("dialog"), null);
  }
  assert.equal(getippt, 0);
  doc.removeEventListener("pointerdown", hoerer);
});

test("„Überall abmelden“ nur mit Konto-Person und Konto-Sitzung", () => {
  const f = [{ fach: "mathe", rolle: "student" as const, hier: true, pfad: "/mathe/" }];
  assert.equal(kannUeberall({ schicht: true, sitzungAn: true, faecher: f }), true);
  for (const me of [null, { schicht: false, sitzungAn: false, faecher: f }, { schicht: true, sitzungAn: false, faecher: f }, { schicht: true, sitzungAn: true, faecher: [] }]) assert.equal(kannUeberall(me), false);
});
