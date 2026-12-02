// Namen in Matheschrift (src/content/varmark.ts): eindeutige Variablen/Punkte/Funktionsnamen werden $…$, Wörter, Einheiten
// und Beschriftungen bleiben Text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { collectVocab, markNames, varMark } from "../../src/content/varmark.ts";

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

test("varmark: unvollständige Aufgaben (Werkstatt-Prüflauf) werfen nicht", () => {
  assert.doesNotThrow(() => varMark({ steps: [{ content: undefined, hint: "h" }] } as never));
});
