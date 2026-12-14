// Für testkopie.test.ts: öffnet eine Datenbank mit dem ECHTEN openDatabase einer App (im App-Ordner aufrufen) und gibt Tabellen
// samt Spaltennamen als JSON aus (nur Struktur, keine Inhalte). So deckt der Inventar-Test jede Tabelle jeder App ab.
// cd apps/merici-mathe && npx tsx ../../packages/kern/server/tests/testkopie-schema-probe.ts <datei>

const [file] = process.argv.slice(2);
delete process.env.MERICI_TEST_PRAEFIX;
delete process.env.MERICI_LAYOUT;
const { openDatabase } = await import("@app/server/db.ts");
const db = openDatabase(file) as unknown as import("node:sqlite").DatabaseSync;
const tabellen = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
const aus: Record<string, string[]> = {};
for (const t of tabellen) aus[t] = (db.prepare(`PRAGMA table_xinfo("${t}")`).all() as { name: string; hidden: number }[]).filter((c) => c.hidden === 0).map((c) => c.name);
console.log(JSON.stringify(aus));
db.close();
process.exit(0);
