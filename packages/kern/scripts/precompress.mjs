// Komprimiert die gebauten Dateien einer Oberfläche einmalig (Brotli + gzip), damit der Node-Server sie ohne Rechenzeit
// ausliefert (serveStatic mit precompressed). Aufruf nach dem Vite-Build: node ../../packages/kern/scripts/precompress.mjs dist
// Nur Textformate ab 1 KB; Schriften (woff2), Bilder und Ähnliches sind schon komprimiert. Eine Datei bleibt unkomprimiert, wenn
// die Kompression nichts spart.

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.resolve(process.argv[2] ?? "dist");
const TEXT = new Set([".html", ".js", ".mjs", ".css", ".svg", ".json", ".webmanifest", ".txt", ".xml", ".wasm"]);
const MIN = 1024;
// Brotli-Stufe 10 statt 11: beim 20-MB-Bundle von Mathe halb so lange (9 s statt 20 s lokal), nur 2 % größer (4,50 statt 4,42 MB)
const QUALITY = 10;

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(file);
    else yield file;
  }
}

if (!fs.existsSync(root)) {
  console.error(`precompress: ${root} fehlt (zuerst vite build).`);
  process.exit(1);
}

let files = 0, raw = 0, br = 0;
for (const file of walk(root)) {
  const ext = path.extname(file).toLowerCase();
  if (!TEXT.has(ext)) continue;
  const data = fs.readFileSync(file);
  if (data.length < MIN) continue;
  const brotli = zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: QUALITY, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
  const gzip = zlib.gzipSync(data, { level: 9 });
  // veraltete Fassungen einer früheren Kompression entfernen
  for (const suffix of [".br", ".gz"]) fs.rmSync(file + suffix, { force: true });
  if (brotli.length < data.length) fs.writeFileSync(file + ".br", brotli);
  if (gzip.length < data.length) fs.writeFileSync(file + ".gz", gzip);
  files++; raw += data.length; br += Math.min(brotli.length, data.length);
}
console.log(`precompress: ${files} Dateien, ${(raw / 1e6).toFixed(1)} MB → ${(br / 1e6).toFixed(1)} MB (Brotli)`);
