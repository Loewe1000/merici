// Regeln und Level des Schleusenmeisters: jede Fahrt ist schaffbar, ohne Mittelwerte aber selten.
// npx tsx --test src/kurse/schleusenmeister/spiel/regeln.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import {
  abstand,
  ausgaenge,
  bestwert,
  bootshoehe,
  erfolg,
  erfuellt,
  glatt,
  gleich,
  laufe,
  laeufeBisSieg,
  levelfahrt,
  loese,
  naechste,
  neueFahrt,
  oeffne,
  verlauf,
  zufallsfahrt,
} from "./regeln.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  summe = (k, h) => h.reduce((s, x, i) => s + x * (k.breit?.[i] ?? 1), 0);

test("Zwei Becken stehen danach auf dem Mittelwert, breite zählen doppelt", () => {
  assert.deepEqual(oeffne({ h: [12, 4, 7] }, [12, 4, 7], 0), [8, 8, 7]);
  assert.deepEqual(oeffne({ h: [9, 3], breit: [2, 1] }, [9, 3], 0), [7, 7]);
  assert.deepEqual(oeffne({ h: [5, 5] }, [5, 5], 0), [5, 5]);
});
test("Beispiele aus dem Plan: 14, 12, 6, 2", () => {
  const k = { h: [14, 12, 6, 2], boot: 3, n: 3, ziel: { art: "min", h: 6 } };
  assert.equal(bootshoehe(k, [0, 1, 2]), 5.75);
  assert.equal(bootshoehe(k, [2, 1, 2]), 6);
  assert.equal(bestwert(k), 6);
});
test("Es geht nie Wasser verloren", () => {
  for (const l of FEST)
    for (const k of l.schleusen)
      for (const { folge } of ausgaenge(k)) for (const h of verlauf(k, folge)) assert.ok(Math.abs(summe(k, h) - summe(k, k.h)) < 1e-6);
});
test("Ziel: mindestens, höchstens, genau", () => {
  assert.ok(erfuellt({ art: "min", h: 8 }, 8) && erfuellt({ art: "min", h: 8 }, 8.5) && !erfuellt({ art: "min", h: 8 }, 7.75));
  assert.ok(erfuellt({ art: "max", h: 8 }, 7) && !erfuellt({ art: "max", h: 8 }, 8.25));
  assert.ok(erfuellt({ art: "genau", h: 6.5 }, 6.5) && !erfuellt({ art: "genau", h: 6.5 }, 6.75));
  assert.ok(erfuellt({ art: "genau", h: 7 }, (2 * 9 + 3) / 3));
  assert.equal(abstand({ art: "max", h: 5 }, 7), 2);
});
test("Läufe zählen, Sieg und Niederlage", () => {
  const l = FEST[0];
  let f = neueFahrt(l);
  const daneben = laufe(l, f, [0, 1]);
  assert.equal(daneben.passt, false);
  assert.equal(daneben.fahrt.laeufe, 3);
  assert.equal(daneben.aus, null);
  for (let i = 0; i < 4; i++) f = laufe(l, f, [0]).fahrt;
  assert.equal(f.laeufe, 0);
  assert.equal(laufe(l, { nr: 0, laeufe: 1, verbraucht: 3, hier: 3 }, [0]).aus, "verloren");
  assert.equal(laufe(l, { nr: 0, laeufe: 1, verbraucht: 3, hier: 3 }, [1, 0]).aus, "verloren"); // durch, aber kein Lauf für die nächste
  assert.equal(laufe(l, { nr: 2, laeufe: 1, verbraucht: 3, hier: 0 }, loese(l.schleusen[2])).aus, "geschafft");
});
test("Endlose Fahrt: erster Treffer ist frei, nach dem Ziel geht es weiter", () => {
  const l = zufallsfahrt(3, 5, 3);
  let f = neueFahrt(l);
  for (let i = 0; i < 8; i++) {
    if (f.nr >= l.schleusen.length) naechste(l);
    const e = laufe(l, f, loese(l.schleusen[f.nr]));
    assert.ok(e.passt && e.dazu);
    assert.equal(e.aus, i === 2 ? "geschafft" : null);
    f = e.fahrt;
  }
  assert.equal(f.laeufe, 5);
  naechste(l);
  assert.equal(laufe(l, { ...f, laeufe: 1 }, [0, 0]).aus, "leer");
});
/** So viele Öffnungen braucht jede Schleuse mindestens */
const LAENGE = {
  "schleuse-1": [2, 2, 2],
  "schleuse-2": [3, 3],
  "schleuse-3": [3, 3],
  "schleuse-4": [3, 3],
  "schleuse-5": [3, 4],
  "schleuse-6": [3, 3, 3],
  "schleuse-7": [2, 3],
  "schleuse-8": [3, 3],
  "schleuse-9": [3, 3, 4],
};
for (const l of FEST)
  test(`${l.name}: schaffbar, Höhen gehen im Kopf, ohne Rechnen selten`, () => {
    for (const k of l.schleusen) {
      const f = loese(k);
      assert.ok(f, "keine Lösung");
      assert.ok(f.length >= 2 && f.length <= k.n);
      assert.ok(!erfuellt(k.ziel, k.h[k.boot]), "schon am Anfang erfüllt");
      assert.ok(verlauf(k, f).flat().every(glatt), "krumme Höhe auf dem Lösungsweg");
      assert.ok(k.h.every((h) => h >= 1 && h <= 18));
    }
    assert.deepEqual(
      l.schleusen.map((k) => loese(k).length),
      LAENGE[l.id],
    );
    assert.equal(erfolg(l, "plant", 5), 1);
    assert.ok(l.laeufe > l.schleusen.length);
    const stufe = KAPITEL.findIndex((k) => k.level.includes(l));
    assert.ok(erfolg(l, "rechnet", 300) >= [0.65, 0.55, 0.5][stufe], "Rechnen ohne Plan reicht zu selten: " + erfolg(l, "rechnet", 300));
    if (l === FEST[0]) return; // zweimal nur zwei Reihenfolgen
    for (const kind of ["raet", "reihe", "muster", "groesstes", "mittelVonAllen"])
      assert.ok(erfolg(l, kind, 300) <= 0.4, kind + " " + erfolg(l, kind, 300));
  });
for (const l of FEST)
  test(`${l.name}: neue Höhen nach jedem Anlauf, gleich schwer, stures Probieren dauert lange`, () => {
    const fahrten = Array.from({ length: 13 }, (_, i) => levelfahrt(l, i));
    assert.equal(fahrten[0], l);
    assert.deepEqual(levelfahrt(l, 5), fahrten[5]);
    const lagen = new Set();
    for (const f of fahrten.slice(1))
      f.schleusen.forEach((k, i) => {
        const vorbild = l.schleusen[i],
          weg = loese(k);
        assert.deepEqual(
          [k.h.length, k.boot, k.n, k.ziel.art, k.breit],
          [vorbild.h.length, vorbild.boot, vorbild.n, vorbild.ziel.art, vorbild.breit],
        );
        assert.equal(weg.length, loese(vorbild).length);
        assert.ok(!erfuellt(k.ziel, k.h[k.boot]) && gleich(k.ziel.h * 2, Math.round(k.ziel.h * 2)));
        assert.ok(k.h.length > 4 || verlauf(k, weg).flat().every(glatt));
        lagen.add(i + ":" + k.h.join());
      });
    assert.ok(lagen.size > 9 * l.schleusen.length, "Höhen wiederholen sich zu oft");
    const stur = laeufeBisSieg(fahrten, "raet", 40),
      denkt = laeufeBisSieg(fahrten, "rechnet", 40);
    assert.ok(stur > 20 && stur > 5 * denkt, `stur ${stur}, rechnet ${denkt}`);
  });
/** Tipps gelten für jede kürzeste Lösung, von Hand gewählt oder nachgemacht */
test("Tipps führen nicht in die Irre", () => {
  const alle = (id) => {
    const l = FEST.find((x) => x.id === id);
    return Array.from({ length: 13 }, (_, i) => levelfahrt(l, i).schleusen).flat();
  };
  const loesungen = (k) => ausgaenge(k).filter((a) => a.folge.length === loese(k).length && erfuellt(k.ziel, a.hoehe));
  for (const id of ["schleuse-2", "schleuse-3", "schleuse-5"])
    for (const k of alle(id))
      for (const { folge } of loesungen(k)) {
        const v = k.ziel.art === "min" ? 1 : -1,
          hoehen = verlauf(k, folge),
          bereitet = (n, bis) => hoehen.slice(1, bis + 1).some((h, i) => v * (h[n] - hoehen[i][n]) > 0);
        assert.ok(
          folge.some((t, i) => (t === k.boot && bereitet(t + 1, i)) || (t === k.boot - 1 && bereitet(t, i))),
          "ein Nachbarbecken wird aufgefüllt oder abgesenkt, bevor es das Boot bewegt",
        );
      }
});
test("60 Zufallsfahrten: schaffbar, gemischte Lösungen, ohne Rechnen selten", () => {
  const folgen = {},
    quote = { raet: 0, muster: 0, rechnet: 0 };
  let n = 0;
  for (let saat = 1; saat <= 60; saat++) {
    const l = zufallsfahrt(saat * 37, 5, 3);
    if (saat <= 45) for (let i = 0; i < 4; i++) naechste(l); // auch breite und fünf Becken weiter hinten
    l.schleusen.forEach((k, i) => {
      const f = loese(k);
      assert.ok(
        f &&
          verlauf(k, f)
            .flat()
            .every((h) => k.h.length > 4 || glatt(h)),
      );
      assert.ok(!erfuellt(k.ziel, k.h[k.boot]));
      if (i) assert.notEqual(f.join(), loese(l.schleusen[i - 1]).join());
      folgen[f.join("")] = (folgen[f.join("")] ?? 0) + 1;
      n++;
    });
    for (const kind in quote) quote[kind] += erfolg(l, kind, 10, saat) / 60;
  }
  assert.ok(Math.max(...Object.values(folgen)) / n < 0.2, "eine Folge ist zu häufig");
  assert.ok(quote.raet < 0.15 && quote.muster < 0.25 && quote.rechnet > 0.5, JSON.stringify(quote));
  assert.deepEqual(zufallsfahrt(9, 5, 3).schleusen, zufallsfahrt(9, 5, 3).schleusen);
});
test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 112 && !/[–—*]/.test(t), `${t.length}: ${t}`);
  }
  assert.ok(gleich(0.1 + 0.2, 0.3));
});
