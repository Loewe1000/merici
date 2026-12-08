// Für merge.test.ts: öffnet eine Datenbank mit dem ECHTEN openDatabase einer App (im App-Ordner aufrufen) und gibt je Tabelle die
// Zeilenzahl aus (Namen ohne Präfix), dazu foreign_key_check und den Fingerabdruck des Geheimnisses. So ist geprüft, dass das Fach
// die Gesamtdatei wirklich liest und seine Schema-Schritte darauf laufen.
// cd apps/merici-mathe && npx tsx ../../packages/kern/server/tests/merge-app-probe.ts <datei>

import crypto from "node:crypto";

const [file] = process.argv.slice(2);
delete process.env.MERICI_TEST_PRAEFIX;
const { openDatabase, resolveSecret } = await import("@app/server/db.ts");
const db = openDatabase(file) as unknown as import("node:sqlite").DatabaseSync;
const tabellen = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'").all() as { name: string }[]).map((r) => r.name);
const zeilen: Record<string, number> = {};
for (const t of tabellen) zeilen[t] = (db.prepare(`SELECT count(*) AS n FROM "${t}"`).get() as { n: number }).n;
const fk = (db.prepare("PRAGMA foreign_key_check").all() as unknown[]).length;
const secret = resolveSecret(db as never, process.env.SESSION_SECRET || undefined);
console.log(JSON.stringify({ art: db.constructor.name, zeilen, fk, geheimnis: crypto.createHash("sha256").update(secret).digest("hex").slice(0, 12) }));
db.close();
