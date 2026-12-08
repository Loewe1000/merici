// Konsistente Sicherung der SQLite-Datenbank im laufenden Betrieb:
//   npx tsx --env-file-if-exists=.env ../../packages/kern/server/backup.ts [zieldatei]   (im Ordner der App, z. B. apps/merici-mathe)
// Standard-Ziel: backups/<App>-JJJJ-MM-TT-HHMM.sqlite neben der Datenbank.

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { profil } from "../src/shared/profil.ts";
import { istGesamtdatei } from "./fach-db/fach-database.ts";

const source = path.resolve(process.env.DATABASE_PATH?.trim() || `./data/${profil.key}.sqlite`);
if (!fs.existsSync(source)) {
  console.error(`Datenbank nicht gefunden: ${source}`);
  process.exit(1);
}
if (istGesamtdatei(source)) {
  // Gesamtdatei aller Fächer: eine Sicherung unter dem Namen eines Fachs enthielte die Daten aller Fächer. Werkzeug: merici-daten (sichern, fach-export).
  console.error(`${source} ist die gemeinsame Datei aller Fächer. Sicherung mit: npx tsx ../../packages/kern/scripts/merici-daten.ts sichern`);
  process.exit(1);
}
const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
const target = path.resolve(process.argv[2] ?? path.join(path.dirname(source), "backups", `${profil.slug}-${stamp}.sqlite`));
if (fs.existsSync(target)) {
  console.error(`Zieldatei existiert bereits: ${target}`);
  process.exit(1);
}
fs.mkdirSync(path.dirname(target), { recursive: true });

const db = new DatabaseSync(source, { readOnly: true });
db.prepare("VACUUM INTO ?").run(target);
db.close();
console.log(`Sicherung geschrieben: ${target}`);
