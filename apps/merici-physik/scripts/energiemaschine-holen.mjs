// Holt das Spiel „Energiemaschine“ aus seinem eigenen Projekt: node scripts/energiemaschine-holen.mjs <Ordner des Projekts>
// Kopiert app.js, geruest.js, alles, was sie einbinden, und die Stile nach src/sim/energiemaschine/spiel. Diese Dateien hier nicht von Hand ändern,
// sondern im Spiel-Projekt (Schnittstelle: Kommentar über starteSpiel in app.js). Die .d.ts-Dateien gehören zu Merici und bleiben.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const quelle = process.argv[2] && path.resolve(process.argv[2], "src");
if (!quelle || !fs.existsSync(path.join(quelle, "geruest.js"))) { console.error("Aufruf: node scripts/energiemaschine-holen.mjs <Ordner des Projekts Energiemaschine>"); process.exit(1); }
const ziel = fileURLToPath(new URL("../src/sim/energiemaschine/spiel/", import.meta.url));

const offen = ["app.js", "geruest.js"];
const dateien = new Set(offen);
for (const datei of offen) {
  for (const [, ort] of fs.readFileSync(path.join(quelle, datei), "utf8").matchAll(/^\s*(?:import|export)\b[^'"]*?from\s*['"](\.[^'"]+)['"]/gm)) {
    const neu = path.posix.join(path.posix.dirname(datei), ort);
    if (!dateien.has(neu)) { dateien.add(neu); offen.push(neu); }
  }
}
for (const alt of fs.readdirSync(ziel, { recursive: true })) if (/\.(js|css)$/.test(alt)) fs.rmSync(path.join(ziel, alt));
for (const datei of [...dateien, "styles.css"]) {
  fs.mkdirSync(path.dirname(path.join(ziel, datei)), { recursive: true });
  fs.copyFileSync(path.join(quelle, datei), path.join(ziel, datei));
}
console.log(`${dateien.size + 1} Dateien übernommen.`);
