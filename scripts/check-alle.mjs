#!/usr/bin/env node
// Gesamtprüfung parallel: Kern, die Fach-Apps und der gemeinsame Teil der Sprach-Apps laufen gleichzeitig, jede Ausgabe mit Präfix.
// Am Ende eine Übersicht mit Dauer je Teil; Exit-Code ungleich 0, sobald ein Teil fehlschlägt.
// Aufruf: npm run check:alle (seriell wie früher: npm run check:alle:seriell)
// --betroffen (npm run check:betroffen): nur Apps, deren Ordner sich gegenüber origin/main geändert hat (Commits und
// Arbeitsstand, Markdown zählt nicht). Liegt eine Änderung außerhalb von apps/merici-<fach>/ (packages, Wurzel, Skripte), läuft alles.
import { execFileSync, spawn } from "node:child_process";

const APPS = ["mathe", "physik", "informatik", "musik", "deutsch", "englisch", "franzoesisch", "spanisch", "latein"];
let TEILE = [["kern", ["run", "check:kern"]], ["sprachen", ["run", "check:sprachen"]], ...APPS.map((a) => [a, ["run", `check:${a}`]])];

if (process.argv.includes("--betroffen")) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);
  const basis = git("merge-base", "HEAD", "origin/main")[0];
  const dateien = [...new Set([...git("diff", "--name-only", basis), ...git("ls-files", "--others", "--exclude-standard")])]
    .filter((d) => !d.endsWith(".md") && !d.startsWith(".claude/"));
  const app = (d) => APPS.find((a) => d.startsWith(`apps/merici-${a}/`));
  const ausserhalb = dateien.filter((d) => !app(d));
  if (ausserhalb.length) {
    console.log(`Änderungen außerhalb der Apps (${ausserhalb.slice(0, 3).join(", ")}${ausserhalb.length > 3 ? ", …" : ""}): alles wird geprüft.`);
  } else {
    const betroffen = new Set(dateien.map(app));
    TEILE = TEILE.filter(([name]) => betroffen.has(name));
    console.log(TEILE.length ? `Nur betroffene Apps: ${TEILE.map(([n]) => n).join(", ")}` : "Keine Änderungen gegenüber origin/main.");
  }
}

const start = Date.now();
const ergebnisse = await Promise.all(TEILE.map(([name, args]) => new Promise((resolve) => {
  const t0 = Date.now();
  const kind = spawn("npm", args, { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, FORCE_COLOR: "0" } });
  const zeilen = [];
  const aus = (puffer) => {
    for (const z of puffer.toString().split("\n")) if (z.trim()) { zeilen.push(z); process.stdout.write(`[${name}] ${z}\n`); }
  };
  kind.stdout.on("data", aus);
  kind.stderr.on("data", aus);
  kind.on("close", (code) => resolve({ name, code, s: (Date.now() - t0) / 1000, zeilen }));
})));

console.log("\n==== Gesamtprüfung ====");
for (const e of ergebnisse) console.log(`${e.code === 0 ? "ok    " : "FEHLER"} ${e.name.padEnd(12)} ${e.s.toFixed(0).padStart(4)} s`);
console.log(`gesamt ${((Date.now() - start) / 1000).toFixed(0)} s`);
const fehler = ergebnisse.filter((e) => e.code !== 0);
for (const e of fehler) console.log(`\n---- letzte Zeilen ${e.name} ----\n${e.zeilen.slice(-40).join("\n")}`);
process.exit(fehler.length ? 1 : 0);
