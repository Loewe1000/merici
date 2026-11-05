// Erzeugt src/content/workshop/builtin/index.ts: alle umgestellten eingebauten Übungen (JSON-Vorlagen in diesem Ordner,
// Dateiname = Block-ID). Aufruf nach jeder neuen oder gelöschten Vorlage: npx tsx scripts/gen-builtin-templates.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../packages/luecken/src/content/workshop/builtin");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const ident = (id: string) => "t_" + id.replace(/[^A-Za-z0-9]/g, "_");
const lines = [
  "// ERZEUGT von scripts/gen-builtin-templates.ts – nicht von Hand ändern.",
  "// Eingebaute Übungen im Werkstatt-Format (JSON-Vorlagen): ersetzen den TypeScript-Generator gleicher ID (src/content/blocks/index.ts).",
  'import type { WorkshopTemplate } from "../template";',
  ...files.map((f) => `import ${ident(f.slice(0, -5))} from "./${f}";`),
  "",
  "export const builtinTemplates: Record<string, WorkshopTemplate> = {",
  ...files.map((f) => `  ${JSON.stringify(f.slice(0, -5))}: ${ident(f.slice(0, -5))} as unknown as WorkshopTemplate,`),
  "};",
  "",
];
fs.writeFileSync(path.join(dir, "index.ts"), lines.join("\n"));
console.log(`builtin/index.ts: ${files.length} Vorlagen`);
