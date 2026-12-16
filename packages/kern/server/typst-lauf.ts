// Ein Typst-Lauf für PDFs mit Daten von Personen (Anmeldekarten, Druck der Verwaltung): eigenes Arbeitsverzeichnis als --root, nur mitgelieferte Schriften,
// Zeitlimit, ohne Shell. Eingaben stehen nur als Werte in daten.json, nie im Quelltext der Vorlage. Das Verzeichnis wird immer gelöscht, und im Protokoll
// des Servers stehen nur die Stellen in der Vorlage, nie die Meldung von Typst selbst (sie kann Werte aus den Daten nennen).
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { HttpError } from "./errors.ts";
import { KERN_TYPST_DIR } from "./typst-vorlagen.ts";

export interface TypstLauf {
  /** Anfang des Verzeichnisnamens und Kennung im Protokoll des Servers */
  kennung: string;
  /** Vorlagen aus packages/kern/typst; die erste wird übersetzt, die übrigen bindet sie ein */
  vorlagen: readonly [string, ...string[]];
  daten: unknown;
  fristMs: number;
  texte: { fehlt: string; fehler: string; zuLang?: string };
}

/** Reste eines abgebrochenen Prozesses: Verzeichnisse dieser Kennung, die viel älter sind als jeder Lauf */
const REST_MS = 10 * 60_000;
function raeumeReste(kennung: string): void {
  try {
    for (const name of fs.readdirSync(os.tmpdir())) {
      if (!name.startsWith(`${kennung}-`)) continue;
      const rest = path.join(os.tmpdir(), name);
      if (Date.now() - fs.statSync(rest).mtimeMs > REST_MS) fs.rmSync(rest, { recursive: true, force: true });
    }
  } catch { /* das nächste Mal */ }
}

/** Nur „datei.typ:Zeile:Spalte“ aus der Fehlerausgabe */
const stellen = (stderr: string): string => [...new Set(stderr.match(/[\w-]+\.typ:\d+:\d+/g) ?? [])].slice(0, 5).join(", ") || "ohne Stelle";

export async function typstPdf({ kennung, vorlagen, daten, fristMs, texte }: TypstLauf): Promise<Buffer> {
  raeumeReste(kennung);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `${kennung}-`));
  try {
    for (const v of vorlagen) fs.copyFileSync(path.join(KERN_TYPST_DIR, v), path.join(dir, v));
    fs.writeFileSync(path.join(dir, "daten.json"), JSON.stringify(daten), { mode: 0o600 });
    const pdf = path.join(dir, "druck.pdf");
    const args = ["compile", "--root", dir, "--font-path", path.join(KERN_TYPST_DIR, "fonts"), "--ignore-system-fonts", "--input", "daten=daten.json", path.join(dir, vorlagen[0]), pdf];
    await new Promise<void>((resolve, reject) => {
      execFile(
        process.env.TYPST_BIN || "typst", args,
        { timeout: fristMs, killSignal: "SIGKILL", maxBuffer: 1024 * 1024, env: { PATH: process.env.PATH ?? "", HOME: dir, TYPST_PACKAGE_CACHE_PATH: dir } },
        (error, _stdout, stderr) => {
          if (!error) return resolve();
          if ((error as NodeJS.ErrnoException).code === "ENOENT") return reject(new HttpError(503, texte.fehlt));
          console.error(`[${kennung}] Typst fehlgeschlagen${error.killed ? " (Zeitlimit)" : ""}: ${stellen(String(stderr))}`);
          reject(error.killed && texte.zuLang ? new HttpError(503, texte.zuLang) : new HttpError(500, texte.fehler));
        },
      );
    });
    return fs.readFileSync(pdf);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
