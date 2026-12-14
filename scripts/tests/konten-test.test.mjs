// Tests von scripts/konten-test.sh (Betrieb des Kontos im Testsystem) OHNE Server: Der Stub für ssh (scripts/tests/stub/ssh) schreibt jeden
// Befehl in eine Datei und antwortet mit vorgegebenen Werten. Geprüft werden die Negativfälle (Name merici, Ordner gleich Mount von merici,
// Port gleich dem Port von merici, Marke fehlt, .env falsch, Argumente mit Shell-Zeichen, Befehle außerhalb der Liste) und dass in keinem
// Modus je ein Befehl den Container „merici“ anders als lesend (inspect, port) anspricht. Nichts davon verbindet sich mit einem Server.
// node --test scripts/tests/konten-test.test.mjs   (oder npm run test --workspace packages/kern)

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUB = path.join(ROOT, "scripts/tests/stub");
const SKRIPT = path.join(ROOT, "scripts/konten-test.sh");
const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), `merici-konten-${n}-`));

function einstellungen({ testDir = "/srv/docker/merici-test" } = {}) {
  const dir = tmp("env");
  fs.writeFileSync(path.join(dir, "deploy.test.env"), `MERICI_TEST_HOST=stubhost\nMERICI_TEST_REMOTE_DIR=${testDir}\nMERICI_TEST_DOCKER=docker\n`);
  return dir;
}

/** Skript mit Stub-ssh im PATH und geräumter Umgebung starten. Liefert Ausgang, Ausgaben und die Zeilen des Stub-Protokolls. */
function lauf(args = [], { env = {}, envDir = einstellungen() } = {}) {
  const log = path.join(tmp("log"), "ssh.log");
  const basis = { PATH: `${STUB}:${process.env.PATH}`, HOME: process.env.HOME ?? "/tmp", TMPDIR: os.tmpdir(), LANG: "C.UTF-8", STUB_LOG: log, MERICI_TEST_ENV_ORDNER: envDir };
  const r = spawnSync("bash", [SKRIPT, ...args], { env: { ...basis, ...env }, encoding: "utf8", cwd: ROOT });
  const zeilen = fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("\x01").filter(Boolean).map((z) => z.slice(z.indexOf("\t") + 1)) : [];
  return { status: r.status, out: r.stdout, err: r.stderr, zeilen, alles: r.stdout + r.stderr };
}

/** Befehl, der den Container „merici“ (Produktion) anders als lesend (inspect, port) anspricht; der Name des Tests wird vorher ausgeblendet */
const SCHREIBT_MERICI = /\b(exec|stop|start|restart|rm|kill|update|tag|pause|unpause|cp|logs|rename|run)\s+(?:-\S+\s+(?:\S+\s+)?)*merici(?=\s|$|')|compose\s+-p\s+merici(?=\s|$)|--name\s+merici(?=\s|$)|\bimage\s+(rm|tag)\s+merici:/;
const beruehrtProduktion = (zeilen) => zeilen.filter((z) => SCHREIBT_MERICI.test(z.replace(/merici-test[a-z0-9-]*/g, "TESTNAME")));
const SCHREIB = /\b(mkdir|rm|mv|cp|chown|chmod|touch|tee|docker (build|tag|run|stop|start|update|exec|compose))\b|>>|\bup -d\b|tar xzf/;
const schreibende = (zeilen) => zeilen.filter((z) => SCHREIB.test(z));
const TOOL = "node --import tsx /repo/packages/kern/scripts/merici-daten.ts";

test("Stub-Selbsttest: das Muster erkennt Schreibzugriffe auf merici und lässt lesende und die des Testsystems durch", () => {
  assert.equal(beruehrtProduktion(["docker exec merici node x", "sudo docker stop merici", "docker compose -p merici up", "docker rm -f merici", "docker run --rm -v a:b merici node"]).length, 5);
  assert.deepEqual(beruehrtProduktion(["docker inspect merici --format x", "docker port merici 8787/tcp", "docker stop merici-test", "docker exec merici-test x", "docker exec merici-test2 x"]), []);
});

test("pruefen: Schutzprüfungen laufen gegen den Server, nichts wird geschrieben, merici unverändert", () => {
  const r = lauf(["pruefen"]);
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.length > 5);
  assert.deepEqual(schreibende(r.zeilen), []);
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.match(r.out, /Produktionscontainer „merici“ unverändert/);
});

test("Name merici: Abbruch vor jedem Serveraufruf", () => {
  for (const modus of [["pruefen"], ["live", "konten-sperren", "--person", "mathe:x"], ["stillstand", "konten-verknuepfen"]]) {
    const r = lauf(["--name", "merici", ...modus]);
    assert.equal(r.status, 1, r.alles);
    assert.match(r.err, /Der Name „merici“ ist die Produktion/);
    assert.deepEqual(r.zeilen, [], "kein ssh");
  }
});

test("andere Namen: nur merici-… mit Kleinbuchstaben; alles andere bricht vor dem Server ab", () => {
  for (const name of ["", "mericimathe", "Merici-test", "merici-", "merici-test; rm -rf /", "merici-test$(x)", "andere", "merici test"]) {
    const r = lauf(["--name", name, "pruefen"]);
    assert.notEqual(r.status, 0, `Name „${name}“`);
    assert.deepEqual(r.zeilen, [], `Name „${name}“: kein ssh`);
  }
  const ok = lauf(["--name", "merici-test2", "pruefen"]);
  assert.equal(ok.status, 0, ok.alles);
  assert.ok(ok.zeilen.some((z) => z.includes("merici-test2")), "der übergebene Name wird benutzt");
  assert.deepEqual(beruehrtProduktion(ok.zeilen), []);
});

test("Ordner gleich dem Mount von merici: Abbruch, nichts geschrieben", () => {
  for (const modus of [["pruefen"], ["live", "konten-sperren", "--person", "mathe:x"], ["stillstand", "konten-zurueck"]]) {
    const r = lauf(modus, { env: { STUB_MOUNT_GLEICH: "1" } });
    assert.equal(r.status, 1, r.alles);
    assert.match(r.err, /Datenordner des Produktionscontainers/);
    assert.deepEqual(schreibende(r.zeilen), []);
    assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  }
});

test("Ordner: Wurzel und Systemordner, relative Pfade und .. werden lokal abgelehnt; ein Ordner ohne Marke auf dem Server auch", () => {
  for (const o of ["/", "/data", "/srv/docker", "relativ", "/srv/../etc", "/srv/x y"]) {
    const r = lauf(["--ordner", o, "pruefen"]);
    assert.equal(r.status, 1, `Ordner „${o}“: ${r.alles}`);
    assert.deepEqual(r.zeilen, [], `Ordner „${o}“: kein ssh`);
  }
  // der Ordner der Produktion trägt keine Marke .testinstallation
  const r = lauf(["--ordner", "/srv/docker/merici", "pruefen"], { env: { STUB_MARKE: "0" } });
  assert.equal(r.status, 1);
  assert.match(r.err, /Marke \.testinstallation/);
  assert.deepEqual(schreibende(r.zeilen), []);
});

test("Port gleich dem veröffentlichten Port von merici: Abbruch; anderer Port von merici ist in Ordnung; Port-Parameter muss zur .env passen", () => {
  const r = lauf(["pruefen"], { env: { STUB_PUBLISHED: "8795" } });
  assert.equal(r.status, 1);
  assert.match(r.err, /veröffentlichte Port des Produktionscontainers/);
  assert.equal(lauf(["pruefen"], { env: { STUB_PUBLISHED: "8787" } }).status, 0);
  const falsch = lauf(["--port", "9999", "pruefen"]);
  assert.equal(falsch.status, 1);
  assert.match(falsch.err, /passt nicht zur \.env/);
  assert.equal(lauf(["--port", "8795", "pruefen"]).status, 0, "passender Port");
  assert.equal(lauf(["--port", "abc", "pruefen"]).status, 1);
  // der Port, den man übergibt, gilt nicht als Freibrief: ist er der von merici, wird er abgelehnt, auch wenn die .env ihn nennt
  const gleich = lauf(["--port", "8795", "pruefen"], { env: { STUB_PUBLISHED: "8795" } });
  assert.equal(gleich.status, 1);
});

test("Marke fehlt, .env ohne Name und Port: Abbruch in jedem Modus, kein Befehl gegen einen Container", () => {
  for (const [var_, muster] of [["STUB_MARKE", /Marke \.testinstallation/], ["STUB_ENV", /MERICI_NAME=merici-test und MERICI_PORT/]]) {
    for (const modus of [["pruefen"], ["live", "konten-sperren", "--person", "mathe:x"], ["stillstand", "konten-verknuepfen"]]) {
      const r = lauf(modus, { env: { [var_]: "0" } });
      assert.equal(r.status, 1, `${var_} ${modus[0]}`);
      assert.match(r.err, muster);
      assert.deepEqual(schreibende(r.zeilen), [], `${var_} ${modus[0]}: nichts geschrieben`);
    }
  }
});

test("live: docker exec nur gegen den Testcontainer, Befehl und Argumente unverändert, merici nie berührt, kein Anhalten", () => {
  const r = lauf(["live", "konten-trennen", "--fach", "mathe", "--user", "abc-123"]);
  assert.equal(r.status, 0, r.alles);
  const ex = r.zeilen.filter((z) => /docker exec/.test(z));
  assert.equal(ex.length, 1);
  assert.equal(ex[0], `docker exec merici-test ${TOOL} konten-trennen --fach mathe --user abc-123 --ordner /data`);
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.ok(!r.zeilen.some((z) => /docker (stop|start|run)/.test(z)), "im Modus live wird nichts angehalten");
  for (const befehl of ["konten-zusammenfuehren", "konten-sperren", "konten-entsperren", "konten-bereinigen", "konten-protokoll", "konten-abmeldungen-anwenden", "checkpoint"]) {
    const x = lauf(["--name", "merici-test2", "live", befehl]);
    assert.equal(x.status, 0, `${befehl}: ${x.alles}`);
    assert.ok(x.zeilen.some((z) => z === `docker exec merici-test2 ${TOOL} ${befehl} --ordner /data`), befehl);
    assert.deepEqual(beruehrtProduktion(x.zeilen), [], befehl);
  }
});

test("Befehle und Argumente: nur aus der Liste des Modus, nie ein Shell-Zeichen; alles vor dem ersten Serveraufruf", () => {
  const abgelehnt = [
    ["live", "konten-verknuepfen"], // Stillstand-Befehl im Modus live
    ["live", "konten-zurueck"],
    ["live", "sub-messung"],
    ["live", "zusammenfuehren"],
    ["live", "inventar; rm -rf /"],
    ["stillstand", "konten-sperren"], // Live-Befehl im Modus stillstand
    ["stillstand", "heraus"],
    ["live"],
    ["stillstand"],
    ["live", "konten-sperren", "--person", "mathe:x; docker stop merici"],
    ["live", "konten-sperren", "--person", "$(docker stop merici)"],
    ["live", "konten-sperren", "--person", "a b"],
    ["live", "konten-sperren", "--person", "`id`"],
    ["live", "konten-sperren", "--person", "a|b"],
    ["live", "konten-sperren", "--person", "a>b"],
    ["live", "konten-sperren", "--person", "'a'"],
  ];
  for (const a of abgelehnt) {
    const r = lauf(a);
    assert.equal(r.status, 2, `${a.join(" ")}: ${r.alles}`);
    assert.deepEqual(r.zeilen, [], `${a.join(" ")}: kein ssh`);
  }
});

test("stillstand: Container anhalten, zweites Gefäß ohne Netz mit demselben Datenordner, in jedem Fall wieder starten, Probe; merici nie berührt", () => {
  const r = lauf(["stillstand", "konten-verknuepfen", "--trocken-lauf"]);
  assert.equal(r.status, 0, r.alles);
  const ablauf = r.zeilen.find((z) => /docker stop merici-test/.test(z));
  assert.ok(ablauf, "ein Befehl mit dem ganzen Ablauf");
  const stop = ablauf.indexOf("docker stop merici-test");
  const run = ablauf.indexOf("docker run --rm");
  const start = ablauf.indexOf("docker start merici-test");
  assert.ok(stop >= 0 && stop < run && run < start, "Reihenfolge: stop, run, start");
  assert.match(ablauf, /--network none/);
  assert.match(ablauf, /-v "\$PWD\/data:\/data"/);
  assert.match(ablauf, new RegExp(`konten-verknuepfen --trocken-lauf --ordner /data`));
  assert.match(ablauf, /rc=\$\?\n\s+docker start/, "der Rückgabewert wird gemerkt, der Start folgt auch nach einem Fehler");
  assert.match(ablauf, /Health\.Status/);
  assert.match(ablauf, /exit \$rc/);
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.match(r.out, /Produktionscontainer „merici“ unverändert/);
});

test("stillstand --trocken: kein ssh, jeder Befehl gedruckt, nichts gegen merici", () => {
  const r = lauf(["--trocken", "stillstand", "konten-export", "--datei", "export.bin"]);
  assert.equal(r.status, 0, r.alles);
  assert.deepEqual(r.zeilen, [], "kein Aufruf von ssh");
  const gedruckt = r.err.split("\n").filter((z) => z.startsWith("[trocken] ssh"));
  assert.ok(gedruckt.length >= 5, `${gedruckt.length} gedruckte Befehle`);
  assert.deepEqual(beruehrtProduktion(r.err.split("\n")), []);
  assert.match(r.err, /docker stop merici-test/);
  assert.match(r.err, /konten-export --datei export\.bin --ordner \/data/);
});

test("Image-ID von merici nachher anders: Alarm (Ausgang 3), auch wenn der Befehl selbst gelungen ist", () => {
  const r = lauf(["live", "konten-protokoll"], { env: { STUB_IMAGE_VORHER: "sha256:aaa", STUB_IMAGE_NACHHER: "sha256:bbb" } });
  assert.equal(r.status, 3);
  assert.match(r.err, /ALARM/);
});

test("ohne deploy.test.env: Abbruch ohne einen einzigen Serveraufruf; die Datei der Produktion wird nicht ersatzweise geladen", () => {
  const leer = tmp("leer");
  fs.writeFileSync(path.join(leer, "deploy.local.env"), "SCHULSERVER_HOST=prod\nMERICI_GESAMT_REMOTE_DIR=/srv/docker/merici\n");
  const r = lauf(["pruefen"], { envDir: leer });
  assert.equal(r.status, 1);
  assert.match(r.err, /deploy\.test\.env fehlt/);
  assert.deepEqual(r.zeilen, []);
});

test("geräumte Umgebung: exportierte Produktionswerte werden nicht benutzt", () => {
  const r = lauf(["live", "konten-protokoll"], { env: { MERICI_TEST_REMOTE_DIR: "/srv/docker/merici", MERICI_TEST_HOST: "produktionshost", SCHULSERVER_HOST: "produktionshost", MERICI_GESAMT_REMOTE_DIR: "/srv/docker/merici", MERICI_NAME: "merici" } });
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.length > 0);
  assert.ok(r.zeilen.every((z) => !z.includes("/srv/docker/merici/") && !z.includes("/srv/docker/merici'")), "kein Befehl auf dem Produktionsordner");
  assert.ok(!r.alles.includes("produktionshost"));
});

test("das Skript kennt keinen Produktionsmodus und lädt nie deploy.local.env", () => {
  const text = fs.readFileSync(SKRIPT, "utf8").replace(/^\s*#.*$/gm, "");
  assert.equal(spawnSync("bash", ["-n", SKRIPT]).status, 0, "bash -n");
  assert.doesNotMatch(text, /deploy\.local\.env/);
  assert.doesNotMatch(text, /MERICI_GESAMT_|NAME=merici\b(?!-)/);
  assert.doesNotMatch(text, /\b(update|umstellen)\)/, "keine Produktionsmodi");
  // jeder docker-Aufruf mit merici ohne -test ist lesend
  const zeilen = text.split("\n").filter((z) => /docker[^\n]*\bmerici\b(?!-)/.test(z) || /\$DOCKER (inspect|port) merici\b/.test(z));
  for (const z of zeilen) assert.match(z, /\$DOCKER (inspect|port) merici /, `nur lesend: ${z.trim()}`);
});

test("Matrix: über alle Modi, Namen und Fehlerfälle berührt kein einziger Befehl den Container merici", () => {
  const alle = [];
  for (const name of ["merici-test", "merici-test2"]) {
    for (const modus of [["pruefen"], ["live", "konten-sperren", "--person", "mathe:x"], ["live", "checkpoint"], ["stillstand", "konten-zurueck"], ["stillstand", "konten-verknuepfen"], ["stillstand", "konten-abmeldungen-anwenden", "--trocken"]]) {
      for (const env of [{}, { STUB_MARKE: "0" }, { STUB_ENV: "0" }, { STUB_MOUNT_GLEICH: "1" }, { STUB_PUBLISHED: "8795" }, { STUB_IMAGE_NACHHER: "sha256:zzz" }, { STUB_PORT_BELEGT: "1" }]) {
        const r = lauf(["--name", name, ...modus], { env });
        alle.push(...r.zeilen);
        assert.deepEqual(beruehrtProduktion(r.zeilen), [], `${name} ${modus.join(" ")} ${JSON.stringify(env)}`);
      }
    }
  }
  assert.ok(alle.length > 100, `${alle.length} Befehle geprüft`);
  assert.ok(alle.some((z) => /docker (exec|stop) merici-test/.test(z)));
  assert.ok(alle.every((z) => !/docker (exec|stop|start|run|rm|update) merici( |$)/.test(z)));
});
