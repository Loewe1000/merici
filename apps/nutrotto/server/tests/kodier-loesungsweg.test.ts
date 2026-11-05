import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Aufgabe } from "../../src/content/kodier/aufgaben.ts";

register(new URL("./hilfen/css-leer.mjs", import.meta.url));

// Der Kasten „So geht es“ erscheint erst nach dem Lösen. Stürzt er ab, sieht das Kind statt der Lösung eine Fehlerseite.
test("Lösungsweg: jede Codier-Übung lässt sich über 60 Seeds darstellen", async () => {
  const { default: Loesungsweg } = await import("../../src/ui/exercise/kodier/Loesungsweg.tsx");
  const fehler: string[] = [];
  for (const e of KATALOG) {
    for (let seed = 1; seed <= 60; seed++) {
      const aufgabe = e.generator(seed) as Aufgabe;
      try {
        const html = renderToStaticMarkup(createElement(Loesungsweg, { aufgabe }));
        if (!html.includes("kd-loesung__satz")) fehler.push(`${e.id} Seed ${seed}: kein Satz`);
      } catch (err) {
        fehler.push(`${e.id} Seed ${seed}: ${(err as Error).message}`);
        break;
      }
    }
  }
  assert.deepEqual(fehler, []);
});
