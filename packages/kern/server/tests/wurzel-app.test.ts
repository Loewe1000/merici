// Merici-App als Ganzes, Teil der Startseite (apps/merici-alle/wurzel-app.mjs, start/mitteilungen.js; Plan einheitliche Anmeldung, Paket 16):
// Manifest mit Bereich „/“, nur mit Konto-Schicht und Konto-Sitzung, Service Worker an der Wurzel (Klick öffnet die richtige Fachseite,
// Zähler am Symbol), Startseite mit und ohne die Teile, Vorauswahl und Hinweis gegen doppelte Mitteilungen.
// npx tsx --test packages/kern/server/tests/wurzel-app.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
// @ts-expect-error reines JavaScript ohne Typen
import { badgeSumme, istVerwaltungsHerkunft, startseiteWurzelTeile, verwaltungAn, verwaltungSeite, verwaltungsSymbol, verwaltungsWeg, wurzelAppFach, wurzelManifest, wurzelServiceWorker, wurzelZiel } from "../../../../apps/merici-alle/wurzel-app.mjs";

const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/merici-alle/start");
const FAECHER = ["mathe", "physik", "informatik"];
const MIT = { KONTO_SCHICHT: "an", KONTO_SITZUNG: "an" };

test("Wurzel-Manifest: Bereich und Start „/“, damit alle Fachseiten in der installierten App bleiben", () => {
  const m = JSON.parse(wurzelManifest());
  assert.equal(m.scope, "/");
  assert.equal(m.start_url, "/");
  assert.equal(m.id, "/");
  assert.equal(m.display, "standalone");
  assert.equal(m.name, "Merici");
  for (const fach of FAECHER) assert.ok(new URL(`/${fach}/#/x`, "https://m.example").pathname.startsWith(m.scope), `${fach} liegt im Bereich`);
  assert.ok(m.icons.length >= 1 && m.icons.every((i: { src: string }) => i.src.startsWith("/")), "Symbole mit Pfad ab der Wurzel");
  // Chrome und Android installieren nur mit PNG-Symbolen von 192 und 512 px; die Dateien liegen in start/ (vom Verteiler ausgeliefert)
  for (const groesse of ["192x192", "512x512"]) {
    const symbol = m.icons.find((i: { sizes: string; type: string }) => i.sizes === groesse && i.type === "image/png");
    assert.ok(symbol, `PNG ${groesse}`);
    const datei = fs.readFileSync(path.join(START, symbol.src.slice(1)));
    assert.equal(datei.subarray(1, 4).toString(), "PNG");
    assert.equal(`${datei.readUInt32BE(16)}x${datei.readUInt32BE(20)}`, groesse, `${symbol.src} hat die angegebene Größe`);
  }
  // Die Fach-Manifeste bleiben beim Fach-Bereich: von einer Fachseite aus installiert man weiter die Fach-App
  const fach = JSON.parse(fs.readFileSync(path.resolve(START, "../../merici-mathe/public/manifest.webmanifest"), "utf8"));
  assert.equal(fach.scope, "./");
});

test("Merici-App nur im gemeinsamen Container mit KONTO_SITZUNG=an: sonst kein Wurzel-Manifest", () => {
  assert.equal(wurzelAppFach(MIT, FAECHER, "mathe"), "mathe");
  assert.equal(wurzelAppFach({ KONTO_SCHICHT: "an", MATHE__KONTO_SITZUNG: "aus", KONTO_SITZUNG: "an" }, FAECHER, "mathe"), "physik", "Standardfach ohne Konto-Sitzung: das nächste");
  assert.equal(wurzelAppFach({ KONTO_SCHICHT: "an" }, FAECHER, "mathe"), null, "ohne Konto-Sitzung");
  assert.equal(wurzelAppFach({ KONTO_SITZUNG: "an" }, FAECHER, "mathe"), null, "ohne Konto-Schicht");
  assert.equal(wurzelAppFach(MIT, ["mathe"], "mathe"), null, "ein Fach allein");
  assert.equal(wurzelAppFach({ KONTO_SCHICHT: "anschalten", KONTO_SITZUNG: "an" }, FAECHER, "mathe"), null, "Tippfehler gilt als aus");
});

test("Startseite: mit Merici-App Verweis aufs Manifest und Fach der Anmeldung, ohne sie fehlen Skript und Abschnitt", () => {
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  const mit = startseiteWurzelTeile(html, "physik");
  assert.match(mit, /<link rel="manifest" href="manifest\.webmanifest" \/>/);
  assert.match(mit, /<meta name="merici-push-fach" content="physik" \/>/);
  assert.match(mit, /<section id="mitteilungen"/);
  assert.match(mit, /<section id="mitteilungen"[^>]* hidden/, "zu, bis man auf „Mitteilungen“ tippt");
  assert.match(mit, /<button id="mitteilungen-oeffnen"[^>]* hidden>/);
  const ohne = startseiteWurzelTeile(html, null);
  assert.doesNotMatch(ohne, /<link rel="manifest"/);
  assert.doesNotMatch(ohne, /<script src="mitteilungen\.js"/);
  assert.doesNotMatch(ohne, /<section id="mitteilungen"/);
  assert.match(ohne, /<li data-fach="mathe">/, "die Übersicht bleibt");
  assert.doesNotMatch(html + fs.readFileSync(path.join(START, "mitteilungen.js"), "utf8"), / – |—/, "keine Gedankenstriche");
});

test("Klick auf eine Mitteilung öffnet die richtige Fachseite; fremde Adressen führen auf die Startseite", () => {
  const o = "https://merici.example";
  assert.equal(wurzelZiel("/physik/#/hausaufgaben", o), "https://merici.example/physik/#/hausaufgaben");
  assert.equal(wurzelZiel("https://merici.example/mathe/#/x", o), "https://merici.example/mathe/#/x");
  assert.equal(wurzelZiel("https://boese.example/mathe/", o), "https://merici.example/");
  assert.equal(wurzelZiel("//boese.example/x", o), "https://merici.example/");
  assert.equal(wurzelZiel("javascript:alert(1)", o), "https://merici.example/");
  assert.equal(wurzelZiel(undefined, o), "https://merici.example/");
});

/** Service Worker in einer Attrappe ausführen: Ereignisse auslösen, Mitteilungen, Fenster und Zähler beobachten */
function serviceWorker() {
  const hoerer: Record<string, (e: unknown) => void> = {};
  const gezeigt: { title: string; opt: { data: { url: string }; tag?: string } }[] = [];
  const geoeffnet: string[] = [];
  const navigiert: string[] = [];
  const zaehler: number[] = [];
  const ablage = new Map<string, string>();
  let fenster: { navigate?: (u: string) => Promise<unknown> }[] = [];
  const self = {
    addEventListener: (art: string, f: (e: unknown) => void) => { hoerer[art] = f; },
    skipWaiting: () => undefined,
    location: { origin: "https://merici.example" },
    navigator: { setAppBadge: async (n: number) => { zaehler.push(n); }, clearAppBadge: async () => { zaehler.push(0); } },
    registration: { showNotification: async (title: string, opt: never) => { gezeigt.push({ title, opt }); } },
    clients: {
      claim: async () => undefined,
      matchAll: async () => fenster,
      openWindow: async (u: string) => { geoeffnet.push(u); return null; },
    },
  };
  const caches = {
    open: async () => ({
      match: async (k: string) => (ablage.has(k) ? { json: async () => JSON.parse(ablage.get(k)!) } : undefined),
      put: async (k: string, r: { text: () => Promise<string> }) => { ablage.set(k, await r.text()); },
    }),
  };
  vm.runInNewContext(wurzelServiceWorker(), { self, caches, Response, URL, Promise, Object, JSON, Number, console });
  const warte = async (art: string, ereignis: Record<string, unknown>) => {
    let arbeit: Promise<unknown> = Promise.resolve();
    hoerer[art]({ ...ereignis, waitUntil: (p: Promise<unknown>) => { arbeit = p; } });
    await arbeit;
  };
  return {
    gezeigt, geoeffnet, navigiert, zaehler,
    setzeFenster: (f: typeof fenster) => { fenster = f; },
    push: (daten: unknown) => warte("push", { data: { json: () => daten } }),
    klick: (url: string) => warte("notificationclick", { notification: { close: () => undefined, data: { url } } }),
    nachricht: (daten: unknown) => warte("message", { data: daten }),
  };
}

test("Service Worker an der Wurzel: zeigt die Mitteilung, Klick öffnet die Fachseite, Summe offener Hausaufgaben am Symbol", async () => {
  const sw = serviceWorker();
  await sw.push({ title: "Physik: Neue Hausaufgabe", body: "Bis Freitag.", url: "/physik/#/hausaufgaben", tag: "physik-hausaufgaben", fach: "physik", offen: 2 });
  assert.equal(sw.gezeigt[0].title, "Physik: Neue Hausaufgabe");
  assert.equal(sw.gezeigt[0].opt.data.url, "https://merici.example/physik/#/hausaufgaben");
  assert.deepEqual(sw.zaehler, [2]);
  await sw.push({ title: "Mathe: Erinnerung", body: "x", url: "/mathe/#/", fach: "mathe", offen: 3 });
  assert.deepEqual(sw.zaehler, [2, 5], "Summe über die Fächer");
  await sw.nachricht({ art: "stand", offen: { physik: 0, mathe: 1, "../x": 9 } });
  assert.deepEqual(sw.zaehler, [2, 5, 1], "Stand der Startseite, ungültige Fächer zählen nicht");
  await sw.push({ body: "ohne Fach" });
  assert.equal(sw.gezeigt[2].title, "Merici");
  assert.equal(sw.zaehler.length, 3, "ohne Fach bleibt der Zähler");

  // kein Fenster offen: neues Fenster mit der Fachseite
  await sw.klick("https://merici.example/physik/#/hausaufgaben");
  assert.deepEqual(sw.geoeffnet, ["https://merici.example/physik/#/hausaufgaben"]);
  // ein Fenster dieses Dienstes: dort hin navigieren statt neu öffnen
  const ziele: string[] = [];
  sw.setzeFenster([{ navigate: async (u: string) => { ziele.push(u); return { focus: async () => undefined }; } }]);
  await sw.klick("/mathe/#/x");
  assert.deepEqual(ziele, ["https://merici.example/mathe/#/x"]);
  assert.equal(sw.geoeffnet.length, 1);
  // ein fremdes Fenster (navigate wirft): neu öffnen; eine fremde Adresse führt auf die Startseite
  sw.setzeFenster([{ navigate: async () => { throw new TypeError("nicht gesteuert"); } }]);
  await sw.klick("https://boese.example/");
  assert.deepEqual(sw.geoeffnet, ["https://merici.example/physik/#/hausaufgaben", "https://merici.example/"]);
  assert.equal(badgeSumme({ mathe: 2, physik: -1, x: "3" }), 2);
});

interface Mitteilungen { versendet(d: unknown, key: string): boolean; aufzaehlung(n: string[]): string; vorauswahl(f: string[], mit: string[]): string[]; wiederAuswahl(gemerkt: unknown, f: string[], mit: string[]): string[]; hinweisText(n: string[]): string; summe(s: Record<string, number>): number; geraeteName(ua: string, touch: number): string }
function ladeMitteilungen(): Mitteilungen {
  const modul = { exports: {} as unknown };
  vm.runInNewContext(fs.readFileSync(path.join(START, "mitteilungen.js"), "utf8"), { module: modul, globalThis: {} });
  return modul.exports as Mitteilungen;
}

test("Doppelte Mitteilungen vermeiden: vorausgewählt sind die Fächer ohne eigene Fach-App, ein Hinweis nennt die anderen", () => {
  const m = ladeMitteilungen();
  assert.deepEqual([...m.vorauswahl(["mathe", "physik", "informatik"], ["mathe"])], ["physik", "informatik"]);
  assert.deepEqual([...m.vorauswahl(["mathe"], [])], ["mathe"]);
  assert.equal(m.hinweisText([]), "");
  assert.equal(m.hinweisText(["Mathe"]), "Für Mathe bekommst du schon Mitteilungen über die Mathe-App. Wenn du Mathe hier auch wählst, kommt alles doppelt.");
  assert.match(m.hinweisText(["Mathe", "Physik"]), /^Für Mathe und Physik bekommst du schon Mitteilungen über die Apps dieser Fächer\./);
  assert.equal(m.aufzaehlung(["A", "B", "C"]), "A, B und C");
  assert.equal(m.summe({ mathe: 2, physik: 1 }), 3);
  assert.equal(m.geraeteName("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)", 5), "iPad, Merici-App");
});

test("Abo im Browser, beim Server weg (Aufräumen nach dem Abmelden): erneut anmelden mit der zuletzt gewählten Auswahl, sonst der Vorauswahl", () => {
  const m = ladeMitteilungen();
  assert.deepEqual([...m.wiederAuswahl(["physik", "musik"], ["mathe", "physik"], [])], ["physik"], "nur Fächer, die die Person hat");
  assert.deepEqual([...m.wiederAuswahl(null, ["mathe", "physik"], ["mathe"])], ["physik"], "nichts gemerkt: Vorauswahl");
  assert.deepEqual([...m.wiederAuswahl(["musik"], ["mathe", "physik"], [])], ["mathe", "physik"], "nichts Passendes gemerkt: Vorauswahl");
  assert.deepEqual([...m.wiederAuswahl("kaputt", ["mathe"], ["mathe"])], [], "Vorauswahl leer: nichts (dann kündigt die Seite)");
  // im Skript: kein Kündigen bei unbekanntem Gerät, wenn es etwas zu wählen gibt
  const quelle = fs.readFileSync(path.join(START, "mitteilungen.js"), "utf8");
  assert.match(quelle, /wiederAuswahl\(gemerkt\(\)/);
});

test("Startseite bietet nur Fächer an, die selbst an die Merici-App versenden (Konto-Sitzung und Mitteilungen dort an, derselbe Schlüssel)", () => {
  const m = ladeMitteilungen();
  assert.equal(m.versendet({ verfuegbar: true, publicKey: "K" }, "K"), true);
  assert.equal(m.versendet({ verfuegbar: false, publicKey: null }, "K"), false, "Mitteilungen im Fach aus oder KONTO_SITZUNG dort aus");
  assert.equal(m.versendet({ verfuegbar: true, publicKey: "L" }, "K"), false, "anderer Schlüssel");
  assert.equal(m.versendet(null, "K"), false);
});

test("Verwaltung an der Wurzel (Paket 17): nur mit KONTO_VERWALTUNG und der Merici-App, Wege unter /verwaltung, Seite mit Wurzel-Manifest und Marke", () => {
  assert.equal(verwaltungAn(MIT, FAECHER, "mathe"), null, "Standard aus");
  assert.equal(verwaltungAn({ ...MIT, KONTO_VERWALTUNG: "an" }, FAECHER, "mathe"), "mathe");
  assert.equal(verwaltungAn({ ...MIT, KONTO_VERWALTUNG: "an", MATHE__KONTO_SITZUNG: "aus" }, FAECHER, "mathe"), "physik", "Wurzel-Fach wie die Merici-App");
  assert.equal(verwaltungAn({ KONTO_SCHICHT: "an", KONTO_VERWALTUNG: "an" }, FAECHER, "mathe"), null, "ohne Konto-Sitzung");
  assert.equal(verwaltungAn({ ...MIT, KONTO_VERWALTUNG: "an" }, ["mathe"], "mathe"), null, "Einzel-Container");

  assert.deepEqual(verwaltungsWeg("/verwaltung"), { art: "umleiten" });
  assert.deepEqual(verwaltungsWeg("/verwaltung/"), { art: "weiter", pfad: "/", seite: true });
  assert.deepEqual(verwaltungsWeg("/verwaltung/index.html"), { art: "weiter", pfad: "/index.html", seite: true });
  assert.deepEqual(verwaltungsWeg("/verwaltung/assets/x.js"), { art: "weiter", pfad: "/assets/x.js", seite: false });
  assert.deepEqual(verwaltungsWeg("/verwaltung/api/verwaltung/ich"), { art: "weiter", pfad: "/api/verwaltung/ich", seite: false });
  assert.deepEqual(verwaltungsWeg("/verwaltung/auth/iserv/login"), { art: "weiter", pfad: "/auth/iserv/login", seite: false }, "Anmeldung mit Rückkehr");
  for (const p of ["/verwaltung/foo", "/verwaltung/konten/", "/verwaltung/lehrkraft/verwaltung", "/verwaltung/einrichtung"]) assert.deepEqual(verwaltungsWeg(p), { art: "unbekannt" }, p);
  for (const p of ["/", "/verwaltungx", "/mathe/verwaltung/anmelden", "/verwaltung-x/"]) assert.equal(verwaltungsWeg(p), null, p);

  assert.equal(istVerwaltungsHerkunft("/verwaltung/"), true);
  assert.equal(istVerwaltungsHerkunft("/verwaltung"), true);
  assert.equal(istVerwaltungsHerkunft("/verwaltungx/"), false);
  assert.equal(istVerwaltungsHerkunft("/mathe/"), false);

  const html = '<!doctype html><html lang="de"><head>\n<meta charset="utf-8" />\n<link rel="manifest" href="./manifest.webmanifest" />\n</head><body></body></html>';
  const aus = verwaltungSeite(html);
  assert.match(aus, /<link rel="manifest" href="\/manifest\.webmanifest" \/>/);
  assert.doesNotMatch(aus, /\.\/manifest\.webmanifest/);
  assert.match(aus, /<meta charset="utf-8" \/>\n {4}<meta name="merici-verwaltung" content="an" \/>/, "Zeichensatz bleibt vorn");
  assert.equal((aus.match(/merici-verwaltung/g) ?? []).length, 1);
});

test("Verwaltung an der Wurzel: Titel „Merici Verwaltung“, neutrale Farben und Symbole, nichts vom Wurzel-Fach (alle vier Fächer, auch gebaut)", () => {
  const apps = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps");
  for (const fach of ["mathe", "physik", "informatik", "musik"]) {
    const quelle = fs.readFileSync(path.join(apps, `merici-${fach}/index.html`), "utf8");
    // im Build werden absolute Adressen relativ (Vite, base "./")
    for (const html of [quelle, quelle.replace(/href="\//g, 'href="./')]) {
      const aus = verwaltungSeite(html);
      const kopf = aus.slice(0, aus.indexOf("</head>"));
      assert.deepEqual(kopf.match(/<title>[^<]*<\/title>/g), ["<title>Merici Verwaltung</title>"], fach);
      assert.doesNotMatch(kopf, /Mathe|Physik|Informatik|Musik/i, fach);
      assert.deepEqual(kopf.match(/<link[^>]*rel="(?:icon|manifest|apple-touch-icon)"[^>]*>/g), [
        '<link rel="manifest" href="/manifest.webmanifest" />',
        '<link rel="icon" href="/verwaltung/merici-icon.svg" type="image/svg+xml" />',
        '<link rel="apple-touch-icon" href="/verwaltung/merici-touch-icon.png" />',
      ], fach);
      assert.equal((kopf.match(/name="theme-color"/g) ?? []).length, 2, "hell und dunkel");
      for (const n of ["description", "apple-mobile-web-app-title"]) assert.equal((kopf.match(new RegExp(`name="${n}"`, "g")) ?? []).length, 1, `${fach}: ${n}`);
      assert.match(kopf, /name="viewport"/, "der übrige Kopf bleibt");
      assert.match(aus, /<html lang="de" data-verwaltung="an">/);
      assert.equal(aus.slice(aus.indexOf("<body")), html.slice(html.indexOf("<body")), "der Inhalt bleibt");
    }
  }
  assert.equal(verwaltungsSymbol("/verwaltung/merici-icon.svg"), "/merici-icon.svg");
  assert.equal(verwaltungsSymbol("/verwaltung/merici-touch-icon.png"), "/apple-touch-icon.png");
  for (const p of ["/verwaltung/icon.svg", "/merici-icon.svg", "/verwaltung/constructor", "constructor"]) assert.equal(verwaltungsSymbol(p), null, p);
});

test("Verwaltung an der Wurzel: neutrale Akzentfarben hell und dunkel, dieselben Hintergründe wie in theme-color, keine Fachfarbe", () => {
  const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const css = fs.readFileSync(path.join(wurzel, "packages/kern/src/ui/verwaltung/verwaltung.css"), "utf8");
  const bloecke = [...css.matchAll(/:root\[data-verwaltung\][^{]*\{([^}]*)\}/g)].map((m) => Object.fromEntries([...m[1]!.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((x) => [x[1]!, x[2]!])));
  assert.equal(bloecke.length, 3, "hell, dunkel laut System, dunkel gewählt");
  const [hell, dunkel, gewaehlt] = bloecke as [Record<string, string>, Record<string, string>, Record<string, string>];
  assert.deepEqual(dunkel, gewaehlt);
  const seite = verwaltungSeite("<html><head></head></html>");
  assert.ok(seite.includes(`content="${hell["--bg"]}" media="(prefers-color-scheme: light)"`) && seite.includes(`content="${dunkel["--bg"]}" media="(prefers-color-scheme: dark)"`));
  // Bedienfarben stehen im gemeinsamen Thema, die Fachfarbe (--fach) je App in theme.css: beides hat in der Verwaltung nichts zu suchen
  const gemeinsam = fs.readFileSync(path.join(wurzel, "packages/kern/src/ui/thema.css"), "utf8");
  for (const fach of ["mathe", "physik", "informatik", "musik", "deutsch", "englisch", "franzoesisch", "spanisch", "latein"]) {
    const thema = gemeinsam + fs.readFileSync(path.join(wurzel, `apps/merici-${fach}/src/theme.css`), "utf8");
    const akzente = [...thema.matchAll(/--(?:fach|brand|accent|accent-strong|accent-soft|focus):\s*(#[0-9a-fA-F]{3,8})/g)].map((m) => m[1]!.toLowerCase());
    assert.ok(akzente.length > 0);
    for (const name of ["--brand", "--accent", "--accent-strong", "--accent-soft", "--focus"]) {
      for (const b of [hell, dunkel]) assert.ok(b[name] && !akzente.includes(b[name]!.toLowerCase()), `${name} ist eine Farbe von ${fach}`);
    }
  }
});
