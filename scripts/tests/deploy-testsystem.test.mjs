// Tests der Schutzlogik für Produktion und Testsystem OHNE Server: ein Stub für ssh (scripts/tests/stub/ssh) schreibt jeden Befehl in eine
// Datei und antwortet mit vorgegebenen Werten. Geprüft werden: Sperre der Produktions-Skripte außerhalb von main, der Wrapper
// deploy-merici-test.sh (Mount, Port, Marke, Limits, Image-ID, Kopie-Marke, --trocken), testkopie-holen.sh, stop-merici-test.sh und
// scripts/server/testkopie-ablauf.sh (Ablaufdatum in der Vergangenheit). Nichts davon verbindet sich mit einem Server.
// node --test scripts/tests/deploy-testsystem.test.mjs   (oder npm run test --workspace packages/kern)

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUB = path.join(ROOT, "scripts/tests/stub");
const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), `merici-skript-${n}-`));

/** Einstellungen des Testsystems: ein Ordner mit deploy.test.env (und optional deploy.local.env der „Produktion“) */
function einstellungen({ testHost = "stubhost", prodHost = "stubhost", testDir = "/srv/docker/merici-test", prodDir = "/srv/docker/merici" } = {}) {
  const dir = tmp("env");
  fs.writeFileSync(path.join(dir, "deploy.test.env"), `MERICI_TEST_HOST=${testHost}\nMERICI_TEST_REMOTE_DIR=${testDir}\nMERICI_TEST_DOCKER=docker\n`);
  fs.writeFileSync(path.join(dir, "deploy.local.env"), `SCHULSERVER_HOST=${prodHost}\nMERICI_GESAMT_REMOTE_DIR=${prodDir}\n`);
  return dir;
}

/** Skript mit Stub-ssh im PATH und geräumter Umgebung starten. Liefert Ausgang, Ausgaben und die Zeilen des Stub-Protokolls. */
function lauf(skript, args = [], { env = {}, envDir = einstellungen(), cwd = ROOT } = {}) {
  const log = path.join(tmp("log"), "ssh.log");
  const basis = { PATH: `${STUB}:${process.env.PATH}`, HOME: process.env.HOME ?? "/tmp", TMPDIR: os.tmpdir(), LANG: "C.UTF-8", STUB_LOG: log, MERICI_TEST_ENV_ORDNER: envDir, MERICI_TESTKOPIE_PROD_ENV: path.join(envDir, "deploy.local.env") };
  const r = spawnSync("bash", [path.join(ROOT, "scripts", skript), ...args], { env: { ...basis, ...env }, encoding: "utf8", cwd });
  const zeilen = fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("\x01").filter(Boolean).map((z) => z.slice(z.indexOf("\t") + 1)) : [];
  return { status: r.status, out: r.stdout, err: r.stderr, zeilen, alles: r.stdout + r.stderr };
}

/** true, wenn ein Befehl den Container „merici“ (Produktion) anders als lesend (inspect, port) anspricht */
const SCHREIBT_MERICI = /\b(exec|stop|start|restart|rm|kill|update|tag|pause|unpause|cp|logs|rename|run)\s+(?:-\S+\s+(?:\S+\s+)?)*merici(?=\s|$|')|compose\s+-p\s+merici(?=\s|$)|--name\s+merici(?=\s|$)|\bimage\s+(rm|tag)\s+merici:/;
const beruehrtProduktion = (zeilen) => zeilen.filter((z) => SCHREIBT_MERICI.test(z.replace(/merici-test/g, "TESTNAME")));
const SCHREIB = /\b(mkdir|rm|mv|cp|chown|chmod|touch|tee|docker (build|tag|run|stop|update|compose))\b|>>|\bup -d\b|tar xzf/;
const schreibende = (zeilen) => zeilen.filter((z) => SCHREIB.test(z));

test("Stub-Selbsttest: kein Befehl im Standardlauf berührt merici", () => {
  const r = lauf("deploy-merici-test.sh", ["pruefen"]);
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.length > 5, "Prüfungen laufen gegen den Server (Stub)");
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.deepEqual(beruehrtProduktion(["docker exec merici node x", "sudo docker stop merici", "docker compose -p merici up", "docker rm -f merici"]).length, 4, "Muster erkennt Schreibzugriffe");
  assert.deepEqual(beruehrtProduktion(["docker inspect merici --format x", "docker port merici 8787/tcp", "docker stop merici-test", "docker exec merici-test x"]), []);
});

test("pruefen: Ordner gleich Mount von merici: Abbruch, nichts geschrieben", () => {
  const r = lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_MOUNT_GLEICH: "1" } });
  assert.equal(r.status, 1);
  assert.match(r.err, /Datenordner des Produktionscontainers/);
  assert.deepEqual(schreibende(r.zeilen), []);
});

test("pruefen: Port belegt (nicht vom Testcontainer): Abbruch; vom Testcontainer: in Ordnung", () => {
  const belegt = lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_PORT_BELEGT: "1" } });
  assert.equal(belegt.status, 1);
  assert.match(belegt.err, /belegt/);
  const eigener = lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_PORT_BELEGT: "1", STUB_TESTCONTAINER: "1" } });
  assert.equal(eigener.status, 0, eigener.alles);
});

test("pruefen: Port gleich dem veröffentlichten Port von merici: Abbruch", () => {
  const r = lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_PUBLISHED: "8795" } });
  assert.equal(r.status, 1);
  assert.match(r.err, /veröffentlichte Port des Produktionscontainers/);
  assert.equal(lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_PUBLISHED: "8787" } }).status, 0, "anderer Port von merici ist in Ordnung");
});

test("pruefen: Marke, .env, Limits, KI und Versand fehlen: jeweils Abbruch", () => {
  for (const [var_, muster] of [["STUB_MARKE", /Marke \.testinstallation/], ["STUB_ENV", /MERICI_NAME=merici-test und MERICI_PORT/], ["STUB_LIMITS", /MERICI_CPUS und MERICI_MEM/], ["STUB_KI", /KI_ANBIETER=aus/]]) {
    const r = lauf("deploy-merici-test.sh", ["pruefen"], { env: { [var_]: "0" } });
    assert.equal(r.status, 1, var_);
    assert.match(r.err, muster, var_);
    assert.deepEqual(schreibende(r.zeilen), [], `${var_}: nichts geschrieben`);
  }
});

test("Image-ID von merici nachher anders: Alarm (Ausgang 3)", () => {
  const r = lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_IMAGE_VORHER: "sha256:aaa", STUB_IMAGE_NACHHER: "sha256:bbb" } });
  assert.equal(r.status, 3);
  assert.match(r.err, /ALARM/);
  const gleich = lauf("deploy-merici-test.sh", ["pruefen"], { env: { STUB_IMAGE_VORHER: "sha256:aaa" } });
  assert.equal(gleich.status, 0);
  assert.match(gleich.out, /unverändert/);
});

test("ohne deploy.test.env: Abbruch ohne einen einzigen Serveraufruf, die Datei der Produktion wird nicht ersatzweise geladen", () => {
  const leer = tmp("leer");
  fs.writeFileSync(path.join(leer, "deploy.local.env"), "SCHULSERVER_HOST=prod\nMERICI_ALLE_HOST=prod\nMERICI_ALLE_REMOTE_DIR=/srv/docker/merici\n");
  const r = lauf("deploy-merici-test.sh", ["pruefen"], { envDir: leer });
  assert.equal(r.status, 1);
  assert.match(r.err, /deploy\.test\.env fehlt/);
  assert.deepEqual(r.zeilen, []);
});

test("geräumte Umgebung: exportierte Produktionswerte werden nicht benutzt", () => {
  const r = lauf("deploy-merici-test.sh", ["pruefen"], { env: { MERICI_ALLE_HOST: "produktionshost", MERICI_ALLE_REMOTE_DIR: "/srv/docker/merici", SCHULSERVER_HOST: "produktionshost", MERICI_REMOTE_DIR: "/x" } });
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.length > 0);
  assert.ok(r.zeilen.every((z) => !z.includes("/srv/docker/merici/") && !z.includes("/srv/docker/merici'")), "kein Befehl auf dem Produktionsordner");
});

test("--trocken alles: kein ssh, jeder Befehl gedruckt, Name immer merici-test, nichts gegen merici", () => {
  const r = lauf("deploy-merici-test.sh", ["--trocken", "alles"]);
  assert.equal(r.status, 0, r.alles);
  assert.deepEqual(r.zeilen, [], "kein Aufruf von ssh");
  const gedruckt = r.err.split("\n").filter((z) => z.startsWith("[trocken] ssh"));
  assert.ok(gedruckt.length > 10, `${gedruckt.length} gedruckte Befehle`);
  const text = r.err;
  assert.deepEqual(beruehrtProduktion(text.split("\n")), []);
  assert.match(text, /docker build -f apps\/merici-alle\/Dockerfile -t merici-test:kandidat/);
  assert.match(text, /merici-daten\.ts testkopie --ordner \/data/);
  assert.match(text, /merici-daten\.ts testkopie --pruefen/);
  assert.match(text, /--network none/);
  assert.match(text, /compose -p merici-test /);
  assert.match(text, /\.testkopie-geprueft/);
  assert.ok(!/compose -p merici /.test(text) && !/tag merici:/.test(text));
});

test("starten ohne Marke .testkopie-geprueft: Abbruch vor dem Austausch", () => {
  const r = lauf("deploy-merici-test.sh", ["starten"], { env: { STUB_MARKE_KOPIE: "0" } });
  assert.equal(r.status, 1, r.alles);
  assert.match(r.err, /testkopie-geprueft/);
  assert.ok(!r.zeilen.some((z) => /compose|docker tag/.test(z)), "kein Austausch");
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
});

test("zu wenig Platz: Abbruch vor Kopie und Bau", () => {
  const r = lauf("deploy-merici-test.sh", ["bauen"], { env: { STUB_FREI_KB: "1000", STUB_DB_KB: "270000" } });
  assert.equal(r.status, 1);
  assert.match(r.err, /Zu wenig freier Platz/);
  assert.ok(!r.zeilen.some((z) => /docker build|tar xzf/.test(z)));
});

// ---------- Sperre der Produktions-Skripte ----------

/** Kopie der Skripte in einem frischen Repo auf dem Zweig konto-einheitlich (unabhängig vom echten Zweig; es wird nichts ausgeführt außer der Sperre) */
function repoAufZweig(zweig) {
  const dir = tmp("repo");
  fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, "scripts"))) if (f.endsWith(".sh")) fs.copyFileSync(path.join(ROOT, "scripts", f), path.join(dir, "scripts", f));
  for (const app of ["merici-mathe", "merici-physik", "merici-informatik"]) {
    fs.mkdirSync(path.join(dir, "apps", app, "scripts"), { recursive: true });
    fs.copyFileSync(path.join(ROOT, "apps", app, "scripts/deploy-synology.sh"), path.join(dir, "apps", app, "scripts/deploy-synology.sh"));
  }
  spawnSync("git", ["init", "-q", "-b", zweig], { cwd: dir });
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "--allow-empty", "-m", "x"], { cwd: dir });
  return dir;
}
function inRepo(dir, rel, args = [], env = {}) {
  const log = path.join(tmp("log"), "ssh.log");
  const r = spawnSync("bash", [path.join(dir, rel), ...args], {
    cwd: dir, encoding: "utf8",
    env: { PATH: `${STUB}:${process.env.PATH}`, HOME: process.env.HOME ?? "/tmp", STUB_LOG: log, FORCE_SYNOLOGY: "1", ...env },
  });
  return { status: r.status, alles: r.stdout + r.stderr, ssh: fs.existsSync(log) };
}
const PRODUKTION = ["scripts/deploy-alle.sh", "scripts/deploy-app.sh", "scripts/deploy-merici.sh", "scripts/deploy-merici-alle.sh",
  "apps/merici-mathe/scripts/deploy-synology.sh", "apps/merici-physik/scripts/deploy-synology.sh", "apps/merici-informatik/scripts/deploy-synology.sh"];

test("Produktions-Skripte brechen auf dem Zweig konto-einheitlich ab, ohne ssh", () => {
  const dir = repoAufZweig("konto-einheitlich");
  for (const s of PRODUKTION) {
    const args = s.endsWith("deploy-app.sh") ? ["mathe"] : s.endsWith("deploy-merici.sh") ? ["umstellen"] : [];
    const r = inRepo(dir, s, args);
    assert.equal(r.status, 1, `${s}: ${r.alles}`);
    assert.match(r.alles, /Deploy nur von main/, s);
    assert.equal(r.ssh, false, `${s}: kein ssh`);
  }
  // deploy-merici.sh: auch die Modi update, pruefen, zurueck
  for (const modus of ["pruefen", "zurueck"]) assert.match(inRepo(dir, "scripts/deploy-merici.sh", [modus]).alles, /Deploy nur von main/, modus);
});

test("vergessene Variablen heben die Sperre nicht auf: MERICI_TEST_DEPLOY=1 gilt nur in deploy-merici-alle.sh, und nur mit deploy.test.env und merici-test", () => {
  const dir = repoAufZweig("konto-einheitlich");
  const test = { MERICI_TEST_DEPLOY: "1", DEPLOY_ENV: path.join(dir, "deploy.test.env"), MERICI_NAME: "merici-test" };
  for (const s of PRODUKTION.filter((x) => !x.endsWith("deploy-merici-alle.sh"))) {
    const args = s.endsWith("deploy-app.sh") ? ["mathe"] : s.endsWith("deploy-merici.sh") ? ["umstellen"] : [];
    const r = inRepo(dir, s, args, test);
    assert.match(r.alles, /Deploy nur von main/, `${s} trotz Variablen gesperrt`);
  }
  const alle = "scripts/deploy-merici-alle.sh";
  assert.match(inRepo(dir, alle, [], { MERICI_TEST_DEPLOY: "1" }).alles, /Deploy nur von main/, "ohne deploy.test.env und merici-test");
  assert.match(inRepo(dir, alle, [], { MERICI_TEST_DEPLOY: "1", DEPLOY_ENV: path.join(dir, "deploy.local.env"), MERICI_NAME: "merici-test" }).alles, /Deploy nur von main/, "mit Datei der Produktion");
  assert.match(inRepo(dir, alle, [], { MERICI_TEST_DEPLOY: "1", DEPLOY_ENV: path.join(dir, "deploy.test.env"), MERICI_NAME: "merici" }).alles, /Deploy nur von main/, "mit Namen merici");
  fs.writeFileSync(path.join(dir, "deploy.test.env"), "MERICI_ALLE_HOST=stubhost\nMERICI_ALLE_REMOTE_DIR=/srv/docker/merici-test\n");
  const durch = inRepo(dir, alle, [], { ...test, STUB_MARKE: "0" });
  assert.doesNotMatch(durch.alles, /Deploy nur von main/, "alle Bedingungen erfüllt: Sperre geht durch");
  assert.match(durch.alles, /Marke \.testinstallation/, "und der Server entscheidet (Marke fehlt: Abbruch)");
});

test("auf main laufen die Skripte durch die Sperre (nur die Sperre, nichts wird ausgeführt)", () => {
  const dir = repoAufZweig("main");
  const r = spawnSync("bash", ["-c", ". scripts/deploy-sperre.sh && deploy_nur_main && echo DURCH"], { cwd: dir, encoding: "utf8" });
  assert.match(r.stdout, /DURCH/);
  const z = repoAufZweig("konto-einheitlich");
  const s = spawnSync("bash", ["-c", ". scripts/deploy-sperre.sh && deploy_nur_main && echo DURCH"], { cwd: z, encoding: "utf8" });
  assert.equal(s.status, 1);
  assert.doesNotMatch(s.stdout, /DURCH/);
});

test("jedes Produktions-Skript ruft deploy_nur_main vor dem Laden der Einstellungen und vor dem ersten Server-Zugriff auf", () => {
  for (const s of PRODUKTION) {
    const text = fs.readFileSync(path.join(ROOT, s), "utf8").replace(/^\s*#.*$/gm, "");
    const sperre = text.indexOf("deploy_nur_main");
    assert.ok(sperre > 0, `${s}: kein deploy_nur_main`);
    const env = text.indexOf("deploy-env.sh");
    assert.ok(env < 0 || sperre < env, `${s}: Sperre nach dem Laden der Einstellungen`);
    const ssh = text.search(/\bssh\b|remote\s+"/);
    assert.ok(ssh < 0 || sperre < ssh, `${s}: Sperre nach dem ersten Serverzugriff`);
    assert.equal(spawnSync("bash", ["-n", path.join(ROOT, s)]).status, 0, `${s}: bash -n`);
  }
  for (const s of ["scripts/deploy-merici-test.sh", "scripts/testkopie-holen.sh", "scripts/stop-merici-test.sh", "scripts/server/testkopie-ablauf.sh", "scripts/deploy-sperre.sh"])
    assert.equal(spawnSync("bash", ["-n", path.join(ROOT, s)]).status, 0, `${s}: bash -n`);
});

// ---------- testkopie-holen.sh ----------

test("testkopie-holen: ohne --zustimmung läuft nichts", () => {
  const r = lauf("testkopie-holen.sh", []);
  assert.equal(r.status, 2);
  assert.deepEqual(r.zeilen, []);
});

test("testkopie-holen --trocken: kein ssh, Ablauf gedruckt, sqlite3 .backup statt exec in merici, Frist mit Eigner root", () => {
  const r = lauf("testkopie-holen.sh", ["--zustimmung", "--trocken"]);
  assert.equal(r.status, 0, r.alles);
  assert.deepEqual(r.zeilen, []);
  const text = r.err;
  assert.match(text, /sqlite3 '\/srv\/docker\/merici\/data\/merici\.sqlite'/);
  assert.match(text, /\.backup/);
  assert.match(text, /chown \$\(stat -c %u:%g \.\) merici\.sqlite/);
  assert.match(text, /\.testkopie-ablauf/);
  assert.match(text, /chown root:root \.testkopie-ablauf; chmod 0444/);
  assert.match(text, /flock/);
  assert.match(text, /docker stop merici-test/);
  assert.match(text, /docker update --restart=no merici-test/);
  const befehle = text.split("\n");
  assert.deepEqual(beruehrtProduktion(befehle), [], "kein Schreibzugriff auf den Container merici");
  assert.ok(!/docker exec merici /.test(text), "ohne --mit-exec kein exec");
});

test("testkopie-holen: nicht trocken (Stub): nur lesendes docker inspect gegen merici, Testordner geprüft, Abbruch bei falschem Ordner", () => {
  const r = lauf("testkopie-holen.sh", ["--zustimmung", "--zeitfenster-ignorieren"]);
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.length >= 2);
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.ok(r.zeilen.some((z) => /docker inspect merici/.test(z)));
  const gleich = lauf("testkopie-holen.sh", ["--zustimmung", "--zeitfenster-ignorieren"], { envDir: einstellungen({ testDir: "/srv/docker/merici" }) });
  assert.equal(gleich.status, 1);
  assert.match(gleich.err, /derselbe/);
  assert.deepEqual(gleich.zeilen, []);
  const fremd = lauf("testkopie-holen.sh", ["--zustimmung", "--zeitfenster-ignorieren"], { envDir: einstellungen({ prodHost: "anderer-server" }) });
  assert.equal(fremd.status, 1);
  assert.match(fremd.err, /nicht auf demselben Server/);
});

test("testkopie-holen --mit-exec: die eine Ausnahme ist merici-daten sichern, sonst nichts gegen merici", () => {
  const r = lauf("testkopie-holen.sh", ["--zustimmung", "--trocken", "--mit-exec"]);
  assert.equal(r.status, 0, r.alles);
  const aus = beruehrtProduktion(r.err.split("\n"));
  assert.equal(aus.length, 1);
  assert.match(aus[0], /docker exec merici node --import tsx \/repo\/packages\/kern\/scripts\/merici-daten\.ts sichern --ziel \/data\/\.testkopie-/);
});

// ---------- stop-merici-test.sh ----------

test("stop-merici-test: nur merici-test, mit Marke; --daten-loeschen entfernt data, backup, app.vorher", () => {
  const r = lauf("stop-merici-test.sh", ["--daten-loeschen"]);
  assert.equal(r.status, 0, r.alles);
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.ok(r.zeilen.some((z) => /docker stop merici-test/.test(z) && /update --restart=no merici-test/.test(z)));
  assert.ok(r.zeilen.some((z) => /rm -rf backup app\.vorher/.test(z)));
  const ohneMarke = lauf("stop-merici-test.sh", ["--daten-loeschen"], { env: { STUB_MARKE: "0" } });
  assert.equal(ohneMarke.status, 1);
  assert.ok(!ohneMarke.zeilen.some((z) => /rm -rf/.test(z)), "ohne Marke wird nichts gelöscht");
});

// ---------- scripts/server/testkopie-ablauf.sh ----------

function ablaufLauf(inhalt, { marke = true, name = "merici-test", args = [] } = {}) {
  const wurzel = tmp("ablauf");
  const dir = path.join(wurzel, "merici-test");
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  fs.mkdirSync(path.join(dir, "backup", "vor-deploy-1"), { recursive: true });
  fs.mkdirSync(path.join(dir, "app.vorher"), { recursive: true });
  fs.writeFileSync(path.join(dir, "data", "merici.sqlite"), "daten");
  fs.writeFileSync(path.join(dir, "data", "merici.sqlite-wal"), "wal");
  fs.writeFileSync(path.join(dir, "data", ".testkopie-geprueft"), "x");
  fs.writeFileSync(path.join(dir, "backup", "vor-deploy-1", "merici.sqlite"), "sicherung");
  fs.writeFileSync(path.join(dir, ".env"), `MERICI_NAME=${name}\n`);
  if (marke) fs.writeFileSync(path.join(dir, ".testinstallation"), "");
  if (inhalt !== null) fs.writeFileSync(path.join(dir, "data", ".testkopie-ablauf"), inhalt);
  const log = path.join(wurzel, "docker.log");
  fs.writeFileSync(path.join(wurzel, "docker"), fs.readFileSync(path.join(STUB, "..", "docker-stub")), { mode: 0o755 });
  const r = spawnSync("bash", [path.join(ROOT, "scripts/server/testkopie-ablauf.sh"), ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: "/tmp", TEST_DIRS: dir, DOCKER: path.join(wurzel, "docker"), STUB_LOG: log, TESTKOPIE_LOCK: path.join(wurzel, "lock") },
  });
  const docker = fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("\n").filter(Boolean) : [];
  const da = (rel) => fs.existsSync(path.join(dir, rel));
  return { status: r.status, out: r.stdout + r.stderr, docker, da, dir };
}
const heute = () => new Date().toISOString().slice(0, 10);
const tageVon = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

test("Ablauf: Ablaufdatum in der Vergangenheit: Container angehalten, data, backup und app.vorher gelöscht, Frist-Datei bleibt", () => {
  const r = ablaufLauf(tageVon(-2));
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(r.docker, ["docker stop merici-test", "docker update --restart=no merici-test"]);
  assert.ok(!r.da("data/merici.sqlite") && !r.da("data/merici.sqlite-wal") && !r.da("data/.testkopie-geprueft"));
  assert.ok(!r.da("backup") && !r.da("app.vorher"));
  assert.ok(r.da("data/.testkopie-ablauf"), "die abgelaufene Frist bleibt: ein später gestarteter Container startet nicht");
  assert.ok(r.da(".env") && r.da(".testinstallation"));
});

test("Ablauf: gestern oder Zeitpunkt in der Vergangenheit, heute und Zukunft: nur Vergangenes wird gelöscht", () => {
  assert.ok(!ablaufLauf("2020-01-01T00:00:00Z").da("data/merici.sqlite"));
  assert.ok(ablaufLauf(heute()).da("data/merici.sqlite"), "heute gilt bis Tagesende");
  assert.ok(ablaufLauf(tageVon(5)).da("data/merici.sqlite"));
  assert.ok(ablaufLauf("2099-01-01T00:00:00Z").da("data/merici.sqlite"));
});

test("Ablauf: unlesbare Frist gilt als abgelaufen", () => {
  assert.ok(!ablaufLauf("irgendwann").da("data/merici.sqlite"));
  assert.ok(!ablaufLauf("").da("data/merici.sqlite"));
});

test("Ablauf: ohne Frist-Datei, mit gültiger Frist und im Probelauf bleibt alles, docker wird nicht angerührt", () => {
  for (const r of [ablaufLauf(null), ablaufLauf(tageVon(3)), ablaufLauf(tageVon(-3), { args: ["--probelauf"] })]) {
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(r.docker, []);
    assert.ok(r.da("data/merici.sqlite") && r.da("backup") && r.da("app.vorher"));
  }
  assert.match(ablaufLauf(tageVon(-3), { args: ["--probelauf"] }).out, /Probelauf/);
});

test("Ablauf: Ordner ohne Marke .testinstallation oder mit anderem Namen wird nie angefasst (Schutz der Produktion)", () => {
  for (const r of [ablaufLauf(tageVon(-9), { marke: false }), ablaufLauf(tageVon(-9), { name: "merici" })]) {
    assert.equal(r.status, 1);
    assert.deepEqual(r.docker, []);
    assert.ok(r.da("data/merici.sqlite") && r.da("backup"));
  }
});

test("Ablauf: das Skript spricht nur den Container merici-test an", () => {
  const r = ablaufLauf(tageVon(-2));
  assert.deepEqual(beruehrtProduktion(r.docker), []);
  const quelle = fs.readFileSync(path.join(ROOT, "scripts/server/testkopie-ablauf.sh"), "utf8");
  assert.ok(!/docker[^\n]*\bmerici\b(?!-)/.test(quelle.replace(/^#.*$/gm, "")), "im Skript steht kein Befehl gegen merici");
});
