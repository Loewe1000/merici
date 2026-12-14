// Eingabe der Passphrase für konten-export, konten-import und konten-zurueck: nie als Argument (es stünde in der Prozessliste und im Shell-Verlauf),
// sondern von der Tastatur ohne Anzeige oder mit --passphrase-stdin als erste Zeile der Standardeingabe (für Skripte und Tests; konten-test.sh
// reicht die Standardeingabe dann mit docker run -i durch). Ohne beides: Fehler, kein stilles Weitermachen mit leerem Wert.

import readline from "node:readline";
import { Writable } from "node:stream";

/** Eine Zeile von der Standardeingabe (ohne Zeilenende) */
function ersteZeile(eingabe: NodeJS.ReadableStream): Promise<string | null> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: eingabe, terminal: false });
    let fertig = false;
    rl.once("line", (z) => { fertig = true; rl.close(); resolve(z.replace(/\r$/, "")); });
    rl.once("close", () => { if (!fertig) resolve(null); });
  });
}

/** Eine Zeile von der Tastatur, ohne die Eingabe anzuzeigen */
function verdeckteZeile(frage: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let still = false;
    const aus = new Writable({
      write(chunk, _enc, cb) { if (!still) process.stderr.write(chunk); cb(); },
    });
    const rl = readline.createInterface({ input: process.stdin, output: aus, terminal: true });
    process.stderr.write(frage);
    still = true;
    rl.once("line", (z) => { still = false; process.stderr.write("\n"); rl.close(); resolve(z); });
    rl.once("close", () => { if (still) { still = false; reject(new Error("Eingabe der Passphrase abgebrochen.")); } });
  });
}

export interface PassphraseOptionen {
  /** erste Zeile der Standardeingabe lesen (--passphrase-stdin) */
  ausStdin: boolean;
  /** zweimal fragen und vergleichen (wenn die Passphrase eine neue Datei schützt) */
  bestaetigen: boolean;
  eingabe?: NodeJS.ReadableStream;
  istTty?: boolean;
}

export async function liesPassphrase(opt: PassphraseOptionen): Promise<string> {
  if (opt.ausStdin) {
    const z = await ersteZeile(opt.eingabe ?? process.stdin);
    if (z === null || z === "") throw new Error("--passphrase-stdin: die Standardeingabe enthält keine Passphrase (erste Zeile leer oder fehlt).");
    return z;
  }
  if (!(opt.istTty ?? process.stdin.isTTY)) throw new Error("Keine Passphrase: Dieser Befehl fragt sie auf der Tastatur ab (ein Terminal, z. B. ssh -t) oder liest sie mit --passphrase-stdin aus der Standardeingabe. Als Argument gibt es sie nicht.");
  const a = await verdeckteZeile("Passphrase: ");
  if (opt.bestaetigen) {
    const b = await verdeckteZeile("Passphrase noch einmal: ");
    if (a !== b) throw new Error("Die beiden Eingaben der Passphrase sind verschieden. Nichts getan.");
  }
  return a;
}
