// Merici in einem Container und EINEM Prozess: startet die Fach-Server (Mathe, Physik, Informatik, Musik) als Worker-Threads
// (fach-worker.mjs) auf der einen Datenbank merici.sqlite und verteilt die Anfragen nach Pfad.
//   /             Startseite „Fach wählen“ (start/index.html)
//   /anmelden     dieselbe Seite mit dem Feld für einen Code für alle Fächer (Paket 15; Code im Fragment #code=…). Nur mit KONTO_SCHICHT und
//                 einem Fach mit KONTO_SITZUNG=an und Geheimnis (codeZielFach): an dieses Fach schickt die Seite den Code
//   /manifest.webmanifest, /sw.js  Merici-App als Ganzes (Paket 16, wurzel-app.mjs): Manifest mit Bereich „/“ und Service Worker an der Wurzel
//                 für die Mitteilungen aller Fächer. Nur mit KONTO_SCHICHT und einem Fach mit KONTO_SITZUNG=an, sonst 404 wie vorher
//   /verwaltung/… fachunabhängige Verwaltung (Paket 17, wurzel-app.mjs): /verwaltung → 301 auf /verwaltung/, /verwaltung/… geht ohne das Präfix an den
//                 Worker des Wurzel-Fachs (wurzelAppFach), dessen index.html mit Titel, Symbolen und Manifest der Merici-App und der Marke „merici-verwaltung“. Weiter gehen
//                 nur die Seite, /api/…, /auth/… und Dateien; andere Seiten-Pfade (/verwaltung/foo) antworten mit 404. Ein Referer
//                 unter /verwaltung/ zählt im Referer-Rückfall als Wurzel-Fach. Nur mit KONTO_VERWALTUNG (Standard aus) und den Bedingungen der
//                 Merici-App, sonst 404 wie vorher
//   /mcp          ein MCP-Server für alle Fächer (Paket 17.6): geht an den Worker des Wurzel-Fachs unter /mcp-gesamt (dort 405 für alles außer POST).
//                 Trägt die Anfrage x-konto-intern oder x-konto-beleg, antwortet der Verteiler mit 404. Nur mit KONTO_VERWALTUNG wie /verwaltung/,
//                 sonst wie vorher. /mathe/mcp und die anderen Fach-Zugänge bleiben
//   /mathe/…      → Mathe-Server, ohne „/mathe“ (die App sieht weiter /api/…; PUBLIC_URL der App endet auf /mathe)
//   /physik/…, /informatik/…, /musik/… ebenso, auch die Sprachfächer (/deutsch/…, /englisch/…, /franzoesisch/…, /spanisch/…, /latein/…)
// Ohne Abhängigkeiten (nur Node), läuft als Hauptprozess im Container (Dockerfile). Einstellungen über Umgebungsvariablen:
//   PUBLIC_URL      öffentliche Adresse ohne Fach, z. B. https://merici.schule.example (Pflicht im Betrieb)
//   FAECHER         welche Fächer laufen, Standard „mathe,physik,informatik“ (Musik mit „…,musik“ dazunehmen); der Verteiler setzt sie
//                   ausdrücklich in jede Worker-Umgebung, dazu FACH_PORTS (interne Ports der laufenden Fächer, „mathe:8801,…“) und
//                   KONTO_SITZUNG_FAECHER (laufende Fächer mit Konto-Sitzung, für „Mein Konto“ → Benachrichtigungen)
//   KONTO_SCHICHT   gemeinsames Konto (einheitliche Anmeldung), Standard aus; gilt für alle Fächer gleich, ein Fach-Präfix
//                   (MATHE__KONTO_SCHICHT) bricht den Start ab
//   KONTO_VERWALTUNG  fachunabhängige Verwaltung unter /verwaltung/ (Paket 17), Standard aus; gilt für alle Fächer gleich, ein Fach-Präfix bricht den
//                   Start ab. Ohne Konto-Schicht und ohne ein Fach mit KONTO_SITZUNG=an wirkt er nicht
//   FAECHER_NUR_ADMIN  Fächer, die nur Plattform-Admins sehen und erreichen (nur-admin.mjs). Nicht gesetzt: die fünf Sprachfächer; leer: keine
//                   Sperre; unbekanntes Fach bricht den Start ab. Gesperrt ist alles unter /<fach> (404), die Startseite zeigt die Kacheln nur Admins,
//                   /healthz nennt diese Fächer nicht. Braucht KONTO_SCHICHT, KONTO_ADMIN_UUIDS und ein offenes Fach mit KONTO_SITZUNG=an, sonst
//                   sieht sie niemand. Gilt für alle Fächer gleich (kein Fach-Präfix)
//   FAECHER_IM_AUFBAU  laufende Fächer, die die Startseite nur klein im Fuß zeigt („Im Aufbau“), Standard „musik“; leer = keine
//   STANDARD_FACH   Ziel alter Links ohne Fach (…/#/tp/x), Standard: das erste Fach
//   PORT            Port des Verteilers, Standard 8787
//   FACH_PORT_BASIS nur für Tests: erster interner Fach-Port (Mathe; die übrigen in der Reihenfolge von ALLE je +1), Standard 8801, im Betrieb nicht setzen
//   TRUST_PROXY_HOPS Zahl der Proxys vor dem Container (Standard 1); für die Fach-Server zählt der Verteiler einen dazu
//   OIDC_GEMEINSAMER_CALLBACK  eine einzige Redirect-URI beim Anmeldeanbieter für alle Fächer (<PUBLIC_URL>/auth/iserv/callback), Standard aus. Der state
//                   trägt das Fach als Präfix („mathe.<zufall>“); der Verteiler nimmt den Callback am Wurzelpfad an, prüft das Präfix gegen die laufenden
//                   Fächer und reicht die Anfrage intern an /<fach>/auth/iserv/callback weiter (unbekannt oder fehlend: 400). Gilt für alle Fächer
//                   gleich, ein Fach-Präfix (MATHE__OIDC_GEMEINSAMER_CALLBACK) bricht den Start ab
//   KONTO_CODE_GEHEIMNIS  Geheimnis der Anmeldecodes für alle Fächer (Paket 15), für alle Fächer gleich, ein Fach-Präfix bricht den Start ab.
//                   Ohne Angabe aus dem gemeinsamen SESSION_SECRET abgeleitet (faecher.mjs); ohne beides gibt es nur Codes je Fach. Liegt nie
//                   in der Datenbank. Ein neuer Wert (auch ein neues SESSION_SECRET) macht die ausgegebenen Codes für alle Fächer ungültig.
//                   Kürzer als 32 Zeichen bricht den Start ab; fehlt es bei KONTO_SCHICHT=an ganz, steht eine Warnzeile im Protokoll
//   KONTO_INTERN    nicht einzustellen: Zufallsgeheimnis für die internen Kennzahlen-Routen der Fächer (Header x-konto-intern), der Verteiler erzeugt es
//                   bei jedem Start und setzt es in jede Worker-Umgebung (eine Angabe in der .env gilt nie). Browser-Anfragen an
//                   /api/konto/kennzahlen/… (auch /<fach>/…) beantwortet er mit 404
//   MATHE__XYZ=…    setzt XYZ nur für ein Fach (ebenso PHYSIK__, INFORMATIK__), z. B. MATHE__MCP_ENABLED=true
//   TESTSYSTEM_HINWEIS  Text des Banners „Testsystem“ in allen Fächern (nur Testinstallationen, Standard: kein Banner)
//   Löschfrist einer Testkopie: liegt im Datenordner die Datei .testkopie-ablauf (schreibt nur der Host, Eigner root), startet der
//   Container nach Ablauf nicht mehr und meldet sich im Healthcheck als nicht gesund (packages/kern/server/merge/ablauf.mjs).
//   Gehört die Datei dem Containernutzer, gilt sie als manipulierbar und wird wie eine abgelaufene behandelt. Ohne die Datei ändert sich nichts.
//   MERICI_MIGRATION aus: alte Einzeldateien nicht selbst zusammenführen (dann vorher von Hand mit merici-daten)
// Alle übrigen Variablen (SESSION_SECRET, IServ, Mail …) gelten für alle Fächer.
// Ablauf beim Start (fail-closed, startentscheidung.mjs): Datenordner prüfen → Schema-Phase (je Fach nacheinander openDatabase in
// einem kurzen Thread) → Fach-Threads starten → Port öffnen. Stimmt etwas mit den Daten nicht, startet nichts.

import http from "node:http";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { ALLE, codeRueckfallFach, codeZielFach, fachUmgebung, faecherOhneEnvIserv, istKennzahlenPfad, kontoCodeGeheimnisLage, kontoSchalterFehler, kontoSitzungFaecher, nurAdminFaecher, startseiteCodeTeile } from "./faecher.mjs";
import { erzeugeAdminPruefung, privateKopfzeilen, sperrAntwort } from "./nur-admin.mjs";
import { legeGesamtdateiAn, schliesseSauber, startentscheidung } from "./startentscheidung.mjs";
import { spikeBehandeln } from "./spike-0b.mjs";
import { istVerwaltungsHerkunft, startseiteSitzungTeile, startseiteWurzelTeile, verwaltungAn, verwaltungSeite, verwaltungsSymbol, verwaltungsWeg, wurzelAppFach, wurzelManifest, wurzelServiceWorker, WURZEL_MANIFEST, WURZEL_SW } from "./wurzel-app.mjs";
import { gemeinsamerCallbackAn, waehleCallbackZiel } from "../../packages/kern/server/oidc-callback.mjs";
import { ABLAUF_DATEI, darfLaufen, pruefeAblauf } from "../../packages/kern/server/merge/ablauf.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const START = path.join(HIER, "start");
const FACH_WORKER = new URL("./fach-worker.mjs", import.meta.url);
/** tsx-Lader nur für die Fach-Threads (der Verteiler selbst ist reines JavaScript); geschachtelte Worker der Apps erben ihn */
const TSX_LADER = import.meta.resolve("tsx");

const env = process.env;
const faecher = (env.FAECHER ?? "mathe,physik,informatik").split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
for (const f of faecher) if (!ALLE[f]) { console.error(`[verteiler] Unbekanntes Fach „${f}“ in FAECHER (möglich: ${Object.keys(ALLE).join(", ")}).`); process.exit(1); }
if (!faecher.length) { console.error("[verteiler] FAECHER ist leer."); process.exit(1); }
{
  // KONTO_SCHICHT gilt für den ganzen Container (ohne Fach-Präfix): sonst liefe das gemeinsame Konto nur in manchen Fächern
  const fehler = kontoSchalterFehler(env);
  if (fehler.length) { console.error(`[verteiler] ${fehler.join(", ")} nicht erlaubt: Die Konto-Schalter (KONTO_SCHICHT, KONTO_ADMIN_UUIDS, KONTO_UEBERSICHT, KLASSENLEHRKRAFT_BESTAETIGUNG, KONTO_KLASSENGRUPPEN, OIDC_GEMEINSAMER_CALLBACK, KONTO_CODE_GEHEIMNIS, OIDC_NACH_ABMELDEN, KONTO_LEERLAUF_MINUTEN, KONTO_VERWALTUNG, FAECHER_NUR_ADMIN) gelten für alle Fächer gleich und haben kein Fach-Präfix. Start abgebrochen.`); process.exit(1); }
  // Geheimnis der Codes für alle Fächer: zu kurz bricht ab (sonst still keine Codes), fehlt es bei Konto-Schicht an, eine Warnzeile
  const geheimnis = kontoCodeGeheimnisLage(env);
  if (geheimnis.fehler) { console.error(`[verteiler] ${geheimnis.fehler} Start abgebrochen.`); process.exit(1); }
  if (geheimnis.warnung) console.warn(`[verteiler] ${geheimnis.warnung}`);
  // Die Konto-Schicht verknüpft nur Anmeldungen über den IServ aus der .env: ohne ihn entsteht in diesem Fach still keine Konto-Person
  const ohneIserv = faecherOhneEnvIserv(env, faecher);
  if (ohneIserv.length) console.warn(`[verteiler] KONTO_SCHICHT ist an, aber ${ohneIserv.join(", ")} ${ohneIserv.length === 1 ? "hat" : "haben"} keinen IServ aus der .env (ISERV_URL, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET): Anmeldungen dort bekommen keine Konto-Person, auch wenn IServ in der Verwaltung des Fachs eingerichtet ist.`);
}
/** Eine Redirect-URI für alle Fächer (Paket 1C): nur mit dem Schalter nimmt der Verteiler Callbacks am Wurzelpfad an, sonst bleibt alles wie vorher */
const gemeinsamerCallback = gemeinsamerCallbackAn(env);
// Fächer nur für Plattform-Admins (nur-admin.mjs). `offene` sind die übrigen: Nur sie werden Standard-, Code- oder Wurzel-Fach.
let nurAdmin;
try { nurAdmin = nurAdminFaecher(env); } catch (e) { console.error(`[verteiler] ${e.message} Start abgebrochen.`); process.exit(1); }
const gesperrt = new Set(faecher.filter((f) => nurAdmin.includes(f)));
const offene = faecher.filter((f) => !gesperrt.has(f));
if (!offene.length) { console.error("[verteiler] Jedes Fach in FAECHER steht in FAECHER_NUR_ADMIN (Standard: die Sprachfächer): Niemand könnte sich anmelden. Start abgebrochen."); process.exit(1); }
const imAufbau = (env.FAECHER_IM_AUFBAU ?? "musik").split(",").map((f) => f.trim().toLowerCase()).filter((f) => offene.includes(f));
const standard = offene.includes(env.STANDARD_FACH ?? "") ? env.STANDARD_FACH : (offene.find((f) => !imAufbau.includes(f)) ?? offene[0]);
const port = Number(env.PORT ?? 8787);
const publicUrl = (env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, "");
const hops = Math.max(0, Number.parseInt(env.TRUST_PROXY_HOPS ?? "1", 10) || 0);
const datenOrdner = env.DATA_DIR ?? "/data";

// Löschfrist der Testkopie: vor allem anderen prüfen, nichts wird geöffnet oder geschrieben, wenn sie vorbei ist
{
  const a = pruefeAblauf(datenOrdner);
  if (!darfLaufen(a)) {
    console.error(`[verteiler] Löschfrist der Testkopie (${path.join(datenOrdner, ABLAUF_DATEI)}): ${a.art}${a.bis ? ` seit ${a.bis}` : ""}${a.grund ? ` (${a.grund})` : ""}. Start verweigert, nichts verändert.`);
    process.exit(1);
  }
}

if (!env.PUBLIC_URL) console.warn(`[verteiler] PUBLIC_URL ist nicht gesetzt, nehme ${publicUrl}. Für die Anmeldung mit dem Schulkonto muss sie stimmen.`);

// ---------- Fach-Threads starten und am Leben halten ----------

const kinder = new Map();
let endet = false;
/** laufende automatische Übernahme (Kindprozess merici-daten), solange sie läuft */
let uebernahme = null;
/** Stand für /healthz: pruefen → schema → laeuft (oder fehler) */
let phase = "pruefen";

// Geheimnis der internen Kennzahlen-Routen (/api/konto/kennzahlen/…, Header x-konto-intern): bei jedem Start neu, nur im Speicher, in jeder Worker-Umgebung gleich
const kontoIntern = crypto.randomBytes(32).toString("hex");
/** Prüfung „Plattform-Admin?“ für die gesperrten Fächer: gefragt werden alle offenen Fächer mit Konto-Sitzung */
const pruefFaecher = kontoSitzungFaecher(env, offene);
const pruefeAdmin = erzeugeAdminPruefung({ ports: pruefFaecher.map((f) => ALLE[f].port), kontoIntern });
if (gesperrt.size) {
  const namen = [...gesperrt].join(", ");
  if (!/^(an|ein|ja|true|1|on)$/i.test((env.KONTO_SCHICHT ?? "").trim()) || !pruefFaecher.length || !(env.KONTO_ADMIN_UUIDS ?? "").trim()) {
    console.warn(`[verteiler] ${namen}: nur für Plattform-Admins, aber dafür fehlt KONTO_SCHICHT=an, KONTO_ADMIN_UUIDS oder ein offenes Fach mit KONTO_SITZUNG=an. So sieht sie niemand.`);
  }
  const ohneSitzung = [...gesperrt].filter((f) => !kontoSitzungFaecher(env, [f]).length);
  if (pruefFaecher.length && ohneSitzung.length) console.warn(`[verteiler] ${ohneSitzung.join(", ")}: ohne KONTO_SITZUNG=an. Eine Anmeldung dort beendet die Konto-Sitzung, danach ist das Fach auch für den Admin zu.`);
}
const umgebungFuer = (fach) => fachUmgebung(fach, env, { publicUrl, hops, datenOrdner, faecher, kontoIntern, warn: (z) => console.warn(`[verteiler] ${z}`) });

/** Ausgaben eines Threads zeilenweise mit Fach-Kennung weitergeben */
function zeilen(strom, ziel, fach) {
  let rest = "";
  strom.on("data", (stueck) => {
    const teile = (rest + stueck).split("\n");
    rest = teile.pop() ?? "";
    for (const zeile of teile) ziel.write(`[${fach}] ${zeile}\n`);
  });
}

function thread(fach, art) {
  const w = new Worker(FACH_WORKER, {
    env: umgebungFuer(fach),
    execArgv: ["--import", TSX_LADER],
    workerData: { art },
    stdout: true,
    stderr: true,
  });
  zeilen(w.stdout, process.stdout, fach);
  zeilen(w.stderr, process.stderr, fach);
  return w;
}

/** Schema-Phase: je Fach nacheinander die Datenbank öffnen (Schema-Schritte), bevor irgendein Fach Anfragen bekommt */
async function schemaPhase() {
  for (const fach of faecher) {
    const t0 = Date.now();
    await new Promise((resolve, reject) => {
      const w = thread(fach, "schema");
      let ok = false;
      w.on("message", (m) => { if (m?.schema === "ok") ok = true; });
      w.on("error", (e) => reject(new Error(`${fach}: ${e.message}`)));
      w.on("exit", (code) => (ok ? resolve() : reject(new Error(`${fach}: Schema-Phase ohne Erfolg beendet (${code}).`))));
    });
    console.log(`[verteiler] ${fach}: Datenbank bereit (${Date.now() - t0} ms).`);
  }
}

function starte(fach) {
  const w = thread(fach, "server");
  w.on("error", (fehler) => console.error(`[verteiler] ${fach}: ${fehler.stack ?? fehler.message}`));
  const gestartet = Date.now();
  w.on("exit", (code) => {
    kinder.delete(fach);
    if (endet) {
      // direkt hier abschließen: ohne laufende Threads hat die Ereignisschleife nichts mehr und Node endete sonst vor jedem Timer
      if (kinder.size === 0) abschliessen();
      return;
    }
    // kurz nach dem Start gleich wieder weg: länger warten, damit ein Fehler die Protokolle nicht flutet
    const pause = Date.now() - gestartet < 30_000 ? 15_000 : 2_000;
    console.error(`[verteiler] ${fach} beendet (${code}), neuer Start in ${pause / 1000} s.`);
    setTimeout(() => { if (!endet) starte(fach); }, pause);
  });
  kinder.set(fach, w);
}

function beenden(signal) {
  if (endet) return;
  endet = true;
  console.log(`[verteiler] ${signal}: beende die Fächer …`);
  if (uebernahme) {
    // Übernahme abbrechen: das Werkzeug legt merici.sqlite erst ganz am Ende hin, die Einzeldateien bleiben unberührt
    console.log("[verteiler] Übernahme wird abgebrochen, beim nächsten Start beginnt sie neu.");
    uebernahme.kill("SIGTERM");
    return;
  }
  server.close();
  for (const w of kinder.values()) w.postMessage("stopp");
  // Docker wartet 10 s bis SIGKILL: spätestens nach 8 s hart beenden
  const ende = setTimeout(() => {
    for (const w of kinder.values()) void w.terminate();
    process.exit(0);
  }, 8_000);
  ende.unref();
  if (kinder.size === 0) abschliessen();
}
/** Alle Fächer sauber beendet: Datenbank abschließen (nur nach dem Start, vorher gibt es keine Verbindungen der Fächer), dann Ende */
function abschliessen() {
  if (phase === "laeuft" && !schliesseSauber(datenOrdner)) console.error("[verteiler] -wal blieb liegen (wird beim nächsten Start übernommen).");
  process.exit(0);
}
// Läuft die Frist während des Betriebs ab, beendet sich der Container (und startet wegen der Prüfung oben nicht wieder)
setInterval(() => {
  if (!endet && !darfLaufen(pruefeAblauf(datenOrdner))) { console.error("[verteiler] Löschfrist der Testkopie abgelaufen, beende mich."); beenden("Löschfrist"); }
}, 5 * 60_000).unref();
process.on("SIGTERM", () => beenden("SIGTERM"));
process.on("SIGINT", () => beenden("SIGINT"));

// ---------- Startseite ----------

// Anmeldung mit Code auf der Startseite: nur, wenn ein Fach Codes für alle Fächer annimmt (KONTO_SITZUNG und Geheimnis); dorthin schickt code.js
const codeFach = codeZielFach(env, faecher, standard, [...gesperrt]);
const codeAnmeldung = codeFach !== null;
// Rückfall (Konto-Schicht an, Geheimnis da, kein Fach mit Konto-Sitzung): nur der QR-Link /anmelden mit dem Code an das Standardfach; die Startseite
// unter / bleibt ohne Code-Teile wie vorher
const rueckfallFach = codeAnmeldung ? null : codeRueckfallFach(env, faecher, standard, [...gesperrt]);
const anmeldenSeite = codeAnmeldung || rueckfallFach !== null;
if (!codeAnmeldung && /^(an|ein|ja|true|1|on)$/i.test((env.KONTO_SCHICHT ?? "").trim()) && faecher.length > 1) {
  console.warn(rueckfallFach
    ? `[verteiler] Kein Fach mit KONTO_SITZUNG=an: Karten „Merici“ melden über /anmelden nur in ${rueckfallFach} an (Rückfall), auf den Fach-Seiten je Fach.`
    : "[verteiler] Anmeldung mit Code auf der Startseite aus: kein Fach mit KONTO_SITZUNG=an und Geheimnis der Codes für alle Fächer.");
}
// Merici-App als Ganzes (Paket 16): nur mit Konto-Schicht und Konto-Sitzung; das Fach, über das die Startseite die Mitteilungen anmeldet
const wurzelFach = wurzelAppFach(env, faecher, standard, [...gesperrt]);
const wurzelDateien = wurzelFach ? { manifest: wurzelManifest(), sw: wurzelServiceWorker() } : null;
// Fachunabhängige Verwaltung (Paket 17): nur mit KONTO_VERWALTUNG und der Merici-App; ihr Bundle und ihre Routen kommen vom Wurzel-Fach
const verwaltungFach = verwaltungAn(env, faecher, standard, [...gesperrt]);
// Abmelden nach Inaktivität (Paket 19): Dateien der Startseite, zwei davon aus dem Kern (dieselben wie in den Fächern)
const sitzungStart = pruefFaecher.length > 0;
const KERN_LEERLAUF = path.join(HIER, "../../packages/kern/src/leerlauf");
const SITZUNG_DATEIEN = { "sitzung.js": path.join(START, "sitzung.js"), "leerlauf-kern.js": path.join(KERN_LEERLAUF, "leerlauf-kern.mjs"), "leerlauf.css": path.join(KERN_LEERLAUF, "leerlauf.css") };
const startHtml = (pfad = "/", admin = false) => {
  const fachDerCodes = codeFach ?? (pfad === "/anmelden" ? rueckfallFach : null);
  let html = startseiteCodeTeile(fs.readFileSync(path.join(START, "index.html"), "utf8").replaceAll("{{STANDARD}}", standard), fachDerCodes, codeFach ? pruefFaecher : []);
  html = startseiteSitzungTeile(startseiteWurzelTeile(html, wurzelFach), sitzungStart);
  for (const f of Object.keys(ALLE)) if (!faecher.includes(f)) html = html.replace(new RegExp(`\\s*<li data-fach="${f}">.*?</li>`, "s"), "");
  // Fächer nur für Plattform-Admins: Kachel heraus, für Admins in eine eigene Gruppe darunter; für alle anderen steht nichts davon im HTML
  let eigene = "";
  for (const f of gesperrt) {
    const kachel = html.match(new RegExp(`\\s*<li data-fach="${f}">.*?</li>`, "s"));
    if (!kachel) continue;
    html = html.replace(kachel[0], "");
    if (admin) eigene += kachel[0];
  }
  if (eigene) html = html.replace('<nav class="konto-zeile"', () => `<section class="nur-admin" aria-labelledby="nur-admin-titel">\n        <h2 id="nur-admin-titel">Nur für dich sichtbar</h2>\n        <p>Im Aufbau. Alle anderen sehen diese Fächer nicht.</p>\n        <ul>${eigene}\n        </ul>\n      </section>\n      <nav class="konto-zeile"`);
  // Fächer im Aufbau: Kachel heraus, dafür ein kleiner Verweis im Fuß (Name aus der Kachel); ohne solche Fächer kein Fuß
  let aufbau = "";
  for (const f of imAufbau) {
    const kachel = html.match(new RegExp(`\\s*<li data-fach="${f}">.*?<strong>(.*?)</strong>.*?</li>`, "s"));
    if (!kachel) continue;
    html = html.replace(kachel[0], "");
    aufbau += ` <a href="${f}/"><img src="${f}/icon.svg" alt="" />${kachel[1]}</a>`;
  }
  return aufbau ? html.replace("Im Aufbau:{{AUFBAU}}", `Im Aufbau:${aufbau}`) : html.replace(/\s*<footer class="aufbau">.*?<\/footer>/s, "");
};
const TYPEN = { ".svg": "image/svg+xml", ".png": "image/png", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8" };
const START_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";
const sicherheit = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin" };

async function startseite(req, res, pfad) {
  if (pfad === "/" || pfad === "/index.html" || (anmeldenSeite && pfad === "/anmelden")) {
    // mit gesperrten Fächern hängt die Seite an der Person: nie zwischenspeichern
    const p = gesperrt.size && req.method === "GET" ? await pruefeAdmin(req.headers.cookie) : { admin: false, setCookies: [] };
    res.writeHead(200, {
      "Content-Type": TYPEN[".html"], "Cache-Control": gesperrt.size ? "private, no-store" : "no-cache", "Content-Security-Policy": START_CSP, ...sicherheit,
      ...(p.setCookies.length ? { "Set-Cookie": p.setCookies } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : startHtml(pfad, p.admin));
    return true;
  }
  const name = pfad.slice(1);
  if (!/^[a-z0-9-]+\.(svg|png|js|css)$/.test(name)) return false;
  if (name === "code.js" && !anmeldenSeite) return false;
  if (name === "mitteilungen.js" && !wurzelFach) return false;
  if (name in SITZUNG_DATEIEN && !sitzungStart) return false;
  const datei = SITZUNG_DATEIEN[name] ?? path.join(START, name);
  if (!fs.existsSync(datei)) return false;
  res.writeHead(200, { "Content-Type": TYPEN[path.extname(name)], "Cache-Control": "public, max-age=3600", ...sicherheit });
  if (req.method === "HEAD") res.end();
  else fs.createReadStream(datei).pipe(res);
  return true;
}

/** Manifest und Service Worker der Merici-App an der Wurzel (Paket 16); ohne Konto-Sitzung nicht behandelt (404 wie vorher) */
function wurzelApp(req, res, pfad) {
  if (!wurzelDateien || (req.method !== "GET" && req.method !== "HEAD")) return false;
  if (pfad === WURZEL_MANIFEST) {
    res.writeHead(200, { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "no-cache", ...sicherheit });
    res.end(req.method === "HEAD" ? undefined : wurzelDateien.manifest);
    return true;
  }
  if (pfad === WURZEL_SW) {
    // immer frisch prüfen (no-cache), sonst greift ein Update erst spät; Bereich „/“
    res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache", "Service-Worker-Allowed": "/", ...sicherheit });
    res.end(req.method === "HEAD" ? undefined : wurzelDateien.sw);
    return true;
  }
  return false;
}

// ---------- Weiterleiten an die Fach-Server ----------

/** Fach und Pfad für den Fach-Server: aus dem Pfad, sonst aus dem Referer (Bilder mit absolutem Pfad aus einer Fach-Seite) */
function ziel(req, pfad) {
  // Die internen Kennzahlen-Routen gibt es für Browser nie (404): weder /<fach>/api/konto/kennzahlen/… noch der Referer-Rückfall mit absolutem Pfad
  if (istKennzahlenPfad(pfad)) return null;
  const teil = pfad.split("/")[1];
  if (faecher.includes(teil)) return { fach: teil, pfad: pfad.slice(teil.length + 1) || "/" };
  if (pfad === "/" || pfad === "/index.html" || (anmeldenSeite && pfad === "/anmelden")) return null;
  // Sicherheitsnetz: Die Apps schreiben manche Pfade absolut ("/bilder/x.webp", "/anteil/…"). Kommt die Anfrage von einer Seite
  // unter /mathe/, gehört sie zu Mathe. Referrer-Policy der Apps ist same-origin, der Referer ist also da.
  const referer = req.headers.referer;
  if (!referer) return null;
  try {
    const herkunft = new URL(referer);
    if (herkunft.host !== req.headers.host && herkunft.host !== req.headers["x-forwarded-host"]) return null;
    // Seiten der Verwaltung laufen im Bundle des Wurzel-Fachs: ihre absoluten Pfade (/api/…) gehören dorthin
    if (verwaltungFach && istVerwaltungsHerkunft(herkunft.pathname)) return { fach: verwaltungFach, pfad, ueberReferer: true };
    const fach = herkunft.pathname.split("/")[1];
    return faecher.includes(fach) ? { fach, pfad, ueberReferer: true } : null;
  } catch {
    return null;
  }
}

function kopfzeilen(req, fach) {
  const kopf = { ...req.headers };
  const vorher = req.headers["x-forwarded-for"];
  const adresse = req.socket.remoteAddress ?? "";
  kopf["x-forwarded-for"] = vorher ? `${vorher}, ${adresse}` : adresse;
  kopf["x-forwarded-host"] ??= req.headers.host ?? "";
  kopf["x-forwarded-proto"] ??= publicUrl.startsWith("https://") ? "https" : "http";
  kopf["x-forwarded-prefix"] = `/${fach}`;
  // das Geheimnis der internen Routen reist nie vom Browser zum Fach-Server (auch nicht, wenn jemand es errät)
  for (const name of Object.keys(kopf)) if (name.toLowerCase() === "x-konto-intern") delete kopf[name];
  return kopf;
}

/**
 * Sperre der Fächer nur für Plattform-Admins, vor JEDEM Weg zu einem Fach. Offene Fächer: sofort null. Gesperrte: Für Admins die Cookie-Zeilen
 * der Prüfung, für alle anderen ist mit 404 geantwortet und das Ergebnis false.
 */
async function zugang(req, res, fach, pfad) {
  if (!gesperrt.has(fach)) return null;
  const p = await pruefeAdmin(req.headers.cookie);
  if (p.admin) return p.setCookies;
  sperrAntwort(req, res, pfad, p.setCookies, sicherheit);
  return false;
}

async function weiter(req, res, z) {
  const cookies = await zugang(req, res, z.fach, z.pfad);
  // gesperrt, oder der Browser ist während der Prüfung gegangen
  if (cookies === false || res.destroyed) return;
  leiteWeiter(req, res, z, cookies);
}

/** `privat`: null für offene Fächer, sonst die Cookie-Zeilen der Admin-Prüfung (Antwort dann nie zwischenspeichern) */
function leiteWeiter(req, res, z, privat) {
  const kopfAnFach = kopfzeilen(req, z.fach);
  if (z.verwaltungSeite) {
    // index.html der Verwaltung: unkomprimiert und vollständig holen, damit der Verteiler die Kopfangaben des Fachs ersetzen kann
    for (const name of ["accept-encoding", "if-none-match", "if-modified-since"]) delete kopfAnFach[name];
  }
  const anfrage = http.request(
    { host: "127.0.0.1", port: ALLE[z.fach].port, method: req.method, path: z.pfad + suche(req.url), headers: kopfAnFach },
    (antwort) => {
      if (z.verwaltungSeite && /text\/html/i.test(String(antwort.headers["content-type"] ?? "")) && !antwort.headers["content-encoding"]) {
        const teile = [];
        antwort.on("data", (t) => teile.push(t));
        antwort.on("end", () => {
          const text = verwaltungSeite(Buffer.concat(teile).toString("utf8"));
          const kopf = { ...antwort.headers };
          for (const name of ["content-length", "etag", "last-modified", "transfer-encoding"]) delete kopf[name];
          kopf["content-length"] = String(Buffer.byteLength(text));
          kopf["cache-control"] = "no-cache";
          res.writeHead(antwort.statusCode ?? 502, kopf);
          res.end(req.method === "HEAD" ? undefined : text);
        });
        antwort.on("aborted", () => res.destroy());
        antwort.on("error", () => res.destroy());
        return;
      }
      const kopf = privat ? privateKopfzeilen(antwort.rawHeaders, privat) : [...antwort.rawHeaders];
      // gleicher Pfad, je nach Fach andere Datei (/lob/…): der Browser-Cache muss die Herkunft mit beachten
      if (z.ueberReferer) kopf.push("Vary", "Referer");
      res.writeHead(antwort.statusCode ?? 502, antwort.statusMessage, kopf);
      antwort.pipe(res);
      // bricht der Fach-Server mitten in der Antwort ab (Neustart), den Browser nicht hängen lassen
      antwort.on("aborted", () => res.destroy());
      antwort.on("error", () => res.destroy());
    },
  );
  // schließt der Browser vorher (z. B. abgebrochener KI-Chat), auch die Anfrage an den Fach-Server beenden
  res.on("close", () => { if (!res.writableFinished) anfrage.destroy(); });
  anfrage.on("error", () => {
    if (res.headersSent) { res.destroy(); return; }
    res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "5", ...sicherheit });
    res.end(`${z.fach} startet gerade oder ist nicht erreichbar. Bitte gleich noch einmal versuchen.`);
  });
  req.pipe(anfrage);
}

const suche = (url) => { const i = (url ?? "").indexOf("?"); return i < 0 ? "" : url.slice(i); };
const pfadVon = (url) => (url ?? "/").split("?")[0] || "/";

// ---------- Gemeinsame Redirect-URI (OIDC_GEMEINSAMER_CALLBACK) ----------

const NEUTRAL = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Anmeldung</title><body style="font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:2rem auto;padding:0 1rem"><h1>Anmeldung nicht möglich</h1><p>Die Anmeldung konnte nicht abgeschlossen werden. Bitte beginne noch einmal auf der Startseite.</p><p><a href="/">Zur Startseite</a></p></body></html>`;

/** Neutrale Fehlerseite ohne Angaben aus der Anfrage (nie ein Echo, nie eine Weiterleitung) */
function neutral400(res) {
  res.writeHead(400, { "Content-Type": TYPEN[".html"], "Cache-Control": "no-store", "Content-Security-Policy": START_CSP, ...sicherheit });
  res.end(NEUTRAL);
}

/**
 * GET <Wurzel>/auth/iserv/callback (und /auth/sso/<id>/callback): Das Fach steht im state („mathe.<zufall>“). Der Verteiler prüft es gegen seine
 * Fächerliste und reicht die Anfrage INTERN an /<fach>/auth/…/callback weiter (Proxy wie jede andere Anfrage: Query unverändert, Cookies
 * durchgereicht, Set-Cookie der Antwort unverändert zurück; der Browser wird nie weitergeleitet). Das Präfix „spike.“ geht nur im Testsystem an
 * die Spike-Seite. Alles andere (Präfix fehlt, doppelt, unbekannt) gibt 400.
 * Liefert true, wenn die Anfrage behandelt ist.
 */
async function gemeinsamerCallbackBehandeln(req, res, pfad) {
  const z = waehleCallbackZiel({ pfad, suche: suche(req.url), faecher, spike: Boolean(env.TESTSYSTEM_HINWEIS) });
  if (!z) return false;
  if (req.method !== "GET") {
    res.writeHead(405, { Allow: "GET", "Content-Type": "text/plain; charset=utf-8", ...sicherheit });
    res.end("Nur GET.");
    return true;
  }
  if (z.art === "fach") { weiter(req, res, { fach: z.fach, pfad: z.pfad }); return true; }
  if (z.art === "spike") {
    req.url = `/spike-0b/rueck${suche(req.url)}`;
    if (await spikeBehandeln(req, res, { env, publicUrl })) return true;
  }
  neutral400(res);
  return true;
}

// ---------- Gesundheit ----------

async function gesund() {
  const antworten = await Promise.all(faecher.map(async (f) => {
    try { return (await fetch(`http://127.0.0.1:${ALLE[f].port}/api/config`, { signal: AbortSignal.timeout(4000) })).ok; } catch { return false; }
  }));
  return Object.fromEntries(faecher.map((f, i) => [f, antworten[i]]));
}

// ---------- Server ----------

const server = http.createServer(async (req, res) => {
  const pfad = pfadVon(req.url);
  if (pfad === "/healthz") {
    const frist = pruefeAblauf(datenOrdner);
    if (!darfLaufen(frist)) {
      res.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ phase: "testkopie-abgelaufen", ablauf: frist.art }));
      return;
    }
    const stand = phase === "laeuft" ? await gesund() : {};
    const ok = phase === "laeuft" && Object.values(stand).every(Boolean);
    res.writeHead(ok ? 200 : 503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    // öffentlich: Fächer nur für Plattform-Admins zählen in `ok` mit, werden aber nicht genannt
    res.end(JSON.stringify({ phase, ...Object.fromEntries(Object.entries(stand).filter(([f]) => !gesperrt.has(f))) }));
    return;
  }
  // /mathe ohne Schrägstrich → /mathe/ (sonst stimmen die relativen Pfade der Oberfläche nicht)
  const teil = pfad.slice(1);
  if (faecher.includes(teil)) {
    const cookies = await zugang(req, res, teil, "/");
    if (cookies === false) return;
    res.writeHead(301, { Location: `/${teil}/${suche(req.url)}`, ...(cookies ? { "Cache-Control": "private, no-store", ...(cookies.length ? { "Set-Cookie": cookies } : {}) } : {}) });
    res.end();
    return;
  }
  // eine Redirect-URI für alle Fächer: Callback am Wurzelpfad, das Fach steht im state (nur mit OIDC_GEMEINSAMER_CALLBACK)
  if (gemeinsamerCallback && await gemeinsamerCallbackBehandeln(req, res, pfad)) return;
  // Spike 0b: Messseite, nur in einer Testinstallation (TESTSYSTEM_HINWEIS), sonst unverändert
  if (pfad.startsWith("/spike-0b") && await spikeBehandeln(req, res, { env, publicUrl })) return;
  // Merici-App an der Wurzel: vor dem Referer-Rückfall, damit /sw.js und /manifest.webmanifest nie bei einem Fach landen
  if (wurzelApp(req, res, pfad)) return;
  // Verwaltung an der Wurzel (nur mit KONTO_VERWALTUNG): /verwaltung → /verwaltung/, /verwaltung/… an das Wurzel-Fach ohne das Präfix
  if (verwaltungFach) {
    const symbol = verwaltungsSymbol(pfad);
    if (symbol && (req.method === "GET" || req.method === "HEAD") && await startseite(req, res, symbol)) return;
    const w = verwaltungsWeg(pfad);
    if (w?.art === "umleiten") {
      res.writeHead(301, { Location: `/verwaltung/${suche(req.url)}`, ...sicherheit });
      res.end();
      return;
    }
    if (w?.art === "unbekannt") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...sicherheit });
      res.end("Nicht gefunden.");
      return;
    }
    if (w?.art === "weiter") {
      if (istKennzahlenPfad(w.pfad)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...sicherheit });
        res.end("Nicht gefunden.");
        return;
      }
      weiter(req, res, { fach: verwaltungFach, pfad: w.pfad, verwaltungSeite: w.seite && (req.method === "GET" || req.method === "HEAD") });
      return;
    }
  }
  // ein MCP-Server für alle Fächer: vor dem Referer-Rückfall. Interne Köpfe kommen nie von außen: 404 wie bei den internen Pfaden
  if (verwaltungFach && pfad === "/mcp") {
    if (req.headers["x-konto-intern"] !== undefined || req.headers["x-konto-beleg"] !== undefined) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...sicherheit });
      res.end("Nicht gefunden.");
      return;
    }
    weiter(req, res, { fach: verwaltungFach, pfad: "/mcp-gesamt" });
    return;
  }
  const z = ziel(req, pfad);
  if (z) { weiter(req, res, z); return; }
  if ((req.method === "GET" || req.method === "HEAD") && await startseite(req, res, pfad)) return;
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...sicherheit });
  res.end("Nicht gefunden.");
});

// Kein Fach nutzt WebSockets: Upgrade-Anfragen ablehnen statt offen hängen zu lassen
server.on("upgrade", (_req, socket) => {
  socket.on("error", () => undefined);
  socket.end("HTTP/1.1 501 Not Implemented\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
});

// ---------- Start ----------

let entscheidung = startentscheidung(datenOrdner, env);
if (entscheidung.art === "migration-noetig" && entscheidung.automatisch && env.MERICI_MIGRATION !== "aus") {
  // Umstieg von einer Datei je Fach auf eine Datei: einmal, vor allem anderen, als eigener kurzer Prozess. Das Werkzeug lässt die
  // Einzeldateien unberührt, prüft jede Tabelle und legt merici.sqlite erst ganz am Ende hin; bei jedem Zweifel bricht es ab.
  console.log("[verteiler] Alte Einzeldateien gefunden, führe sie in merici.sqlite zusammen (merici-daten) …");
  const werkzeug = fileURLToPath(new URL("../../packages/kern/scripts/merici-daten.ts", import.meta.url));
  // asynchron, damit ein Stopp (docker stop) ankommt: beenden() reicht ihn an das Werkzeug weiter, das dabei nichts hinterlässt
  const status = await new Promise((fertig) => {
    uebernahme = spawn(process.execPath, ["--import", TSX_LADER, werkzeug, "zusammenfuehren", "--ordner", datenOrdner], { env, stdio: "inherit" });
    uebernahme.on("error", (e) => { console.error(`[verteiler] ${e.message}`); fertig(1); });
    uebernahme.on("exit", (code) => fertig(code ?? 1));
  });
  uebernahme = null;
  if (endet) process.exit(0);
  if (status !== 0) {
    console.error("[verteiler] Zusammenführen abgebrochen (siehe oben). Die Einzeldateien sind unverändert. Start abgebrochen.");
    process.exit(1);
  }
  entscheidung = startentscheidung(datenOrdner, env);
}
for (const h of entscheidung.hinweise) console.warn(`[verteiler] ${h}`);
if (entscheidung.art === "migration-noetig" || entscheidung.art === "kaputt") {
  console.error(`[verteiler] Start abgebrochen, nichts verändert: ${entscheidung.grund}`);
  process.exit(1);
}
if (entscheidung.art === "neu") {
  console.log(`[verteiler] Neue Installation: lege ${path.join(datenOrdner, "merici.sqlite")} an.`);
  legeGesamtdateiAn(datenOrdner);
}
// Port gleich öffnen (Gesundheitsprüfung meldet die Phase), Anfragen an Fächer bekommen bis zum Start 503
server.listen(port, () => console.log(`[verteiler] Port ${port} offen, Fächer starten …`));
phase = "schema";
try {
  await schemaPhase();
} catch (e) {
  phase = "fehler";
  console.error(`[verteiler] Schema-Phase fehlgeschlagen, kein Fach startet: ${e.message}`);
  process.exit(1);
}
if (!endet) {
  for (const f of faecher) starte(f);
  phase = "laeuft";
  console.log(`[verteiler] Merici auf Port ${port}: ${faecher.map((f) => `${publicUrl}/${f}/`).join(", ")} (Startseite ${publicUrl}/)`);
}
