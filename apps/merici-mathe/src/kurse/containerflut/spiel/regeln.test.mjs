// Regeln und Level der Containerflut: jedes Schiff ist schaffbar, ohne Rechnen und Planen aber selten.
// npx tsx --test src/kurse/containerflut/spiel/regeln.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import {
  anDenKai,
  ergebnis,
  falle,
  fehlerzug,
  folienGrund,
  formen,
  geladen,
  hoeheZu,
  inhalt,
  keinPlatz,
  leer,
  lege,
  loese,
  luecken,
  neuePartie,
  oberflaeche,
  plaetze,
  plan,
  quote,
  schaffbar,
  sicherLeer,
  vorgabe,
  zufallslage,
  zugebaut,
} from "./regeln.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  summe = (l) => l.reduce((a, b) => a + b, 0);
/** spielt die Züge des Lösers nach den Regeln */
function spiele(lage, zuege) {
  let p = neuePartie(lage);
  for (const z of zuege) {
    assert.equal(ergebnis(p), null);
    if (!z) p = anDenKai(p);
    else {
      const zug = lege(p, z, z.x, z.z);
      assert.equal(zug.wo, "bord");
      p = zug.partie;
    }
  }
  return p;
}

test("drei Kapitel, feste ids, das letzte Level ist Zufall", () => {
  assert.equal(KAPITEL.length, 3);
  assert.deepEqual(
    LEVEL.map((l) => l.id),
    [...Array.from({ length: 9 }, (_, i) => `flut-${i + 1}`), "flut-zufall"],
  );
  assert.ok(LEVEL.at(-1).zufall);
});
test("Texte sind kurz und schlicht", () => {
  for (const t of [...LEVEL.flatMap((l) => [l.name, l.text, l.tipp]), ...KAPITEL.flatMap((k) => [k.name, k.ziel])]) {
    assert.ok(t.length <= 112, `${t.length}: ${t}`);
    assert.doesNotMatch(t, /[*<>—–!]/, t);
  }
});
test("Pakete füllen den Laderaum genau, jedes passt in den leeren Raum", () => {
  for (const l of FEST) {
    assert.equal(summe(l.pakete), inhalt(l.raum), l.id);
    for (const v of l.pakete) assert.ok(formen(v, l.raum).length, `${l.id}: ${v}`);
  }
});
test("jedes feste Level ist schaffbar", () => {
  for (const l of FEST) {
    const p = spiele(l, loese(neuePartie(l)).zuege);
    assert.equal(ergebnis(p), "geschafft", l.id);
    assert.ok(leer(p) <= l.rest && (p.folieRest ?? 0) >= 0, l.id);
  }
});
test("ohne Planen gelingt es selten, mit Blick auf die nächsten Pakete meistens", () => {
  for (const l of FEST) {
    const q = Object.fromEntries(["zufall", "ungeformt", "einform", "ordentlich", "flach", "glatt"].map((a) => [a, quote(l, a, 300)])),
      s = `${l.id} ${JSON.stringify(q)}`;
    assert.ok(q.ungeformt < 0.05 && q.flach <= 0.35 && q.glatt < 0.6, s);
    if (l !== FEST[0]) assert.ok(q.zufall < 0.35 && q.einform < 0.4 && q.ordentlich < 0.4, s); // das erste Schiff darf leicht sein
    assert.ok(quote(l, "planer", 40) > 0.6, l.id);
  }
});
test("Kühlfracht: Die Folie zwingt zu mehr als nur randvoll", () => {
  for (const l of FEST.filter((x) => x.folie)) {
    const best = loese(neuePartie({ ...l, folie: undefined })).folie;
    assert.ok(l.folie >= best && l.folie <= best + 8, `${l.id}: ${best}`);
    assert.ok(quote(l, "ordentlich", 400) < quote({ ...l, folie: undefined }, "ordentlich", 400), l.id);
  }
});
test("kein Schiff wird mit lauter 1 m hohen Platten voll", () => {
  const platten = ({ hoehen, i, ...p }) =>
    i >= p.pakete.length ||
    plaetze(hoehen, p.raum, p.pakete[i], 0).some((f) => f.h === 1 && platten({ ...p, ...lege({ ...neuePartie(p), hoehen, i }, f, f.x, f.z).partie }));
  for (const l of FEST.filter((x) => !x.rest)) assert.ok(!platten(neuePartie({ ...l, folie: undefined })), l.id);
});
test("nach der Einführung geht das erste Schiff noch auf", () => {
  const p = lege(neuePartie(FEST[0]), { l: 3, b: 1, h: 2 }, 0, 1).partie;
  assert.equal(FEST[0].pakete[0], 6);
  assert.ok(schaffbar(p));
});
test("Zufallslagen sind schaffbar und nicht geschenkt", () => {
  let kuehl = 0;
  for (let s = 1; s <= 60; s++) {
    const l = zufallslage(s * 7919);
    assert.equal(summe(l.pakete), inhalt(l.raum));
    assert.equal(ergebnis(spiele(l, loese(neuePartie(l)).zuege)), "geschafft");
    assert.ok(quote(l, "ordentlich", 100, s) < 0.55 && quote(l, "flach", 100, s) < 0.5, `${s}`);
    if (l.folie) kuehl++;
  }
  assert.ok(kuehl > 10 && kuehl < 50);
  assert.deepEqual(zufallslage(5), zufallslage(5));
});

test("Höhe folgt nur, wenn sie eine ganze Zahl ist", () => {
  assert.equal(hoeheZu(24, 4, 3), 2);
  assert.equal(hoeheZu(16, 4, 3), null);
  assert.equal(hoeheZu(6, 4, 2), null);
  assert.equal(oberflaeche({ l: 4, b: 3, h: 2 }), 52);
  assert.deepEqual(vorgabe(6, { l: 4, b: 2, h: 2 }), { l: 3, b: 2, h: 1 });
});
const LAGE = { raum: { l: 4, b: 3, h: 3 }, pakete: [12, 6, 12, 6], rest: 0 };
test("Paket rutscht senkrecht bis zum höchsten Punkt darunter", () => {
  const p = lege(neuePartie(LAGE), { l: 3, b: 2, h: 2 }, 0, 0).partie;
  assert.deepEqual(falle(p.hoehen, p.raum, { l: 3, b: 2, h: 1 }, 1, 1), { y: 2, luecke: 8, ueber: 0 });
  assert.deepEqual(falle(p.hoehen, p.raum, { l: 1, b: 3, h: 2 }, 3, 0), { y: 0, luecke: 0, ueber: 0 });
  const q = lege(p, { l: 3, b: 2, h: 1 }, 1, 1);
  assert.equal(q.luecke, 8);
  assert.equal(zugebaut(q.partie), 8);
  assert.equal(sicherLeer(q.partie), 8);
  assert.equal(ergebnis(q.partie), "verloren");
  assert.equal(summe(luecken(q.partie, true).map((x) => x.v)), 8);
  assert.equal(summe(luecken(q.partie).map((x) => x.v)), leer(q.partie));
});
test("über der Bordwand geht das Paket an den Kai", () => {
  const p = lege(neuePartie({ ...LAGE, rest: 6 }), { l: 3, b: 2, h: 2 }, 0, 0).partie,
    q = lege(p, { l: 1, b: 2, h: 3 }, 0, 0);
  assert.equal(q.wo, "kai");
  assert.equal(q.ueber, 2);
  assert.equal(geladen(q.partie), 12);
  assert.equal(q.partie.i, 2);
  assert.equal(ergebnis(q.partie), null);
  assert.equal(ergebnis({ ...q.partie, rest: 5 }), "verloren");
});
test("zu wenig Folie: nichts passiert, kein Platz mehr wird erkannt", () => {
  const p = neuePartie({ ...LAGE, folie: 35 }),
    q = lege(p, { l: 4, b: 3, h: 1 }, 0, 0);
  assert.equal(q.wo, "folie");
  assert.equal(q.braucht, 38);
  assert.equal(q.partie, p);
  assert.equal(lege(p, { l: 3, b: 2, h: 2 }, 0, 0).partie.folieRest, 3);
  assert.equal(keinPlatz(p), null);
  assert.equal(keinPlatz({ ...p, folieRest: 10 }), "folie");
  assert.equal(keinPlatz({ ...p, hoehen: Array(12).fill(3) }), "platz");
});
test("Folie reicht nicht: Der Grund ist die Lücke, nicht das Volumen", () => {
  // Eisbergfahrt mit 240 m² Folie: 12 m³ gingen als 2 · 2 · 3 mit 32 m², in die Lücke passt aber nur 1 · 3 · 4 mit 38 m²
  let p = neuePartie({ raum: { l: 6, b: 4, h: 4 }, pakete: [20, 24, 24, 8, 12, 8], rest: 0, folie: 240 });
  for (const [l, b, h, x, z] of [
    [5, 1, 4, 1, 0],
    [6, 1, 4, 0, 3],
    [3, 2, 4, 1, 1],
    [2, 1, 4, 4, 2],
  ])
    p = lege(p, { l, b, h }, x, z).partie;
  assert.equal(p.folieRest, 34);
  assert.equal(keinPlatz(p), "folie");
  const g = folienGrund(p);
  assert.deepEqual([g.form.l, g.form.b, g.form.h, g.braucht, g.klein, g.einzige], [1, 3, 4, 38, true, true]);
  assert.equal(folienGrund({ ...p, folieRest: 20 }).klein, false);
});
test("Der entscheidende Fehler wird gefunden", () => {
  const L = { raum: { l: 4, b: 2, h: 2 }, pakete: [6, 8, 2], rest: 0 },
    a = neuePartie(L),
    flach = lege(a, { l: 3, b: 2, h: 1 }, 0, 0).partie,
    gut = lege(a, { l: 3, b: 1, h: 2 }, 0, 0).partie;
  assert.equal(fehlerzug([a, flach]), 1);
  assert.equal(fehlerzug([a, gut, lege(gut, { l: 4, b: 2, h: 1 }, 0, 0).partie]), 2);
  assert.equal(schaffbar({ ...a, folieRest: 20 }), false);
});
test("Plan von oben: eine Zahl je Fläche gleicher Höhe", () => {
  const p = lege(neuePartie(LAGE), { l: 2, b: 3, h: 2 }, 0, 0).partie;
  assert.deepEqual(plan(p), [
    [1, 1.5, 2],
    [3, 1.5, 0],
  ]);
});
