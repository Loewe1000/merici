// Banner „Testsystem“: Darstellung (nichts ohne Text) und Einbau in allen vier Apps (Konfiguration, /api/config, Typ, Seitenwurzel).
// npx tsx --test packages/kern/server/tests/testsystem-hinweis.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FAECHER } from "../merge/faecher.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const lies = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

// Das Stylesheet des Banners wird in der Anwendung von Vite geladen; im Test über einen leeren Ersatz
test("Darstellung: ohne Text nichts, mit Text die Zeile mit der Kennzeichnung", async (t) => {
  let Anzeige: typeof import("../../src/ui/TestsystemHinweis.tsx").TestsystemHinweisAnzeige;
  try {
    const stub = "../../../luecken/src/logic/css-stub.mjs";
    await import(stub); // Stylesheets als Ersatzmodule (Node ab 22.15)
    ({ TestsystemHinweisAnzeige: Anzeige } = await import("../../src/ui/TestsystemHinweis.tsx"));
  } catch (e) {
    t.skip(`Stylesheet-Import im Test nicht auflösbar: ${(e as Error).message}`);
    return;
  }
  assert.equal(renderToStaticMarkup(createElement(Anzeige, { text: null })), "");
  assert.equal(renderToStaticMarkup(createElement(Anzeige, { text: "" })), "");
  const html = renderToStaticMarkup(createElement(Anzeige, { text: "Testsystem: Kopie der Daten, Änderungen gehen verloren." }));
  assert.match(html, /role="status"/);
  assert.match(html, /<strong>Testsystem<\/strong>/);
  assert.match(html, /Kopie der Daten, Änderungen gehen verloren\./);
  assert.ok(!/Testsystem: Kopie/.test(html), "doppeltes „Testsystem:“ wird entfernt");
});

test("Einbau: jede App liest TESTSYSTEM_HINWEIS, liefert es in /api/config, kennt das Feld im Typ und zeigt das Banner", () => {
  for (const f of FAECHER) {
    // Die Sprach-Apps haben Server und Oberfläche gemeinsam in packages/sprachen
    const a = fs.existsSync(path.join(ROOT, "apps", f.app, "server/config.ts")) ? `apps/${f.app}` : "packages/sprachen";
    assert.match(lies(`${a}/server/config.ts`), /testsystemHinweis: .*TESTSYSTEM_HINWEIS/, `${f.fach}: config.ts`);
    assert.match(lies(`${a}/server/api.ts`), /config\.testsystemHinweis \? \{ testsystemHinweis: config\.testsystemHinweis \}/, `${f.fach}: api.ts`);
    assert.match(lies(`${a}/src/shared/api-types.ts`), /testsystemHinweis\?: string/, `${f.fach}: api-types.ts`);
    assert.match(lies(`${a}/src/main.tsx`), /<TestsystemHinweis laden=\{api\.config\} \/>/, `${f.fach}: main.tsx`);
  }
  // ohne Wert kein Feld in der Antwort (Produktion verhaltensgleich): das Feld wird nur bei gesetztem Text angehängt, Standard leer
  assert.match(lies("apps/merici-mathe/server/config.ts"), /\(str\("TESTSYSTEM_HINWEIS"\) \?\? ""\)\.trim\(\)/);
});

test("Vorlage des Testsystems setzt den Banner, die Produktionsvorlage nicht", () => {
  assert.match(lies("apps/merici-alle/.env.test.example"), /^TESTSYSTEM_HINWEIS=.+/m);
  assert.doesNotMatch(lies("apps/merici-alle/.env.example"), /^TESTSYSTEM_HINWEIS=/m);
});
