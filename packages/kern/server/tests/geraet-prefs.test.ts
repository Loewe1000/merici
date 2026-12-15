// Einstellungen auf dem Gerät mit Werten für alle Fächer (Paket 17.5, src/ui/geraetPrefs.ts): zwei Fächer (Präfixe „mm“ und „nutrotto“) auf einem Gerät.
// Geprüft: ohne Konto-Marke bleibt alles je Fach wie vorher; mit Marke liest ein Fach den Wert ohne Präfix zuerst; eine wartende Wahl aus dem einen Fach
// sieht das andere und sendet sie, aber nur für dieselbe Konto-Person (Kennung); eine Abweichung des Fachs (keine Marke) bleibt unberührt; Ton aus dem Konto.
// npx tsx --test packages/kern/server/tests/geraet-prefs.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GLOBAL_SCHLUESSEL, gesendet, globaleFelder, kontoTon, merkeGlobaleFelder, merkeKennung, merkeWert, startWert, wartenderWert, wartet, type FeldOrt, type Speicher,
} from "../../src/ui/geraetPrefs.ts";

function speicher(): Speicher & { daten: Map<string, string> } {
  const daten = new Map<string, string>();
  return { daten, getItem: (k) => daten.get(k) ?? null, setItem: (k, v) => { daten.set(k, v); }, removeItem: (k) => { daten.delete(k); } };
}
const gueltig = (v: unknown) => v === "block" || v === "layers" || v === "float";
const MATHE: FeldOrt = { dash: "mm", feld: "padLayout", key: "mm-pad-layout", dirty: "mm-pad-layout-dirty" };
const PHYSIK: FeldOrt = { dash: "nutrotto", feld: "padLayout", key: "nutrotto-pad-layout", dirty: "nutrotto-pad-layout-dirty" };

test("ohne Konto-Marke: je Fach wie vorher, kein Schlüssel ohne Präfix", () => {
  const sp = speicher();
  merkeWert(sp, MATHE, "layers", true);
  assert.equal(sp.getItem("mm-pad-layout"), "layers");
  assert.equal(sp.getItem("mm-pad-layout-dirty"), "1");
  assert.equal(sp.getItem(GLOBAL_SCHLUESSEL.padLayout), null);
  assert.equal(startWert(sp, PHYSIK, gueltig), null);
  assert.equal(wartet(sp, PHYSIK), false);
});

test("zwei Fach-Präfixe, ein Gerät: Wahl in Mathe gilt in Physik", () => {
  const sp = speicher();
  merkeGlobaleFelder(sp, "mm", ["padLayout", "textFont", "unbekannt"]);
  merkeGlobaleFelder(sp, "nutrotto", ["padLayout"]);
  merkeKennung(sp, "mm", "kennung-a");
  merkeKennung(sp, "nutrotto", "kennung-a");
  assert.deepEqual(globaleFelder(sp, "mm"), ["padLayout", "textFont"]);
  // Physik kannte bisher „block“
  merkeWert(sp, PHYSIK, "block");
  // in Mathe gewählt, noch nicht gesendet (offline)
  merkeWert(sp, MATHE, "float", true);
  assert.equal(sp.getItem(GLOBAL_SCHLUESSEL.padLayout), "float");
  // Physik startet mit dem Wert ohne Präfix und sieht die wartende Wahl
  assert.equal(startWert(sp, PHYSIK, gueltig), "float");
  assert.equal(wartet(sp, PHYSIK), true);
  assert.equal(wartenderWert(sp, PHYSIK, gueltig), "float");
  // gesendet (von Physik): beide Marken weg, Mathe wartet auch nicht mehr auf die gemeinsame
  gesendet(sp, PHYSIK);
  assert.equal(wartet(sp, PHYSIK), false);
  sp.removeItem("mm-pad-layout-dirty");
  assert.equal(wartet(sp, MATHE), false);
  // alte Schlüssel mit Präfix bleiben stehen
  assert.equal(sp.getItem("nutrotto-pad-layout"), "block");
});

test("Abweichung des Fachs: ohne Marke liest das Fach nur seinen eigenen Schlüssel", () => {
  const sp = speicher();
  merkeGlobaleFelder(sp, "mm", ["padLayout"]);
  merkeGlobaleFelder(sp, "nutrotto", []);
  merkeWert(sp, PHYSIK, "layers");
  merkeWert(sp, MATHE, "float", true);
  assert.equal(startWert(sp, PHYSIK, gueltig), "layers");
  assert.equal(wartet(sp, PHYSIK), false);
  // Ungültiges ohne Präfix fällt auf den Fach-Wert zurück
  merkeGlobaleFelder(sp, "nutrotto", ["padLayout"]);
  sp.setItem(GLOBAL_SCHLUESSEL.padLayout, "riesig");
  assert.equal(startWert(sp, PHYSIK, gueltig), "layers");
});

test("Ton aus dem Konto und Speicher ohne Zugriff", () => {
  const sp = speicher();
  assert.equal(kontoTon(sp), null);
  sp.setItem(GLOBAL_SCHLUESSEL.ton, "aus");
  assert.equal(kontoTon(sp), false);
  sp.setItem(GLOBAL_SCHLUESSEL.ton, "an");
  assert.equal(kontoTon(sp), true);
  const kaputt: Speicher = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("voll"); }, removeItem: () => { throw new Error("-"); } };
  assert.equal(startWert(kaputt, MATHE, gueltig), null);
  assert.doesNotThrow(() => merkeWert(kaputt, MATHE, "float", true));
  assert.equal(kontoTon(kaputt), null);
  assert.equal(kontoTon(null), null);
});

test("geteiltes Gerät: andere Person oder Abmelden löscht Werte und Marken ohne Präfix, die Marke des Fachs bleibt", async () => {
  const { nutzerWechsel, beiKontoTon, merkeKontoTon } = await import("../../src/ui/geraetPrefs.ts");
  const sp = speicher();
  merkeGlobaleFelder(sp, "mm", ["padLayout"]);
  merkeGlobaleFelder(sp, "nutrotto", ["padLayout"]);
  merkeKennung(sp, "mm", "kennung-a");
  merkeKennung(sp, "nutrotto", "kennung-a");
  assert.equal(nutzerWechsel(sp, "mm", "a-mathe"), false);
  assert.equal(nutzerWechsel(sp, "nutrotto", "a-physik"), false);
  // Person A wählt in Mathe offline
  merkeWert(sp, MATHE, "float", true);
  merkeKontoTon(sp, "aus");
  assert.equal(wartet(sp, PHYSIK), true);
  // Person B meldet sich in Physik an: die Wahl von A geht dort nicht an den Server
  let gemeldet = 0;
  const weg = beiKontoTon(() => { gemeldet++; });
  assert.equal(nutzerWechsel(sp, "nutrotto", "b-physik"), true);
  weg();
  assert.equal(wartet(sp, PHYSIK), false);
  assert.equal(sp.getItem(GLOBAL_SCHLUESSEL.padLayout), null);
  assert.equal(kontoTon(sp), null);
  assert.equal(gemeldet, 1);
  // in Mathe wartet die Wahl weiter (nur für dieselbe Fach-Person wie vorher)
  assert.equal(wartet(sp, MATHE), true);
  // dieselbe Person erneut: nichts geschieht; Abmelden löscht wieder
  assert.equal(nutzerWechsel(sp, "nutrotto", "b-physik"), false);
  merkeWert(sp, PHYSIK, "layers", true);
  assert.equal(nutzerWechsel(sp, "nutrotto", null), true);
  assert.equal(sp.getItem(GLOBAL_SCHLUESSEL.padLayout), null);
  assert.equal(nutzerWechsel(sp, "nutrotto", null), false);
});

test("geteiltes Gerät: B war in Physik schon zuletzt angemeldet, die wartende Wahl von A geht dort nicht an B", () => {
  const sp = speicher();
  merkeGlobaleFelder(sp, "mm", ["padLayout"]);
  merkeGlobaleFelder(sp, "nutrotto", ["padLayout"]);
  // A in Mathe, B zuletzt in Physik (kein Wechsel in Physik, wenn B Physik öffnet)
  merkeKennung(sp, "mm", "kennung-a");
  merkeKennung(sp, "nutrotto", "kennung-b");
  // A wählt in Mathe offline und meldet sich nicht ab
  merkeWert(sp, MATHE, "float", true);
  assert.equal(sp.getItem(GLOBAL_SCHLUESSEL.padLayout), "float");
  // B öffnet Physik: die Marke ohne Präfix gehört A, Physik sendet nichts
  assert.equal(wartet(sp, PHYSIK), false);
  assert.equal(wartenderWert(sp, PHYSIK, gueltig), null);
  // Physik übernimmt den Stand des Servers für B; die Marke von A bleibt
  merkeWert(sp, PHYSIK, "block");
  gesendet(sp, PHYSIK);
  assert.notEqual(sp.getItem(`${GLOBAL_SCHLUESSEL.padLayout}-dirty`), null);
  // A öffnet später Physik: dort wartet A's Wahl mit genau dem gewählten Wert (nicht B's Wert ohne Präfix)
  merkeKennung(sp, "nutrotto", "kennung-a");
  assert.equal(wartet(sp, PHYSIK), true);
  assert.equal(wartenderWert(sp, PHYSIK, gueltig), "float");
  // in Mathe sendet die Marke des Fachs ihren eigenen Wert
  sp.setItem(GLOBAL_SCHLUESSEL.padLayout, "block");
  assert.equal(wartenderWert(sp, MATHE, gueltig), "float");
  // ohne Kennung (offline, ohne Konto) entsteht keine Marke ohne Präfix
  const sp2 = speicher();
  merkeGlobaleFelder(sp2, "mm", ["padLayout"]);
  merkeWert(sp2, MATHE, "layers", true);
  assert.equal(sp2.getItem(`${GLOBAL_SCHLUESSEL.padLayout}-dirty`), null);
  assert.equal(sp2.getItem("mm-pad-layout-dirty"), "1");
});
