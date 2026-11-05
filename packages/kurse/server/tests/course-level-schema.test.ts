import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { alleDateien, DOKU_DATEI, SCHEMA_DATEI, SETUP_DATEI } from "@app/scripts/gen-level-schema.ts";
import { GENERATOREN, FREMDWELTEN } from "../../src/course/levelFormat/index.ts";

// Wie bei Merici: Die Schemadateien werden aus den Typen erzeugt und müssen aktuell sein.
// Aktualisieren: npm run levels:schema
const erzeugt = alleDateien();

test("setupFields.generated.ts ist aktuell (npm run levels:schema)", () => {
  assert.equal(readFileSync(SETUP_DATEI, "utf8"), erzeugt.setup, "Setup-Felder veraltet: npm run levels:schema ausführen");
});

test("docs/level.schema.json ist aktuell (npm run levels:schema)", () => {
  assert.equal(readFileSync(SCHEMA_DATEI, "utf8"), erzeugt.schema, "JSON Schema veraltet: npm run levels:schema ausführen");
});

test("Die Generatorentabelle in docs/LEVELFORMAT.md ist aktuell (npm run levels:schema)", () => {
  assert.equal(readFileSync(DOKU_DATEI, "utf8"), erzeugt.doku, "Generatorentabelle veraltet: npm run levels:schema ausführen");
});

test("Das JSON Schema beschreibt alle Welten und alle Zufallsgeneratoren", () => {
  const schema = JSON.parse(erzeugt.schema);
  assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.equal(schema.oneOf.length, 2);
  const generatoren = schema.$defs.zufall.oneOf.map((g: { properties: { generator: { const: string } } }) => g.properties.generator.const);
  for (const g of GENERATOREN) assert.ok(generatoren.includes(g.name), g.name);
  assert.ok(generatoren.includes("runden.auswahl"));
  const weltOption = schema.oneOf.find((o: { properties: { welt: { enum?: string[] } } }) => o.properties.welt.enum);
  const weltenImSchema = weltOption.allOf.map((a: { if: { properties: { welt: { const: string } } } }) => a.if.properties.welt.const);
  assert.deepEqual(weltenImSchema.sort(), [...FREMDWELTEN].sort());
  const lager = weltOption.allOf[0].then.properties.runden.items.properties.setup;
  assert.ok(lager.properties.crates && lager.required.includes("crates"));
  assert.equal(lager.additionalProperties, false);
});

test("Alle eingebauten Level und die Beispiele erfüllen das JSON Schema (wenn ajv vorhanden ist)", async (t) => {
  let Ajv: (new (options: object) => { compile(schema: object): ((doc: unknown) => boolean) & { errors?: unknown[] | null } }) | undefined;
  try {
    Ajv = (await import("ajv/dist/2020.js")).default as unknown as typeof Ajv;
  } catch {
    t.skip("ajv ist nicht installiert");
    return;
  }
  const { tasks } = await import("../../src/course/tasks.ts");
  const { taskZuLevel } = await import("../../src/course/levelFormat/index.ts");
  const pruefen = new Ajv!({ strict: false }).compile(JSON.parse(erzeugt.schema));
  for (const task of tasks) {
    const doc = JSON.parse(JSON.stringify(taskZuLevel(task)));
    assert.ok(pruefen(doc), `${task.id}: ${JSON.stringify(pruefen.errors?.[0])}`);
  }
  // Ein offensichtlich falsches Dokument fällt durch.
  assert.equal(pruefen({ format: 1, id: "x1", title: "t", welt: "garten", runden: [], blocks: [], tips: ["a"] }), false);
});
