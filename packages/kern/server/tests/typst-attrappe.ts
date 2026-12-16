// Druck-Tests ohne Typst: ein kleines Programm statt Typst (TYPST_BIN) hebt die Daten des letzten Laufs auf und schreibt eine leere PDF-Datei. Dazu ein eigener
// Ordner für temporäre Dateien, damit sich prüfen lässt, dass kein Lauf etwas liegen lässt. `echtesTypst` für die Tests mit echten PDFs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const echtesTypst = (() => { try { execFileSync(process.env.TYPST_BIN || "typst", ["--version"], { stdio: "ignore" }); return true; } catch { return false; } })();
export const seitenZahl = (pdf: Uint8Array): number => (Buffer.from(pdf).toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

const setze = (name: string, wert: string | undefined) => { if (wert === undefined) delete process.env[name]; else process.env[name] = wert; };

/** `art`: „attrappe“ (Daten aufheben), „fehler“ (Typst scheitert), „echt“ (nur der eigene temporäre Ordner) */
export async function mitTypst<T>(art: "attrappe" | "fehler" | "echt", lauf: (t: { daten: () => any; laeufe: () => number; reste: () => string[] }) => Promise<T>): Promise<T> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), "druck-test-"));
  const tmp = path.join(ordner, "tmp"), daten = path.join(ordner, "daten.json"), zaehler = path.join(ordner, "laeufe"), programm = path.join(ordner, "typst");
  fs.mkdirSync(tmp);
  fs.writeFileSync(programm, `#!/bin/sh\necho 1 >> '${zaehler}'\nfor x in "$@"; do ziel="$x"; done\ncp "$(dirname "$ziel")/daten.json" '${daten}'\n${art === "fehler" ? "echo 'error: \"Geheimer Text\" uebersicht-bogen.typ:3:4' >&2; exit 1" : "printf '%%PDF-1.7 /Type /Page ' > \"$ziel\""}\n`, { mode: 0o755 });
  const alt = { TYPST_BIN: process.env.TYPST_BIN, TMPDIR: process.env.TMPDIR };
  if (art !== "echt") process.env.TYPST_BIN = programm;
  process.env.TMPDIR = tmp;
  try {
    return await lauf({
      daten: () => JSON.parse(fs.readFileSync(daten, "utf8")), laeufe: () => (fs.existsSync(zaehler) ? fs.readFileSync(zaehler, "utf8").trim().split("\n").length : 0),
      reste: () => fs.readdirSync(tmp).filter((n) => n.startsWith("uebersichtdruck-")),
    });
  } finally {
    for (const [k, v] of Object.entries(alt)) setze(k, v);
    fs.rmSync(ordner, { recursive: true, force: true });
  }
}
