// Wächter für die Port-Vergabe der Tests mit echtem Verteiler (fach-ports.ts): Testdateien laufen parallel, ein Verteiler-Port in zwei Dateien
// ließe beide um denselben Port und denselben Block interner Fach-Ports streiten (EADDRINUSE, nur selten sichtbar). Der Test liest die Dateien
// und prüft, dass jede Datei mit eigenem Verteiler ihre Ports für sich hat.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fachPort, fachPortBasisFuer } from "./fach-ports.ts";

const DIR = path.dirname(fileURLToPath(import.meta.url));
/** Dateien, die den Verteiler nur mit PORT 0 und ohne Worker starten (Start wird vorher abgebrochen) */
const OHNE_WORKER = new Set(["ablauf.test.ts"]);

const dateien = fs.readdirSync(DIR).filter((d) => d.endsWith(".ts") && d !== "fach-ports.ts" && d !== "fach-ports.test.ts");
const quelle = (d: string) => fs.readFileSync(path.join(DIR, d), "utf8");

/** Alle Verteiler-Ports (fünfstellig, 18000 bis 18999), die eine Datei im Code nennt, also `port = 188xx`, `verteiler(dir, 188xx`, `ueMitVerteiler(188xx` und Verwandte */
function verteilerPorts(text: string): Set<number> {
  const ohneKommentare = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  return new Set([...ohneKommentare.matchAll(/(?<![\d.])18\d{3}(?![\d.])/g)].map((m) => Number(m[0])));
}

const mitVerteiler = dateien.filter((d) => quelle(d).includes('from "./fach-ports.ts"'));

test("jede Testdatei, die den Verteiler mit Workern startet, nutzt fach-ports.ts", () => {
  const ohne = dateien.filter((d) => quelle(d).includes("verteiler.mjs") && !OHNE_WORKER.has(d) && !mitVerteiler.includes(d));
  assert.deepEqual(ohne, [], "diese Dateien starten den Verteiler mit festen Fach-Ports 8801 bis 8809 und kollidieren im parallelen Lauf");
  assert.ok(mitVerteiler.length >= 2, "konto-verteiler.test.ts und merici-alle.test.ts erwartet");
});

test("kein Verteiler-Port kommt in zwei Testdateien vor", () => {
  const besitzer = new Map<number, string>();
  for (const d of mitVerteiler) {
    const ports = verteilerPorts(quelle(d));
    assert.ok(ports.size > 0, `${d} nennt keinen Verteiler-Port`);
    for (const p of ports) {
      const schon = besitzer.get(p);
      assert.ok(!schon || schon === d, `Port ${p} steht in ${schon} und in ${d}: im parallelen Lauf kollidieren beide Verteiler und ihre Fach-Blöcke`);
      besitzer.set(p, d);
    }
  }
});

test("die Fach-Blöcke aller genannten Verteiler-Ports überlappen sich nicht und liegen im erlaubten Bereich", () => {
  const ports = [...new Set(mitVerteiler.flatMap((d) => [...verteilerPorts(quelle(d))]))];
  const belegt = new Set<number>();
  for (const p of ports) {
    for (let i = 0; i < 9; i++) {
      const f = fachPort(p, i);
      assert.ok(f >= 20000 && f < 32768, `Fach-Port ${f} (Verteiler ${p}) außerhalb von 20000 bis 32767`);
      assert.ok(!belegt.has(f), `Fach-Port ${f} doppelt vergeben (Verteiler ${p})`);
      belegt.add(f);
    }
    assert.equal(fachPortBasisFuer(p), fachPort(p, 0));
  }
  assert.throws(() => fachPortBasisFuer(8801), /Verteiler-Port/);
});
