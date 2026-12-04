// Ein Skript für ein Fach des gemeinsamen Containers ausführen, mit derselben Umgebung wie dessen Server
// (Datenbank, Adresse mit Fach, FACH__-Variablen). Aufruf im Container:
//   docker exec -it merici node fach.mjs mathe admin-reset-password <anmeldename> [--stdin]
//   docker exec merici node fach.mjs informatik vapid-keys
// Skripte: die Dateien in packages/kern/scripts (ohne Endung).

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ALLE, fachUmgebung } from "./faecher.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "../..");
const SKRIPTE = path.join(REPO, "packages", "kern", "scripts");

const [fach, skript, ...rest] = process.argv.slice(2);
const vorhanden = fs.existsSync(SKRIPTE) ? fs.readdirSync(SKRIPTE).filter((d) => d.endsWith(".ts") && !d.endsWith(".test.ts")).map((d) => d.slice(0, -3)) : [];
if (!fach || !ALLE[fach] || !skript) {
  console.error(`Aufruf: node fach.mjs <${Object.keys(ALLE).join("|")}> <skript> [argumente]`);
  console.error(`Skripte: ${vorhanden.join(", ")}`);
  process.exit(2);
}
if (!vorhanden.includes(skript)) {
  console.error(`✗ Unbekanntes Skript „${skript}“. Möglich: ${vorhanden.join(", ")}`);
  process.exit(2);
}

const env = process.env;
const port = Number(env.PORT ?? 8787);
const umgebung = fachUmgebung(fach, env, {
  publicUrl: (env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, ""),
  hops: Math.max(0, Number.parseInt(env.TRUST_PROXY_HOPS ?? "1", 10) || 0),
  datenOrdner: env.DATA_DIR ?? "/data",
});
const ergebnis = spawnSync(path.join(REPO, "node_modules", ".bin", "tsx"), [path.join(SKRIPTE, `${skript}.ts`), ...rest], {
  cwd: path.join(REPO, "apps", ALLE[fach].app),
  env: umgebung,
  stdio: "inherit",
});
if (ergebnis.error) console.error(`✗ ${ergebnis.error.message}`);
process.exit(ergebnis.status ?? 1);
