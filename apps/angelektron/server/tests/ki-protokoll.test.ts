// Tests: Ringpuffer des KI-Protokolls (server/ki/protokoll.ts) – npx tsx --test server/tests/ki-protokoll.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { KiProtokoll, PROTOKOLL_MAX, kuerze } from "../ki/protokoll.ts";
import type { KiEinordnung } from "../ki/anbieter.ts";

const ein = (i: number, extra: Partial<KiEinordnung> = {}): KiEinordnung => ({ status: "offen", sicher: false, modell: `m${i}`, ms: 5, grund: "antwort", diagnose: { ursache: `u${i}`, roh: "r".repeat(3000), httpStatus: 200 }, ...extra });

test("Ringpuffer hält die letzten 100, neueste zuerst; Rohantwort gekürzt; ein Log-Zeile ohne Rohtext und Namen", () => {
  const zeilen: string[] = [];
  const p = new KiProtokoll(() => 0, (z) => zeilen.push(z));
  for (let i = 1; i <= 130; i++) p.eintragen(ein(i), "openrouter", "Föhn", "freitext");
  const alle = p.alle();
  assert.equal(PROTOKOLL_MAX, 100);
  assert.equal(alle.length, 100);
  assert.equal(alle[0].modell, "m130");
  assert.equal(alle[99].modell, "m31");
  assert.ok(alle[0].roh!.length <= 2020 && alle[0].roh!.endsWith("(gekürzt)"));
  assert.equal(zeilen.length, 130);
  assert.match(zeilen[0], /^\[ki\] openrouter modell=m1 status=200 ergebnis=offen grund="u1" dauer=5ms/);
  assert.ok(!zeilen[0].includes("rrrr") && !zeilen[0].includes("Föhn"));
});

test("kuerze entfernt Schlüssel-Muster", () => {
  assert.equal(kuerze("Authorization: Bearer sk-or-v1-abcdef123456 fertig"), "Authorization: Bearer [Schlüssel] fertig");
  assert.equal(kuerze("key=geheim123456 ok", 2000, ["geheim123456"]), "key=[Schlüssel] ok");
});
