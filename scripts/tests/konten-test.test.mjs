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
    ["live", "konten-verknuepfen", "--ausfuehren"],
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
  assert.match(ablauf, /rc=\$\?\n\s+docker wait "\$GEF"[^\n]*\n\s+docker start/, "der Rückgabewert wird gemerkt, nach dem Ende des Gefäßes folgt der Start auch nach einem Fehler");
  assert.ok(ablauf.indexOf("trap '' HUP PIPE") >= 0 && ablauf.indexOf("trap '' HUP PIPE") < stop, "abgerissene Verbindung hält den Ablauf nicht an");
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

// ---------------------------------------------------------------------------------------------------------------------------------
// Paket 5b: Export, Import, Rückweg und Wiederanwenden im Stillstand des TESTcontainers (Name und Ordner aus deploy.test.env und den Parametern)

const BEFEHLE_5B = [
  ["konten-export", "--datei", "konten-export-x.enc"],
  ["konten-import", "--datei", "konten-export-x.enc", "--trocken"],
  ["konten-zurueck", "--export", "konten-export-x.enc", "--ausfuehren"],
  ["konten-wiederanwenden", "--ausfuehren"],
];
const ablaufVon = (zeilen) => zeilen.find((z) => /docker stop merici-test/.test(z) || /docker stop [a-z0-9-]+/.test(z));

test("5b im Stillstand: jeder Befehl hält nur den Testcontainer an, wechselt in den Testordner aus deploy.test.env, hängt dessen data ein und startet wieder", () => {
  for (const name of ["merici-test", "merici-test2"]) {
    for (const befehl of BEFEHLE_5B) {
      const r = lauf(["--name", name, "stillstand", ...befehl], { envDir: einstellungen({ testDir: "/srv/docker/testsystem-b" }) });
      assert.equal(r.status, 0, `${name} ${befehl[0]}: ${r.alles}`);
      const ablauf = ablaufVon(r.zeilen);
      assert.ok(ablauf, `${name} ${befehl[0]}: Ablauf vorhanden`);
      assert.match(ablauf, /cd '\/srv\/docker\/testsystem-b'/, "Ordner aus deploy.test.env");
      assert.ok(!ablauf.includes("/srv/docker/merici'") && !/cd '[^']*\/merici'/.test(ablauf), "nie der Ordner der Produktion");
      const stop = ablauf.indexOf(`docker stop ${name} `);
      const run = ablauf.indexOf("docker run --rm");
      const start = ablauf.indexOf(`docker start ${name} `);
      assert.ok(stop >= 0 && stop < run && run < start, `${name} ${befehl[0]}: stop, run, start`);
      assert.match(ablauf, /--network none/);
      assert.match(ablauf, /-v "\$PWD\/data:\/data"/);
      assert.match(ablauf, new RegExp(`${befehl.join(" ").replace(/[.]/g, "\\.")} --ordner /data`));
      assert.match(ablauf, new RegExp(`inspect ${name} --format '\\{\\{\\.Config\\.Image\\}\\}'`), "Image des Testcontainers");
      assert.deepEqual(beruehrtProduktion(r.zeilen), [], `${name} ${befehl[0]}`);
      assert.ok(r.zeilen.every((z) => !/docker (exec|stop|start|run|rm|update) merici( |$)/.test(z)));
      assert.match(r.out, /Produktionscontainer „merici“ unverändert/);
    }
  }
});

test("5b im Stillstand: der /data-Mount des Testcontainers muss der eingehängte Ordner sein, sonst kein stop", () => {
  const r = lauf(["stillstand", "konten-wiederanwenden", "--ausfuehren"]);
  const ablauf = ablaufVon(r.zeilen);
  const pruefung = ablauf.indexOf("readlink -f");
  assert.ok(pruefung >= 0, "Prüfung des Mounts im Ablauf");
  assert.ok(pruefung < ablauf.indexOf("docker stop merici-test"), "die Prüfung kommt vor dem Anhalten");
  assert.match(ablauf, /inspect merici-test --format '\{\{range \.Mounts\}\}\{\{if eq \.Destination "\/data"\}\}/);
  assert.match(ablauf, /es wird nichts angehalten/);
});

test("Flags von docker run: ohne Terminal keine, --passphrase-stdin gibt -i, --tty gibt -i -t; ssh bekommt die Standardeingabe nur beim letzten Aufruf", () => {
  const run = (zeilen) => ablaufVon(zeilen).match(/docker run --rm ([^\n]*?)--network none/)?.[1];
  assert.equal(run(lauf(["stillstand", "konten-export"]).zeilen), "");
  assert.equal(run(lauf(["stillstand", "konten-export", "--passphrase-stdin"]).zeilen), "-i ");
  assert.equal(run(lauf(["--tty", "stillstand", "konten-export"]).zeilen), "-i -t ");
  assert.equal(run(lauf(["--tty", "stillstand", "konten-import", "--datei", "konten-export-x.enc", "--passphrase-stdin"]).zeilen), "-i -t ");
  const x = lauf(["live", "konten-export", "--passphrase-stdin"]);
  assert.ok(x.zeilen.includes(`docker exec -i merici-test ${TOOL} konten-export --passphrase-stdin --ordner /data`));
  // die Passphrase darf nie in einem ssh-Aufruf, im Skript-Text oder im Protokoll stehen: sie kommt nur über die Standardeingabe
  const text = fs.readFileSync(SKRIPT, "utf8");
  assert.match(text, /ssh -n -o BatchMode=yes "\$HOST" "\$@"/, "Prüfaufrufe lesen die Standardeingabe nicht mit");
  assert.equal((text.match(/remote_ein "/g) ?? []).length, 2, "nur der Ablauf und docker exec bekommen die Standardeingabe");
});

test("Passphrase läuft über die Standardeingabe durch das Skript bis zum letzten ssh-Aufruf, ohne in einem Befehl zu stehen", () => {
  const log = path.join(tmp("log"), "ssh.log");
  const eingang = path.join(tmp("ein"), "stdin.txt");
  const basis = { PATH: `${STUB}:${process.env.PATH}`, HOME: process.env.HOME ?? "/tmp", TMPDIR: os.tmpdir(), LANG: "C.UTF-8", STUB_LOG: log, STUB_STDIN: eingang, MERICI_TEST_ENV_ORDNER: einstellungen() };
  for (const modus of [["stillstand"], ["live"]]) {
    fs.rmSync(eingang, { force: true });
    const r = spawnSync("bash", [SKRIPT, ...modus, "konten-import", "--datei", "konten-export-x.enc", "--trocken", "--passphrase-stdin"], { env: basis, encoding: "utf8", cwd: ROOT, input: "geheime-passphrase-zum-test\n" });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!fs.readFileSync(log, "utf8").includes("geheime-passphrase"), `${modus[0]}: nicht in den Befehlen`);
    assert.ok(!(r.stdout + r.stderr).includes("geheime-passphrase"), `${modus[0]}: nicht in der Ausgabe`);
    // beim letzten ssh-Aufruf kommt sie an, und zwar genau einmal (die Prüfaufrufe davor laufen mit ssh -n und bekommen nichts)
    assert.equal(fs.readFileSync(eingang, "utf8"), "geheime-passphrase-zum-test\n", `${modus[0]}: die Passphrase kommt beim letzten ssh an`);
  }
});

const ZURUECK = ["stillstand", "konten-zurueck", "--ausfuehren"];
const nichtsAngehalten = (r) => !r.zeilen.some((z) => /docker (stop|run|start)/.test(z));

test("konten-zurueck --ausfuehren: bricht vor dem Anhalten ab, wenn KONTO_SCHICHT=an gilt; Trockenlauf, Trockenmodus und andere Befehle ungeprüft", () => {
  const r = lauf(ZURUECK, { env: { STUB_SCHICHT: "an" } });
  assert.equal(r.status, 1, r.alles);
  assert.match(r.err, /KONTO_SCHICHT ist in merici-test oder seiner \.env noch „an“/);
  assert.ok(nichtsAngehalten(r), "nichts angehalten");
  assert.deepEqual(beruehrtProduktion(r.zeilen), []);
  assert.ok(r.zeilen.some((z) => /KONTO_SCHICHT/.test(z) && /inspect merici-test /.test(z)), "der Testcontainer wird gefragt, nicht merici");
  // Schicht aus: läuft
  const aus = lauf(ZURUECK);
  assert.equal(aus.status, 0, aus.alles);
  assert.ok(aus.zeilen.some((z) => /docker stop merici-test/.test(z)));
  // Trockenlauf von konten-zurueck (ohne --ausfuehren) und andere Befehle fragen nicht nach der Schicht
  for (const a of [["stillstand", "konten-zurueck"], ["stillstand", "konten-export"], ["stillstand", "konten-verknuepfen", "--ausfuehren"]]) {
    const x = lauf(a, { env: { STUB_SCHICHT: "an" } });
    assert.equal(x.status, 0, `${a.join(" ")}: ${x.alles}`);
    assert.ok(!x.zeilen.some((z) => /KONTO_SCHICHT/.test(z)), `${a.join(" ")} fragt nicht`);
  }
  // --trocken: nichts wird gefragt oder ausgeführt
  const t = lauf(["--trocken", ...ZURUECK], { env: { STUB_SCHICHT: "an" } });
  assert.equal(t.status, 0, t.alles);
  assert.deepEqual(t.zeilen, []);
});

// Die Werte, die schalter.ts als „an“ liest (Menge AN), stehen dort im Quelltext: der Test liest sie von dort, damit Skript und Code nicht auseinanderlaufen
const WERTE_AN = (() => {
  const quelle = fs.readFileSync(path.join(ROOT, "packages/kern/server/konto/schalter.ts"), "utf8");
  const m = quelle.match(/const AN = new Set\(\[([^\]]*)\]\)/);
  assert.ok(m, "Menge AN in schalter.ts gefunden");
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
})();

test("Schicht: jede Schreibweise der Menge AN aus schalter.ts bricht ab (Groß- und Kleinschreibung, Leerzeichen, Anführungszeichen, export, Kommentarrest), in der .env wie im Container", () => {
  assert.ok(WERTE_AN.length >= 6 && WERTE_AN.includes("1") && WERTE_AN.includes("true") && WERTE_AN.includes("on"), WERTE_AN.join(","));
  const schreibweisen = [];
  for (const w of WERTE_AN) {
    const gross = w.toUpperCase();
    schreibweisen.push(`KONTO_SCHICHT=${w}`, `KONTO_SCHICHT=${gross}`, `KONTO_SCHICHT=${w[0].toUpperCase()}${w.slice(1)}`, `KONTO_SCHICHT="${w}"`, `KONTO_SCHICHT='${w}'`,
      `KONTO_SCHICHT = ${w}  `, `KONTO_SCHICHT=${w} # Kommentar`, `KONTO_SCHICHT="${w}" # Kommentar`, `export KONTO_SCHICHT=${w}`, `  export   KONTO_SCHICHT="${gross}"`, `KONTO_SCHICHT=${w}\\r`);
  }
  for (const zeile of schreibweisen) {
    for (const ort of ["STUB_SCHICHT_ENV", "STUB_SCHICHT_CONTAINER"]) {
      const r = lauf(ZURUECK, { env: { [ort]: zeile } });
      assert.equal(r.status, 1, `${ort}: „${zeile}“ muss abbrechen: ${r.alles}`);
      assert.match(r.err, /noch „an“/, zeile);
      assert.ok(nichtsAngehalten(r), `${ort}: „${zeile}“: vor dem Anhalten abgebrochen`);
      assert.deepEqual(beruehrtProduktion(r.zeilen), []);
    }
  }
});

test("Schicht: Werte außerhalb der Menge AN, auskommentierte und fremde Zeilen halten nicht auf; bei Wiederholung gilt die letzte Zeile; bei beiden Orten reicht einer", () => {
  const frei = ["KONTO_SCHICHT=aus", "KONTO_SCHICHT=", "KONTO_SCHICHT=0", "KONTO_SCHICHT=false", "KONTO_SCHICHT=nein", "KONTO_SCHICHT=off", "KONTO_SCHICHT=\"\"",
    "# KONTO_SCHICHT=an", "KONTO_SCHICHT=# an", "MERICI_KONTO_SCHICHT=an", "KONTO_SCHICHT_X=an", "KONTO_SCHICHT=an#x", "KONTO_SCHICHT=ansonsten",
    "KONTO_SCHICHT=an\\nKONTO_SCHICHT=aus", "KONTO_SCHICHT=1\\nKONTO_SCHICHT=\"AUS\" # wieder aus"];
  for (const zeile of frei) {
    for (const ort of ["STUB_SCHICHT_ENV", "STUB_SCHICHT_CONTAINER"]) {
      const r = lauf(ZURUECK, { env: { [ort]: zeile } });
      assert.equal(r.status, 0, `${ort}: „${zeile}“ darf nicht aufhalten: ${r.alles}`);
      assert.ok(r.zeilen.some((z) => /docker stop merici-test/.test(z)), zeile);
    }
  }
  // spätere Zeile gewinnt auch in der anderen Richtung
  const r = lauf(ZURUECK, { env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=aus\\nKONTO_SCHICHT=true" } });
  assert.equal(r.status, 1, r.alles);
  // einer der beiden Orte genügt
  assert.equal(lauf(ZURUECK, { env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=aus", STUB_SCHICHT_CONTAINER: "KONTO_SCHICHT=1" } }).status, 1);
  assert.equal(lauf(ZURUECK, { env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=on", STUB_SCHICHT_CONTAINER: "KONTO_SCHICHT=aus" } }).status, 1);
  assert.equal(lauf(ZURUECK, { env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=aus", STUB_SCHICHT_CONTAINER: "KONTO_SCHICHT=aus" } }).status, 0);
});

test("Schicht: lässt sich der Container oder die .env nicht lesen, bricht das Skript ab, statt anzuhalten (nicht lesbar heißt nicht aus)", () => {
  for (const fehler of ["container", "env"]) {
    const r = lauf(ZURUECK, { env: { STUB_SCHICHT_FEHLER: fehler } });
    assert.equal(r.status, 1, `${fehler}: ${r.alles}`);
    assert.match(r.err, /nicht lesbar/);
    assert.ok(nichtsAngehalten(r), `${fehler}: nichts angehalten`);
  }
});

test("Schicht: der Server liefert nur Zeilen KONTO_SCHICHT, nie die ganze Umgebung des Containers; die Auswertung liegt im Skript", () => {
  const r = lauf(ZURUECK);
  const fragen = r.zeilen.filter((z) => /KONTO_SCHICHT/.test(z));
  assert.equal(fragen.length, 2, "ein Zugriff auf die Umgebung des Containers, einer auf die .env");
  assert.ok(fragen.every((z) => /grep -E/.test(z)), "gefiltert auf dem Server");
  assert.ok(fragen.some((z) => z.includes("/srv/docker/merici-test/.env")), "die .env des Testordners");
});

test("Testcontainer richtig adressiert: Name, Ordner und .env kommen aus --name und deploy.test.env, in der Schichtprüfung wie im Ablauf, nie merici", () => {
  for (const name of ["merici-test", "merici-test2"]) {
    const r = lauf(["--name", name, ...ZURUECK], { envDir: einstellungen({ testDir: "/srv/docker/testsystem-b" }), env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=aus" } });
    assert.equal(r.status, 0, `${name}: ${r.alles}`);
    const schicht = r.zeilen.filter((z) => /KONTO_SCHICHT/.test(z));
    assert.ok(schicht.some((z) => z.includes(`inspect ${name} `)), `${name}: Container in der Schichtprüfung`);
    assert.ok(schicht.some((z) => z.includes("'/srv/docker/testsystem-b/.env'")), `${name}: .env des Testordners`);
    assert.ok(schicht.every((z) => !/inspect merici[ ']/.test(z) && !z.includes("/srv/docker/merici/")), `${name}: nie merici`);
    const ablauf = ablaufVon(r.zeilen);
    assert.match(ablauf, /cd '\/srv\/docker\/testsystem-b'/);
    assert.ok(ablauf.includes(`docker stop ${name} `) && ablauf.includes(`docker start ${name} `) && ablauf.includes(`inspect ${name} --format`));
    assert.deepEqual(beruehrtProduktion(r.zeilen), [], name);
    // bricht die Schichtprüfung ab, bleibt auch der Testcontainer unberührt
    const ab = lauf(["--name", name, ...ZURUECK], { envDir: einstellungen({ testDir: "/srv/docker/testsystem-b" }), env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=1" } });
    assert.equal(ab.status, 1);
    assert.ok(nichtsAngehalten(ab) && ab.err.includes(`in ${name} oder seiner .env`));
  }
});

test("live: konten-export erlaubt; Import, Rückweg und Wiederanwenden nur als Trockenlauf, ihre Echtläufe nur im Stillstand", () => {
  assert.equal(lauf(["live", "konten-export"]).status, 0);
  assert.equal(lauf(["live", "konten-import", "--datei", "konten-export-x.enc", "--trocken"]).status, 0);
  assert.equal(lauf(["live", "konten-zurueck"]).status, 0);
  assert.equal(lauf(["live", "konten-wiederanwenden"]).status, 0);
  for (const a of [["live", "konten-import", "--datei", "konten-export-x.enc"], ["live", "konten-zurueck", "--ausfuehren"], ["live", "konten-wiederanwenden", "--ausfuehren"], ["live", "konten-zurueck", "--export", "konten-export-x.enc", "--ausfuehren", "--ohne-sicherung"]]) {
    const r = lauf(a);
    assert.equal(r.status, 2, `${a.join(" ")}: ${r.alles}`);
    assert.deepEqual(r.zeilen, [], `${a.join(" ")}: kein ssh`);
  }
  // Argumente der 5b-Befehle: nie Shell-Zeichen, auch die Passphrase gibt es nicht als Argument mit Sonderzeichen
  const r = lauf(["stillstand", "konten-export", "--datei", "x;rm"]);
  assert.equal(r.status, 2);
  assert.deepEqual(r.zeilen, []);
});

test("Matrix 5b: über alle Modi, Namen und Fehlerfälle berührt kein Befehl merici anders als lesend", () => {
  const alle = [];
  for (const name of ["merici-test", "merici-test2"]) {
    for (const modus of [["stillstand", ...BEFEHLE_5B[0]], ["stillstand", ...BEFEHLE_5B[1]], ["stillstand", ...BEFEHLE_5B[2]], ["stillstand", ...BEFEHLE_5B[3]], ["live", "konten-export", "--passphrase-stdin"], ["live", "konten-wiederanwenden"]]) {
      for (const env of [{}, { STUB_MARKE: "0" }, { STUB_ENV: "0" }, { STUB_MOUNT_GLEICH: "1" }, { STUB_PUBLISHED: "8795" }, { STUB_IMAGE_NACHHER: "sha256:zzz" }, { STUB_SCHICHT: "an" }]) {
        const r = lauf(["--name", name, ...modus], { env });
        alle.push(...r.zeilen);
        assert.deepEqual(beruehrtProduktion(r.zeilen), [], `${name} ${modus.join(" ")} ${JSON.stringify(env)}`);
      }
    }
  }
  assert.ok(alle.length > 100);
  const r = lauf(["--name", "merici", "stillstand", "konten-zurueck", "--ausfuehren"]);
  assert.equal(r.status, 1);
  assert.deepEqual(r.zeilen, []);
});
