// Erzeugt src/content/workshop/schema.ts aus src/content/types.ts: erlaubte Felder je Knotenart (t) und Lückenart (gap),
// damit der Prüflauf der Werkstatt Tippfehler in Feldnamen meldet. Aufruf: npx tsx scripts/gen-workshop-schema.ts
// (nach Änderungen an types.ts). Der Test server/tests/workshop-schema.test.ts ruft generateSchemaSource() auf und prüft,
// dass die Datei im Repository aktuell ist.
import ts from "typescript";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SCHEMA_FILE = path.join(root, "src/content/workshop/schema.ts");

/** Knotenarten, die Werkstatt-Vorlagen nicht verwenden dürfen (erzeugt nur die App selbst, z. B. die Gittermethode der Verfahrenswahl) bzw. nur eigene Übungen (Knobelbrett: braucht den Rätsel-Ablauf) */
const WORKSHOP_EXCLUDED_NODES = new Set(["lattice", "knobel"]);
/** Aufgaben-Felder, die nur generateTask setzt (Verfahrenswahl, src/content/methods.ts) – nicht in Vorlagen */
const WORKSHOP_EXCLUDED_TASK_KEYS = new Set(["alt", "verfahren"]);

/** Quelltext von schema.ts (ohne etwas zu schreiben) und die Zahl der Knoten- und Lückenarten */
export function generateSchemaSource(): { source: string; nodes: number; gaps: number } {
  const file = path.join(root, "src/content/types.ts");
  // gemeinsames Format (packages/luecken) und die Bausteine des Fachs
  const shared = path.join(root, "../../packages/luecken/src/content/types.ts");
  const program = ts.createProgram([shared, file], { strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, allowImportingTsExtensions: true, noEmit: true });
  const checker = program.getTypeChecker();
  const sources = [...new Set([shared, file])].map((name) => program.getSourceFile(name)!);
  const nodes = new Map<string, Set<string>>();
  const gaps = new Map<string, Set<string>>();
  const named = new Map<string, string[]>();
  // Pflichtfelder (nicht optional) und Felder der typischen Fehler (mistakes[]) je Knoten- bzw. Lückenart
  const required = new Map<string, Set<string>>();
  const mistakes = new Map<string, Set<string>>();
  // erwartete Grundform je Feld (array/string/number/boolean/object); gemischte Felder (z. B. number | NumberGap) fehlen
  const shapes = new Map<string, Map<string, string>>();
  const shapeOf = (prop: ts.Symbol): string | null => {
    const type = checker.getNonNullableType(checker.getTypeOfSymbol(prop));
    const parts = type.isUnion() ? type.types : [type];
    const kinds = new Set(parts.map((t) => checker.isArrayType(t) || checker.isTupleType(t) ? "array"
      : t.flags & (ts.TypeFlags.StringLike) ? "string"
      : t.flags & (ts.TypeFlags.NumberLike) ? "number"
      : t.flags & (ts.TypeFlags.BooleanLike) ? "boolean"
      : t.flags & ts.TypeFlags.Object ? "object" : "other"));
    return kinds.size === 1 && !kinds.has("other") ? [...kinds][0] : null;
  };

  const literalOf = (type: ts.Type, prop: string): string | null => {
    const symbol = type.getProperty(prop);
    if (!symbol) return null;
    const t = checker.getTypeOfSymbol(symbol);
    return t.isStringLiteral() ? t.value : null;
  };
  /** Felder des Elementtyps von mistakes (Liste, ggf. | undefined) */
  const mistakeProps = (part: ts.Type): string[] => {
    const symbol = part.getProperty("mistakes");
    if (!symbol) return [];
    const type = checker.getNonNullableType(checker.getTypeOfSymbol(symbol));
    const element = checker.isArrayType(type) ? checker.getTypeArguments(type as ts.TypeReference)[0] : undefined;
    if (!element) return [];
    const members = element.isUnion() ? element.types : [element];
    return [...new Set(members.flatMap((m) => checker.getPropertiesOfType(m).map((p) => p.name)))];
  };
  const collect = (type: ts.Type) => {
    const parts = type.isUnion() ? type.types : type.isIntersection() ? [type] : [type];
    for (const part of parts) {
      const symbols = checker.getPropertiesOfType(part);
      const props = symbols.map((p) => p.name);
      const needed = symbols.filter((p) => !(p.flags & ts.SymbolFlags.Optional)).map((p) => p.name);
      const t = literalOf(part, "t");
      if (t && WORKSHOP_EXCLUDED_NODES.has(t)) continue;
      const gap = literalOf(part, "gap");
      for (const [kind, map] of [[t ? `t:${t}` : null, nodes], [gap ? `gap:${gap}` : null, gaps]] as const) {
        if (!kind) continue;
        const name = kind.slice(kind.indexOf(":") + 1);
        const set = map.get(name) ?? new Set(); props.forEach((p) => set.add(p)); map.set(name, set);
        // Pflicht nur, was in jeder Fassung dieser Art Pflicht ist
        const req = required.get(kind);
        required.set(kind, req ? new Set([...req].filter((p) => needed.includes(p))) : new Set(needed));
        const sh = shapes.get(kind) ?? new Map<string, string>();
        for (const symbol of symbols) { const k = shapeOf(symbol); const prev = sh.get(symbol.name); if (k && (prev === undefined || prev === k)) sh.set(symbol.name, k); else if (prev !== undefined && prev !== k) sh.set(symbol.name, "mixed"); }
        shapes.set(kind, sh);
        const mk = mistakeProps(part);
        if (mk.length) { const m = mistakes.get(kind) ?? new Set(); mk.forEach((p) => m.add(p)); mistakes.set(kind, m); }
      }
    }
  };
  for (const source of sources) ts.forEachChild(source, (node) => {
    if ((ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      const type = checker.getTypeAtLocation(node.name);
      collect(type);
      if (["Step", "WorkedLine", "Task", "MistakeDetail", "Mistake", "FracInline", "PowInline"].includes(node.name.text)) named.set(node.name.text, checker.getPropertiesOfType(type).map((p) => p.name).filter((name) => node.name.text !== "Task" || !WORKSHOP_EXCLUDED_TASK_KEYS.has(name)));
    }
  });
  const sorted = (m: Map<string, Set<string>>) => Object.fromEntries([...m].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, [...v].sort()]));
  const out = `// ERZEUGT von scripts/gen-workshop-schema.ts aus src/content/types.ts – nicht von Hand ändern.
// Erlaubte Felder je Knotenart (t) und Lückenart (gap) für den Prüflauf der Aufgaben-Werkstatt.
export const NODE_KEYS: Record<string, readonly string[]> = ${JSON.stringify(sorted(nodes), null, 2)};
export const GAP_KEYS: Record<string, readonly string[]> = ${JSON.stringify(sorted(gaps), null, 2)};
export const NAMED_KEYS: Record<string, readonly string[]> = ${JSON.stringify(Object.fromEntries([...named].sort()), null, 2)};
/** Pflichtfelder je Art ("t:table", "gap:number") */
export const REQUIRED_KEYS: Record<string, readonly string[]> = ${JSON.stringify(sorted(required), null, 2)};
/** erwartete Grundform je Feld und Art (nur eindeutige Felder) */
export const FIELD_SHAPES: Record<string, Record<string, "array" | "string" | "number" | "boolean" | "object">> = ${JSON.stringify(Object.fromEntries([...shapes].sort(([a], [b]) => a.localeCompare(b)).map(([k, m]) => [k, Object.fromEntries([...m].filter(([, v]) => v !== "mixed").sort(([a], [b]) => a.localeCompare(b)))])), null, 2)};
/** Felder eines typischen Fehlers (mistakes[]) je Art */
export const MISTAKE_KEYS_BY_KIND: Record<string, readonly string[]> = ${JSON.stringify(sorted(mistakes), null, 2)};
`;
  return { source: out, nodes: nodes.size, gaps: gaps.size };
}

// nur beim direkten Aufruf schreiben (beim Import durch den Test nicht)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = generateSchemaSource();
  writeFileSync(SCHEMA_FILE, result.source);
  console.log(`schema.ts: ${result.nodes} Knotenarten, ${result.gaps} Lückenarten`);
}
