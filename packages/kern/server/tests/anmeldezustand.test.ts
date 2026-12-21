// Startseite des Verteilers: Anmeldezustand aus GET <fach>/api/konto/me (apps/merici-alle/start/anmeldezustand.js).
// npx tsx --test packages/kern/server/tests/anmeldezustand.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/merici-alle/start");

interface Zustand { faecher: string[]; lehrkraft: boolean; vorname: string | null; fach?: string | null; verwaltung?: boolean; iserv?: boolean }
interface Modul {
  auswerten(antwort: unknown): string[] | null;
  zustand(antwort: unknown): Zustand | null;
  ermittle(faecher: string[], holen: (url: string) => Promise<unknown>): Promise<string[] | null>;
  ermittleZustand(faecher: string[], holen: (url: string) => Promise<unknown>): Promise<Zustand | null>;
  ermittleTestsystem(faecher: string[], holen: (url: string) => Promise<unknown>): Promise<string | null>;
  zeige(dokument: unknown, z: string[] | Zustand, optionen?: { abmelden?: (fach: string) => Promise<unknown>; neuLaden?: () => void }): void;
  zeigeIserv(dokument: unknown, ablage: unknown, angemeldet: boolean): void;
  merkeIserv(ablage: unknown): void;
}
function lade(): Modul {
  const modul = { exports: {} as unknown };
  vm.runInNewContext(fs.readFileSync(path.join(START, "anmeldezustand.js"), "utf8"), { module: modul, globalThis: {} });
  return modul.exports as Modul;
}
const roh = lade();
// Arrays aus dem vm-Kontext haben einen anderen Prototyp: für deepEqual in den Hauptkontext kopieren
const kopie = <T,>(w: T): T => (w === null ? w : JSON.parse(JSON.stringify(w)));
const m: Modul = {
  auswerten: (a) => kopie(roh.auswerten(a)), zustand: (a) => kopie(roh.zustand(a)), ermittle: async (f, h) => kopie(await roh.ermittle(f, h)),
  ermittleZustand: async (f, h) => kopie(await roh.ermittleZustand(f, h)), ermittleTestsystem: (f, h) => roh.ermittleTestsystem(f, h), zeige: (d, z, o) => roh.zeige(d, z, o),
  zeigeIserv: (d, a, w) => roh.zeigeIserv(d, a, w), merkeIserv: (a) => roh.merkeIserv(a),
};
const antwort = (extra: object = {}) => ({ schicht: true, sitzungAn: true, angemeldet: true, faecher: [{ fach: "mathe" }, { fach: "physik" }], ...extra });

test("auswerten: nur angemeldet mit laufender Schicht zählt; ungültige Fachschlüssel und Dubletten fallen weg", () => {
  assert.deepEqual(m.auswerten(antwort()), ["mathe", "physik"]);
  assert.equal(m.auswerten(antwort({ angemeldet: false })), null, "nicht angemeldet");
  assert.equal(m.auswerten(antwort({ schicht: false })), null, "Schicht aus");
  assert.equal(m.auswerten(null), null);
  assert.equal(m.auswerten("x"), null);
  assert.equal(m.auswerten(antwort({ faecher: "mathe" })), null);
  assert.deepEqual(m.auswerten(antwort({ faecher: [{ fach: "mathe" }, { fach: "mathe" }, { fach: "../x" }, { fach: 3 }, null] })), ["mathe"]);
});

test("ermittle: fragt der Reihe nach, überspringt ausgefallene Fächer, stoppt beim ersten gültigen", async () => {
  const gefragt: string[] = [];
  const holen = async (url: string) => {
    gefragt.push(url);
    if (url.startsWith("mathe/")) throw new Error("503");
    if (url.startsWith("physik/")) return "kein json-objekt der Schicht";
    return antwort();
  };
  assert.deepEqual(await m.ermittle(["mathe", "physik", "informatik", "musik"], holen), ["mathe", "physik"]);
  assert.deepEqual(gefragt, ["mathe/api/konto/me", "physik/api/konto/me", "informatik/api/konto/me"], "relative Adresse, kein Fragen nach dem Treffer");
});

test("ermittle: Schicht aus im ersten antwortenden Fach heißt nicht angemeldet, ohne weiter zu fragen; kein Fach erreichbar auch", async () => {
  const gefragt: string[] = [];
  assert.equal(await m.ermittle(["mathe", "physik"], async (u) => { gefragt.push(u); return { schicht: false, sitzungAn: false, angemeldet: false, faecher: [] }; }), null);
  assert.equal(gefragt.length, 1);
  assert.equal(await m.ermittle(["mathe", "physik"], async () => { throw new Error("aus"); }), null);
  assert.equal(await m.ermittle([], async () => antwort()), null);
});

/** Kleines Dokument für zeige(): Kacheln, Gruß, die Zeile unter den Kacheln mit dem Knopf „Mitteilungen“, die Zeile „Dein Fach fehlt?“ und Elemente mit Kindern und Klick */
function dokumentMit(faecherDerSeite: string[]) {
  const klassen = new Set<string>();
  const kacheln = faecherDerSeite.map((fach) => ({
    getAttribute: () => fach,
    classList: { add: (k: string) => { klassen.add(`${fach}:${k}`); } },
  }));
  interface El { tag: string; className: string; textContent: string; attrs: Record<string, string>; kinder: El[]; klick?: () => void; disabled?: boolean }
  const neu = (tag: string): El & { setAttribute(k: string, v: string): void; appendChild(e: El): void; addEventListener(t: string, f: () => void): void } => {
    const e: El & Record<string, unknown> = {
      tag, className: "", textContent: "", attrs: {} as Record<string, string>, kinder: [] as El[],
      setAttribute(k: string, v: string) { e.attrs[k] = v; },
      appendChild(k: El) { e.kinder.push(k); },
      insertBefore(k: El, vor: El | null) { const i = vor ? e.kinder.indexOf(vor) : -1; e.kinder.splice(i < 0 ? e.kinder.length : i, 0, k); },
      focus() { /* ohne Wirkung */ },
      addEventListener(_t: string, f: () => void) { e.klick = f; },
    };
    return e as never;
  };
  const gruss = neu("p");
  const zeile = neu("nav");
  const mitteilungen = Object.assign(neu("button"), { textContent: "Mitteilungen" });
  zeile.appendChild(mitteilungen);
  const idee = { versteckt: true, removeAttribute(k: string) { if (k === "hidden") idee.versteckt = false; } };
  const dokument = {
    body: { classList: { add: (k: string) => { klassen.add(`body:${k}`); } } },
    querySelectorAll: () => kacheln,
    querySelector: (s: string) => (s === ".gruss" ? gruss : s === ".konto-zeile" ? zeile : s === ".idee" ? idee : null),
    getElementById: (id: string) => (id === "mitteilungen-oeffnen" ? mitteilungen : null),
    createElement: (tag: string) => neu(tag),
    createTextNode: (t: string) => ({ tag: "#text", className: "", textContent: t, attrs: {}, kinder: [] }),
  };
  /** Text der Zeile (Verweis, Knopf) */
  const zeilenText = () => zeile.kinder.map((k) => k.textContent).join(" · ");
  const knopf = () => zeile.kinder.find((k) => k.tag === "button" && k !== mitteilungen)!;
  return { dokument, klassen, gruss, zeile, idee, zeilenText, knopf };
}

test("zeige: Kacheln mit Konto markiert, Gruß mit Vorname, darunter „Mein Konto · Mitteilungen · Abmelden“, Text nur über textContent", () => {
  const d = dokumentMit(["mathe", "physik", "musik"]);
  m.zeige(d.dokument, { faecher: ["mathe", "physik"], lehrkraft: false, vorname: "Anna", fach: "physik" });
  assert.deepEqual([...d.klassen].filter((k) => !k.startsWith("body:")).sort(), ["mathe:hat-konto", "physik:hat-konto"]);
  assert.equal(d.gruss.textContent, "Hallo Anna, wähle dein Fach.");
  assert.equal(d.zeilenText(), "Mein Konto · Mitteilungen · Abmelden");
  const konto = d.zeile.kinder.find((k) => k.tag === "a")!;
  assert.equal(konto.attrs.href, "physik/#/konto", "Mein Konto im antwortenden Fach");
  assert.ok(!/[–—]|\s–\s/.test(d.zeilenText()), "keine Gedankenstriche");
  assert.equal(d.idee.versteckt, true, "„Dein Fach fehlt?“ nur für Lehrkräfte");
});

test("zeige: ohne Vorname nur „Hallo“; Lehrkräfte sehen „Dein Fach fehlt?“; die alte Form (nur Fächer) geht weiter", () => {
  const d = dokumentMit(["mathe", "physik"]);
  m.zeige(d.dokument, { faecher: ["mathe"], lehrkraft: true, vorname: null, fach: "physik" });
  assert.equal(d.zeilenText(), "Mein Konto · Mitteilungen · Abmelden");
  assert.equal(d.zeile.kinder.find((k) => k.tag === "a")!.attrs.href, "mathe/#/konto", "das antwortende Fach kennt die Person nicht: erstes Fach mit Konto");
  assert.equal(d.gruss.textContent, "Hallo, wähle dein Fach.");
  assert.equal(d.idee.versteckt, false);
  const alt = dokumentMit(["mathe"]);
  m.zeige(alt.dokument, ["mathe"]);
  assert.equal(alt.zeilenText(), "Mein Konto · Mitteilungen · Abmelden");
  const keins = dokumentMit(["mathe"]);
  m.zeige(keins.dokument, { faecher: ["physik"], lehrkraft: true, vorname: "Anna", fach: "mathe" });
  assert.deepEqual([keins.gruss.textContent, keins.zeile.kinder.length], ["", 1], "kein Fach dieser Seite: Seite bleibt, wie sie ist");
  assert.equal(keins.idee.versteckt, true);
});

test("Abmelden: über das antwortende Fach, danach neu laden; scheitert es, bleibt der Knopf mit Hinweis", async () => {
  const d = dokumentMit(["mathe"]);
  const gerufen: string[] = [];
  let geladen = 0;
  m.zeige(d.dokument, { faecher: ["mathe"], lehrkraft: false, vorname: "Kim", fach: "mathe" }, { abmelden: async (f) => { gerufen.push(f); }, neuLaden: () => { geladen++; } });
  const knopf = d.knopf();
  knopf.klick!();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(gerufen, ["mathe"]);
  assert.equal(geladen, 1);

  const f = dokumentMit(["mathe"]);
  m.zeige(f.dokument, { faecher: ["mathe"], lehrkraft: false, vorname: "Kim", fach: "mathe" }, { abmelden: async () => { throw new Error("403"); }, neuLaden: () => { geladen++; } });
  const k2 = f.knopf();
  k2.klick!();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(geladen, 1, "kein Neuladen nach Fehler");
  assert.equal(k2.disabled, false);
  assert.match(f.zeilenText(), /Abmelden hat nicht geklappt\. Bitte versuch es nochmal\.$/);
});

test("Abmelden schickt POST <fach>/api/logout mit JSON (der Weg der Fächer mit CSRF-Schutz)", async () => {
  const anfragen: { url: string; init: { method: string; headers: Record<string, string>; body: string; credentials: string } }[] = [];
  const modul = { exports: {} as { abmelden(fach: string): Promise<void> } };
  vm.runInNewContext(fs.readFileSync(path.join(START, "anmeldezustand.js"), "utf8"), {
    module: modul, globalThis: {},
    fetch: async (url: string, init: never) => { anfragen.push({ url, init }); return { ok: true }; },
  });
  await modul.exports.abmelden("physik");
  assert.equal(anfragen.length, 1);
  assert.equal(anfragen[0]!.url, "physik/api/logout");
  assert.equal(anfragen[0]!.init.method, "POST");
  assert.equal(anfragen[0]!.init.headers["Content-Type"], "application/json");
  assert.equal(anfragen[0]!.init.credentials, "same-origin");
  assert.equal(anfragen[0]!.init.body, "{}");
});

test("Abmelden mit Rückfrage der Seite (sitzung.js): bleibt die Person angemeldet, geht nichts hinaus und der Knopf ist wieder da", async () => {
  const anfragen: string[] = [];
  const modul = { exports: {} as { abmelden(fach: string): Promise<unknown> } };
  let ja = false;
  vm.runInNewContext(fs.readFileSync(path.join(START, "anmeldezustand.js"), "utf8"), {
    module: modul, globalThis: { mericiVorAbmelden: async () => ja }, fetch: async (url: string) => { anfragen.push(url); return { ok: true }; },
  });
  assert.equal(await modul.exports.abmelden("mathe"), false);
  assert.deepEqual(anfragen, []);
  ja = true;
  assert.notEqual(await modul.exports.abmelden("mathe"), false);
  assert.deepEqual(anfragen, ["mathe/api/logout"]);

  const d = dokumentMit(["mathe"]);
  let geladen = 0;
  m.zeige(d.dokument, { faecher: ["mathe"], lehrkraft: false, vorname: "Kim", fach: "mathe" }, { abmelden: async () => false, neuLaden: () => { geladen++; } });
  const knopf = d.knopf();
  knopf.klick!();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual([geladen, knopf.disabled, knopf.textContent], [0, false, "Abmelden"]);
  assert.doesNotMatch(d.zeilenText(), /nicht geklappt/);
});

test("zustand: Vorname nur ein Wort, ohne Zeichen für HTML; Lehrkraft aus der Rolle in irgendeinem Fach", () => {
  assert.deepEqual(m.zustand(antwort({ vorname: "Anna Maria Beispiel" })), { faecher: ["mathe", "physik"], lehrkraft: false, vorname: "Anna", verwaltung: false });
  assert.equal(m.zustand(antwort({ vorname: "<b>x" }))!.vorname, "bx");
  assert.equal(m.zustand(antwort({ vorname: 5 }))!.vorname, null);
  assert.equal(m.zustand(antwort({ faecher: [{ fach: "mathe", rolle: "student" }, { fach: "musik", rolle: "teacher" }] }))!.lehrkraft, true);
  assert.equal(m.zustand(antwort({ angemeldet: false })), null);
});

test("ermittleZustand: kennt das antwortende Fach den Vornamen nicht, fragt es nur die übrigen Fächer der Person", async () => {
  const gefragt: string[] = [];
  const z = await m.ermittleZustand(["mathe", "physik", "informatik", "musik"], async (url) => {
    gefragt.push(url);
    if (url.startsWith("mathe/")) return antwort({ faecher: [{ fach: "physik", rolle: "teacher" }, { fach: "musik", rolle: "teacher" }] });
    if (url.startsWith("physik/")) throw new Error("503");
    return antwort({ vorname: "Lena Lehrer" });
  });
  assert.deepEqual(z, { faecher: ["physik", "musik"], lehrkraft: true, vorname: "Lena", fach: "mathe", verwaltung: false });
  assert.deepEqual(gefragt, ["mathe/api/konto/me", "physik/api/konto/me", "musik/api/konto/me"], "Informatik (kein Konto) wird nicht gefragt");
});

test("Testsystem: ein Fach ohne Hinweis beendet die Suche nicht, der erste gemeldete Hinweis gilt", async () => {
  const gefragt: string[] = [];
  const hinweis = await m.ermittleTestsystem(["mathe", "physik", "musik"], async (url) => {
    gefragt.push(url);
    if (url.startsWith("mathe/")) return {};
    if (url.startsWith("physik/")) throw new Error("aus");
    return { testsystemHinweis: "Testsystem: Kopie vom 1.12." };
  });
  assert.equal(hinweis, "Testsystem: Kopie vom 1.12.");
  assert.deepEqual(gefragt, ["mathe/api/config", "physik/api/config", "musik/api/config"]);
  assert.equal(await m.ermittleTestsystem(["mathe"], async () => ({ testsystemHinweis: "  " })), null);
});

test("Startseite: „Dein Fach fehlt?“ ist ohne Anmeldung versteckt", () => {
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  assert.match(html, /<p class="idee" hidden>Dein Fach fehlt\?/);
});

test("Startseite bindet das Skript ein, und der Verteiler liefert Dateien dieses Namens aus", () => {
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  assert.match(html, /<script src="anmeldezustand\.js" defer><\/script>/);
  assert.match("anmeldezustand.js", /^[a-z0-9-]+\.(svg|png|js)$/, "Namensmuster des Verteilers (startseite())");
  assert.ok(fs.existsSync(path.join(START, "anmeldezustand.js")));
});

test("Verwaltung (Paket 17): Link nur für Lehrkräfte, deren Konto-Antwort „verwaltung“ meldet", () => {
  const lehrkraft = { faecher: [{ fach: "mathe", rolle: "teacher" }] };
  assert.equal(m.zustand(antwort({ ...lehrkraft, verwaltung: true }))!.verwaltung, true);
  assert.equal(m.zustand(antwort({ ...lehrkraft }))!.verwaltung, false, "ohne Angabe des Servers (Schalter aus) kein Link");
  assert.equal(m.zustand(antwort({ faecher: [{ fach: "mathe", rolle: "student" }], verwaltung: true }))!.verwaltung, false, "Kinder nie");
  assert.equal(m.zustand(antwort({ ...lehrkraft, verwaltung: "ja" }))!.verwaltung, false, "nur true zählt");

  const d = dokumentMit(["mathe"]);
  m.zeige(d.dokument, { faecher: ["mathe"], lehrkraft: true, vorname: "Anna", fach: "mathe", verwaltung: true });
  const link = d.zeile.kinder.find((k) => k.tag === "a" && k.textContent === "Verwaltung");
  assert.ok(link, d.zeilenText());
  assert.equal(link!.attrs.href, "verwaltung/");
  assert.ok(!/[–—]|\s–\s/.test(d.zeilenText()), "keine Gedankenstriche");
  const ohne = dokumentMit(["mathe"]);
  m.zeige(ohne.dokument, { faecher: ["mathe"], lehrkraft: true, vorname: "Anna", fach: "mathe" });
  assert.ok(!ohne.zeile.kinder.some((k) => k.textContent === "Verwaltung"), "ohne Schalter wie vorher");
  assert.equal(ohne.zeilenText(), "Mein Konto · Mitteilungen · Abmelden");
});

test("Startseite bleibt schlicht: kein „Überall abmelden“ (steht in Mein Konto), der Satz zu IServ erst nach dem Abmelden und nur einmal", () => {
  const d = dokumentMit(["mathe"]);
  m.zeige(d.dokument, { faecher: ["mathe"], lehrkraft: false, vorname: "Kim", fach: "mathe", iserv: true });
  assert.equal(d.zeilenText(), "Mein Konto · Mitteilungen · Abmelden");
  assert.deepEqual([m.zustand(antwort({ iservBleibt: true }))!.iserv, m.zustand(antwort())!.iserv, m.zustand(antwort({ iservBleibt: true, sitzungAn: false }))!.iserv], [true, undefined, undefined]);

  const werte = new Map<string, string>();
  const ablage = { getItem: (k: string) => werte.get(k) ?? null, setItem: (k: string, w: string) => { werte.set(k, w); }, removeItem: (k: string) => { werte.delete(k); } };
  const seite = () => { const satz = { da: false, removeAttribute() { satz.da = true; } }; return { satz, getElementById: () => satz }; };
  const laden = (angemeldet: boolean, a: unknown = ablage) => { const s = seite(); m.zeigeIserv(s, a, angemeldet); return s.satz.da; };
  assert.equal(laden(false), false, "ohne Abmelden kein Satz");
  m.merkeIserv(ablage);
  assert.deepEqual([laden(false), laden(false)], [true, false]);
  m.merkeIserv(ablage);
  assert.deepEqual([laden(true), laden(false)], [false, false], "wieder angemeldet: der Satz ist erledigt");
  m.merkeIserv(null);
  assert.equal(laden(false, null), false, "ohne Speicher");
});
