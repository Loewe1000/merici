// Tests: Regel „Frei üben“ je Klasse (src/shared/frei-ueben.ts) – npx tsx --test server/tests/frei-ueben.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  eigenesBuch, freiBuchSichtbar, freiErlaubt, freiRegelDerKlasse, freiZusammenfassung, normalizeFreiEinstellung, parseFreiEinstellung, vereinigeFreiRegeln,
} from "../../src/shared/frei-ueben.ts";

const MATHE = [5, 6, 7, 8, 9, 10, 11, 12];
const PHYSIK = [7, 11, 12];

test("nicht eingestellt, „alle“ oder Klasse ohne Jahrgang: alles frei", () => {
  assert.equal(freiRegelDerKlasse(null, 6, MATHE), null);
  assert.equal(freiRegelDerKlasse({ modus: "alle" }, 6, MATHE), null);
  assert.equal(freiRegelDerKlasse({ modus: "bis-eigener" }, null, MATHE), null);
  assert.equal(freiErlaubt(null, 10, "3"), true);
});

test("eigener und frühere Jahrgänge", () => {
  const regel = freiRegelDerKlasse({ modus: "bis-eigener" }, 6, MATHE)!;
  assert.deepEqual(regel, { buecher: [5, 6], kapitel: [] });
  assert.equal(freiErlaubt(regel, 6, "4"), true);
  assert.equal(freiErlaubt(regel, 10, "1"), false);
  assert.equal(freiBuchSichtbar(regel, 7), false);
  // Jahrgang 13 sieht das Buch 12/13
  assert.deepEqual(freiRegelDerKlasse({ modus: "bis-eigener" }, 13, MATHE)!.buecher, MATHE);
  // Physik: Klasse 9 hat kein eigenes Buch, frei ist Physik 7; Klasse 5 ohne Buch bis dahin: das erste Buch
  assert.deepEqual(freiRegelDerKlasse({ modus: "bis-eigener" }, 9, PHYSIK)!.buecher, [7]);
  assert.deepEqual(freiRegelDerKlasse({ modus: "bis-eigener" }, 5, PHYSIK)!.buecher, [7]);
});

test("frühere Jahrgänge und Kapitel des eigenen Jahrgangs; Kapitel anderer Jahrgänge zählen nicht", () => {
  const regel = freiRegelDerKlasse({ modus: "fruehere", kapitel: ["6-1", "6-2", "7-1"] }, 6, MATHE)!;
  assert.deepEqual(regel, { buecher: [5], kapitel: ["6-1", "6-2"] });
  assert.equal(freiErlaubt(regel, 6, "2"), true);
  assert.equal(freiErlaubt(regel, 6, "3"), false);
  assert.equal(freiErlaubt(regel, 7, "1"), false);
  assert.equal(freiBuchSichtbar(regel, 6), true);
  // Klasse 5 ohne Kapitel: nichts frei
  const leer = freiRegelDerKlasse({ modus: "fruehere", kapitel: [] }, 5, MATHE)!;
  assert.deepEqual(leer, { buecher: [], kapitel: [] });
  assert.match(freiZusammenfassung(leer), /nichts frei/);
  // Physik: Klasse 9 lernt mit Physik 7, „früher“ ist davor nichts, frei sind nur gewählte Kapitel aus Physik 7
  assert.deepEqual(freiRegelDerKlasse({ modus: "fruehere", kapitel: ["7-1", "9-1"] }, 9, PHYSIK), { buecher: [], kapitel: ["7-1"] });
  assert.deepEqual(freiRegelDerKlasse({ modus: "fruehere", kapitel: [] }, 12, PHYSIK), { buecher: [7, 11], kapitel: [] });
  assert.equal(eigenesBuch(9, PHYSIK), 7);
  assert.equal(eigenesBuch(5, PHYSIK), null);
  assert.equal(eigenesBuch(13, MATHE), 12);
});

test("mehrere Klassen: Vereinigung, „alles frei“ gewinnt", () => {
  const a = freiRegelDerKlasse({ modus: "bis-eigener" }, 6, MATHE);
  const b = freiRegelDerKlasse({ modus: "fruehere", kapitel: ["8-2"] }, 8, MATHE);
  assert.deepEqual(vereinigeFreiRegeln([a, b]), { buecher: [5, 6, 7], kapitel: ["8-2"] });
  assert.equal(vereinigeFreiRegeln([a, null]), null);
  assert.equal(vereinigeFreiRegeln([]), null);
});

test("Eingaben prüfen", () => {
  assert.deepEqual(normalizeFreiEinstellung({ modus: "bis-eigener", kapitel: ["6-1"] }), { modus: "bis-eigener" });
  assert.deepEqual(normalizeFreiEinstellung({ modus: "fruehere", kapitel: ["6-2", "6-1", "6-2"] }), { modus: "fruehere", kapitel: ["6-1", "6-2"] });
  assert.equal(normalizeFreiEinstellung({ modus: "alles" }), null);
  assert.equal(normalizeFreiEinstellung({ modus: "fruehere", kapitel: "6-1" }), null);
  assert.equal(parseFreiEinstellung("kaputt"), null);
  assert.deepEqual(parseFreiEinstellung('{"modus":"alle"}'), { modus: "alle" });
});

test("Zusammenfassung für die Lehrkraft", () => {
  assert.equal(freiZusammenfassung(null), "Kinder sehen alle Jahrgänge.");
  assert.equal(freiZusammenfassung({ buecher: [5, 6], kapitel: [] }), "Kinder sehen Klasse 5 und 6.");
  assert.equal(freiZusammenfassung({ buecher: [5], kapitel: ["6-1", "6-2"] }), "Kinder sehen Klasse 5, dazu aus Klasse 6 Kapitel 1 und Kapitel 2.");
  assert.equal(freiZusammenfassung({ buecher: [7, 11, 12], kapitel: [] }), "Kinder sehen Klasse 7, 11 und 12/13.");
});
