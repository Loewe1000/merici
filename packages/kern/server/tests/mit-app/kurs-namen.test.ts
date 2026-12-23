// Tests: ein Kursnamen-Schema für alle Fächer (shared/kurs-namen.ts): ea12ma1, ga13ph2, ea12if1, EP-xx
import { test } from "node:test";
import assert from "node:assert/strict";
import { kursName, parseGrade, parseLevel } from "../../../src/shared/kurs-namen.ts";
import { profil } from "../../../src/shared/profil.ts";

test("Kursnamen: Beispiele der Schule für alle drei Fächer", () => {
  assert.equal(kursName("eA", 12, 1, "ma"), "ea12ma1");
  assert.equal(kursName("gA", 13, 2, "ph"), "ga13ph2");
  assert.equal(kursName("eA", 12, 1, "if"), "ea12if1");
  assert.equal(kursName(null, 11, 1, "ma"), "EP-ma1");
  assert.equal(kursName("gA", 11, 2, "if"), "EP-if2");
});

test("Kursnamen: Jahrgang und Niveau werden unabhängig vom Fachkürzel erkannt (Rundreise)", () => {
  for (const fach of ["ma", "ph", "if"]) {
    for (const [niveau, jahr] of [["eA", 12], ["gA", 12], ["eA", 13], ["gA", 13]] as const) {
      const name = kursName(niveau, jahr, 2, fach);
      assert.equal(parseGrade(name, null), jahr, name);
      assert.equal(parseLevel(name), niveau, name);
    }
    const ep = kursName(null, 11, 1, fach);
    assert.equal(parseGrade(ep, null), 11, ep);
    assert.equal(parseLevel(ep), null, ep);
  }
});

test("Kursnamen: Fachkürzel kommt aus dem Profil der App", () => {
  assert.match(profil.kursCode, /^(ma|ph|if|mu|de|en|fr|sn|la)$/);
  assert.equal(kursName("eA", 12, 1), `ea12${profil.kursCode}1`);
});

test("Kursnamen: Klassen und fremde Gruppen sind keine Kurse mit Niveau", () => {
  assert.equal(parseLevel("Klasse 12b"), null);
  assert.equal(parseLevel("Klasse 5a"), null);
  assert.equal(parseLevel("Physik 12 LK"), "eA");
  assert.equal(parseGrade("Klasse 5a", null), 5);
});
