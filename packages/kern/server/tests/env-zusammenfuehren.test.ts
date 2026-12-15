// Umstieg auf den gemeinsamen Container: aus den .env der einzelnen Fächer wird eine (apps/merici-alle/env-zusammenfuehren.mjs).
// npx tsx --test packages/kern/server/tests/env-zusammenfuehren.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const WERKZEUG = path.join(ROOT, "apps/merici-alle/env-zusammenfuehren.mjs");
const { leseEnv, fuehreZusammen } = (await import(WERKZEUG)) as {
  leseEnv: (t: string) => Map<string, string>;
  fuehreZusammen: (q: Record<string, Map<string, string>>, o: { publicUrl: string; zusatz?: string[]; geheimnis?: () => string }) => { zeilen: string[]; bericht: { name: string; art: string; faecher: string[] }[] };
};
const { fachUmgebung } = (await import(path.join(ROOT, "apps/merici-alle/faecher.mjs"))) as {
  fachUmgebung: (fach: string, env: Record<string, string>, o: { publicUrl: string; hops: number; datenOrdner: string }) => Record<string, string>;
};

const MATHE = `# Kommentar
PUBLIC_URL=https://mathe.example
SESSION_SECRET=geheim-mathe
ISERV_URL=https://schule.example
OIDC_CLIENT_ID="client-mathe"
DATABASE_PATH=/data/mericimathe.sqlite
MERICIMATHE_PORT=8801
export ADMIN_ACCOUNTS=a.b
LEER=
`;
const PHYSIK = `PUBLIC_URL=https://physik.example
SESSION_SECRET=geheim-physik
ISERV_URL=https://schule.example
OIDC_CLIENT_ID="client-physik"
ANGELEKTRON_PORT=8802
ADMIN_ACCOUNTS=a.b
KI_URL=http://ki:8000
LEER=
`;

/** .env-Zeilen als Map (wie der Verteiler sie liest: der Wert bleibt roh) */
const alsEnv = (zeilen: string[]) => Object.fromEntries(leseEnv(zeilen.join("\n")));

test("Zusammenführen: Gleiches einmal, Abweichendes und Geheimnisse je Fach, Altlasten weg", () => {
  const { zeilen, bericht } = fuehreZusammen({ mathe: leseEnv(MATHE), physik: leseEnv(PHYSIK) }, { publicUrl: "https://merici.example", zusatz: ["MERICI_PORT=8790"] });
  const env = alsEnv(zeilen);
  assert.equal(env.PUBLIC_URL, "https://merici.example");
  assert.equal(env.FAECHER, "mathe,physik");
  assert.equal(env.TRUST_PROXY_HOPS, "1");
  assert.equal(env.MERICI_PORT, "8790");
  // gleich in allen Dateien → ohne Präfix
  assert.equal(env.ISERV_URL, "https://schule.example");
  assert.equal(env.ADMIN_ACCOUNTS, "a.b", "„export“ vor dem Namen zählt wie ohne");
  assert.equal(env.LEER, "");
  // verschieden oder nur in einem Fach → je Fach, Wert roh (Anführungszeichen bleiben wie in der alten Datei)
  assert.equal(env.MATHE__OIDC_CLIENT_ID, '"client-mathe"');
  assert.equal(env.PHYSIK__OIDC_CLIENT_ID, '"client-physik"');
  assert.equal(env.PHYSIK__KI_URL, "http://ki:8000");
  assert.equal(env.MATHE__KI_URL, undefined);
  // Geheimnis immer je Fach, auch wenn gleich
  assert.equal(env.MATHE__SESSION_SECRET, "geheim-mathe");
  assert.equal(env.PHYSIK__SESSION_SECRET, "geheim-physik");
  assert.equal(env.SESSION_SECRET, undefined);
  // weggelassen
  for (const n of ["DATABASE_PATH", "MERICIMATHE_PORT", "ANGELEKTRON_PORT", "MATHE__DATABASE_PATH"]) assert.equal(env[n], undefined, n);
  assert.deepEqual(bericht.filter((b) => b.art === "weggelassen").map((b) => b.name).sort(), ["ANGELEKTRON_PORT", "DATABASE_PATH", "MERICIMATHE_PORT", "PUBLIC_URL"]);
});

test("KONTO_CODE_GEHEIMNIS: ohne Wert in den Quellen ein neues, zufälliges (ohne gemeinsames SESSION_SECRET gäbe es sonst keines); vorhandenes bleibt", () => {
  const { zeilen, bericht } = fuehreZusammen({ mathe: leseEnv(MATHE), physik: leseEnv(PHYSIK) }, { publicUrl: "https://merici.example", geheimnis: () => "x".repeat(43) });
  const env = alsEnv(zeilen);
  assert.equal(env.KONTO_CODE_GEHEIMNIS, "x".repeat(43));
  assert.deepEqual(bericht.find((b) => b.name === "KONTO_CODE_GEHEIMNIS"), { name: "KONTO_CODE_GEHEIMNIS", art: "neu", faecher: [] });
  const zufall = alsEnv(fuehreZusammen({ mathe: leseEnv(MATHE) }, { publicUrl: "https://m.example" }).zeilen).KONTO_CODE_GEHEIMNIS;
  assert.ok(zufall.length >= 32, "mindestens 32 Zeichen (schalter.ts verwirft kürzere)");
  assert.notEqual(zufall, alsEnv(fuehreZusammen({ mathe: leseEnv(MATHE) }, { publicUrl: "https://m.example" }).zeilen).KONTO_CODE_GEHEIMNIS);
  const mit = leseEnv("KONTO_CODE_GEHEIMNIS=" + "g".repeat(40) + "\n");
  const env2 = alsEnv(fuehreZusammen({ mathe: mit, physik: new Map(mit) }, { publicUrl: "https://m.example" }).zeilen);
  assert.equal(env2.KONTO_CODE_GEHEIMNIS, "g".repeat(40));
});

test("Gleiches Geheimnis in beiden Fächern bleibt trotzdem je Fach (verschlüsselte Einstellungen hängen am Fach)", () => {
  const a = leseEnv("SESSION_SECRET=gleich\n");
  const { zeilen } = fuehreZusammen({ mathe: a, physik: new Map(a) }, { publicUrl: "https://m.example" });
  const env = alsEnv(zeilen);
  assert.equal(env.MATHE__SESSION_SECRET, "gleich");
  assert.equal(env.PHYSIK__SESSION_SECRET, "gleich");
});

test("Jedes Fach sieht im gemeinsamen Container genau seine alten Werte (Umgebung je Fach-Thread)", () => {
  const quellen = { mathe: leseEnv(MATHE), physik: leseEnv(PHYSIK) };
  const env = alsEnv(fuehreZusammen(quellen, { publicUrl: "https://merici.example" }).zeilen);
  for (const [fach, alt] of Object.entries(quellen)) {
    const u = fachUmgebung(fach, env, { publicUrl: "https://merici.example", hops: 1, datenOrdner: "/data" });
    for (const [k, v] of alt) {
      if (["PUBLIC_URL", "DATABASE_PATH", "TRUST_PROXY_HOPS"].includes(k) || /_PORT$/.test(k)) continue;
      assert.equal(u[k], v, `${fach}: ${k}`);
    }
    assert.equal(u.PUBLIC_URL, `https://merici.example/${fach}`);
    assert.equal(u.DATABASE_PATH, "/data/merici.sqlite");
  }
});

test("Aufruf: schreibt mit Rechten 600, überschreibt nie, gibt keine Werte aus", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "env-zus-"));
  fs.writeFileSync(path.join(dir, "mathe.env"), MATHE);
  fs.writeFileSync(path.join(dir, "physik.env"), PHYSIK);
  const ziel = path.join(dir, "neu.env");
  const lauf = (...a: string[]) => spawnSync(process.execPath, [WERKZEUG, ...a], { encoding: "utf8" });
  const args = ["--public-url", "https://merici.example", `mathe=${dir}/mathe.env`, `physik=${dir}/physik.env`, "--zusatz", "MERICI_NAME=merici"];

  const t = lauf(...args, "--trocken");
  assert.equal(t.status, 0, t.stderr);
  assert.ok(!fs.existsSync(ziel));

  const r = lauf("--ziel", ziel, ...args);
  assert.equal(r.status, 0, r.stderr);
  for (const geheim of ["geheim-mathe", "geheim-physik", "client-mathe", "schule.example", "a.b"]) assert.ok(!(r.stdout + r.stderr).includes(geheim), `Ausgabe enthält ${geheim}`);
  assert.equal(fs.statSync(ziel).mode & 0o777, 0o600);
  const inhalt = fs.readFileSync(ziel, "utf8");
  assert.match(inhalt, /^MERICI_NAME=merici$/m);
  assert.match(inhalt, /^MATHE__SESSION_SECRET=geheim-mathe$/m);

  fs.writeFileSync(ziel, "ALT=1\n");
  const nochmal = lauf("--ziel", ziel, ...args);
  assert.notEqual(nochmal.status, 0);
  assert.equal(fs.readFileSync(ziel, "utf8"), "ALT=1\n", "Ziel blieb unverändert");

  assert.notEqual(lauf("--ziel", path.join(dir, "x.env"), "--public-url", "https://merici.example/mathe", `mathe=${dir}/mathe.env`).status, 0, "Adresse mit Pfad abgelehnt");
  assert.notEqual(lauf("--ziel", path.join(dir, "y.env"), "--public-url", "https://m.example", `chemie=${dir}/mathe.env`).status, 0, "unbekanntes Fach abgelehnt");
  fs.rmSync(dir, { recursive: true, force: true });
});
