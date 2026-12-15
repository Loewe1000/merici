// Tests von scripts/konten-produktion.sh (Konto-Werkzeuge in der Produktion, Aufruf über scripts/deploy-merici.sh konten …) OHNE Server: Der
// Stub für ssh (scripts/tests/stub/ssh) schreibt jeden Befehl in eine Datei und antwortet mit vorgegebenen Werten. Geprüft werden die
// Schutzprüfungen (Aufruf nur über deploy-merici.sh, Mount, laufender Container, Liste der Befehle, Shell-Zeichen, Echtläufe nur im Stillstand,
// Schicht beim Rückweg, Zustimmung, Image-ID) und die Reihenfolge im Stillstand (Sperren, anhalten, sichern, Befehl, starten, Probe).
// node --test scripts/tests/konten-produktion.test.mjs   (oder npm run test --workspace packages/kern)

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUB = path.join(ROOT, "scripts/tests/stub");
const SKRIPT = path.join(ROOT, "scripts/konten-produktion.sh");
const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), `merici-kprod-${n}-`));

/** Skript mit Stub-ssh im PATH, ohne Terminal; Zustimmung nur über MERICI_KONTEN_ZUSTIMMUNG */
function lauf(args = [], { env = {} } = {}) {
  const log = path.join(tmp("log"), "ssh.log");
  const basis = {
    PATH: `${STUB}:${process.env.PATH}`, HOME: process.env.HOME ?? "/tmp", TMPDIR: os.tmpdir(), LANG: "C.UTF-8", STUB_LOG: log, STUB_MOUNT_GLEICH: "1",
    HOST: "stubhost", NEU: "/srv/docker/merici", NAME: "merici", DOCKER: "docker", MERICI_KONTEN_AUS_DEPLOY: "1",
  };
  const r = spawnSync("bash", [SKRIPT, ...args], { env: { ...basis, ...env }, encoding: "utf8", cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], detached: true });
  const zeilen = fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("\x01").filter(Boolean).map((z) => z.slice(z.indexOf("\t") + 1)) : [];
  return { status: r.status, out: r.stdout, err: r.stderr, zeilen, alles: r.stdout + r.stderr };
}
const JA = { MERICI_KONTEN_ZUSTIMMUNG: "merici" };
const SCHREIB = /\bdocker (stop|start|run|exec|rm|update|compose)\b/;
const schreibende = (zeilen) => zeilen.filter((z) => SCHREIB.test(z));

test("nur über deploy-merici.sh: ohne Marke Abbruch vor jedem Serveraufruf", () => {
  const r = lauf(["pruefen"], { env: { MERICI_KONTEN_AUS_DEPLOY: "" } });
  assert.equal(r.status, 2, r.alles);
  assert.deepEqual(r.zeilen, []);
});

test("pruefen: Schutzprüfungen gegen den Server, nichts geschrieben", () => {
  const r = lauf(["pruefen"]);
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.some((z) => z.includes("UMGESTELLT")));
  assert.deepEqual(schreibende(r.zeilen), []);
  assert.match(r.out, /Image von „merici“ unverändert/);
});

test("Schutzprüfungen: Mount falsch, Container läuft nicht: Abbruch ohne Schreibzugriff", () => {
  for (const env of [{ STUB_MOUNT_GLEICH: "0" }, { STUB_LAEUFT: "false" }]) {
    const r = lauf(["stillstand", "konten-verknuepfen", "--ausfuehren"], { env: { ...env, ...JA } });
    assert.equal(r.status, 1, r.alles);
    assert.deepEqual(schreibende(r.zeilen), []);
  }
});

test("Befehle: nur aus der Liste, ohne Shell-Zeichen, ohne --ordner; Echtläufe von verknuepfen, zurueck, wiederanwenden und import nur im Stillstand", () => {
  const faelle = [
    ["live", "rm", "-rf"],
    ["live", "konten-sperren", "--person", "x;id"],
    ["live", "konten-sperren", "--ordner", "/etc"],
    ["live", "konten-verknuepfen", "--ausfuehren"],
    ["live", "konten-zurueck", "--ausfuehren"],
    ["live", "konten-wiederanwenden", "--ausfuehren"],
    ["live", "konten-import", "--datei", "x.enc"],
    ["stillstand", "konten-sperren", "--person", "p"],
  ];
  for (const f of faelle) {
    const r = lauf(f, { env: JA });
    assert.equal(r.status, 2, `${f.join(" ")}: ${r.alles}`);
    assert.deepEqual(r.zeilen, [], `${f.join(" ")}: kein Serveraufruf`);
  }
});

test("Zustimmung: ohne „merici“ (und ohne Terminal) Abbruch ohne Schreibzugriff", () => {
  for (const wort of ["", "ja", "Merici"]) {
    const r = lauf(["stillstand", "sichern"], { env: { MERICI_KONTEN_ZUSTIMMUNG: wort } });
    assert.equal(r.status, 1, r.alles);
    assert.match(r.err, /Keine Zustimmung/);
    assert.deepEqual(schreibende(r.zeilen), []);
  }
});

test("Rückweg mit eingeschalteter Schicht (Container oder .env) oder unlesbarer Umgebung: Abbruch vor dem Anhalten", () => {
  for (const env of [{ STUB_SCHICHT: "an" }, { STUB_SCHICHT_ENV: "export KONTO_SCHICHT=\"Ja\" # alt" }, { STUB_SCHICHT_FEHLER: "env" }, { STUB_SCHICHT_FEHLER: "container" }]) {
    const r = lauf(["stillstand", "konten-zurueck", "--ausfuehren", "--passphrase-stdin"], { env: { ...env, ...JA } });
    assert.equal(r.status, 1, `${JSON.stringify(env)}: ${r.alles}`);
    assert.deepEqual(schreibende(r.zeilen), [], JSON.stringify(env));
  }
  const aus = lauf(["stillstand", "konten-zurueck", "--ausfuehren", "--passphrase-stdin"], { env: { STUB_SCHICHT_ENV: "KONTO_SCHICHT=aus", ...JA } });
  assert.equal(aus.status, 0, aus.alles);
});

test("Stillstand: Sperren, anhalten, erst sichern, dann der Befehl im zweiten Gefäß ohne Netz, in jedem Fall starten, Probe", () => {
  const r = lauf(["stillstand", "konten-verknuepfen", "--ausfuehren", "--vergleiche-mit", "bericht.json"], { env: JA });
  assert.equal(r.status, 0, r.alles);
  const ablauf = r.zeilen.find((z) => z.includes("docker stop"));
  assert.ok(ablauf, "ein Ablauf mit Stopp");
  const pos = (t) => ablauf.indexOf(t);
  for (const t of ["/tmp/merici-umstellung.lock", "/tmp/schulplattform-build.lock", "docker stop -t 60 merici", "sichern --ordner /data", "konten-verknuepfen --ausfuehren --vergleiche-mit bericht.json --ordner /data", "docker start merici", "/healthz", "/api/config"]) {
    assert.ok(pos(t) >= 0, `fehlt: ${t}`);
  }
  assert.ok(pos("/tmp/schulplattform-build.lock") < pos("docker stop -t 60 merici"));
  assert.ok(pos("docker stop -t 60 merici") < pos("merici-daten.ts sichern --ordner /data"));
  assert.ok(pos("merici-daten.ts sichern --ordner /data") < pos("merici-daten.ts konten-verknuepfen --ausfuehren"));
  assert.ok(pos("merici-daten.ts konten-verknuepfen --ausfuehren") < pos("docker start merici"));
  assert.match(ablauf, /--network none/);
  assert.match(ablauf, /exit \$rc/);
  // abgerissene Verbindung: HUP und PIPE ignoriert, bevor angehalten wird; vor dem Start auf das Gefäß warten; Protokoll auf dem Server
  assert.ok(pos("trap '' HUP PIPE") >= 0 && pos("trap '' HUP PIPE") < pos("docker stop -t 60 merici"));
  assert.ok(pos('docker wait "$GEF"') > pos("merici-daten.ts konten-verknuepfen --ausfuehren") && pos('docker wait "$GEF"') < pos("docker start merici"));
  assert.match(ablauf, /konten-stillstand\.log/);
  // Sperre der Server-Sicherung vor dem Anhalten, Warnung ohne flock
  assert.ok(pos("/run/schulplattform-backup.lock") >= 0 && pos("/run/schulplattform-backup.lock") < pos("docker stop -t 60 merici"));
  assert.match(ablauf, /flock fehlt auf dem Server/);
});

test("Verbindung abgerissen (ssh Ausgang 255): Hinweis auf das Protokoll auf dem Server", () => {
  const r = lauf(["stillstand", "sichern"], { env: { ...JA, STUB_ABRISS: "1" } });
  assert.equal(r.status, 255, r.alles);
  assert.match(r.err, /konten-stillstand\.log/);
});

test("live: docker exec im laufenden Container mit Zustimmung; Image geändert gibt Alarm (Ausgang 3)", () => {
  const r = lauf(["live", "konten-sperren", "--person", "mathe:x"], { env: JA });
  assert.equal(r.status, 0, r.alles);
  assert.ok(r.zeilen.some((z) => z.includes("docker exec merici node --import tsx /repo/packages/kern/scripts/merici-daten.ts konten-sperren --person mathe:x --ordner /data")));
  const alarm = lauf(["live", "konten-pruefen"], { env: { ...JA, STUB_IMAGE_VORHER: "sha256:a", STUB_IMAGE_NACHHER: "sha256:b" } });
  assert.equal(alarm.status, 3, alarm.alles);
  assert.match(alarm.err, /ALARM/);
});

test("Trockenlauf: nichts ausgeführt, keine Zustimmung nötig", () => {
  const r = lauf(["--trocken", "stillstand", "konten-import", "--datei", "x.enc", "--passphrase-stdin"]);
  assert.equal(r.status, 0, r.alles);
  assert.deepEqual(r.zeilen, []);
  assert.match(r.err, /\[trocken\] ssh stubhost/);
});

test("neu-anlegen: Zustimmung, Sperren, sichern, compose up --no-build mit festem Projektnamen, KI-Netz, Probe; ohne Zustimmung nichts", () => {
  const ohne = lauf(["neu-anlegen"]);
  assert.equal(ohne.status, 1, ohne.alles);
  assert.deepEqual(schreibende(ohne.zeilen), []);
  assert.equal(lauf(["neu-anlegen", "x"], { env: JA }).status, 2);
  const r = lauf(["neu-anlegen"], { env: { ...JA, KI_NETZ: "ki-netz" } });
  assert.equal(r.status, 0, r.alles);
  const ablauf = r.zeilen.find((z) => z.includes("docker compose"));
  assert.ok(ablauf, "ein Ablauf mit compose");
  const pos = (t) => ablauf.indexOf(t);
  for (const t of ["trap '' HUP PIPE", "/tmp/merici-umstellung.lock", "/tmp/schulplattform-build.lock", "docker exec merici node --import tsx /repo/packages/kern/scripts/merici-daten.ts sichern --ordner /data",
    "docker compose -p merici -f apps/merici-alle/docker-compose.yml --env-file ../.env up -d --no-build", "network connect 'ki-netz' merici", "/healthz", "/api/config"]) {
    assert.ok(pos(t) >= 0, `fehlt: ${t}`);
  }
  assert.ok(pos("run --rm --no-deps -T merici node -e") < pos("sichern --ordner /data"), "erst die .env prüfen, dann sichern");
  assert.ok(pos("sichern --ordner /data") < pos("--env-file ../.env up -d"));
  assert.ok(!/docker stop/.test(ablauf), "kein Anhalten: compose legt neu an");
  assert.match(r.out, /Image von „merici“ unverändert/);
});

test("deploy-merici.sh kennt den Modus konten", () => {
  const text = fs.readFileSync(path.join(ROOT, "scripts/deploy-merici.sh"), "utf8");
  // Update der Produktion bricht vor dem Bau ab, wenn die .env TESTSYSTEM_HINWEIS setzt (Spike-Route und Callback-Präfix)
  assert.ok(text.indexOf("TESTSYSTEM_HINWEIS[[:space:]]*=") >= 0 && text.indexOf("TESTSYSTEM_HINWEIS[[:space:]]*=") < text.lastIndexOf('merici_alle "bauen starten"'));
  assert.match(text, /update\|pruefen\|umstellen\|zurueck\|konten\|neu-anlegen\)/);
  assert.match(text, /MERICI_KONTEN_AUS_DEPLOY=1 exec scripts\/konten-produktion\.sh/);
});

/**
 * Führt den Ablauf von neu-anlegen (den Text, den das Skript per ssh schicken würde) wirklich aus, in einem Ordner mit der gegebenen .env und mit
 * einem docker-Stub: „compose … run … node -e“ läuft mit node gegen apps/merici-alle/faecher.mjs dieses Repos (Umgebung aus der .env), alles
 * andere schreibt der Stub nur ins Protokoll. Belegt, dass vor „up“ geprüft wird und ein Fehler nichts ändert.
 */
function neuAnlegenAusfuehren(envText) {
  const wurzel = tmp("neu");
  const neu = path.join(wurzel, "merici");
  fs.mkdirSync(path.join(neu, "app/apps/merici-alle"), { recursive: true });
  fs.writeFileSync(path.join(neu, "app/apps/merici-alle/docker-compose.yml"), "services: {}\n");
  fs.writeFileSync(path.join(neu, ".env"), envText);
  const dlog = path.join(wurzel, "docker.log");
  const docker = path.join(wurzel, "docker");
  fs.writeFileSync(docker, `#!/usr/bin/env bash
printf '%s\\n' "docker $*" >> ${JSON.stringify(dlog)}
if [ "$1" = compose ]; then
  envdatei=""; code=""; run=0; args=("$@")
  for ((i = 0; i < \${#args[@]}; i++)); do
    case "\${args[$i]}" in --env-file) envdatei="\${args[$((i + 1))]}" ;; run) run=1 ;; -e) code="\${args[$((i + 1))]}" ;; esac
  done
  if [ "$run" = 1 ]; then
    code="\${code//\\/repo\\//${ROOT}/}"
    ( set -a; . "$envdatei"; set +a; exec node -e "$code" )
    exit $?
  fi
fi
exit 0
`, { mode: 0o755 });
  const r = lauf(["neu-anlegen"], { env: { ...JA, NEU: neu, DOCKER: docker } });
  assert.equal(r.status, 0, r.alles);
  const ablauf = r.zeilen.find((z) => z.includes("compose") && z.includes("up -d --no-build"));
  assert.ok(ablauf, "ein Ablauf mit compose up");
  const a = spawnSync("bash", ["-c", ablauf], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: process.env.HOME ?? "/tmp" } });
  const aufrufe = fs.existsSync(dlog) ? fs.readFileSync(dlog, "utf8").split("\n").filter(Boolean) : [];
  return { status: a.status, aus: a.stdout + a.stderr, aufrufe, protokoll: fs.existsSync(path.join(neu, "konten-stillstand.log")) ? fs.readFileSync(path.join(neu, "konten-stillstand.log"), "utf8") : "" };
}

test("neu-anlegen: die .env wird vor „up“ wie beim Start geprüft; bräche der Verteiler ab, bleibt der Container (kein Sichern, kein up)", () => {
  const geheim = "x".repeat(40);
  const gut = neuAnlegenAusfuehren(`FAECHER=mathe,physik\nKONTO_SCHICHT=an\nKONTO_SITZUNG=an\nKONTO_CODE_GEHEIMNIS=${geheim}\n`);
  assert.equal(gut.status, 0, gut.aus);
  const posRun = gut.aufrufe.findIndex((z) => z.includes(" run --rm --no-deps -T merici node -e"));
  const posUp = gut.aufrufe.findIndex((z) => z.includes("up -d --no-build"));
  const posSichern = gut.aufrufe.findIndex((z) => z.includes("sichern --ordner /data"));
  assert.ok(posRun >= 0 && posRun < posSichern && posSichern < posUp, gut.aufrufe.join("\n"));
  for (const [fall, env] of [
    ["Geheimnis fehlt mit Sitzung an (live kein gemeinsames SESSION_SECRET)", "FAECHER=mathe,physik\nKONTO_SCHICHT=an\nKONTO_SITZUNG=an\nMATHE__SESSION_SECRET=abc\n"],
    ["Geheimnis zu kurz", "KONTO_CODE_GEHEIMNIS=kurz\n"],
    ["globaler Schalter mit Fach-Präfix", "MATHE__OIDC_NACH_ABMELDEN=an\n"],
    ["unbekanntes Fach", "FAECHER=mathe,chemie\n"],
    ["Testsystem-Hinweis in der Produktion", "TESTSYSTEM_HINWEIS=Testsystem\n"],
  ]) {
    const r = neuAnlegenAusfuehren(env);
    assert.equal(r.status, 1, `${fall}: ${r.aus}`);
    assert.match(r.aus, /bräche der Start ab/, fall);
    assert.ok(!r.aufrufe.some((z) => /up -d|sichern|docker start|docker stop/.test(z)), `${fall}: ${r.aufrufe.join("\n")}`);
    assert.match(r.protokoll, /Prüfung der \.env Ausgang 1, nichts geändert/, fall);
    assert.ok(!r.aus.includes("abc"), "kein Wert in der Ausgabe");
  }
});

test("Update-Deploy der Produktion: Sicherung und Austausch unter /tmp/merici-umstellung.lock (kein Tausch mitten im Stillstand)", () => {
  const text = fs.readFileSync(path.join(ROOT, "scripts/deploy-merici-alle.sh"), "utf8");
  const sperre = text.indexOf("exec 8>/tmp/merici-umstellung.lock", text.indexOf("Sichere die Datenbank"));
  assert.ok(sperre >= 0 && sperre < text.indexOf("exec 7>>/run/schulplattform-backup.lock", text.indexOf("Sichere die Datenbank")), "erst die Konto-Sperre, dann die der Sicherung");
  const tausch = text.indexOf("Tausche den Container aus");
  const sperreTausch = text.indexOf("exec 8>/tmp/merici-umstellung.lock", tausch);
  assert.ok(sperreTausch > tausch && sperreTausch < text.indexOf("tag $NAME:kandidat $NAME:latest", tausch));
});
