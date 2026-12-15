// Neue Version der App erkennen (kern/src/ui/neueVersion.ts): Vergleich der Startskripte aus der index.html
import { test } from "node:test";
import assert from "node:assert/strict";
import { istNeueVersion, startskript } from "../../src/ui/neueVersion.ts";

const html = (name: string, basis = ".") => `<!doctype html><html><head>
  <script type="module" crossorigin src="${basis}/assets/${name}"></script>
  <link rel="modulepreload" crossorigin href="${basis}/assets/common-DVpyKAr8.js"></head><body></body></html>`;

test("startskript findet das Startskript mit und ohne Basispfad", () => {
  assert.equal(startskript(html("index-AAA.js")), "index-AAA.js");
  assert.equal(startskript(html("index-B_-1.js", "/mathe")), "index-B_-1.js");
  assert.equal(startskript(`<script type="module" src="/src/main.tsx"></script>`), null, "unter Vite");
  assert.equal(startskript("<h1>502 Bad Gateway</h1>"), null);
});

test("neu laden nur bei zwei bekannten, verschiedenen Ständen", () => {
  assert.equal(istNeueVersion("index-AAA.js", "index-BBB.js"), true);
  assert.equal(istNeueVersion("index-AAA.js", "index-AAA.js"), false, "gleicher Stand: keine Schleife");
  assert.equal(istNeueVersion(null, "index-BBB.js"), false);
  assert.equal(istNeueVersion("index-AAA.js", null), false, "Fehlerseite");
});
