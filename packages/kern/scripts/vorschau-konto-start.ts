// Lokale Vorschau der einheitlichen Anmeldung mit erfundenen Daten (Aufruf über scripts/vorschau-konto.sh):
//   1. erzeugt die Gesamtdatei mit vorschau-konto-daten.ts (je Fach ein Prozess im Ordner der App),
//   2. startet einen Anmeldeanbieter nur für die Vorschau (der Mock der Tests) mit einem kleinen Steuer-Port, über den man ohne Passwort
//      als eine der erfundenen Personen angemeldet wird: GET http://127.0.0.1:<steuer>/als/<rolle> (Rollen: GET /rollen); GET /rest/<sekunden> lässt
//      jeder laufenden Anmeldung nur noch so viel Zeit bis zum Abmelden nach Inaktivität (ohne Zahl: wieder die volle Frist),
//   3. startet den echten Verteiler (apps/merici-alle/verteiler.mjs) mit allen Konto-Schaltern, nur auf 127.0.0.1,
//   4. startet dazu zwei Vergleiche: denselben Verteiler mit einer Kopie der Daten, in dem Physik ausfällt (KONTO_TEST_AUSFALL), und Mathe als
//      Einzel-Container ohne Konto-Schalter mit leerer Datenbank.
// Die Mock-Anmeldung gibt es nur hier, der Server hat dafür keinen Schalter. Läuft im Vordergrund bis SIGTERM/SIGINT; wenn alles bereit ist,
// steht <ordner>/bereit.json da. Umgebung: VORSCHAU_ORDNER, VORSCHAU_PORT (Verteiler, Standard 8790; Steuer-Port +1, Anbieter mit TLS +2, Fach-Ports ab +3,
// Verteiler mit Ausfall +10 und seine Fach-Ports ab +11, Einzel-Container +20).

import { execFileSync, spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { startMockOidc } from "../server/tests/mit-app/mock-oidc.ts";

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ORDNER = path.resolve(process.env.VORSCHAU_ORDNER?.trim() || path.join(os.tmpdir(), "merici-vorschau-konto"));
const PORT = Number(process.env.VORSCHAU_PORT ?? 8790);
const STEUER = PORT + 1;
const TLS_PORT = PORT + 2;
const FACH_BASIS = PORT + 3;
const AUSFALL_PORT = PORT + 10;
const EINZEL_PORT = PORT + 20;
const AUSFALL_FACH = "physik";
/** Abmelden nach Inaktivität (Paket 19): Frist der Vorschau in Minuten */
const LEERLAUF_MINUTEN = 30;
const FAECHER = ["mathe", "physik", "informatik", "musik"];
const behalten = process.argv.includes("--behalten");
const DATEN = path.join(ORDNER, "daten");
const DATEN_AUSFALL = path.join(ORDNER, "daten-ausfall");
const PERSONEN = path.join(ORDNER, "personen.json");
const BEREIT = path.join(ORDNER, "bereit.json");

const log = (text: string) => console.log(`[vorschau] ${text}`);
const kinder: ChildProcess[] = [];
let mock: Awaited<ReturnType<typeof startMockOidc>> | null = null;
let steuer: http.Server | null = null;
let tls: https.Server | null = null;
let endet = false;

function beenden(code: number) {
  if (endet) return;
  endet = true;
  try { fs.rmSync(BEREIT, { force: true }); } catch { /* egal */ }
  steuer?.closeAllConnections();
  steuer?.close();
  tls?.closeAllConnections();
  tls?.close();
  void mock?.close();
  for (const k of kinder) k.kill("SIGTERM");
  setTimeout(() => process.exit(code), 3000).unref();
  Promise.all(kinder.map((k) => new Promise((r) => (k.exitCode !== null ? r(null) : k.once("exit", r))))).then(() => process.exit(code));
}
process.on("SIGTERM", () => beenden(0));
process.on("SIGINT", () => beenden(0));

fs.mkdirSync(ORDNER, { recursive: true });
fs.rmSync(BEREIT, { force: true });
const umgebung = {
  FAECHER: FAECHER.join(","), KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_VERWALTUNG: "an", MCP_ENABLED: "true", KLASSENLEHRKRAFT_BESTAETIGUNG: "an", OIDC_GEMEINSAMER_CALLBACK: "an",
  KONTO_LEERLAUF_MINUTEN: String(LEERLAUF_MINUTEN),
  // Geheimnis der Anmeldecodes für alle Fächer: fest, damit die Daten (Codes) und der Verteiler denselben Wert haben
  KONTO_CODE_GEHEIMNIS: "vorschau-nur-lokal-codes-0123456789abcdef0123456789abcdef",
};

// 1. Daten
if (!behalten || !fs.existsSync(path.join(DATEN, "merici.sqlite"))) {
  fs.rmSync(DATEN, { recursive: true, force: true });
  fs.mkdirSync(DATEN, { recursive: true });
  FAECHER.forEach((fach, i) => {
    const letztes = i === FAECHER.length - 1;
    const r = spawnSync(path.join(WURZEL, "node_modules/.bin/tsx"), [
      path.join(WURZEL, "packages/kern/scripts/vorschau-konto-daten.ts"), path.join(DATEN, "merici.sqlite"), fach, ...(letztes ? ["letztes", PERSONEN] : []),
    ], { cwd: path.join(WURZEL, `apps/merici-${fach}`), env: { ...process.env, ...umgebung, KONTO_SITZUNG_FAECHER: FAECHER.join(","), MERICI_FACH: fach, MERICI_TEST_PRAEFIX: "" }, encoding: "utf8" });
    if (r.status !== 0) { console.error(r.stdout, r.stderr); log(`Daten für ${fach} fehlgeschlagen`); process.exit(1); }
    log(r.stdout.trim().split("\n").filter((z) => !z.includes("ExperimentalWarning")).join(" | "));
  });
}
const personen = JSON.parse(fs.readFileSync(PERSONEN, "utf8")) as { rollen: Record<string, { claims: Record<string, unknown> }>; adminUuids: string[] };

// 2. Anmeldeanbieter (nur für die Vorschau) und Steuer-Port, beide nur auf 127.0.0.1.
// Der Server läuft wie in Produktion (NODE_ENV=production liefert die Oberfläche aus) und verlangt dann https für den Anbieter: Der Mock (http)
// bekommt deshalb einen TLS-Vorsatz mit selbst ausgestelltem Zertifikat, dem der Verteiler über NODE_EXTRA_CA_CERTS vertraut (der Browser der
// Bilder ignoriert den Zertifikatsfehler). Im Server ändert sich dafür nichts.
const zertDir = path.join(ORDNER, "zertifikat");
fs.mkdirSync(zertDir, { recursive: true });
const ZERT = path.join(zertDir, "vorschau.pem");
const SCHLUESSEL = path.join(zertDir, "vorschau-schluessel.pem");
const KONF = path.join(zertDir, "openssl.cnf");
fs.writeFileSync(KONF, "[req]\ndistinguished_name=dn\nx509_extensions=ext\nprompt=no\n[dn]\nCN=127.0.0.1\n[ext]\nsubjectAltName=IP:127.0.0.1,DNS:localhost\nbasicConstraints=CA:FALSE\n");
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", SCHLUESSEL, "-out", ZERT, "-days", "2", "-config", KONF], { stdio: "ignore" });
mock = await startMockOidc();
const mockHttp = new URL(mock.issuer);
tls = https.createServer({ key: fs.readFileSync(SCHLUESSEL), cert: fs.readFileSync(ZERT) }, (req, res) => {
  const weiter = http.request({ host: "127.0.0.1", port: mockHttp.port, path: req.url, method: req.method, headers: req.headers }, (antwort) => { res.writeHead(antwort.statusCode ?? 502, antwort.headers); antwort.pipe(res); });
  weiter.on("error", () => { res.statusCode = 502; res.end(); });
  req.pipe(weiter);
});
await new Promise<void>((r) => tls!.listen(TLS_PORT, "127.0.0.1", r));
// Der Mock schreibt seinen Aussteller aus diesem Feld in Discovery und ID-Token: ab jetzt die https-Adresse
mock.issuer = `https://127.0.0.1:${TLS_PORT}`;
/** Letzte Eingabe aller laufenden Anmeldungen ohne Gerät so setzen, dass `sekunden` bis zum Abmelden bleiben (beide Verteiler) */
function setzeRest(sekunden: number) {
  const aktivAm = new Date(Date.now() - (LEERLAUF_MINUTEN * 60 - sekunden) * 1000).toISOString();
  for (const ordner of [DATEN, DATEN_AUSFALL]) {
    const db = new DatabaseSync(path.join(ordner, "merici.sqlite"));
    try {
      db.exec("PRAGMA busy_timeout = 5000");
      db.prepare("UPDATE konto__sitzung SET aktiv_am = ? WHERE geraet IS NULL").run(aktivAm);
      db.prepare("UPDATE konto__fach_sitzung SET aktiv_am = ? WHERE sitzung IS NULL AND geraet IS NULL").run(aktivAm);
    } finally { db.close(); }
  }
}
steuer = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${STEUER}`);
  const m = /^\/als\/([a-z]+)$/.exec(url.pathname);
  res.setHeader("Content-Type", "application/json");
  if (m && personen.rollen[m[1]!]) {
    mock!.user = personen.rollen[m[1]!]!.claims;
    res.end(JSON.stringify({ ok: true, rolle: m[1] }));
  } else if (/^\/rest(\/\d{1,4})?$/.test(url.pathname)) {
    try { setzeRest(Math.min(LEERLAUF_MINUTEN * 60, Number(url.pathname.split("/")[2] ?? Infinity))); res.end(JSON.stringify({ ok: true })); }
    catch (e) { res.statusCode = 500; res.end(JSON.stringify({ ok: false, fehler: String(e) })); }
  } else if (url.pathname === "/rollen") {
    res.end(JSON.stringify(Object.keys(personen.rollen)));
  } else { res.statusCode = 404; res.end(JSON.stringify({ ok: false })); }
});
await new Promise<void>((r) => steuer!.listen(STEUER, "127.0.0.1", r));

// 3. Verteiler, 4. Vergleiche
const NUR_LOKAL = path.join(WURZEL, "packages/kern/scripts/vorschau-konto-nur-lokal.mjs");
const server = {
  ...process.env, TRUST_PROXY_HOPS: "0", NODE_ENV: "production", NODE_EXTRA_CA_CERTS: ZERT, SESSION_SECRET: "vorschau-nur-lokal-0123456789abcdef", MERICI_TEST_PRAEFIX: "",
  ADMIN_ACCOUNTS: "ada,mona", OIDC_ISSUER: mock.issuer, OIDC_CLIENT_ID: mock.clientId, OIDC_CLIENT_SECRET: mock.clientSecret,
  // kein Netz nach außen: die Version fragt sonst bei GitHub nach
  UPDATE_HINWEIS: "false",
};
function starte(name: string, args: string[], cwd: string, env: NodeJS.ProcessEnv): ChildProcess {
  const k = spawn(process.execPath, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
  kinder.push(k);
  const logDatei = fs.createWriteStream(path.join(ORDNER, `${name}.log`));
  k.stdout!.pipe(logDatei);
  k.stderr!.pipe(logDatei);
  k.once("exit", (code) => { if (!endet) { log(`${name} beendet (${code}), siehe ${path.join(ORDNER, `${name}.log`)}`); beenden(1); } });
  return k;
}
const starteVerteiler = (name: string, port: number, fachBasis: number, daten: string, mehr: Record<string, string> = {}) =>
  starte(name, ["--import", NUR_LOKAL, path.join(WURZEL, "apps/merici-alle/verteiler.mjs")], path.join(WURZEL, "apps/merici-alle"), {
    ...server, ...umgebung, DATA_DIR: daten, PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, FACH_PORT_BASIS: String(fachBasis),
    KONTO_ADMIN_UUIDS: personen.adminUuids.join(","), TESTSYSTEM_HINWEIS: "Vorschau mit erfundenen Daten", FAECHER_IM_AUFBAU: "", ...mehr,
  });

// Kopie der Daten, solange kein Server sie offen hat
const DATEN_EINZEL = path.join(ORDNER, "daten-einzel");
for (const d of [DATEN_AUSFALL, DATEN_EINZEL]) fs.rmSync(d, { recursive: true, force: true });
fs.cpSync(DATEN, DATEN_AUSFALL, { recursive: true });
fs.mkdirSync(DATEN_EINZEL, { recursive: true });

const verteiler = starteVerteiler("verteiler", PORT, FACH_BASIS, DATEN);
starteVerteiler("verteiler-ausfall", AUSFALL_PORT, AUSFALL_PORT + 1, DATEN_AUSFALL, { KONTO_TEST_AUSFALL: AUSFALL_FACH });
starte("einzel", ["--import", NUR_LOKAL, "--import", "tsx", "server/index.ts"], path.join(WURZEL, "apps/merici-mathe"), {
  ...server, PORT: String(EINZEL_PORT), PUBLIC_URL: `http://localhost:${EINZEL_PORT}`, DATABASE_PATH: path.join(DATEN_EINZEL, "mathe.sqlite"),
});

const holeJson = async (url: string): Promise<Record<string, unknown> | null> => { try { const r = await fetch(url); return r.ok ? ((await r.json()) as Record<string, unknown>) : null; } catch { return null; } };
const bereitschaft = async () => {
  const [a, b, einzel] = await Promise.all([holeJson(`http://127.0.0.1:${PORT}/healthz`), holeJson(`http://127.0.0.1:${AUSFALL_PORT}/healthz`), holeJson(`http://127.0.0.1:${EINZEL_PORT}/api/config`)]);
  return { ok: [a, b].every((g) => FAECHER.every((f) => g?.[f] === true)) && !!einzel, verteiler: a, ausfall: b, einzel: !!einzel };
};
let lage = await bereitschaft();
for (let i = 0; i < 480 && !lage.ok && !endet; i++) {
  await new Promise((r) => setTimeout(r, 250));
  lage = await bereitschaft();
}
if (!lage.ok) { log(`Nicht bereit: ${JSON.stringify(lage)}`); beenden(1); }
else {
  fs.writeFileSync(BEREIT, JSON.stringify({
    adresse: `http://localhost:${PORT}`, ausfall: `http://localhost:${AUSFALL_PORT}`, einzel: `http://localhost:${EINZEL_PORT}`,
    steuer: `http://127.0.0.1:${STEUER}`, pid: process.pid, verteilerPid: verteiler.pid, ordner: ORDNER,
  }, null, 2));
  log(`bereit: http://localhost:${PORT}/ (Anmelden als Rolle: http://127.0.0.1:${STEUER}/als/<${Object.keys(personen.rollen).join("|")}>)`);
  log(`Vergleiche: http://localhost:${AUSFALL_PORT}/ (${AUSFALL_FACH} fällt aus), http://localhost:${EINZEL_PORT}/ (Mathe als Einzel-Container ohne Konto)`);
}
