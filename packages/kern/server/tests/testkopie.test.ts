// Testkopie (merici-daten testkopie): bereinigt eine Kopie der Gesamtdatei für das Testsystem.
// Die Gesamtdatei entsteht wie in merge.test.ts aus den echten Schemas aller vier Apps (merge-fixture.ts), dazu gezielt gesetzte
// Zeilen mit Versandbezug. Geprüft wird: Inventar deckt jede Tabelle jeder App ab, Positivliste leert genau die Liste, Negativtest bei
// Push-Abo oder VAPID-Schlüssel, nichts ohne gültige Frist-Datei, unbekannte Tabellen brechen ab, Testdaten stehen nach dem Lauf
// nirgends mehr in der Datei (VACUUM), Ausgabe ohne Inhalte.
// npx tsx --test packages/kern/server/tests/testkopie.test.ts

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { dateiStand, kopiere } from "../merge/dateien.ts";
import { FAECHER } from "../merge/faecher.ts";
import { objekte, tabellenHash } from "../merge/kopieren.ts";
import { ABLAUF_DATEI } from "../merge/ablauf.mjs";
import { PLATTFORM_TABELLEN, TABELLEN, VERSAND_BEHALTEN, VERSAND_SPALTEN, istSensiblerSchluessel, pruefeLeer, testkopieAusfuehren } from "../merge/testkopie.ts";
import { zusammenfuehren } from "../merge/zusammenfuehren.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const TSX = path.join(ROOT, "node_modules/.bin/tsx");
const CLI = path.join(ROOT, "packages/kern/scripts/merici-daten.ts");
const ENV = Object.fromEntries(FAECHER.map((f) => [`${f.fach.toUpperCase()}__SESSION_SECRET`, `geheim-${f.fach}`]));
const tmp = (name: string) => fs.mkdtempSync(path.join(os.tmpdir(), `merici-testkopie-${name}-`));

/** Zeichenketten, die nur in Zeilen mit Versandbezug stehen und nach dem Lauf nirgends in der Datei sein dürfen */
const SPUR = {
  endpoint: "https://push.example.invalid/ENDPUNKT-GEHEIM-4711",
  mail: "kind.geheim4711@example.invalid",
  codeHash: "CODEHASH-GEHEIM-4711",
  vapid: "VAPID-GEHEIM-4711",
  kiUrl: "https://ki.example.invalid/ANBIETER-GEHEIM-4711",
  kiKey: "KISCHLUESSEL-GEHEIM-4711",
  sso: "SSOGEHEIMNIS-GEHEIM-4711",
  mcp: "MCPHASH-GEHEIM-4711",
  login: "PASSWORTHASH-GEHEIM-4711",
};

let GRUNDLAGE = ""; // Ordner mit der fertigen Gesamtdatei samt eingesetzten Spuren, wird für jeden Test kopiert
const schemata: Record<string, Record<string, string[]>> = {};

/** Zeile mit Pflichtspalten generisch füllen, Werte aus `werte` überschreiben (nur für Tests mit abgeschalteten Fremdschlüsseln) */
function setze(db: DatabaseSync, voll: string, werte: Record<string, unknown>) {
  const spalten = (db.prepare(`PRAGMA table_xinfo("${voll}")`).all() as { name: string; type: string; hidden: number; notnull: number; dflt_value: unknown; pk: number }[]).filter((c) => c.hidden === 0);
  const namen: string[] = [];
  const vals: unknown[] = [];
  for (const c of spalten) {
    if (c.name in werte) { namen.push(c.name); vals.push(werte[c.name]); }
    else if ((c.notnull || c.pk) && c.dflt_value === null) { namen.push(c.name); vals.push(/INT|REAL|NUM/i.test(c.type) ? 1 : `x-${c.name}`); }
  }
  db.prepare(`INSERT OR REPLACE INTO "${voll}" (${namen.map((n) => `"${n}"`).join(", ")}) VALUES (${namen.map(() => "?").join(", ")})`).run(...(vals as never[]));
}

before(() => {
  const vorrat = tmp("vorrat");
  const quelle = tmp("quelle");
  for (const f of FAECHER) {
    const r = spawnSync(TSX, [path.join(ROOT, "packages/kern/server/tests/merge-fixture.ts"), path.join(quelle, f.datei), f.aiSalz], {
      cwd: path.join(ROOT, "apps", f.app),
      env: { ...process.env, SECRET: `geheim-${f.fach}`, MERICI_TEST_PRAEFIX: "" },
      encoding: "utf8",
    });
    assert.equal(r.status, 0, `${f.fach}: ${r.stderr}`);
    const p = spawnSync(TSX, [path.join(ROOT, "packages/kern/server/tests/testkopie-schema-probe.ts"), path.join(tmp("probe"), f.datei)], {
      cwd: path.join(ROOT, "apps", f.app),
      encoding: "utf8",
    });
    assert.equal(p.status, 0, `${f.fach} Schema: ${p.stderr}`);
    schemata[f.fach] = JSON.parse(p.stdout.trim().split("\n").pop()!);
  }
  zusammenfuehren({ ordner: quelle, env: ENV });
  kopiere(path.join(quelle, "merici.sqlite"), path.join(vorrat, "merici.sqlite"));
  const db = new DatabaseSync(path.join(vorrat, "merici.sqlite"));
  db.exec("PRAGMA foreign_keys = OFF");
  for (const f of FAECHER) {
    const p = (n: string) => `${f.fach}__${n}`;
    setze(db, p("push_subscriptions"), { id: `${f.fach}-ps`, user_id: "u", endpoint: SPUR.endpoint + f.fach, p256dh: "k", auth: "a" });
    setze(db, p("push_queue"), { id: `${f.fach}-pq`, user_id: "u", message_json: JSON.stringify({ t: SPUR.endpoint }) });
    setze(db, p("mail_addresses"), { user_id: `${f.fach}-mu`, email: SPUR.mail });
    setze(db, p("mail_queue"), { id: `${f.fach}-mq`, user_id: "u", to_addr: SPUR.mail });
    setze(db, p("mail_keys"), { key: SPUR.codeHash + f.fach });
    setze(db, p("login_codes"), { id: `${f.fach}-lc`, code_hash: SPUR.codeHash + f.fach });
    setze(db, p("invitations"), { id: `${f.fach}-iv`, role: "teacher", code_hash: SPUR.codeHash + f.fach + "i" });
    setze(db, p("local_logins"), { user_id: `${f.fach}-ll`, login: "admin", password_hash: SPUR.login });
    setze(db, p("sessions"), { id_hash: `${f.fach}-sess`, user_id: "u" });
    setze(db, p("oidc_flows"), { id: `${f.fach}-of`, state: "s", nonce: "n", code_verifier: "v" });
    setze(db, p("mcp_tokens"), { id: `${f.fach}-mt`, user_id: "u", token_hash: SPUR.mcp, revoked_at: null });
    setze(db, p("sso_providers"), { id: `${f.fach}-sso`, kind: "iserv", secret_enc: SPUR.sso, enabled: 1 });
    setze(db, p("meta"), { key: "push_vapid", value: SPUR.vapid });
    setze(db, p("meta"), { key: "generated_secret", value: SPUR.vapid });
    setze(db, p("meta"), { key: "push_enabled", value: "1" });
    for (const [k, v] of [["ki.config", SPUR.kiUrl], ["ki.key.chat", SPUR.kiKey], ["ai.config", SPUR.kiUrl], ["ai.key.image", SPUR.kiKey], ["ai.hint.chat", "Hinweis"], ["ki.hint.x", "Hinweis"], ["courses_open_by_default", "an"]])
      setze(db, p("app_settings"), { key: k, value: v });
  }
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  db.close();
  GRUNDLAGE = vorrat;
});
after(() => { /* temporäre Ordner liegen im System-Temp und sind klein genug */ });

/** frischer Arbeitsordner (Kopie der Grundlage), optional mit Frist-Datei */
function arbeitsordner(name: string, frist?: string): { dir: string; gesamt: string } {
  const dir = tmp(name);
  kopiere(path.join(GRUNDLAGE, "merici.sqlite"), path.join(dir, "merici.sqlite"));
  if (frist) fs.writeFileSync(path.join(dir, ABLAUF_DATEI), frist + "\n");
  return { dir, gesamt: path.join(dir, "merici.sqlite") };
}
const morgen = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const gestern = () => new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
const rohBytes = (g: string) => ["", "-wal"].map((t) => (fs.existsSync(g + t) ? fs.readFileSync(g + t) : Buffer.alloc(0))).map((b) => b.toString("latin1")).join("");
const cli = (dir: string, ...args: string[]) => spawnSync(TSX, [CLI, "testkopie", "--ordner", dir, ...args], { encoding: "utf8" });

test("Inventar: jede Tabelle jeder App hat eine Behandlung (Positivliste deckt das Schema vollständig ab)", () => {
  const unbehandelt: string[] = [];
  for (const [fach, tabellen] of Object.entries(schemata)) for (const t of Object.keys(tabellen)) if (!TABELLEN[t]) unbehandelt.push(`${fach}.${t}`);
  assert.deepEqual(unbehandelt, [], "Tabellen ohne Eintrag in TABELLEN (testkopie.ts)");
  // Spalten mit Versandbezug in „behalten“ nur mit Begründung
  const offen: string[] = [];
  for (const [fach, tabellen] of Object.entries(schemata))
    for (const [t, spalten] of Object.entries(tabellen))
      if (TABELLEN[t]?.art === "behalten")
        for (const s of spalten) if (VERSAND_SPALTEN.test(s) && !VERSAND_BEHALTEN[`${t}.${s}`]) offen.push(`${fach}.${t}.${s}`);
  assert.deepEqual(offen, [], "Spalten mit Versandbezug in einer behaltenen Tabelle ohne Begründung in VERSAND_BEHALTEN");
  // die behandelten Tabellen der Liste „leeren“ und „bereinigen“ gibt es mindestens in einer App (kein toter Eintrag nach Umbenennung)
  const vorhanden = new Set(Object.values(schemata).flatMap((t) => Object.keys(t)));
  for (const [t, b] of Object.entries(TABELLEN)) if (b.art !== "behalten") assert.ok(vorhanden.has(t), `Eintrag ${t} gibt es in keiner App mehr`);
});

test("Inventar: jeder app_settings-Schlüssel im Quelltext mit key, url, endpoint, config oder hint wird entfernt", () => {
  const funde = new Set<string>();
  const durchsuche = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === "dist" || e.name === "tests" || e.name === ".git") continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) durchsuche(p);
      else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".test.ts")) {
        for (const m of fs.readFileSync(p, "utf8").matchAll(/["'`]((?:ki|ai)\.[a-z]+(?:\.[a-zA-Z${}*]+)?)["'`]/g)) funde.add(m[1].replace(/\$\{[^}]*\}/g, "x"));
      }
    }
  };
  durchsuche(path.join(ROOT, "packages"));
  for (const a of FAECHER) durchsuche(path.join(ROOT, "apps", a.app, "server"));
  assert.ok(funde.has("ai.key.chat") && funde.has("ki.config") && funde.has("ai.config"), `Suche findet die bekannten Schlüssel (${[...funde].join(", ")})`);
  // Schlüssel ohne Versandbezug sind erlaubt (ki.anweisungen), alle übrigen müssen entfernt werden
  for (const k of funde) {
    const sensibel = /key|url|endpoint|config|hint/i.test(k);
    if (sensibel) assert.ok(istSensiblerSchluessel(k), `${k} würde nicht entfernt`);
  }
});

test("Lauf: ohne Frist-Datei oder mit abgelaufener Frist schreibt der Befehl nichts", () => {
  for (const frist of [undefined, gestern(), "kein Datum"]) {
    const { dir, gesamt } = arbeitsordner("ohne", frist);
    const vorher = dateiStand(gesamt);
    const r = cli(dir);
    assert.equal(r.status, 1, `Frist ${frist}: ${r.stdout}`);
    assert.match(r.stderr, /Nichts geändert/);
    assert.deepEqual(dateiStand(gesamt), vorher, "Datei byte-gleich");
    assert.throws(() => testkopieAusfuehren(dir, gesamt, { uid: -1 }), /Nichts geändert/);
  }
});

test("Lauf: unbekannte Tabelle bricht ab (fail-closed), Datei byte-gleich", () => {
  const { dir, gesamt } = arbeitsordner("unbekannt", morgen());
  const db = new DatabaseSync(gesamt);
  db.exec("CREATE TABLE mathe__neue_tabelle_ohne_einordnung (x TEXT)");
  db.close();
  const vorher = dateiStand(gesamt);
  const r = cli(dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /mathe__neue_tabelle_ohne_einordnung/);
  assert.deepEqual(dateiStand(gesamt), vorher);
});

test("Lauf mit gültiger Frist: leert genau die Liste, behaltene Tabellen Hash-gleich, keine Spur mehr in der Datei", () => {
  const { dir, gesamt } = arbeitsordner("lauf", morgen());
  const vorherRoh = rohBytes(gesamt);
  for (const s of Object.values(SPUR)) assert.ok(vorherRoh.includes(s), `Vorbedingung: ${s} steht in der Datei`);
  // Hashes der behaltenen Tabellen vorher
  const hashes = (g: string) => {
    const k = tmp("hash");
    kopiere(g, path.join(k, "k.sqlite"));
    const db = new DatabaseSync(path.join(k, "k.sqlite"));
    const out: Record<string, string> = {};
    for (const o of objekte(db, "main")) if (o.type === "table") {
      const voll = o.name;
      const f = FAECHER.find((x) => voll.startsWith(`${x.fach}__`));
      if (f && TABELLEN[voll.slice(f.fach.length + 2)]?.art === "behalten") out[voll] = JSON.stringify(tabellenHash(db, "main", voll));
    }
    db.close();
    return out;
  };
  const vorher = hashes(gesamt);
  assert.ok(Object.keys(vorher).length > 100);
  assert.ok(pruefeLeer(gesamt).length > 20, "Vorbedingung: Prüfung „leer“ ist rot");

  const r = cli(dir);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /Prüfung „leer“ in Ordnung/);
  assert.deepEqual(pruefeLeer(gesamt), []);
  assert.deepEqual(hashes(gesamt), vorher, "behaltene Tabellen unverändert");

  const nachher = rohBytes(gesamt);
  for (const [name, s] of Object.entries(SPUR)) assert.ok(!nachher.includes(s), `${name}: Spur steht nach dem Lauf noch in Hauptdatei oder -wal`);
  for (const wort of Object.values(SPUR)) assert.ok(!r.stdout.includes(wort) && !r.stderr.includes(wort), "Ausgabe ohne Testdaten");

  const db = new DatabaseSync(gesamt, { readOnly: true });
  for (const f of FAECHER) {
    const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
    assert.equal(n(`SELECT count(*) AS n FROM ${f.fach}__push_subscriptions`), 0);
    assert.equal(n(`SELECT count(*) AS n FROM ${f.fach}__meta WHERE key IN ('push_vapid', 'generated_secret')`), 0);
    assert.equal((db.prepare(`SELECT value FROM ${f.fach}__meta WHERE key = 'push_enabled'`).get() as { value: string }).value, "0");
    const keys = (db.prepare(`SELECT key FROM ${f.fach}__app_settings`).all() as { key: string }[]).map((x) => x.key);
    assert.ok(keys.includes("courses_open_by_default"), "harmlose Einstellung bleibt");
    assert.ok(!keys.some((k) => /^(ki|ai)\.(config|key|hint)/.test(k)), `KI-Einstellungen entfernt (${f.fach})`);
    assert.equal(n(`SELECT count(*) AS n FROM ${f.fach}__mcp_tokens WHERE revoked_at IS NULL OR token_hash NOT LIKE 'widerrufen:%'`), 0);
    assert.equal(n(`SELECT count(*) AS n FROM ${f.fach}__sso_providers WHERE secret_enc IS NOT NULL OR enabled <> 0`), 0);
  }
  assert.equal((db.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
  db.close();
  // zweiter Lauf ändert nichts mehr
  const r2 = cli(dir);
  assert.equal(r2.status, 0, r2.stderr);
});

test("Negativtest: vorhandenes Push-Abo oder VAPID-Schlüssel machen die Prüfung „leer“ rot (auch nach dem Lauf)", () => {
  const { dir, gesamt } = arbeitsordner("negativ", morgen());
  assert.equal(cli(dir).status, 0);
  assert.equal(cli(dir, "--pruefen").status, 0, "sauber: grün");
  for (const [was, sql] of [
    ["Push-Abo", `INSERT INTO physik__push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at) VALUES ('n1', 'u', 'https://x.invalid/e', 'k', 'a', '2026-01-01')`],
    ["VAPID", `INSERT INTO informatik__meta (key, value) VALUES ('push_vapid', 'x')`],
    ["push_enabled an", `UPDATE mathe__meta SET value = '1' WHERE key = 'push_enabled'`],
    ["KI-Schlüssel", `INSERT INTO musik__app_settings (key, value, updated_by, updated_at) VALUES ('ai.key.chat', 'x', NULL, '2026-01-01')`],
    ["KI-Anbieter", `INSERT INTO mathe__app_settings (key, value, updated_by, updated_at) VALUES ('ai.config', 'x', NULL, '2026-01-01')`],
    ["KI-Hinweis", `INSERT INTO physik__app_settings (key, value, updated_by, updated_at) VALUES ('ki.hint.chat', 'x', NULL, '2026-01-01')`],
  ] as const) {
    const db = new DatabaseSync(gesamt);
    db.exec("PRAGMA foreign_keys = OFF");
    const vorher = pruefeLeer(gesamt).length;
    db.exec(sql);
    assert.ok(pruefeLeer(gesamt).length > vorher, `${was}: Prüfung bleibt grün`);
    const r = cli(dir, "--pruefen");
    assert.equal(r.status, 1, `${was}: ${r.stdout}`);
    assert.match(r.stdout, /ROT/);
    db.close();
    assert.equal(cli(dir).status, 0, "ein erneuter Lauf macht es wieder grün");
    assert.deepEqual(pruefeLeer(gesamt), []);
  }
});

test("Prüfung „leer“ schreibt nichts", () => {
  const { dir, gesamt } = arbeitsordner("lesen");
  const vorher = dateiStand(gesamt);
  const r = cli(dir, "--pruefen");
  assert.equal(r.status, 1);
  assert.deepEqual(dateiStand(gesamt), vorher);
});

test("Plattform-Tabelle merici_meta ist eingeordnet, Liste ohne Doppelungen", () => {
  assert.deepEqual(PLATTFORM_TABELLEN, ["merici_meta"]);
  assert.ok(Object.keys(TABELLEN).length > 90);
});
