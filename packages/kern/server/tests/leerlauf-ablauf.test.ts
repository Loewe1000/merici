// Abmelden nach Inaktivität im Browser (src/leerlauf/leerlauf-kern.mjs, Paket 19): Drossel, Warnung, Abgleich zwischen Tabs, Ende, Haken, Startseite.
// Uhr und Server sind nachgebaut, kein Netz. npx tsx --test packages/kern/server/tests/leerlauf-ablauf.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// @ts-expect-error ohne Typen
import { JSDOM } from "jsdom";
import { ansage, dauerText, erzeugeAblauf, hakenText, holeHaken, istApp, merkeHaken, restZeile, warnungVor, type Ablauf, type Antwort } from "../../src/leerlauf/leerlauf-kern.mjs";
// @ts-expect-error reines JavaScript ohne Typen
import { startseiteSitzungTeile } from "../../../../apps/merici-alle/wurzel-app.mjs";

const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/merici-alle/start");
const MIN = 60_000;

/** Nachgestellte Zeit: Wecker laufen in der richtigen Reihenfolge, dazwischen kommen Antworten an */
function zeit() {
  let jetzt = 1_000_000;
  let nr = 0;
  const wecker = new Map<number, { am: number; f: () => void }>();
  const ruhe = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  return {
    uhr: { jetzt: () => jetzt, in: (f: () => void, ms: number) => { wecker.set(++nr, { am: jetzt + ms, f }); return nr; }, weg: (t: unknown) => { wecker.delete(t as number); } },
    ruhe,
    /** Gerät schläft: Zeit vergeht, kein Wecker läuft */
    schlafe(ms: number) { jetzt += ms; },
    async vor(ms: number) {
      await ruhe();
      const bis = jetzt + ms;
      for (;;) {
        const naechster = [...wecker].filter(([, w]) => w.am <= bis).sort((a, b) => a[1].am - b[1].am)[0];
        if (!naechster) break;
        wecker.delete(naechster[0]);
        jetzt = Math.max(jetzt, naechster[1].am);
        naechster[1].f();
        await ruhe();
      }
      jetzt = bis;
    },
  };
}

/** Server mit einer Anmeldung des Browsers, dazu beliebig viele Tabs, die sich rufen */
function schule(minuten = 45) {
  const z = zeit();
  const server = { person: "a" as string | null, aktiv: z.uhr.jetzt(), geraet: null as "bleiben" | "app" | null, abgelaufen: false, offline: false, an: true, posts: 0, gets: 0 };
  const tabs: { ablauf: Ablauf; log: string[]; warnt: () => boolean; verdeckt: () => boolean }[] = [];
  const pruefe = () => { if (server.person && !server.geraet && z.uhr.jetzt() - server.aktiv >= minuten * MIN) { server.person = null; server.abgelaufen = true; } };
  const tab = (app = false) => {
    const person = server.person;
    const log: string[] = [];
    let endeAm: number | null = null;
    let verdeckt = false;
    const t = {
      log, warnt: () => endeAm !== null, verdeckt: () => verdeckt,
      ablauf: erzeugeAblauf({
        uhr: z.uhr, app,
        async frage(m): Promise<Antwort> {
          if (m) server.posts++; else server.gets++;
          if (server.offline) throw new Error("offline");
          if (!server.an) return { an: false };
          pruefe();
          if (server.person !== person) return { weg: server.person ? "anderes-konto" : server.abgelaufen ? "leerlauf" : "abgemeldet" };
          if (m?.app) server.geraet ??= "app";
          if (m?.eingabe) server.aktiv = z.uhr.jetzt();
          return { an: true, angemeldet: true, minuten, geraet: server.geraet, meldeAbstandSekunden: 20, restSekunden: server.geraet ? null : Math.ceil((server.aktiv + minuten * MIN - z.uhr.jetzt()) / 1000) };
        },
        zeige: (e) => { if ((e === null) !== (endeAm === null)) log.push(e === null ? "zu" : "frage"); endeAm = e; },
        verdecke: (an) => { verdeckt = an; },
        sichern: () => log.push("sichern"),
        ende: (grund) => log.push(`ende:${grund}`),
        rufe: () => { for (const x of tabs) if (x !== t) void x.ablauf.sehNach(); },
      }),
    };
    tabs.push(t);
    return t;
  };
  return { z, server, tab };
}

test("Eingaben werden gedrosselt gemeldet, die letzte geht nicht verloren; ohne Eingabe geht nichts", async () => {
  const { z, server, tab } = schule();
  const t = tab();
  await t.ablauf.start();
  assert.deepEqual([server.gets, server.posts], [1, 0], "nur nachsehen, das verlängert nicht");
  await z.vor(10 * MIN);
  assert.equal(server.posts, 0);
  for (let i = 0; i < 100; i++) { t.ablauf.eingabe(); await z.vor(100); }
  await z.vor(MIN);
  assert.equal(server.posts, 2, "sofort und einmal nach dem Abstand");
  await z.vor(5 * MIN);
  assert.equal(server.posts, 2);
});

test("Frage zwei Minuten vorher, davor wird gesichert; ohne Antwort endet die Anmeldung genau einmal", async () => {
  const { z, tab } = schule();
  const t = tab();
  await t.ablauf.start();
  await z.vor(43 * MIN - 1000);
  assert.deepEqual(t.log, []);
  await z.vor(2000);
  assert.deepEqual(t.log, ["sichern", "frage"]);
  t.ablauf.eingabe();
  await z.vor(MIN);
  assert.ok(t.warnt(), "Tippen neben der Frage verlängert nicht, nur der Knopf");
  await z.vor(2 * MIN);
  assert.deepEqual(t.log, ["sichern", "frage", "zu", "ende:leerlauf"]);
});

test("„Weiter“ in einem Tab schließt die Frage in allen; Eingaben in einem Fach halten die Tabs der anderen Fächer wach", async () => {
  const { z, tab } = schule();
  const a = tab(), b = tab(), c = tab();
  await Promise.all([a.ablauf.start(), b.ablauf.start(), c.ablauf.start()]);
  await z.vor(43.5 * MIN);
  assert.ok(a.warnt() && b.warnt() && c.warnt());
  assert.equal(await b.ablauf.weiter(), true);
  await z.ruhe();
  assert.ok(!a.warnt() && !b.warnt() && !c.warnt());
  for (let i = 0; i < 12; i++) { a.ablauf.eingabe(); await z.vor(10 * MIN); }
  assert.deepEqual(c.log, ["sichern", "frage", "zu"], "Tab ohne Eingabe bleibt angemeldet und fragt nicht");
});

test("Abmelden oder eine andere Person in einem Tab beendet alle anderen", async () => {
  const { z, server, tab } = schule();
  const a = tab(), b = tab();
  await Promise.all([a.ablauf.start(), b.ablauf.start()]);
  server.person = "b";
  await a.ablauf.sehNach();
  await z.ruhe();
  assert.deepEqual([a.log, b.log], [["ende:anderes-konto"], ["ende:anderes-konto"]]);
  const c = tab();
  await c.ablauf.start();
  server.person = null;
  await c.ablauf.sehNach();
  assert.deepEqual(c.log, ["ende:abgemeldet"]);
  c.ablauf.eingabe();
  assert.equal(await c.ablauf.weiter(), true);
  assert.deepEqual(c.log, ["ende:abgemeldet"], "nach dem Ende geschieht nichts mehr");
});

test("Gerät schläft über die Frist: beim Aufwachen ist die Seite verdeckt, bis der Server geantwortet hat; eine Eingabe verlängert nicht mehr", async () => {
  const { z, server, tab } = schule();
  const t = tab();
  await t.ablauf.start();
  z.schlafe(3 * 60 * MIN);
  t.ablauf.eingabe();
  assert.equal(t.verdeckt(), true);
  await z.ruhe();
  assert.deepEqual(t.log, ["ende:leerlauf"]);
  assert.equal(server.posts, 0);
});

test("Ohne Verbindung: Eingabe wird nachgemeldet, „Weiter“ sagt Bescheid, am Ende bleibt trotzdem nichts stehen", async () => {
  const { z, server, tab } = schule();
  const t = tab();
  await t.ablauf.start();
  server.offline = true;
  t.ablauf.eingabe();
  await z.vor(12_000);
  server.offline = false;
  await z.vor(10_000);
  assert.ok(z.uhr.jetzt() - server.aktiv < 12_000, "nach der Rückkehr gemeldet");
  server.offline = true;
  await z.vor(44 * MIN);
  assert.ok(t.warnt(), "die Frage kommt auch ohne Verbindung");
  assert.equal(await t.ablauf.weiter(), false);
  await z.vor(2 * MIN);
  assert.deepEqual(t.log, ["sichern", "frage", "zu", "ende:leerlauf"]);
});

test("Haken, installierte App und ausgeschaltete Frist: keine Frage, keine Meldung von Eingaben", async () => {
  for (const art of ["bleiben", "app", "aus"] as const) {
    const { z, server, tab } = schule();
    if (art === "bleiben") server.geraet = "bleiben";
    if (art === "aus") server.an = false;
    const t = tab(art === "app");
    await t.ablauf.start();
    t.ablauf.eingabe();
    await z.vor(24 * 60 * MIN);
    assert.deepEqual(t.log, [], art);
    assert.equal(server.posts, art === "app" ? 1 : 0, art);
  }
});

test("Kurze Fristen fragen nach der Hälfte; Zeit und Ansagen", () => {
  assert.equal(warnungVor(45), 120_000);
  assert.equal(warnungVor(1), 30_000);
  assert.deepEqual([119_000, 60_000, 29_000, 3000].map(ansage), ["Noch höchstens zwei Minuten.", "Noch eine Minute.", "Noch 30 Sekunden.", "Noch 10 Sekunden."]);
  assert.deepEqual([120_000, 105_000, 61_000, 60_000, 900, -5].map(restZeile), ["Noch 2 Minuten", "Noch 1 Minute 45 Sekunden", "Noch 1 Minute 1 Sekunde", "Noch 60 Sekunden", "Noch 1 Sekunde", "Noch 0 Sekunden"]);
  assert.deepEqual([1, 30, 60, 90, 120].map(dauerText), ["einer Minute", "30 Minuten", "einer Stunde", "90 Minuten", "2 Stunden"]);
  assert.match(hakenText(30), /Ohne Haken wirst du nach 30 Minuten ohne Eingabe abgemeldet\.$/);
  assert.doesNotMatch(hakenText(30, true), /\b(du|dein\w*)\b/i);
});

test("Haken der Startseite gilt einmal und nur kurz, damit er nie für die nächste Person gesetzt ist", () => {
  const m = new Map<string, string>();
  const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  assert.equal(holeHaken(s, 1000), false);
  merkeHaken(s, true, 1000);
  assert.equal(holeHaken(s, 2000), true);
  assert.equal(holeHaken(s, 2000), false, "verbraucht");
  merkeHaken(s, true, 1000);
  assert.equal(holeHaken(s, 1000 + 11 * MIN), false, "zu alt");
  merkeHaken(s, true, 1000);
  merkeHaken(s, false);
  assert.equal(holeHaken(s, 2000), false);
  assert.equal(istApp({ matchMedia: () => ({ matches: true }) }), true);
  assert.equal(istApp({ matchMedia: () => ({ matches: false }), navigator: {} }), false);
});

test("Startseite: Haken (anfangs leer), Hinweis und Skript nur mit Konto-Sitzung; Texte ohne Gedankenstriche", () => {
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  const an = startseiteSitzungTeile(html, true);
  assert.equal(an, html);
  assert.equal(an.match(/<label class="geraet-haken" hidden>/g)?.length, 2);
  assert.ok(!/checked/.test(an.slice(an.indexOf("<body>"))));
  const aus = startseiteSitzungTeile(html, false);
  for (const weg of ['class="geraet-haken"', 'id="leerlauf-hinweis"', 'src="sitzung.js"', 'href="leerlauf.css"']) assert.ok(!aus.includes(weg), weg);
  assert.ok(aus.includes('src="code.js"') && aus.includes('id="code-anmeldung"'));
  for (const f of [path.join(START, "sitzung.js"), path.resolve(START, "../../../packages/kern/src/leerlauf/leerlauf-kern.mjs")]) assert.ok(!/[–—]/.test(fs.readFileSync(f, "utf8")), f);
});

/** sitzung.js in jsdom wie vom Verteiler ausgeliefert (leerlauf-kern.js daneben); `antworten`: Adresse → Antwort */
let ladung = 0;
async function startseite(erste: { fach: string; antwort: object }, antworten: Record<string, object>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-start-"));
  fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  fs.copyFileSync(path.join(START, "sitzung.js"), path.join(dir, "sitzung.js"));
  fs.copyFileSync(path.resolve(START, "../../../packages/kern/src/leerlauf/leerlauf-kern.mjs"), path.join(dir, "leerlauf-kern.js"));
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8").replace(/<script[^>]*><\/script>/g, "");
  const dom = new JSDOM(html, { url: "https://merici.example/" });
  const w = dom.window as Window & typeof globalThis & { mericiKonto?: unknown; mericiGeraet?: () => string | undefined };
  const gefragt: string[] = [];
  let neuGeladen = 0;
  const proto = dom.window.HTMLDialogElement.prototype as HTMLDialogElement;
  proto.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  proto.close ??= function (this: HTMLDialogElement) { this.open = false; };
  const vorher = new Map(["window", "document", "sessionStorage", "location", "fetch"].map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
  const setze = (n: string, value: unknown) => Object.defineProperty(globalThis, n, { configurable: true, writable: true, value });
  setze("window", w);
  setze("document", w.document);
  setze("sessionStorage", w.sessionStorage);
  setze("location", { reload: () => { neuGeladen += 1; } });
  setze("fetch", async (u: string, i?: RequestInit) => { gefragt.push(`${i?.method ?? "GET"} ${u}`); const a = antworten[u]; return { ok: !!a, json: async () => a }; });
  w.mericiKonto = erste;
  await import(`${pathToFileURL(path.join(dir, "sitzung.js")).href}?${++ladung}`);
  const ruhe = () => new Promise((r) => setTimeout(r, 30));
  await ruhe();
  return {
    w, gefragt, ruhe, neuGeladen: () => neuGeladen,
    zu() { dom.window.close(); for (const [n, d] of vorher) if (d) Object.defineProperty(globalThis, n, d); else delete (globalThis as Record<string, unknown>)[n]; fs.rmSync(dir, { recursive: true, force: true }); },
  };
}
const ME = { schicht: true, sitzungAn: true, angemeldet: true, vorname: "Anna", faecher: [{ fach: "mathe", rolle: "student" }], leerlaufMinuten: 45 };
const STAND = { an: true, angemeldet: true, minuten: 45, geraet: null, meldeAbstandSekunden: 20, restSekunden: 2000 };

test("Startseite: Haken gilt für Code und Fachkarten, ist anfangs leer und wandert einmal ins Fach", async () => {
  const s = await startseite({ fach: "mathe", antwort: { ...ME, angemeldet: false, faecher: [], abgelaufen: true } }, {});
  try {
    const felder = [...s.w.document.querySelectorAll<HTMLInputElement>(".geraet-haken input")];
    assert.equal(felder.length, 2);
    assert.ok(felder.every((f) => /nach 45 Minuten ohne Eingabe/.test(f.closest("label")!.textContent!)), "Frist des Servers");
    assert.ok(felder.every((f) => !f.checked && !f.closest("label")!.hidden));
    assert.deepEqual(felder.map((f) => /bevor du ein Fach wählst/.test(f.closest("label")!.textContent!)), [false, true], "nur über den Fachkarten");
    assert.equal(s.w.document.getElementById("leerlauf-hinweis")!.hidden, false);
    assert.equal(s.w.mericiGeraet!(), undefined);
    felder[0]!.click();
    assert.ok(felder[1]!.checked, "beide Haken zeigen dasselbe");
    assert.equal(s.w.mericiGeraet!(), "bleiben");
    assert.equal(holeHaken(s.w.sessionStorage), true);
    assert.deepEqual(s.gefragt, [], "keine weitere Anfrage");
  } finally { s.zu(); }
});

test("Startseite: dieselbe Person bleibt stehen, eine andere oder niemand lädt die Seite neu", async () => {
  const antworten: Record<string, object> = { "mathe/api/konto/me": ME, "mathe/api/konto/aktivitaet": STAND };
  const s = await startseite({ fach: "mathe", antwort: ME }, antworten);
  try {
    assert.equal(await (s.w as unknown as { mericiVorAbmelden(): Promise<boolean> }).mericiVorAbmelden(), true, "nichts offen: keine Rückfrage vor dem Abmelden");
    s.w.dispatchEvent(new s.w.Event("focus"));
    await s.ruhe();
    assert.equal(s.neuGeladen(), 0);
    antworten["mathe/api/konto/me"] = { ...ME, vorname: "Ben" };
    const zurueck = new s.w.Event("pageshow");
    Object.assign(zurueck, { persisted: true });
    s.w.dispatchEvent(zurueck);
    await s.ruhe();
    assert.equal(s.neuGeladen(), 1);
  } finally { s.zu(); }
});

test("Startseite bei gestaffeltem Einschalten: antwortet zuerst ein Fach ohne Konto-Sitzung, zählt das erste Fach mit", async () => {
  const s = await startseite({ fach: "mathe", antwort: { schicht: true, sitzungAn: false, angemeldet: false, faecher: [] } }, { "informatik/api/konto/me": { ...ME, angemeldet: false, faecher: [] } });
  try {
    // der Reihe der Knöpfe nach (erste Gruppe zuerst)
    assert.deepEqual(s.gefragt, ["deutsch", "englisch", "franzoesisch", "spanisch", "latein", "physik", "informatik"].map((f) => `GET ${f}/api/konto/me`));
    assert.equal(s.w.document.querySelector<HTMLElement>(".geraet-haken")!.hidden, false);
  } finally { s.zu(); }
});
