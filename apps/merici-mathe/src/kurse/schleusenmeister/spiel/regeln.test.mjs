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
import { tipp, verloren } from "./tipps.js";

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
test("Tipps in Stufen: Wer Stufe 3 folgt, kann gewinnen, und mindestens zwei Wege bleiben offen", () => {
  const fahrten = [...FEST.flatMap((l) => Array.from({ length: 13 }, (_, i) => levelfahrt(l, i)))],
    gesehen = new Set();
  for (let i = 1; i <= 40; i++) {
    const z = zufallsfahrt(i * 41, 5, 3);
    for (let j = 0; j < 4; j++) naechste(z);
    fahrten.push(z);
  }
  for (const lage of fahrten)
    lage.schleusen.forEach((k, nr) => {
      const f = { ...neueFahrt(lage), nr, laeufe: 9 },
        weg = loese(k),
        [zwei, drei] = [tipp(lage, f, 2), tipp(lage, f, 3)],
        nochmal = tipp(lage, f, 3, [weg]); // als wäre ein Lauf mit dem richtigen Rahmen gescheitert
      for (const t of [zwei, drei, nochmal, tipp(lage, f, 2, [[1, 0], [0, 1]])]) {
        const text = t.text.replace(/<br>/g, " ").replace(/<[^>]+>/g, "");
        assert.ok(text.length <= 190 && !/[–—*!]|undefined|NaN/.test(text), text);
        assert.ok(t.becken >= 0 && t.becken < k.h.length);
      }
      assert.notEqual(zwei.text, drei.text);
      if (drei.art === "vergleich") return assert.ok(k.h.length === 3);
      assert.notEqual(nochmal.text, drei.text, "nach einem Fehlversuch mit dem Tipp kommt etwas Neues");
      assert.match(zwei.text, /allein genügt noch nicht/); // das richtige Tor bleibt im Spiel
      const { erst, letzt } = drei.folge,
        passt = ausgaenge(k).filter((a) => a.folge.at(-1) === letzt && a.folge.length > 1 && (erst === undefined || a.folge[0] === erst)),
        gut = passt.filter((a) => erfuellt(k.ziel, a.hoehe)),
        voll = passt.filter((a) => a.folge.length === k.n);
      gesehen.add(drei.kurz ? "kurz" : erst === letzt ? "zweimal" : "voll");
      if (drei.kurz) {
        // die Zahl der Öffnungen steht dabei, damit das Kind nicht alle Stellen füllt
        assert.match(drei.text, /^Hier genügen (zwei|drei) Öffnungen/);
        assert.ok(!voll.some((a) => erfuellt(k.ziel, a.hoehe)) && gut.length);
        assert.ok(passt.filter((a) => a.folge.length === weg.length).length >= 2, "nie die ganze Lösung");
      } else assert.ok(voll.length >= 2 && gut.length, "nie die ganze Lösung, führt zum Ziel");
      if (!drei.kurz) assert.ok(gut.some((a) => a.folge.length === k.n) || weg.length === k.n, "auch wer alle Stellen füllt, kann ans Ziel kommen");
      assert.ok(letzt === k.boot || letzt === k.boot - 1);
      if (erst === letzt && erst !== undefined) assert.match(drei.text, /zuerst und am Ende noch einmal/);
      if (drei.richtung) {
        // das genannte Becken steigt oder sinkt wirklich, bevor das letzte Tor aufgeht
        assert.match(drei.text, drei.richtung > 0 ? /steigen/ : /sinken/);
        assert.ok(drei.richtung * (verlauf(k, weg).at(-2)[drei.becken] - k.h[drei.becken]) > 1e-9);
      }
    });
  assert.deepEqual([...gesehen].sort(), ["kurz", "voll", "zweimal"]);
});
test("Tipps: Was in dieser Schleuse schon gelaufen ist, zählt", () => {
  const l = FEST[0],
    f = neueFahrt(l);
  assert.deepEqual(loese(l.schleusen[0]), [1, 0]);
  assert.match(tipp(l, f, 2, [[0, 1]]).text, /^Zuerst Tor A, dann Tor B brachte .*Was ändert sich, wenn Tor B zuerst aufgeht\?$/);
  assert.doesNotMatch(tipp(l, f, 3, [[0, 1]]).text, /vergleiche/);
  // nur A, B führt ans Ziel: nach C, B soll ein anderes Tor davor, nach drei Öffnungen bleibt eine Stelle leer
  const k = { h: [14, 6, 16, 6], boot: 1, n: 3, ziel: { art: "min", h: 13 } },
    z = { schleusen: [k], laeufe: 5 };
  assert.deepEqual(loese(k), [0, 1]);
  assert.match(tipp(z, neueFahrt(z), 3).text, /^Hier genügen zwei Öffnungen\. Öffne Tor B zuletzt\.$/);
  assert.match(tipp(z, neueFahrt(z), 3, [[2, 1]]).text, /ein anderes Tor auf als Tor C/);
  assert.match(tipp(z, neueFahrt(z), 3, [[2, 0, 1]]).text, /eine Stelle bleibt leer/);
});
test("Tipps: Reichen die Läufe nicht mehr, wird das gesagt", () => {
  const l = FEST.at(-1),
    knapp = { ...neueFahrt(l), laeufe: 2 };
  assert.ok(verloren(l, knapp) && /Neu beginnen/.test(tipp(l, knapp, 3).text));
  assert.ok(!verloren(l, { ...knapp, laeufe: 3 }));
  const z = zufallsfahrt(5, 5, 3);
  assert.ok(!verloren(z, { ...neueFahrt(z), laeufe: 1 }) && verloren(z, { ...neueFahrt(z), laeufe: 1, hier: 1 }));
  assert.ok(!verloren(z, { ...neueFahrt(z), nr: 3, laeufe: 1, hier: 1 }), "nach dem Ziel geht nichts verloren");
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
