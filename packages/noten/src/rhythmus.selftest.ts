import assert from "node:assert/strict";
import {
  auftaktVersatz,
  balkenGruppen,
  dauer,
  dauerText,
  dreierBalken,
  einzeln,
  hatSynkope,
  hauptschlaege,
  inTakte,
  inTakteMitAuftakt,
  istZusammengesetzt,
  ohnePausenkette,
  pauseUeberSchlag,
  realistischerTakt,
  summeDauer,
  synkopenStellen,
  taktDauer,
  taktstriche,
  ueberspanntMitte,
  zaehleinheit,
  zaehlzeitDauern,
  zweierBalken,
  type RhythmusElement,
  type Taktart,
  type Wert,
} from "./rhythmus.ts";

const n = (wert: Wert, punkt = false): RhythmusElement => ({ wert, ...(punkt ? { punkt: true } : {}) });
const p = (wert: Wert, punkt = false): RhythmusElement => ({ wert, pause: true, ...(punkt ? { punkt: true } : {}) });
const T44: Taktart = { z: 4, n: 4 };
const T34: Taktart = { z: 3, n: 4 };
const T24: Taktart = { z: 2, n: 4 };
const T68: Taktart = { z: 6, n: 8 };

// 6/8
assert.ok(istZusammengesetzt(T68));
assert.ok(!istZusammengesetzt({ z: 3, n: 4 }));
assert.ok(!istZusammengesetzt({ z: 3, n: 8 }));
assert.equal(hauptschlaege(T68), 2);
assert.equal(hauptschlaege({ z: 9, n: 8 }), 3);
assert.equal(hauptschlaege(T34), 3);
assert.deepEqual(zaehlzeitDauern(T68), [6, 6]);
assert.deepEqual(zaehlzeitDauern(T34), [4, 4, 4]);

// Balkung wie bisher: reine Achtelgruppen
const acht = (k: number) => Array.from({ length: k }, () => n(8));
assert.deepEqual(balkenGruppen(acht(8), T44), [[0, 1], [2, 3], [4, 5], [6, 7]]);
assert.deepEqual(balkenGruppen([n(4), ...acht(2), n(4), n(4)], T44), [[1, 2]]);
assert.deepEqual(balkenGruppen(acht(6), T68), [[0, 1, 2], [3, 4, 5]]);
assert.deepEqual(balkenGruppen([...acht(2), n(4), n(4), n(4)], T44), [[0, 1]]);
assert.deepEqual(balkenGruppen([n(8), p(8), n(8), n(8), n(2)], T44), [[2, 3]]);
// gemischte Gruppen
assert.deepEqual(balkenGruppen([n(8), n(16), n(16), n(4), n(2)], T44), [[0, 1, 2]]);
assert.deepEqual(balkenGruppen([n(16), n(8), n(16), n(4), n(2)], T44), [[0, 1, 2]]);
assert.deepEqual(balkenGruppen([n(8, true), n(16), n(4), n(2)], T44), [[0, 1]]);
assert.deepEqual(balkenGruppen([n(16), n(16), n(16), n(16), n(4), n(2)], T44), [[0, 1, 2, 3]]);
assert.deepEqual(balkenGruppen([n(8, true), n(16), n(8, true), n(16), n(4)], T24), [[0, 1], [2, 3]]);
assert.deepEqual(balkenGruppen([n(4, true), n(8), n(4), n(4)], T44), [], "punktierte Viertel und Achtel liegen in verschiedenen Zählzeiten");
assert.deepEqual(balkenGruppen([n(4), n(8), n(8), n(8), n(8), n(8), n(8)], T44).length, 3);
// Achtel über eine Zählzeitgrenze (Synkope): ungebalkt
assert.deepEqual(balkenGruppen([n(8), n(4), n(8), n(2)], T44), []);
// 6/8 mit Sechzehnteln
assert.deepEqual(balkenGruppen([n(8), n(16), n(16), n(8), n(8), n(8), n(8)], T68), [[0, 1, 2, 3], [4, 5, 6]]);
// Auftakt verschiebt Taktstriche und Zählzeiten
{
  const f = [n(8), n(4), n(4), n(4), n(4), n(8)];
  assert.equal(auftaktVersatz(T44, 2), 14);
  assert.deepEqual(taktstriche(f, T44, 2), [2, 18]);
  assert.deepEqual(taktstriche(f, T44), []);
  const g = [n(8), n(8), n(8), n(4), n(4), n(4)];
  assert.deepEqual(balkenGruppen(g, T44, 2), [[1, 2]]);
  assert.deepEqual(balkenGruppen(g, T44), [[0, 1]]);
  const h = [n(8), n(8), n(8), n(8), n(4), n(4), n(4)];
  assert.deepEqual(balkenGruppen(h, T44, 4), [[0, 1], [2, 3]]);
}

// Dreier- und Zweierbalken
assert.ok(dreierBalken(acht(6), T68));
assert.ok(!dreierBalken([n(8), n(8), n(4), n(8), n(8), n(4)], T68));
assert.ok(dreierBalken([n(8), n(16), n(16), n(8), n(4, true)], T68));
assert.ok(!dreierBalken(acht(4), T44));
assert.ok(zweierBalken(acht(4), T24));
assert.ok(zweierBalken([n(8), n(16), n(16), n(4)], T24));
assert.ok(!zweierBalken([n(4), n(4)], T24));
assert.ok(!zweierBalken(acht(6), T68));

// Taktmitte im 6/8
assert.ok(ueberspanntMitte([n(8), n(8), n(4), n(4)], T68));
assert.ok(ueberspanntMitte([n(2), n(4)], T68));
assert.ok(!ueberspanntMitte([n(4, true), n(4, true)], T68));
assert.ok(!ueberspanntMitte([n(4), n(8), n(4), n(8)], T68));
assert.ok(!ueberspanntMitte([n(2), n(2)], T44));

// Synkope
assert.deepEqual(synkopenStellen([n(8), n(4), n(8), n(2)], T44), [2]);
assert.ok(hatSynkope([n(8), n(4, true), n(4), n(4)], T44), "Achtel punktierte Viertel");
assert.deepEqual(synkopenStellen([p(8), n(4), n(8), n(2)], T44), [2]);
assert.deepEqual(synkopenStellen([n(4), n(2), n(4)], T44), [4], "Viertel halbe Viertel");
assert.ok(hatSynkope([n(4, true), n(4, true), n(4)], T44));
assert.ok(!hatSynkope([n(4, true), n(8), n(4), n(4)], T44), "punktierte Viertel Achtel");
assert.ok(!hatSynkope(acht(8), T44));
assert.ok(!hatSynkope([n(4), n(2)], T34), "Viertel halbe im 3/4");
assert.ok(!hatSynkope([n(2), n(4)], T34));
assert.ok(!hatSynkope([n(4), n(4), n(4), n(4)], T44));
assert.ok(!hatSynkope([n(2, true), n(4)], T44));
assert.ok(hatSynkope([n(8), n(4), n(8)], T24));
assert.ok(!hatSynkope([n(4), n(4)], T24));
assert.ok(hatSynkope([n(8), n(4), n(4), n(8)], T34));
assert.deepEqual(synkopenStellen([n(2), n(2), n(8), n(4), n(8), n(2)], T44), [18]);
assert.deepEqual(synkopenStellen([p(4), n(8), n(8), n(2), p(2)], T44), []);
assert.throws(() => hatSynkope([n(4, true), n(4, true)], T68));
assert.throws(() => hatSynkope([n(4)], { z: 3, n: 8 }));

// Takte mit Auftakt
{
  const v = (k: number) => Array.from({ length: k }, () => n(4));
  assert.equal(inTakteMitAuftakt(v(7), T44, 4, false), null, "letzter Takt nicht voll");
  const g = inTakteMitAuftakt(v(8), T44, 4, true);
  assert.deepEqual(g?.map((x) => summeDauer(x)), [4, 16, 12]);
  assert.deepEqual(inTakteMitAuftakt(v(5), T44, 4)?.map((x) => summeDauer(x)), [4, 16]);
  assert.equal(inTakteMitAuftakt([n(2), ...v(4)], T44, 4), null, "Auftakt nicht genau");
  assert.equal(inTakteMitAuftakt([n(4), n(1)], T44, 4)?.length, 2);
  assert.deepEqual(inTakteMitAuftakt(v(4), T44, 0), inTakte(v(4), T44));
}

// einzeln, Einheit und Text
for (const d of [1, 2, 3, 4, 6, 8, 12, 16]) assert.ok(einzeln(d), String(d));
for (const d of [5, 7, 9, 10, 11, 13, 14, 15]) assert.ok(!einzeln(d), String(d));
assert.equal(zaehleinheit([4, 8, 12]), "viertel");
assert.equal(zaehleinheit([2, 4, 8]), "achtel");
assert.equal(zaehleinheit([3, 1, 4]), "sechzehntel");
assert.equal(zaehleinheit([6, 6], T68), "achtel");
assert.equal(zaehleinheit([12], T68), "achtel");
assert.equal(zaehleinheit([dauer(n(8, true)), 1]), "sechzehntel");
assert.equal(dauerText(12, "sechzehntel"), "12 Sechzehntel");
assert.equal(dauerText(12, "viertel"), "3 Viertel");
assert.equal(dauerText(6, "achtel"), "3 Achtel");
assert.throws(() => dauerText(6, "viertel"));
assert.throws(() => dauerText(3, "achtel"));
assert.equal(taktDauer(T34), 12);

// realistisch
assert.ok(realistischerTakt([n(4), n(4), p(4), n(4)]));
assert.ok(!realistischerTakt([n(4), p(4), p(4), n(4)]));
assert.ok(!realistischerTakt([n(1)]));
assert.ok(!realistischerTakt([p(2), n(2)]));


// Pausen über einen Schlag und Pausenketten
{
  const T68: Taktart = { z: 6, n: 8 };
  assert.equal(pauseUeberSchlag([n(8), n(8), n(8), p(4), n(4, true)], T44), true, "Viertelpause auf dem „und“");
  assert.equal(pauseUeberSchlag([n(4), p(4), n(2)], T44), false, "Viertelpause auf Zählzeit 2");
  assert.equal(pauseUeberSchlag([p(4), n(8)], T44, 2), true, "Viertelpause ab dem „und“ (Lücke)");
  assert.equal(pauseUeberSchlag([n(8), p(8), n(4)], T44), false, "Achtelpause darf zwischen den Zählzeiten stehen");
  assert.equal(pauseUeberSchlag([n(8), n(8), p(4), n(8)], T68), true, "6/8: Viertelpause über die Grenze der Hauptschläge");
  assert.equal(pauseUeberSchlag([n(8), n(8), n(8), p(4), n(8)], T68), false, "6/8: Viertelpause am Anfang des zweiten Hauptschlags");
  assert.equal(ohnePausenkette([n(4), p(8), p(8), n(4)]), false);
  assert.equal(ohnePausenkette([n(4), p(8), n(8), p(4)]), true);
}

console.log("rhythmus: alles richtig");
