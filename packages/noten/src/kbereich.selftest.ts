import assert from "node:assert/strict";
import { kBereich, kBereichAbwaerts, pruefeKBereich } from "./kbereich.ts";
import { istSchwarz } from "./tonhoehe.ts";

// Ränder sind immer weiße Tasten
for (let start = 48; start < 80; start++) {
  for (let versatz = 0; versatz <= 7; versatz++) {
    const b = kBereich(start, start + 5, 14, versatz);
    if (b) {
      assert.ok(!istSchwarz(b.von) && !istSchwarz(b.bis), `${start}/${versatz}`);
      assert.ok(b.von <= start - versatz && b.von > start - versatz - 2);
      assert.ok(b.bis <= start + 14 && b.bis >= start + 5);
    }
    const a = kBereichAbwaerts(start, versatz);
    assert.ok(!istSchwarz(a.von) && !istSchwarz(a.bis), `abwärts ${start}/${versatz}`);
    assert.ok(a.von <= start - versatz - 12 && a.bis >= start + 2);
  }
}
assert.deepEqual(kBereich(60, 67, 12, 0), { von: 60, bis: 72 });
assert.deepEqual(kBereich(60, 67, 11, 0), { von: 60, bis: 71 });
assert.deepEqual(kBereich(61, 66, 12, 1), { von: 60, bis: 72 });
assert.deepEqual(kBereich(62, 66, 12, 4), { von: 57, bis: 74 }, "Start auf weißer Taste abwärts");
assert.equal(kBereich(60, 73, 12, 0), null);
assert.deepEqual(kBereichAbwaerts(67, 0), { von: 55, bis: 69 });
// Proben
assert.deepEqual(pruefeKBereich({ von: 60, bis: 71 }, 67), []);
assert.deepEqual(pruefeKBereich({ von: 60, bis: 72 }, 67), []);
assert.deepEqual(pruefeKBereich({ von: 60, bis: 72 }, 60), ["zielklasse-nicht-einmal", "ziel-am-rand"]);
assert.deepEqual(pruefeKBereich({ von: 60, bis: 71 }, 60), ["ziel-am-rand"]);
assert.deepEqual(pruefeKBereich({ von: 60, bis: 71 }, 60, true), []);
assert.deepEqual(pruefeKBereich({ von: 61, bis: 71 }, 66), ["rand-schwarz"]);
assert.deepEqual(pruefeKBereich({ von: 60, bis: 71 }, 80), ["ziel-ausserhalb"]);

console.log("kbereich: alles richtig");
