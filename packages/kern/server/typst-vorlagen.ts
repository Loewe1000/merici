// Gemeinsame Typst-Vorlagen der Apps (packages/kern/typst): der Gesprächsbogen (und die Codekarten, code-cards.ts) steht einmal hier, nicht je App. Die App sucht ihre
// Vorlage zuerst in server/typst/ (eigene oder ältere Vorlagen, z. B. gespraechsbogen.typ) und dann hier (templatePath in
// server/export.ts). Schriften bleiben je App (server/typst/fonts). Das Docker-Image enthält packages/ vollständig.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const KERN_TYPST_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "typst");

/** Datei einer gemeinsamen Vorlage (nur Name, kein Pfad); null, wenn es sie im Kern nicht gibt */
export function kernVorlage(name: string): string | null {
  if (!/^[a-z0-9][a-z0-9_-]*\.typ$/i.test(name)) return null;
  const file = path.join(KERN_TYPST_DIR, name);
  return fs.existsSync(file) ? file : null;
}
