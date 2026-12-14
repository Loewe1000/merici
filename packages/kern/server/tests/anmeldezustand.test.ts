// Startseite des Verteilers: Anmeldezustand aus GET <fach>/api/konto/me (apps/merici-alle/start/anmeldezustand.js).
// npx tsx --test packages/kern/server/tests/anmeldezustand.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/merici-alle/start");

interface Modul {
  auswerten(antwort: unknown): string[] | null;
  ermittle(faecher: string[], holen: (url: string) => Promise<unknown>): Promise<string[] | null>;
  zeige(dokument: unknown, faecher: string[]): void;
}
function lade(): Modul {
  const modul = { exports: {} as unknown };
  vm.runInNewContext(fs.readFileSync(path.join(START, "anmeldezustand.js"), "utf8"), { module: modul, globalThis: {} });
  return modul.exports as Modul;
}
const roh = lade();
// Arrays aus dem vm-Kontext haben einen anderen Prototyp: für deepEqual in den Hauptkontext kopieren
const kopie = <T,>(w: T): T => (w === null ? w : JSON.parse(JSON.stringify(w)));
const m: Modul = { auswerten: (a) => kopie(roh.auswerten(a)), ermittle: async (f, h) => kopie(await roh.ermittle(f, h)), zeige: (d, f) => roh.zeige(d, f) };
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

test("zeige: Kacheln mit Konto markiert und eine Zeile im Kopf, Text nur über textContent", () => {
  const klassen = new Set<string>();
  const kacheln = ["mathe", "physik", "musik"].map((fach) => ({
    getAttribute: () => fach,
    classList: { add: (k: string) => { klassen.add(`${fach}:${k}`); } },
    querySelector: () => ({ textContent: fach === "mathe" ? "Mathe" : fach === "physik" ? "Physik" : "Musik" }),
  }));
  const angehaengt: { className: string; textContent: string; role?: string }[] = [];
  const dokument = {
    querySelectorAll: () => kacheln,
    querySelector: (s: string) => (s === "header" ? { appendChild: (e: never) => angehaengt.push(e) } : null),
    createElement: () => ({ className: "", textContent: "", setAttribute(k: string, v: string) { (this as { role?: string }).role = v; void k; } }),
  };
  m.zeige(dokument, ["mathe", "physik"]);
  assert.deepEqual([...klassen].sort(), ["mathe:hat-konto", "physik:hat-konto"]);
  assert.equal(angehaengt.length, 1);
  assert.equal(angehaengt[0].textContent, "Du bist angemeldet. Dein Konto gibt es in: Mathe, Physik.");
  assert.ok(!/[–—]|\s–\s/.test(angehaengt[0].textContent), "keine Gedankenstriche");
});

test("Startseite bindet das Skript ein, und der Verteiler liefert Dateien dieses Namens aus", () => {
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  assert.match(html, /<script src="anmeldezustand\.js" defer><\/script>/);
  assert.match("anmeldezustand.js", /^[a-z0-9-]+\.(svg|png|js)$/, "Namensmuster des Verteilers (startseite())");
  assert.ok(fs.existsSync(path.join(START, "anmeldezustand.js")));
});
