import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSource } from "../../src/course/commandNames.ts";
import { fromCode } from "../../src/course/code.ts";
import { werkstattTasks } from "../../src/course/universes/werkstattTasks.ts";

// Fund aus der Codierwerkstatt: Ein Kommentar, der mit einem Punkt endet, ließ den Namen der nächsten Zeile unübersetzt
// („gib_aus“ kenne ich nicht), weil der Punkt als „Name folgt hinter einem Punkt“ gelesen wurde.
const aufgabe = werkstattTasks[0];

test("Python: Kommentar mit Punkt am Ende ändert die nächste Zeile nicht", () => {
  for (const kommentar of ["# Hallo.", "# Hallo", "# Hallo!", "# Satz eins. Satz zwei.", "x = 1 # am Ende."]) {
    const quelltext = `${kommentar}\ngib_aus("a")\n`;
    assert.doesNotThrow(() => fromCode(quelltext, "python", aufgabe), kommentar);
  }
});

test("Namen hinter einem echten Punkt bleiben unübersetzt, Namen nach einem Text mit Punkt am Ende werden übersetzt", () => {
  assert.equal(normalizeSource("liste.gib_aus()\n", "python", "werkstatt"), "liste.gib_aus()\n");
  const nachText = normalizeSource('x = "Ende."\ngib_aus(x)\n', "python", "werkstatt");
  const nachKommentar = normalizeSource("# Ende.\ngib_aus(x)\n", "python", "werkstatt");
  assert.equal(nachKommentar.split("\n")[1], nachText.split("\n")[1]);
  assert.notEqual(nachKommentar.split("\n")[1], "gib_aus(x)", "der deutsche Name wird in die kanonische Schreibweise übersetzt");
});

test("JavaScript: Kommentar mit Punkt am Ende ändert die nächste Zeile nicht", () => {
  const a = normalizeSource("// Ende.\ngib_aus(x);\n", "javascript", "werkstatt");
  const b = normalizeSource("// Ende\ngib_aus(x);\n", "javascript", "werkstatt");
  assert.equal(a.split("\n")[1], b.split("\n")[1]);
});
