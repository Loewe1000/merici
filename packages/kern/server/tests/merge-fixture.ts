// Testdaten für merge.test.ts: legt mit dem ECHTEN openDatabase einer App eine alte Einzeldatei an (im App-Ordner aufrufen, damit
// @app auf die App zeigt) und füllt JEDE Tabelle mit schwierigen Werten (NULL, Unicode, Anführungszeichen, Blobs, große Zahlen,
// Zahl als Text, Fremdschlüssel ins Leere). Dazu verschlüsselte Werte mit dem Geheimnis aus SECRET. Endet ohne close(), damit ein -wal liegen bleibt.
// cd apps/merici-mathe && npx tsx ../../packages/kern/server/tests/merge-fixture.ts <datei> <aiSalz> [targetVersion]

import crypto from "node:crypto";
import { secretBox } from "../secret-box.ts";

const [file, salz, version] = process.argv.slice(2);
delete process.env.MERICI_TEST_PRAEFIX;
delete process.env.MERICI_LAYOUT;
const { openDatabase } = await import("@app/server/db.ts");
const db = openDatabase(file, version ? { targetVersion: Number(version) } : {}) as unknown as import("node:sqlite").DatabaseSync;
db.exec("PRAGMA wal_autocheckpoint = 0; PRAGMA foreign_keys = OFF");

const werte = (typ: string, i: number): unknown[] => {
  const t = typ.toUpperCase();
  if (t.includes("INT")) return [i, 9007199254740991 - i, -i, 0];
  if (t.includes("REAL") || t.includes("FLOA") || t.includes("DOUB")) return [0.1 + i, -1e300, 3.141592653589793, 0];
  if (t.includes("BLOB")) return [new Uint8Array([0, 255, i, 39, 34]), new Uint8Array([]), null, new Uint8Array([1])];
  return [`wert-${i} „ä“ 'x' "y" é\u{1F600}`, String(i), "", `{"a":[${i},"b"],"c":null}`];
};

const tabellen = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'").all() as { name: string }[]).map((r) => r.name);
let gefuellt = 0;
for (const t of tabellen) {
  const spalten = (db.prepare(`PRAGMA table_xinfo("${t}")`).all() as { name: string; type: string; hidden: number }[]).filter((c) => c.hidden === 0);
  for (let i = 1; i <= 4; i++) {
    for (const variante of [0, 1, 2, 3]) {
      const vals = spalten.map((c, k) => {
        const w = werte(c.type, i * 10 + k);
        return w[(variante + k) % w.length];
      });
      try {
        db.prepare(`INSERT INTO "${t}" (${spalten.map((c) => `"${c.name}"`).join(", ")}) VALUES (${spalten.map(() => "?").join(", ")})`).run(...(vals as never[]));
        gefuellt++;
        break;
      } catch {
        /* CHECK/UNIQUE/NOT NULL: nächste Variante */
      }
    }
  }
}

// verschlüsselte Werte mit dem Geheimnis aus SECRET (wie im laufenden Fach)
const secret = process.env.SECRET ?? "";
if (secret) {
  const meta = (k: string, v: string) => db.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(k, v);
  if (process.env.GENERATED === "1") meta("generated_secret", secret);
  meta("push_vapid", secretBox(secret, "push-vapid").seal(JSON.stringify({ publicKey: "p", privateKey: "q" })));
  const has = (n: string) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE name = ?").get(n);
  if (has("app_settings")) {
    const key = Buffer.from(crypto.hkdfSync("sha256", secret, salz, "ai-keys", 32));
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv("aes-256-gcm", key, iv);
    const data = Buffer.concat([c.update("sk-test", "utf8"), c.final()]);
    const enc = ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), data.toString("base64")].join(":");
    db.prepare("INSERT OR REPLACE INTO app_settings (key, value, updated_by, updated_at) VALUES ('ai.key.chat', ?, NULL, '2026-01-01')").run(enc);
  }
  if (has("sso_providers")) db.prepare("UPDATE sso_providers SET secret_enc = ?").run(secretBox(secret, "sso-client-secret").seal("client-secret"));
}
console.log(JSON.stringify({ tabellen: tabellen.length, gefuellt }));
process.exit(0);
