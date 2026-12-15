// Startseite: Anmeldung mit einem Code für alle Fächer (apps/merici-alle/start/code.js, faecher.mjs; Plan einheitliche Anmeldung, Paket 15).
// npx tsx --test packages/kern/server/tests/start-code.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
// @ts-expect-error reines JavaScript ohne Typen
import { codeAnmeldungAn, codeZielFach, kontoCodeGeheimnisLage, kontoSitzungFaecher, startseiteCodeTeile } from "../../../../apps/merici-alle/faecher.mjs";

const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/merici-alle/start");

interface Modul {
  codeAusFragment(hash: string): string | null; format(text: string): string; ziel(faecher: unknown, fach: string, mitSitzung?: string[] | null): string;
  faecherMitSitzung(dokument: unknown): string[] | null;
  fachFuerAnfrage(dokument: unknown): string | null; fehlerText(fehler: { status?: number; message: string }): string;
}
function lade(): Modul {
  const modul = { exports: {} as unknown };
  vm.runInNewContext(fs.readFileSync(path.join(START, "code.js"), "utf8"), { module: modul, globalThis: {} });
  return modul.exports as Modul;
}
const m = lade();

test("Code aus dem Fragment #code=…: großgeschrieben, in Vierergruppen; sonst nichts", () => {
  assert.equal(m.codeAusFragment("#code=acde-fh34-kmnp"), "ACDE-FH34-KMNP");
  assert.equal(m.codeAusFragment("#code=ACDEFH34KMNP"), "ACDE-FH34-KMNP");
  assert.equal(m.codeAusFragment(""), null);
  assert.equal(m.codeAusFragment("#anders=1"), null);
});

test("Ziel nach der Anmeldung: ein Fach öffnet sich, mehrere zeigen die Startseite, ohne Liste das gefragte Fach", () => {
  assert.equal(m.ziel(["physik"], "mathe"), "physik/");
  assert.equal(m.ziel(["mathe", "physik"], "mathe"), "./");
  assert.equal(m.ziel([], "mathe"), "./");
  assert.equal(m.ziel(undefined, "mathe"), "mathe/");
  assert.equal(m.ziel(["../böse"], "mathe"), "./", "nur gültige Fachschlüssel");
});

test("Ziel nach der Anmeldung: direkt nur in ein Fach mit Konto-Sitzung (Meta „merici-konto-faecher“), sonst die Startseite", () => {
  assert.equal(m.ziel(["musik"], "mathe", ["mathe", "physik"]), "./", "Musik ohne Konto-Sitzung: kein Sprung auf deren Anmeldeseite");
  assert.equal(m.ziel(["mathe", "musik"], "mathe", ["mathe"]), "mathe/", "bleibt genau ein Fach mit Konto-Sitzung");
  assert.equal(m.ziel(["musik"], "mathe", null), "musik/", "ohne Meta wie bisher");
  const dok = (inhalt: string | null) => ({ querySelector: () => (inhalt === null ? null : { content: inhalt }) });
  assert.deepEqual([...m.faecherMitSitzung(dok("mathe,physik"))!], ["mathe", "physik"], "Array aus dem vm-Kontext");
  assert.equal(m.faecherMitSitzung(dok(""))!.length, 0);
  assert.equal(m.faecherMitSitzung(dok(null)), null);
  assert.deepEqual(kontoSitzungFaecher({ KONTO_SITZUNG: "an", MUSIK__KONTO_SITZUNG: "aus" }, ["mathe", "physik", "musik"]), ["mathe", "physik"]);
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  assert.match(startseiteCodeTeile(html, "mathe", ["mathe", "physik"]), /<meta name="merici-konto-faecher" content="mathe,physik" \/>/);
});

test("genau ein Fach prüft den Code (Drossel zählt einmal): das Standardfach, sonst die erste Kachel; bei 400 der Hinweis auf alte Fach-Codes", () => {
  const dok = (standard: string | null, kacheln: string[], codeFach: string | null = null) => ({
    querySelector: (sel: string) => (sel.includes("merici-code-fach") ? (codeFach === null ? null : { content: codeFach })
      : sel.startsWith("meta") ? (standard === null ? null : { content: standard })
      : kacheln.length ? { getAttribute: () => kacheln[0] } : null),
  });
  assert.equal(m.fachFuerAnfrage(dok("mathe", ["mathe", "physik"], "physik")), "physik", "das vom Verteiler gewählte Fach mit Konto-Sitzung");
  assert.equal(m.fachFuerAnfrage(dok("physik", ["mathe", "physik"])), "physik");
  assert.equal(m.fachFuerAnfrage(dok(null, ["mathe", "physik"])), "mathe");
  assert.equal(m.fachFuerAnfrage(dok("../x", [])), null);
  assert.match(m.fehlerText({ status: 400, message: "Der Code passt nicht." }), /^Der Code passt nicht\. Ein älterer Code nur für ein Fach geht auf der Seite dieses Fachs/);
  assert.equal(m.fehlerText({ status: 429, message: "Zu viele falsche Versuche." }), "Zu viele falsche Versuche.");
  assert.doesNotMatch(fs.readFileSync(path.join(START, "code.js"), "utf8"), /weiter\(|faecherFuerAnfrage/, "kein Durchprobieren mehrerer Fächer");
});

const GEHEIM = "g".repeat(32);
const AN = { KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_CODE_GEHEIMNIS: GEHEIM };

test("Schalter: Code-Anmeldung nur mit Konto-Schicht, mehreren Fächern, Konto-Sitzung und Geheimnis; sonst ohne Formular, Verweis und Skript", () => {
  assert.equal(codeAnmeldungAn(AN, ["mathe", "physik"]), true);
  assert.equal(codeAnmeldungAn(AN, ["mathe"]), false);
  assert.equal(codeAnmeldungAn({}, ["mathe", "physik"]), false);
  assert.equal(codeAnmeldungAn({ KONTO_SCHICHT: "an", KONTO_CODE_GEHEIMNIS: GEHEIM }, ["mathe", "physik"]), false, "ohne Konto-Sitzung in keinem Fach");
  assert.equal(codeAnmeldungAn({ KONTO_SCHICHT: "an", KONTO_SITZUNG: "an" }, ["mathe", "physik"]), false, "ohne Geheimnis");
  assert.equal(codeAnmeldungAn({ ...AN, KONTO_CODE_GEHEIMNIS: "kurz" }, ["mathe", "physik"]), false, "zu kurzes Geheimnis");
  assert.equal(codeAnmeldungAn({ KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", SESSION_SECRET: "s" }, ["mathe", "physik"]), true, "aus dem gemeinsamen SESSION_SECRET");
  const html = fs.readFileSync(path.join(START, "index.html"), "utf8");
  assert.match(html, /<form id="code-anmeldung"/);
  const mit = startseiteCodeTeile(html, "physik");
  assert.match(mit, /<meta name="merici-code-fach" content="physik" \/>/);
  assert.match(mit, /<form id="code-anmeldung"/);
  const ohne = startseiteCodeTeile(html, null);
  assert.doesNotMatch(ohne, /code-anmeldung"|class="code-link"|src="code\.js"/);
  assert.match(ohne, /<\/html>/);
});

test("Texte der Code-Anmeldung ohne Gedankenstriche", () => {
  for (const datei of ["code.js", "index.html"]) assert.doesNotMatch(fs.readFileSync(path.join(START, datei), "utf8"), / \u2013 |\u2014/, datei);
});

test("Startseite, wenn das Standardfach keine Konto-Sitzung hat: der Code geht an ein Fach mit Konto-Sitzung, ohne eines gibt es kein /anmelden", () => {
  const env = { KONTO_SCHICHT: "an", KONTO_CODE_GEHEIMNIS: GEHEIM, PHYSIK__KONTO_SITZUNG: "an" };
  assert.equal(codeZielFach(env, ["mathe", "physik", "informatik"], "mathe"), "physik");
  assert.equal(codeZielFach({ ...AN, MATHE__KONTO_SITZUNG: "aus" }, ["mathe", "physik"], "mathe"), "physik", "Fach-Präfix vor dem gemeinsamen Wert");
  assert.equal(codeZielFach(AN, ["mathe", "physik"], "physik"), "physik", "zuerst das Standardfach");
  assert.equal(codeZielFach({ ...AN, KONTO_SITZUNG: "aus" }, ["mathe", "physik"], "mathe"), null);
});

test("Geheimnis beim Start: zu kurz bricht ab, fehlt es bei Konto-Schicht an, eine Warnung (auch nur mit Fach-Präfix-SESSION_SECRET)", () => {
  assert.match(kontoCodeGeheimnisLage({ KONTO_CODE_GEHEIMNIS: "zu-kurz" }).fehler ?? "", /kürzer als 32 Zeichen/);
  assert.deepEqual(kontoCodeGeheimnisLage({ KONTO_CODE_GEHEIMNIS: GEHEIM, KONTO_SCHICHT: "an" }), {});
  assert.deepEqual(kontoCodeGeheimnisLage({ SESSION_SECRET: "s", KONTO_SCHICHT: "an" }), {});
  assert.deepEqual(kontoCodeGeheimnisLage({}), {}, "ohne Konto-Schicht still");
  const w = kontoCodeGeheimnisLage({ KONTO_SCHICHT: "an", MATHE__SESSION_SECRET: "m" }).warnung ?? "";
  assert.match(w, /Keine Codes für alle Fächer/);
  assert.match(w, /MATHE__SESSION_SECRET gilt nur für das eine Fach/);
});
