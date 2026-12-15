// Lokale Vorschau der einheitlichen Anmeldung mit erfundenen Daten (Aufruf über scripts/vorschau-konto.sh):
//   1. erzeugt die Gesamtdatei mit vorschau-konto-daten.ts (je Fach ein Prozess im Ordner der App),
//   2. startet einen Anmeldeanbieter nur für die Vorschau (der Mock der Tests) mit einem kleinen Steuer-Port, über den man ohne Passwort
//      als eine der erfundenen Personen angemeldet wird: GET http://127.0.0.1:<steuer>/als/<rolle> (admin, lehrkraft, antrag, kind),
//   3. startet den echten Verteiler (apps/merici-alle/verteiler.mjs) mit allen Konto-Schaltern, nur auf 127.0.0.1.
// Die Mock-Anmeldung gibt es nur hier, der Server hat dafür keinen Schalter. Läuft im Vordergrund bis SIGTERM/SIGINT; wenn alles bereit ist,
// steht <ordner>/bereit.json da. Umgebung: VORSCHAU_ORDNER, VORSCHAU_PORT (Verteiler, Standard 8790; Steuer-Port +1, Anbieter mit TLS +2, Fach-Ports ab +3).

import { execFileSync, spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startMockOidc } from "../server/tests/mit-app/mock-oidc.ts";

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ORDNER = path.resolve(process.env.VORSCHAU_ORDNER?.trim() || path.join(os.tmpdir(), "merici-vorschau-konto"));
const PORT = Number(process.env.VORSCHAU_PORT ?? 8790);
const STEUER = PORT + 1;
const TLS_PORT = PORT + 2;
const FACH_BASIS = PORT + 3;
const FAECHER = ["mathe", "physik", "informatik", "musik"];
const behalten = process.argv.includes("--behalten");
const DATEN = path.join(ORDNER, "daten");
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
  FAECHER: FAECHER.join(","), KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KLASSENLEHRKRAFT_BESTAETIGUNG: "an", OIDC_GEMEINSAMER_CALLBACK: "an",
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
    ], { cwd: path.join(WURZEL, `apps/merici-${fach}`), env: { ...process.env, ...umgebung, MERICI_FACH: fach, MERICI_TEST_PRAEFIX: "" }, encoding: "utf8" });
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
steuer = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${STEUER}`);
  const m = /^\/als\/([a-z]+)$/.exec(url.pathname);
  res.setHeader("Content-Type", "application/json");
  if (m && personen.rollen[m[1]!]) {
    mock!.user = personen.rollen[m[1]!]!.claims;
    res.end(JSON.stringify({ ok: true, rolle: m[1] }));
  } else if (url.pathname === "/rollen") {
    res.end(JSON.stringify(Object.keys(personen.rollen)));
  } else { res.statusCode = 404; res.end(JSON.stringify({ ok: false })); }
});
await new Promise<void>((r) => steuer!.listen(STEUER, "127.0.0.1", r));

// 3. Verteiler
const verteiler = spawn(process.execPath, ["--import", path.join(WURZEL, "packages/kern/scripts/vorschau-konto-nur-lokal.mjs"), path.join(WURZEL, "apps/merici-alle/verteiler.mjs")], {
  cwd: path.join(WURZEL, "apps/merici-alle"),
  env: {
    ...process.env, ...umgebung,
    DATA_DIR: DATEN, PORT: String(PORT), PUBLIC_URL: `http://localhost:${PORT}`, TRUST_PROXY_HOPS: "0", FACH_PORT_BASIS: String(FACH_BASIS),
    NODE_ENV: "production", NODE_EXTRA_CA_CERTS: ZERT, SESSION_SECRET: "vorschau-nur-lokal-0123456789abcdef", MERICI_TEST_PRAEFIX: "",
    KONTO_ADMIN_UUIDS: personen.adminUuids.join(","), ADMIN_ACCOUNTS: "ada,mona", TESTSYSTEM_HINWEIS: "Vorschau mit erfundenen Daten",
    OIDC_ISSUER: mock.issuer, OIDC_CLIENT_ID: mock.clientId, OIDC_CLIENT_SECRET: mock.clientSecret, FAECHER_IM_AUFBAU: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
kinder.push(verteiler);
const logDatei = fs.createWriteStream(path.join(ORDNER, "verteiler.log"));
verteiler.stdout!.pipe(logDatei);
verteiler.stderr!.pipe(logDatei);
verteiler.once("exit", (code) => { if (!endet) { log(`Verteiler beendet (${code}), siehe ${path.join(ORDNER, "verteiler.log")}`); beenden(1); } });

let gesund: Record<string, unknown> = {};
for (let i = 0; i < 480 && !FAECHER.every((f) => gesund[f] === true) && !endet; i++) {
  await new Promise((r) => setTimeout(r, 250));
  try { gesund = (await (await fetch(`http://127.0.0.1:${PORT}/healthz`)).json()) as Record<string, unknown>; } catch { /* noch nicht offen */ }
}
if (!FAECHER.every((f) => gesund[f] === true)) { log(`Fächer nicht gesund: ${JSON.stringify(gesund)}`); beenden(1); }
else {
  fs.writeFileSync(BEREIT, JSON.stringify({ adresse: `http://localhost:${PORT}`, steuer: `http://127.0.0.1:${STEUER}`, pid: process.pid, verteilerPid: verteiler.pid, ordner: ORDNER }, null, 2));
  log(`bereit: http://localhost:${PORT}/ (Anmelden als Rolle: http://127.0.0.1:${STEUER}/als/<admin|lehrkraft|antrag|kind>)`);
}
