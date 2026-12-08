// Schreibkonflikte in SQLite (SQLITE_BUSY/SQLITE_LOCKED samt erweiterter Codes). Im gemeinsamen Container schreiben alle Fächer
// in dieselbe Datei; wartet eine Schreibanfrage länger als busy_timeout, ist das kein Fehler des Servers, sondern Gedränge:
// Antwort 503 mit Retry-After statt 500, damit Browser und Proxy es als vorübergehend erkennen.

const BUSY = 5;
const LOCKED = 6;

/** true, wenn der Fehler ein vorübergehender Schreibkonflikt der Datenbank ist */
export function istDatenbankBesetzt(error: unknown): boolean {
  const code = (error as { errcode?: unknown } | null)?.errcode;
  if (typeof code !== "number") return false;
  const grund = code & 0xff;
  return grund === BUSY || grund === LOCKED;
}

export const BESETZT_TEXT = "Gerade ist viel los. Bitte versuch es in ein paar Sekunden nochmal.";
export const BESETZT_SEKUNDEN = 3;
