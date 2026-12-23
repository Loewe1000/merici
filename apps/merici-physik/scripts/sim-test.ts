// Selbsttests der Simulationen ohne den großen Aufgaben-Selbsttest.
//   npx tsx scripts/sim-test.ts            alle Simulations-Selbsttests
//   npx tsx scripts/sim-test.ts <kurs>     nur kurse.selftest und die Selbsttests im Ordner des Kurses (Kurs-id, Sim-id oder Ordnername)
// Endet mit Fehlercode 1, wenn etwas fehlschlägt.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { KURSE } from "../src/sim/kurse";
import { runKurseSelftest } from "../src/sim/kurse.selftest";

type Fail = (where: string, message: string) => void;

const sim = fileURLToPath(new URL("../src/sim/", import.meta.url));
const fehler: string[] = [];
const fail: Fail = (wo, was) => { fehler.push(`${wo}: ${was}`); };

/** alle run…Selftest-Funktionen einer Datei ausführen */
async function lauf(datei: string, ausser: (name: string) => boolean = () => false) {
  const modul = await import(pathToFileURL(datei).href) as Record<string, unknown>;
  for (const [name, f] of Object.entries(modul)) {
    if (!/^run\w*Selftest$/.test(name) || typeof f !== "function" || ausser(name)) continue;
    console.log(`… ${name}`);
    (f as (fail: Fail) => void)(fail);
  }
}

const testsIn = (ordner: string) => readdirSync(ordner).filter((n) => n.endsWith(".selftest.ts")).map((n) => join(ordner, n));
const ordnerListe = readdirSync(sim, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => join(sim, e.name));

async function alle() {
  const sammel = join(sim, "sim.selftest.ts");
  await lauf(sammel);
  // was die Sammeldatei noch nicht aufruft
  const aufgerufen = readFileSync(sammel, "utf8");
  for (const datei of [sim, ...ordnerListe].flatMap(testsIn)) if (datei !== sammel) await lauf(datei, (name) => aufgerufen.includes(`${name}(`));
}

async function einer(name: string) {
  const kurs = KURSE.find((k) => k.id === name || k.sim === name);
  const ordner = [name, kurs?.id, kurs?.sim].find((n) => n && existsSync(join(sim, n)));
  if (!kurs && !ordner) throw new Error(`Unbekannt: „${name}“. Kurse: ${KURSE.map((k) => k.id).join(", ")}`);
  console.log("… runKurseSelftest");
  runKurseSelftest(fail);
  const dateien = ordner ? testsIn(join(sim, ordner)) : [];
  for (const datei of dateien) await lauf(datei);
  if (!dateien.length) console.log(`Kein eigener Selbsttest im Ordner von „${name}“: Seine Prüfungen stehen in den gemeinsamen Dateien, dafür ohne Argument aufrufen.`);
}

const wahl = process.argv[2];
(wahl ? einer(wahl) : alle()).then(() => {
  if (fehler.length) {
    console.error(`\n${fehler.length} Fehler:\n${fehler.map((f) => "  " + f).join("\n")}`);
    process.exit(1);
  }
  console.log("\nSimulations-Selbsttests bestanden.");
}).catch((e: unknown) => { console.error(e); process.exit(1); });
