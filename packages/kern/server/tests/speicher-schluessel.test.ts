// Übernahme früherer Speicherschlüssel im Browser (kern/src/ui/speicherSchluessel.ts).
// npx tsx --test packages/kern/server/tests/speicher-schluessel.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { uebernehmeAlteSpeicherSchluessel } from "../../src/ui/speicherSchluessel.ts";

class Speicher implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
  alle() { return Object.fromEntries([...this.m].sort()); }
}
const INFORMATIK = { dot: "nutrotto", dash: "nu", legacyDash: "mm" };

test("allein auf der Adresse: „mm-“/„mm.“ werden zu „nu-“/„nu.“, die alten Schlüssel verschwinden", () => {
  const s = new Speicher();
  s.setItem("mm-editor-u1-plan-x", "{entwurf}");
  s.setItem("mm.nutrotto", "aus");
  s.setItem("mm-folders-collapsed", "[1]");
  s.setItem("nu-folders-collapsed", "[2]");   // schon neu vorhanden: gewinnt
  s.setItem("mmx", "fremd"); s.setItem("nutrotto.pendingResults.u1", "[]");
  uebernehmeAlteSpeicherSchluessel(INFORMATIK, s, "");
  assert.deepEqual(s.alle(), {
    "mmx": "fremd", "nu-editor-u1-plan-x": "{entwurf}", "nu-folders-collapsed": "[2]", "nu.nutrotto": "aus", "nutrotto.pendingResults.u1": "[]",
  });
  // zweiter Start: nichts mehr zu tun, ein beim Abmelden gelöschter Entwurf kommt nicht zurück
  s.removeItem("nu-editor-u1-plan-x");
  uebernehmeAlteSpeicherSchluessel(INFORMATIK, s, "");
  assert.equal(s.getItem("nu-editor-u1-plan-x"), null);
});

test("unter einem Basispfad (gemeinsamer Container): „mm“ gehört Mathe und bleibt unberührt", () => {
  const s = new Speicher();
  s.setItem("mm-editor-u7-serie-y", "{mathe}");
  s.setItem("mm.nutrotto", "an");
  uebernehmeAlteSpeicherSchluessel(INFORMATIK, s, "/informatik");
  assert.deepEqual(s.alle(), { "mm-editor-u7-serie-y": "{mathe}", "mm.nutrotto": "an" });
});

test("legacyDot wie bisher, auch unter einem Basispfad; ohne legacy nichts", () => {
  const s = new Speicher();
  s.setItem("mathemarks.pendingResults.u1", "[1]");
  s.setItem("mm-pad-layout", "x");
  uebernehmeAlteSpeicherSchluessel({ dot: "mericimathe", dash: "mm", legacyDot: "mathemarks" }, s, "/mathe");
  assert.deepEqual(s.alle(), { "mericimathe.pendingResults.u1": "[1]", "mm-pad-layout": "x" });
  uebernehmeAlteSpeicherSchluessel({ dot: "angelektron", dash: "ae" }, s, "");
  assert.deepEqual(s.alle(), { "mericimathe.pendingResults.u1": "[1]", "mm-pad-layout": "x" });
});

test("gesperrter Speicher: kein Fehler", () => {
  const kaputt = { get length(): number { throw new Error("SecurityError"); } } as unknown as Storage;
  assert.doesNotThrow(() => uebernehmeAlteSpeicherSchluessel(INFORMATIK, kaputt, ""));
});
