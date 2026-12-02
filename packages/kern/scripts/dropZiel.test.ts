import assert from "node:assert/strict";
import { test } from "node:test";
import { chipBox, dropZiel, zielMitKaertchen, type Box, type DropZone } from "../src/shared/dropZiel";

const box = (left: number, top: number, w: number, h: number): Box => ({ left, top, right: left + w, bottom: top + h });
const zone = <K,>(key: K, b: Box, hit?: Box): DropZone<K> => ({ key, box: b, ...(hit ? { hit } : {}) });

test("Finger auf der Ablage genügt, auch ohne Kärtchen", () => {
  assert.equal(dropZiel([zone("a", box(0, 0, 100, 50))], 10, 10, null), "a");
});
test("Kärtchen auf der Ablage, Finger daneben: die Ablage reagiert", () => {
  const zones = [zone("a", box(100, 0, 100, 50))];
  assert.equal(dropZiel(zones, 90, 25, box(90, 5, 100, 40)), "a");
});
test("Kärtchen und Finger im Leeren: kein Ziel", () => {
  assert.equal(dropZiel([zone("a", box(500, 500, 50, 50))], 10, 10, box(0, 0, 40, 40)), null);
});
test("nur gestreift (unter 30 %): kein Ziel", () => {
  assert.equal(dropZiel([zone("a", box(95, 0, 100, 50))], 50, 25, box(0, 0, 100, 50)), null);
});
test("kleines Kästchen unter breitem Kärtchen zählt (Anteil an der kleineren Fläche)", () => {
  assert.equal(dropZiel([zone("gap", box(60, 10, 30, 20))], 5, 20, box(0, 0, 200, 40)), "gap");
});
test("von zwei Ablagen gewinnt die unter der Kärtchenmitte", () => {
  const zones = [zone("a", box(0, 0, 100, 50)), zone("b", box(0, 60, 100, 50))];
  assert.equal(dropZiel(zones, 200, 70, box(0, 45, 100, 40)), "b");
});
test("Finger am Rand auf A, Kärtchen überwiegend auf B: es gilt, was man sieht", () => {
  const zones = [zone("a", box(0, 0, 100, 100)), zone("b", box(110, 0, 100, 100))];
  assert.equal(dropZiel(zones, 90, 50, box(85, 30, 120, 40)), "b");
});
test("Finger auf A, Kärtchen nur knapp auf B: der Finger entscheidet", () => {
  const zones = [zone("a", box(0, 0, 100, 100)), zone("b", box(110, 0, 100, 100))];
  assert.equal(dropZiel(zones, 90, 50, box(50, 30, 100, 40)), "a");
});
test("ineinanderliegende Bereiche: Kärtchen außen, Finger im inneren Bereich bleibt innen", () => {
  const zones = [zone("aussen", box(0, 0, 300, 300)), zone("innen", box(100, 100, 100, 100))];
  assert.equal(dropZiel(zones, 120, 120, box(10, 90, 120, 40)), "innen");
});
test("ineinanderliegende Bereiche: Kärtchenmitte im inneren Bereich, Finger außen", () => {
  const zones = [zone("aussen", box(0, 0, 300, 300)), zone("innen", box(100, 100, 100, 100))];
  assert.equal(dropZiel(zones, 60, 150, box(55, 130, 120, 40)), "innen");
});
test("Spielraum gilt nur für den Finger", () => {
  const b = box(100, 0, 50, 50);
  const zones = [zone("a", b, box(90, -5, 70, 60))];
  assert.equal(dropZiel(zones, 92, 25, null), "a");
  assert.equal(dropZiel(zones, 92, 25, box(60, 200, 30, 30)), "a");
});
test("echte Fläche schlägt den Spielraum der Nachbarfläche", () => {
  const korb = box(0, 0, 600, 300), vorrat = box(0, 304, 600, 100);
  const zones = [zone("korb", korb), zone("vorrat", vorrat, box(-8, 296, 616, 116))];
  assert.equal(dropZiel(zones, 300, 298, null), "korb");
  assert.equal(dropZiel(zones, 300, 302, null), "vorrat");
});
test("Fläche ohne Größe (ausgeblendet) trifft nie", () => {
  assert.equal(dropZiel([zone("weg", box(0, 0, 0, 0), box(-14, -14, 28, 28))], 5, 5, null), null);
});
test("strengere Schwelle: die Hälfte muss darauf liegen", () => {
  const zones = [zone("muell", box(0, 0, 100, 100))];
  assert.equal(dropZiel(zones, 300, 50, box(60, 30, 100, 40), 0.5), null);
  assert.equal(dropZiel(zones, 300, 50, box(40, 30, 100, 40), 0.5), "muell");
});
test("Finger-Treffer von außen (elementsFromPoint): unbekannte Fläche bleibt nutzbar", () => {
  assert.equal(zielMitKaertchen("x", [], box(0, 0, 10, 10)), "x");
  assert.equal(zielMitKaertchen(null, [], null), null);
});
test("chipBox aus Griffpunkt und Größe", () => {
  assert.deepEqual(chipBox(100, 50, { ox: 10, oy: 5, w: 80, h: 30 }), { left: 90, top: 45, right: 170, bottom: 75 });
});
