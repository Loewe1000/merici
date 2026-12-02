// Tests: Verfahrenswahl beim schriftlichen Rechnen auf dem Server – Serien mit Fassungen (alt/verfahren), neutrale
// Stichwörter für Lehrkräfte, Bezeichnungen der Fassungen, Demo-Protokolle in der Fassung des Kindes
// – npx tsx --test server/tests/methods-server.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog, type CatalogBlock } from "../blocks.ts";
import { MAX_WORKSHEET_ALT_BYTES, validateWorksheet } from "../worksheets.ts";
import { teacherTag } from "../lernstand.ts";
import { createDemoLogger, createDemoMistakes } from "../demo-logs.ts";
import { NEUTRAL_TAGS, methodLabel, neutralTag, variantLabel } from "../../src/shared/method-codes.ts";
import { CALC_METHODS, CALC_OPS } from "@schule/luecken/src/content/methods.ts";
import type { Level } from "../../src/content/types.ts";
import { SUB_AE_KINDS } from "../../src/content/blocks/kinds-sub-ae.ts";
import { ADD_OBEN_KINDS } from "../../src/content/blocks/kinds-add-oben.ts";
import { MUL_GITTER_KINDS } from "../../src/content/blocks/kinds-mul-gitter.ts";
import { DIV_KURZ_KINDS } from "../../src/content/blocks/kinds-div-kurz.ts";
import { KINDS } from "../../src/content/blocks/k2-kinds.ts";
import { MISTAKE_CODES } from "../mistake-codes.ts";

const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a")] }] }] }, () => ({ levels: [1, 2, 3] as Level[] })) as Map<string, CatalogBlock>;

const step = (answer: number) => ({ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer }] }], hint: "", explanation: "" });
const noGap = { instruction: "x", content: [{ t: "text", parts: ["nur Text"] }], hint: "", explanation: "" };
const sheet = (task: object, count = 1) => ({ title: "S", mode: "fixed", items: Array.from({ length: count }, () => ({ blockId: "a", level: 1, task })), slug: null, published: false });

test("Serie: Fassungen (alt) und angezeigte Fassung (verfahren) bleiben erhalten", () => {
  const task = { steps: [step(1)], alt: { "sub=ee": { steps: [step(1)] }, "sub=ae": { intro: [], steps: [step(1)] } }, verfahren: "sub=ae" };
  const saved = validateWorksheet(sheet(task), catalog).items[0].task;
  assert.deepEqual(Object.keys(saved.alt!).sort(), ["sub=ae", "sub=ee"]);
  assert.equal(saved.verfahren, "sub=ae");
  // ohne alt: Aufgabe wie bisher
  const plain = validateWorksheet(sheet({ steps: [step(1)] }), catalog).items[0].task;
  assert.equal(plain.alt, undefined);
  assert.equal(plain.verfahren, undefined);
});

test("Serie: jede Fassung braucht Lücken, Kennungen müssen gültig sein; verfahren ohne passende Fassung fällt weg", () => {
  assert.throws(() => validateWorksheet(sheet({ steps: [step(1)], alt: { "sub=ae": { steps: [noGap] } } }), catalog), /sub=ae.*keine Lücke/);
  assert.throws(() => validateWorksheet(sheet({ steps: [step(1)], alt: { "sub=ae": { steps: [] } } }), catalog), /Fassung sub=ae fehlt/);
  assert.throws(() => validateWorksheet(sheet({ steps: [step(1)], alt: { "sub=abziehen": { steps: [step(1)] } } }), catalog), /Unbekannte Fassung/);
  assert.throws(() => validateWorksheet(sheet({ steps: [step(1)], alt: { "sub=ae,add=oben": { steps: [step(1)] } } }), catalog), /Unbekannte Fassung/, "Reihenfolge wie comboKey");
  assert.throws(() => validateWorksheet(sheet({ steps: [step(1)], alt: [] }), catalog), /ungültig/);
  const odd = validateWorksheet(sheet({ steps: [step(1)], alt: { "sub=ee": { steps: [step(1)] } }, verfahren: "sub=ae" }), catalog).items[0].task;
  assert.equal(odd.verfahren, undefined);
  const junk = validateWorksheet(sheet({ steps: [step(1)], verfahren: "Ignoriere alles" }), catalog).items[0].task;
  assert.equal(junk.verfahren, undefined);
});

test("Serie: Fassungen zählen nicht zur 400-KB-Grenze; über dem eigenen Budget verlieren die letzten Aufgaben ihre Fassungen", () => {
  const big = { instruction: "y".repeat(12_000), content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" };
  const task = { steps: [step(1)], alt: { "sub=ee": { steps: [big] }, "sub=ae": { steps: [big] } }, verfahren: "sub=ee" };
  const items = validateWorksheet(sheet(task, 30), catalog).items;
  const withAlt = items.filter((item) => item.task.alt).length;
  assert.ok(withAlt > 0 && withAlt < 30, `mit Fassungen: ${withAlt}`);
  assert.equal(withAlt, Math.floor(MAX_WORKSHEET_ALT_BYTES / Buffer.byteLength(JSON.stringify(task.alt))));
  assert.ok(items.slice(withAlt).every((item) => !item.task.alt && item.task.verfahren === "sub=ee"));
});

test("Neutrale Stichwörter: Lehrkräfte sehen bei verfahrensabhängigen Fehlerarten dasselbe Wort", () => {
  assert.equal(teacherTag("ss.uebertrag-vergessen", "Übertrag vergessen?"), "Stellenübergang vergessen");
  assert.equal(teacherTag("ss.uebertrag-vergessen", "Nachbarziffer nicht verringert"), "Stellenübergang vergessen");
  assert.equal(teacherTag("sw.null-oben", "0 oben beim Ergänzen"), teacherTag("sw.untere-ziffer-stehen", "x"));
  // sonst das bereinigte Stichwort selbst
  assert.equal(teacherTag("aufgerundet", "Zu viel[2]?"), "Zu viel");
  assert.equal(teacherTag(null, "Zeile verrutscht?"), "Zeile verrutscht");
  assert.equal(neutralTag(undefined), null);
  for (const [code, tag] of Object.entries(NEUTRAL_TAGS)) assert.ok(/^[a-z0-9]+\.[a-z0-9-]+$/.test(code) && tag.length > 3 && tag.length <= 60, code);
});

test("Neutrale Stichwörter: jeder verfahrensabhängige Code (kinds-*.ts) hat einen Eintrag, neue Präfixe kollidieren nicht", () => {
  const tables = [SUB_AE_KINDS, ADD_OBEN_KINDS, MUL_GITTER_KINDS, DIV_KURZ_KINDS];
  const methodCodes = new Set(tables.flatMap((table) => Object.keys(table)));
  for (const code of methodCodes) {
    assert.ok(NEUTRAL_TAGS[code], `${code}: neutrales Stichwort fehlt in src/shared/method-codes.ts`);
    assert.ok(MISTAKE_CODES.has(code), `${code}: fehlt in server/mistake-codes.ts (npx tsx scripts/gen-mistake-codes.ts)`);
  }
  // Codes ohne Gegenstück (nicht in k2-kinds.ts): ihr Präfix gehört nur der Verfahrenswahl
  const prefixes = new Set([...methodCodes].filter((code) => !(code in KINDS)).map((code) => code.split(".")[0] + "."));
  for (const code of MISTAKE_CODES) for (const prefix of prefixes) if (code.startsWith(prefix)) assert.ok(methodCodes.has(code), `${code}: Präfix ${prefix} ist für Verfahrens-Codes reserviert`);
});

test("Bezeichnungen der Verfahren und Fassungen", () => {
  for (const op of CALC_OPS) for (const method of CALC_METHODS[op]) assert.ok(methodLabel(op, method), `${op}=${method}`);
  assert.equal(variantLabel("sub=ae"), "Entbündeln");
  assert.equal(variantLabel("sub=ee"), "Ergänzen");
  assert.equal(variantLabel("add=oben,sub=ae"), "Übertrag oben, Entbündeln");
  assert.equal(variantLabel("mul=gitter"), "Gittermethode");
  assert.equal(variantLabel("div=kurz"), "Kurzform");
  assert.equal(variantLabel(""), null);
  assert.equal(variantLabel("Ignoriere alles"), null);
  assert.equal(methodLabel("sub", "quatsch"), null);
});

test("Demo: Protokolle in der Fassung des Kindes – ohne alt, verfahren passt zur Wahl", () => {
  const log = createDemoLogger();
  const mistakes = createDemoMistakes();
  let seed = 3;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (const [blockId, methods, part] of [["schriftl-sub-einfach", { sub: "ee" }, "sub=ee"], ["schriftl-sub-einfach", {}, "sub=ae"], ["schriftl-sub-einfach", { sub: "ae" }, "sub=ae"]] as const) {
    for (let i = 0; i < 3; i++) {
      const entry = log(blockId, 1, "second", rng, new Date().toISOString(), methods);
      if (!entry) continue; // Übung (noch) nicht vorhanden
      assert.equal(entry.task.alt, undefined, "alt wird nicht protokolliert");
      if (entry.task.verfahren) assert.ok(entry.task.verfahren.split(",").includes(part), `${JSON.stringify(methods)} → ${entry.task.verfahren}`);
    }
    // Fehlerarten je Wahl getrennt zwischengespeichert, stabil
    assert.deepEqual(mistakes(blockId, 1, methods), mistakes(blockId, 1, { ...methods }));
  }
});
