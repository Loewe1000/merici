/**
 * Erzeugt aus den TypeScript-Typen der Welten und aus schema.ts die Schemadateien des Levelformats:
 *  - src/course/levelFormat/setupFields.generated.ts: die Felder des `setup` je Welt (aus den Setup-Interfaces)
 *  - docs/level.schema.json: JSON Schema für Editoren und KI
 * Aufruf: npm run levels:schema. Der Test tests/level-schema.test.ts prüft, dass beide Dateien aktuell sind.
 */
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { GENERATOREN, type GeneratorDef } from "@schule/kurse/src/course/levelFormat/generators.ts";
import { DatenbankSchema, FREMDWELTEN, LevelDocSchema, type Welt } from "@schule/kurse/src/course/levelFormat/schema.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** Paket mit dem Kurs-Code (Quellen und erzeugte Setup-Felder) */
const kurse = path.resolve(root, "../../packages/kurse");
export const SETUP_DATEI = path.join(kurse, "src/course/levelFormat/setupFields.generated.ts");
export const SCHEMA_DATEI = path.join(root, "docs/level.schema.json");
export const DOKU_DATEI = path.join(root, "docs/LEVELFORMAT.md");

const QUELLEN: Record<Exclude<Welt, "garten">, [string, string]> = {
  lager: ["src/course/universes/lager.ts", "LagerSetup"],
  rakete: ["src/course/universes/rakete.ts", "RaketeSetup"],
  turtle: ["src/course/universes/turtle.ts", "TurtleSetup"],
  pixel: ["src/course/universes/pixel.ts", "PixelSetup"],
  musik: ["src/course/universes/musik.ts", "MusikSetup"],
  kodier: ["src/course/universes/kodier.ts", "KodierSetup"],
  archiv: ["src/course/universes/archiv.ts", "ArchivSetup"],
  automat: ["src/course/universes/automat.ts", "AutomatSetup"],
  haus: ["src/course/universes/haus.ts", "HausSetup"],
  netz: ["src/course/universes/netz.ts", "NetzSetup"],
  ki: ["src/course/universes/ki.ts", "KiSetup"],
  kueche: ["src/course/universes/kueche.ts", "KuecheSetup"],
  treibgut: ["src/course/universes/treibgut.ts", "TreibgutSetup"],
  burg: ["src/course/universes/burg.ts", "BurgSetup"],
};

interface Feld {
  pflicht: boolean;
  form: "array" | "string" | "number" | "boolean" | "object" | null;
  typ: string;
  werte?: string[];
  doku: string;
}

export function setupFelderErzeugen(): { source: string; felder: Record<string, Record<string, Feld>> } {
  const dateien = Object.values(QUELLEN).map(([datei]) => path.join(kurse, datei));
  const program = ts.createProgram(dateien, {
    strict: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
    noEmit: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const felder: Record<string, Record<string, Feld>> = {};
  for (const welt of FREMDWELTEN) {
    const [datei, name] = QUELLEN[welt];
    const quelle = program.getSourceFile(path.join(kurse, datei))!;
    let typ: ts.Type | undefined;
    ts.forEachChild(quelle, (node) => {
      if (ts.isInterfaceDeclaration(node) && node.name.text === name) typ = checker.getTypeAtLocation(node.name);
    });
    if (!typ) throw new Error(`${name} nicht gefunden in ${datei}`);
    const ausgabe: Record<string, Feld> = {};
    for (const eigenschaft of checker.getPropertiesOfType(typ).sort((a, b) => a.name.localeCompare(b.name))) {
      const t = checker.getTypeOfSymbol(eigenschaft);
      const ohneNull = checker.getNonNullableType(t);
      const teile = ohneNull.isUnion() ? ohneNull.types : [ohneNull];
      const arten = new Set(
        teile.map((x) =>
          checker.isArrayType(x) || checker.isTupleType(x)
            ? "array"
            : x.flags & ts.TypeFlags.StringLike
              ? "string"
              : x.flags & ts.TypeFlags.NumberLike
                ? "number"
                : x.flags & ts.TypeFlags.BooleanLike
                  ? "boolean"
                  : x.flags & ts.TypeFlags.Object
                    ? "object"
                    : "andere",
        ),
      );
      const form = arten.size === 1 && !arten.has("andere") ? ([...arten][0] as Feld["form"]) : null;
      const werte = teile.length > 0 && teile.every((x) => x.isStringLiteral()) ? teile.map((x) => (x as ts.StringLiteralType).value) : undefined;
      ausgabe[eigenschaft.name] = {
        pflicht: !(eigenschaft.flags & ts.SymbolFlags.Optional),
        form,
        ...(werte ? { werte } : {}),
        typ: checker.typeToString(ohneNull, undefined, ts.TypeFormatFlags.NoTruncation).replace(/\s+/g, " ").slice(0, 300),
        doku: ts.displayPartsToString(eigenschaft.getDocumentationComment(checker)).replace(/\s+/g, " ").trim(),
      };
    }
    felder[welt] = ausgabe;
  }
  const source = `// ERZEUGT von scripts/gen-level-schema.ts (npm run levels:schema), nicht von Hand ändern.
// Die Felder des \`setup\` je Welt, aus den Setup-Interfaces der Welten.
export interface SetupFeld {
  pflicht: boolean;
  /** Grundform des Werts; null bei gemischten Typen */
  form: "array" | "string" | "number" | "boolean" | "object" | null;
  /** Typ aus dem Quelltext */
  typ: string;
  /** Erlaubte Werte, wenn der Typ eine Auswahl fester Texte ist */
  werte?: string[];
  /** Beschreibung aus dem Quelltext (Kommentar am Feld) */
  doku: string;
}
export const SETUP_FELDER: Record<string, Record<string, SetupFeld>> = ${JSON.stringify(felder, null, 2)};
`;
  return { source, felder };
}

const jsonTyp = (form: Feld["form"]) => (form ? { type: form } : {});

export function schemaErzeugen(felder: Record<string, Record<string, Feld>>): string {
  const basis = z.toJSONSchema(LevelDocSchema, { target: "draft-2020-12", io: "input" }) as Record<string, any>;
  // Zufall: ein Schema je Generator mit seinen Einstellungen.
  const generatoren = GENERATOREN.map((g) => ({
    type: "object",
    properties: {
      generator: { const: g.name, description: `${g.label}: ${g.beschreibung}` },
      parameter: {
        type: "object",
        properties: Object.fromEntries(
          g.parameter.map((p) => {
            const kopf = { description: `${p.label}${p.hilfe ? ` (${p.hilfe})` : ""}${p.optional ? "; optional" : ""}` };
            switch (p.art) {
              case "ganzzahl":
                return [p.key, { ...kopf, type: "integer", minimum: p.min, maximum: p.max, default: p.standard }];
              case "dezimal":
                return [p.key, { ...kopf, type: "number", minimum: p.min, maximum: p.max, default: p.standard }];
              case "bereich":
                return [p.key, { ...kopf, type: "array", items: { type: "integer", minimum: p.min, maximum: p.max }, minItems: 2, maxItems: 2, default: p.standard }];
              case "ja-nein":
                return [p.key, { ...kopf, type: "boolean", default: p.standard }];
              case "auswahl":
                return [p.key, { ...kopf, enum: p.auswahl.map((o) => o.wert), default: p.standard }];
              case "mehrfach":
                return [p.key, { ...kopf, type: "array", items: { enum: p.auswahl.map((o) => o.wert) }, default: p.standard }];
              case "text":
                return [p.key, { ...kopf, type: "string", ...(p.muster ? { pattern: p.muster } : {}), default: p.standard }];
            }
          }),
        ),
        additionalProperties: false,
      },
    },
    required: ["generator"],
  }));
  generatoren.push({
    type: "object",
    properties: {
      generator: { const: "runden.auswahl", description: "Bei jedem Start eine der Runden zufällig wählen" },
      parameter: { type: "object", properties: {}, additionalProperties: false },
    },
    required: ["generator"],
  });
  const verweis = { $ref: "#/$defs/zufall" };
  const setupSchemas = Object.fromEntries(
    Object.entries(felder).map(([welt, f]) => [
      welt,
      {
        type: "object",
        properties: Object.fromEntries(
          Object.entries(f).map(([name, feld]) => [name, { ...jsonTyp(feld.form), ...(feld.werte ? { enum: feld.werte } : {}), description: `${feld.doku ? feld.doku + " " : ""}[Typ: ${feld.typ}]`.trim() }]),
        ),
        required: Object.entries(f)
          .filter(([, feld]) => feld.pflicht)
          .map(([name]) => name),
        additionalProperties: false,
      },
    ]),
  );
  // Eigene Tabellen des Archivs (noch nicht spielbar) stehen nicht im Interface, aber im Format.
  (setupSchemas.archiv as any).properties.database = {
    ...(z.toJSONSchema(DatenbankSchema, { target: "draft-2020-12", io: "input" }) as Record<string, unknown>),
    $schema: undefined,
  };
  const ersetzen = (knoten: any): any => {
    if (Array.isArray(knoten)) return knoten.map(ersetzen);
    if (knoten && typeof knoten === "object") {
      if (knoten.properties?.generator && knoten.properties?.parameter) return verweis;
      return Object.fromEntries(Object.entries(knoten).map(([k, v]) => [k, ersetzen(v)]));
    }
    return knoten;
  };
  const schema = ersetzen(basis);
  schema.title = "Nutrotto-Level (format 1)";
  schema.description = "Ein Level für Nutrotto. Beschreibung für Menschen: docs/LEVELFORMAT.md";
  schema.$defs = { ...(schema.$defs ?? {}), zufall: { oneOf: generatoren } };
  for (const option of schema.oneOf as any[]) {
    if (option.properties?.welt?.enum) {
      option.allOf = Object.entries(setupSchemas).map(([welt, setup]) => ({
        if: { properties: { welt: { const: welt } }, required: ["welt"] },
        then: { properties: { runden: { items: { properties: { setup } } } } },
      }));
    }
  }
  return JSON.stringify(schema, null, 2) + "\n";
}

const artText = (p: GeneratorDef["parameter"][number]): string => {
  switch (p.art) {
    case "ganzzahl":
      return `ganze Zahl ${p.min} bis ${p.max}`;
    case "dezimal":
      return `Zahl ${p.min} bis ${p.max}`;
    case "bereich":
      return `Bereich [von, bis], Werte ${p.min} bis ${p.max}`;
    case "ja-nein":
      return "true oder false";
    case "auswahl":
      return `Auswahl: ${p.auswahl.length > 8 ? p.auswahl.slice(0, 8).map((o) => `\`${o.wert}\``).join(", ") + ", … (alle in level.schema.json)" : p.auswahl.map((o) => `\`${o.wert}\` (${o.label})`).join(", ")}`;
    case "mehrfach":
      return `Liste aus: ${p.auswahl.map((o) => `\`${o.wert}\``).join(", ")}`;
    case "text":
      return `Text${p.musterHilfe ? ` (${p.musterHilfe})` : ""}`;
  }
};

/** Die Tabelle der Zufallsgeneratoren für docs/LEVELFORMAT.md, aus dem Verzeichnis der Generatoren. */
export function generatorenMarkdown(): string {
  const teile: string[] = [
    "**`runden.auswahl`** (alle Welten): Wählt bei jedem Start eine der geschriebenen Runden. Keine Einstellungen.",
  ];
  for (const g of GENERATOREN) {
    const kopf = `**\`${g.name}\`** (${g.welt}): ${g.label}. ${g.beschreibung}${g.voraussetzung ? ` Voraussetzung: ${g.voraussetzung}` : ""}`;
    if (!g.parameter.length) {
      teile.push(`${kopf} Keine Einstellungen.`);
      continue;
    }
    const zeilen = g.parameter.map(
      (p) =>
        `| \`${p.key}\` | ${p.label}${p.hilfe ? ` (${p.hilfe})` : ""} | ${artText(p)} | ${p.optional ? "nicht gesetzt" : `\`${JSON.stringify(p.standard)}\``} |`,
    );
    teile.push([kopf, "", "| Einstellung | Bedeutung | Werte | Standard |", "|---|---|---|---|", ...zeilen].join("\n"));
  }
  return teile.join("\n\n");
}
const MARKE_START = /<!-- GENERATOREN:START[^>]*-->/;
const MARKE_ENDE = "<!-- GENERATOREN:ENDE -->";
export function dokuErzeugen(vorhanden: string): string {
  const start = MARKE_START.exec(vorhanden);
  const ende = vorhanden.indexOf(MARKE_ENDE);
  if (!start || ende < 0) throw new Error("docs/LEVELFORMAT.md: Marken GENERATOREN:START und GENERATOREN:ENDE fehlen");
  return `${vorhanden.slice(0, start.index + start[0].length)}\n\n${generatorenMarkdown()}\n\n${vorhanden.slice(ende)}`;
}

export function alleDateien(): { setup: string; schema: string; doku: string } {
  const { source, felder } = setupFelderErzeugen();
  return { setup: source, schema: schemaErzeugen(felder), doku: dokuErzeugen(readFileSync(DOKU_DATEI, "utf8")) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { setup, schema, doku } = alleDateien();
  writeFileSync(SETUP_DATEI, setup);
  writeFileSync(SCHEMA_DATEI, schema);
  writeFileSync(DOKU_DATEI, doku);
  console.log(`Geschrieben: ${[SETUP_DATEI, SCHEMA_DATEI, DOKU_DATEI].map((f) => path.relative(root, f)).join(", ")}`);
}
