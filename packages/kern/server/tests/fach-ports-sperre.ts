// Sperre für Testdateien, die einen echten Verteiler mit Fach-Workern starten. Die Worker lauschen auf festen Ports (8801 bis 8804),
// die Verteiler auf festen Test-Ports (188xx). `npm run test` lässt die Dateien aber parallel laufen: ohne Sperre antwortet ein
// fremder Verteiler (404) oder ein Port ist belegt. Eine Datei nimmt die Sperre im Wurzel-`before` und gibt sie im Wurzel-`after` frei;
// eine hängengebliebene Sperre (Prozess tot) wird übernommen.

import { after, before } from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SPERRE = path.join(os.tmpdir(), "merici-fach-ports-sperre");
const PID = path.join(SPERRE, "pid");

function lebt(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

function nehmen(): boolean {
  try {
    fs.mkdirSync(SPERRE);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    let pid = NaN;
    try {
      pid = Number(fs.readFileSync(PID, "utf8"));
    } catch {
      // Eigentümer schreibt die Datei gerade erst; nur eine alte, leere Sperre ist verwaist
      try {
        if (Date.now() - fs.statSync(SPERRE).mtimeMs < 5_000) return false;
      } catch {
        return false;
      }
    }
    if (Number.isInteger(pid) && pid > 0 && lebt(pid)) return false;
    fs.rmSync(SPERRE, { recursive: true, force: true });
    return false; // im nächsten Anlauf neu versuchen (zwei Wartende dürfen sich nicht beide durchsetzen)
  }
  fs.writeFileSync(PID, String(process.pid));
  return true;
}

/** Hält die Sperre von diesem Wurzel-`before` bis zum Wurzel-`after` der Testdatei. */
export function fachPortsSperren(): void {
  before(async () => {
    const ende = Date.now() + 15 * 60_000;
    while (!nehmen()) {
      if (Date.now() > ende) throw new Error("Sperre der Fach-Ports nach 15 Minuten nicht frei");
      await new Promise((r) => setTimeout(r, 200));
    }
  });
  after(() => {
    try {
      if (fs.readFileSync(PID, "utf8") === String(process.pid)) fs.rmSync(SPERRE, { recursive: true, force: true });
    } catch {
      // schon weg
    }
  });
}
