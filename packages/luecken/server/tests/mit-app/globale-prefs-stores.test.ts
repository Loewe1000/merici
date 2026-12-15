// Stores der Einstellungen mit Werten für alle Fächer (Paket 17.5) samt syncGlobalePrefs: padPrefs (luecken) und textFontPrefs (kern) auf einem
// Gerät, auf dem ein anderes Fach schon Werte ohne Fach-Präfix hinterlassen hat. Geprüft: Startwert ohne Präfix bei globaler Einstellung; eine
// wartende Wahl derselben Konto-Person (Kennung) geht an den Server und die Marke fällt danach weg; die einer anderen Person nicht; ohne Konto
// (keine prefsGlobal) bleibt alles je Fach wie vorher.
//   cd apps/merici-mathe && npx tsx --test ../../packages/luecken/server/tests/mit-app/globale-prefs-stores.test.ts   (Mathe und Physik)

import { test } from "node:test";
import assert from "node:assert/strict";
import { profil } from "@schule/kern/src/shared/profil";
import type { User } from "@app/src/shared/api-types";

const daten = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => daten.get(k) ?? null,
  setItem: (k: string, v: string) => { daten.set(k, v); },
  removeItem: (k: string) => { daten.delete(k); },
};
const gesendet: unknown[] = [];
globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  gesendet.push(body);
  return new Response(JSON.stringify({ padLayout: body?.padLayout ?? "block", mathFont: "fira", textFont: body?.textFont ?? "standard", formulaNotation: "typst" }), { status: 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;

const dash = profil.storage.dash;
const nutzer = (id: string, extra: Partial<User> = {}) => ({ id, name: "Kind", role: "student", classIds: [], grades: [], tour: null, ...extra }) as unknown as User;
const warte = () => new Promise((r) => setTimeout(r, 10));

// so hat ein anderes Fach (Präfix „anderes“) das Gerät hinterlassen: Wahl von Person K offline, für alle Fächer
daten.set("merici-pad-layout", "float");
daten.set("merici-pad-layout-dirty", JSON.stringify({ k: "kennung-k", v: "float" }));
daten.set("merici-text-font", "dyslexic");
daten.set("merici-text-font-dirty", JSON.stringify({ k: "kennung-k", v: "dyslexic" }));
// dieses Fach kannte die beiden Einstellungen schon als „für alle Fächer“
daten.set(`${dash}-prefs-global`, JSON.stringify(["padLayout", "textFont"]));

const pad = await import("../../../src/ui/padPrefs.ts");
const schrift = await import("@schule/kern/src/ui/textFontPrefs.ts");

test("Startwert ohne Präfix, wartende Wahl derselben Konto-Person geht an den Server", async () => {
  assert.equal(pad.getPadLayout(), "float");
  const k = nutzer("u-k", { padLayout: "block", textFont: "standard", prefsGlobal: ["padLayout", "textFont"], prefsKennung: "kennung-k" });
  pad.syncPadLayoutFromUser(k);
  schrift.syncTextFontFromUser(k);
  await warte();
  assert.deepEqual(gesendet, [{ padLayout: "float" }, { textFont: "dyslexic" }]);
  assert.equal(pad.getPadLayout(), "float");
  assert.equal(daten.get("merici-pad-layout-dirty"), undefined);
  assert.equal(daten.get("merici-text-font-dirty"), undefined);
  assert.equal(daten.get(`${dash}-prefs-kennung`), "kennung-k");
});

test("Marke einer anderen Konto-Person: nichts gesendet, Stand des Servers gilt", async () => {
  gesendet.length = 0;
  daten.set("merici-pad-layout", "layers");
  daten.set("merici-pad-layout-dirty", JSON.stringify({ k: "kennung-a", v: "layers" }));
  pad.syncPadLayoutFromUser(nutzer("u-k", { padLayout: "block", prefsGlobal: ["padLayout"], prefsKennung: "kennung-k" }));
  await warte();
  assert.deepEqual(gesendet, []);
  assert.equal(pad.getPadLayout(), "block");
  // die Marke von A bleibt für A stehen
  assert.equal(JSON.parse(daten.get("merici-pad-layout-dirty")!).k, "kennung-a");
});

test("eigene Wahl: mit Kennung Marke ohne Präfix samt Wert, ohne Konto nur die Marke des Fachs", async () => {
  gesendet.length = 0;
  globalThis.fetch = (async () => { throw new TypeError("offline"); }) as typeof fetch;
  pad.setPadLayout("layers");
  await warte();
  assert.deepEqual(JSON.parse(daten.get("merici-pad-layout-dirty")!), { k: "kennung-k", v: "layers" });
  assert.equal(daten.get(`${dash}-pad-layout-dirty`), "1");
  // dieselbe Person ohne Konto-Ebene (Schalter aus): keine globale Einstellung mehr, nur je Fach
  daten.delete("merici-pad-layout-dirty");
  pad.syncPadLayoutFromUser(nutzer("u-k", { padLayout: "block" }));
  pad.setPadLayout("float");
  await warte();
  assert.equal(daten.get("merici-pad-layout-dirty"), undefined);
  assert.equal(daten.get(`${dash}-prefs-global`), undefined);
  assert.equal(daten.get(`${dash}-pad-layout`), "float");
});
