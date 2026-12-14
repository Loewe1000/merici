// Hinweis nach einem Anmeldefehler (src/ui/loginNotice.ts): ?anmeldung=<code> wird in Text übersetzt und aus der Adresse entfernt.
// window wird gestubbt (der Test läuft in Node ohne Browser).
// npx tsx --test packages/kern/server/tests/login-notice.test.ts

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { LOGIN_MESSAGES, takeLoginNotice } from "../../src/ui/loginNotice.ts";

interface Stub {
  location: { search: string; pathname: string; hash: string };
  history: { state: unknown; replaceState: (state: unknown, titel: string, url: string) => void };
}
const g = globalThis as unknown as { window?: Stub };
let ersetzt: string[] = [];

/** setzt die Adresse (Pfad, Query, Hash) und merkt sich, was replaceState bekommt */
function adresse(pfad: string, query: string, hash = "") {
  ersetzt = [];
  g.window = {
    location: { pathname: pfad, search: query, hash },
    history: { state: { x: 1 }, replaceState: (_s, _t, url) => ersetzt.push(url) },
  };
}

let vorher: Stub | undefined;
beforeEach(() => {
  vorher = g.window;
});
afterEach(() => {
  if (vorher === undefined) delete g.window;
  else g.window = vorher;
});

test("bekannter Code: Text des Codes, Parameter fällt aus der Adresse", () => {
  for (const code of Object.keys(LOGIN_MESSAGES)) {
    adresse("/", `?anmeldung=${code}`);
    assert.equal(takeLoginNotice(), LOGIN_MESSAGES[code]);
    assert.deepEqual(ersetzt, ["/"]);
  }
});

test("unbekannter Code fällt auf den allgemeinen Fehlertext zurück", () => {
  adresse("/", "?anmeldung=gibt-es-nicht");
  assert.equal(takeLoginNotice(), LOGIN_MESSAGES.fehler);
  assert.deepEqual(ersetzt, ["/"]);
});

test("ohne Parameter: null, die Adresse bleibt unberührt", () => {
  adresse("/", "");
  assert.equal(takeLoginNotice(), null);
  assert.deepEqual(ersetzt, []);
  adresse("/", "?foo=1");
  assert.equal(takeLoginNotice(), null);
  assert.deepEqual(ersetzt, []);
});

test("andere Parameter, Pfad und Hash bleiben nach replaceState erhalten", () => {
  adresse("/mathe/", "?a=1&anmeldung=abgelaufen&b=2", "#/klassen");
  assert.equal(takeLoginNotice(), LOGIN_MESSAGES.abgelaufen);
  assert.deepEqual(ersetzt, ["/mathe/?a=1&b=2#/klassen"]);
});

test("alle Texte sind ohne Gedankenstriche", () => {
  for (const text of Object.values(LOGIN_MESSAGES)) {
    assert.ok(!/\u2014| \u2013 /.test(text), text);
  }
});
