import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { RUNDEN, anBord, erzeugeFracht, fahrtPunkte, wenigsteFahrten, gewicht, leer, loesungen, stellen, tafel, urteil, vergleich } from "./frachthafen";
import { zufall } from "./zufall";

test("Frachthafen: jede Ladung ist lösbar und nicht durch einen einzigen Zug", () => {
  for (const stufe of [1, 2, 3] as GegnerStufe[]) for (let seed = 1; seed <= 200; seed++) {
    const rnd = zufall(seed);
    for (let runde = 0; runde < RUNDEN[stufe]; runde++) {
      const f = erzeugeFracht(rnd, stufe, runde);
      assert.equal(vergleich(f, f.loesung), 0, `Stufe ${stufe} Seed ${seed} Runde ${runde}`);
      assert.ok(f.loesung.dazu.every((i) => i >= 0));
      assert.equal(new Set(f.kai).size, f.kai.length, "Container am Kai sind verschieden");
      assert.ok(f.kai.every((x) => x > 0 && Number.isInteger(x)));
      if (stufe === 1) assert.ok(f.kai.every((x) => stellen(x) <= 1));
      if (stufe === 2) assert.ok(f.kai.every((x) => stellen(x) <= 2) && f.links.reduce((a, b) => a + b, 0) === f.ziel);
      const alle = loesungen(f);
      if (f.art === "umladen") assert.ok(alle.every((l) => l.ab.length > 0 && l.dazu.length > 0));
      else assert.ok(alle.every((l) => l.dazu.length >= 2));
    }
  }
});

test("Frachthafen: Wiegen und Stellenwerttafel", () => {
  const f = { art: "laden" as const, links: [], bord: [], kai: [3400, 1250, 900], ziel: 4650, loesung: { ab: [], dazu: [0, 1] } };
  assert.equal(gewicht(f, f.loesung), 4650);
  assert.deepEqual(anBord(f, leer()), []);
  assert.match(urteil(f, { ab: [], dazu: [0] }), /Zu leicht/);
  assert.match(urteil(f, { ab: [], dazu: [0, 1, 2] }), /Zu schwer/);
  const t = tafel([3400, 1250], 4650);
  assert.deepEqual(t, { zeilen: [{ text: "3,4", nullen: "0" }, { text: "1,25", nullen: "" }], summe: "4,65", ziel: "4,65" });
  for (const x of [urteil(f, f.loesung), urteil(f, leer())]) assert.ok(!/—| – /.test(x));
});

test("Frachthafen: der Sturmfrachter braucht mehr Kranfahrten als das Küstenboot", () => {
  for (const stufe of [1, 2, 3] as GegnerStufe[]) for (let seed = 1; seed <= 100; seed++) {
    const rnd = zufall(seed);
    for (let runde = 0; runde < RUNDEN[stufe]; runde++) {
      const klein = erzeugeFracht(rnd, stufe, runde, false), gross = erzeugeFracht(rnd, stufe, runde, true);
      assert.equal(vergleich(klein, klein.loesung), 0);
      assert.equal(vergleich(gross, gross.loesung), 0);
      if (stufe < 3) assert.ok(wenigsteFahrten(gross) >= 3 && wenigsteFahrten(klein) === 2, `Stufe ${stufe} Seed ${seed} Runde ${runde}`);
      else assert.ok(gross.loesung.dazu.length === 2 && klein.loesung.dazu.length === 1);
    }
  }
  assert.deepEqual([fahrtPunkte(false, true, true), fahrtPunkte(true, true, false), fahrtPunkte(true, false, false)], [200, 250, 100]);
});
