// Namen in Matheschrift (src/content/varmark.ts): eindeutige Variablen/Punkte/Funktionsnamen werden $…$, Wörter, Einheiten
// und Beschriftungen bleiben Text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { collectVocab, markNames, varMark, varMarkSwitch } from "../../src/content/varmark.ts";
import { createRng, generateTask, getBlockDef } from "../../src/content/index.ts";

const none = () => collectVocab({ steps: [] });

test("varmark: Variablen, Funktionen, Punkte mit Koordinaten, Aufzählungen", () => {
  const v = none();
  assert.equal(markNames("Berechne x und y.", v), "Berechne $x$ und $y$.");
  assert.equal(markNames("Die Gerade g und die Gerade h", v), "Die Gerade $g$ und die Gerade $h$");
  assert.equal(markNames("Geraden g und h", v), "Geraden $g$ und $h$");
  assert.equal(markNames("Berechne f(2) und f′(x).", v), "Berechne $f(2)$ und $f'(x)$.");
  assert.equal(markNames("Trage den Punkt P(2|7,8) ein.", v), "Trage den Punkt $P(2 \\mid 7{,}8)$ ein.");
  assert.equal(markNames("Ereignis A und Ereignis B", v), "Ereignis $A$ und Ereignis $B$");
  assert.equal(markNames("Die x-Achse", v), "Die $x$-Achse");
  assert.match(markNames("Das Produkt x · y bleibt gleich.", v), /^Das Produkt \$x .*y\$ bleibt gleich\.$/);
});

test("varmark: Einheiten, Abkürzungen, Beschriftungen und gesetzte Formeln bleiben", () => {
  const v = none();
  for (const text of ["Rechne 8 ha in a um.", "Schreibe in m und cm.", "Die Umrechnungszahl von t in kg?", "Plan B ist besser.", "Note A", "Schreibe eine E-Mail.",
    "z. B. a = 3", "a) Berechne", "5 g Zucker und 2 l Milch", "Im Quadranten II", "Urne A enthält 3 Kugeln.", "K = Kopf, Z = Zahl", "Spalten A bis E", "**x**"]) {
    assert.equal(markNames(text, v), text, text);
  }
  assert.equal(markNames("Ein Rechteck mit a = 4 m und b = 5 m.", v), "Ein Rechteck mit a = 4 m und b = 5 m.", "Formel setzt formulaParts");
  assert.equal(markNames("Für $x$ gilt y.", v), "Für $x$ gilt $y$.");
});

test("varmark: Punktnamen aus der Abbildung (Ähnlichkeit, Fall der Lehrkraft)", () => {
  const def = getBlockDef("aehnlich-seiten-berechnen");
  assert.ok(def);
  const task = generateTask(def, 1, createRng(1000));
  assert.match(task.steps[0].instruction, /Das Dreieck \$A'B'C'\$ ist ähnlich zu \$ABC\$ mit \$k = [^$]+\$ \(von \$ABC\$ nach \$A'B'C'\$\)\. Berechne \$x\$ und \$y\$\./);
  // der Aufgaben-Schlüssel bleibt der des Klartextes
  varMarkSwitch.on = false;
  try {
    const plain = generateTask(def, 1, createRng(1000));
    assert.equal(plain.key, task.key);
    assert.match(plain.steps[0].instruction, /Berechne x und y\./);
  } finally { varMarkSwitch.on = true; }
});

test("varmark: unvollständige Aufgaben (Werkstatt-Prüflauf) werfen nicht", () => {
  assert.doesNotThrow(() => varMark({ steps: [{ content: undefined, hint: "h" }] } as never));
});
