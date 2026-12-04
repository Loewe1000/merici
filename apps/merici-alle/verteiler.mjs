// Merici in einem Container: startet die Fach-Server (Mathe, Physik, Informatik) und verteilt die Anfragen nach Pfad.
//   /             Startseite „Fach wählen“ (start/index.html)
//   /mathe/…      → Mathe-Server, ohne „/mathe“ (die App sieht weiter /api/…; PUBLIC_URL der App endet auf /mathe)
//   /physik/…, /informatik/… ebenso
// Ohne Abhängigkeiten (nur Node), läuft als Hauptprozess im Container (Dockerfile). Einstellungen über Umgebungsvariablen:
//   PUBLIC_URL      öffentliche Adresse ohne Fach, z. B. https://merici.schule.example (Pflicht im Betrieb)
//   FAECHER         welche Fächer laufen, Standard „mathe,physik,informatik“
//   STANDARD_FACH   Ziel alter Links ohne Fach (…/#/tp/x), Standard: das erste Fach
//   PORT            Port des Verteilers, Standard 8787
//   TRUST_PROXY_HOPS Zahl der Proxys vor dem Container (Standard 1); für die Fach-Server zählt der Verteiler einen dazu
//   MATHE__XYZ=…    setzt XYZ nur für ein Fach (ebenso PHYSIK__, INFORMATIK__), z. B. MATHE__MCP_ENABLED=true
// Alle übrigen Variablen (SESSION_SECRET, IServ, Mail …) gelten für alle Fächer.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "../..");
const START = path.join(HIER, "start");

/** Fach → Ordner, Datenbankdatei (alte Namen aus Kompatibilität, wie in den einzelnen Containern) und interner Port */
const ALLE = {
  mathe: { app: "merici-mathe", db: "mericimathe.sqlite", port: 8801 },
  physik: { app: "merici-physik", db: "angelektron.sqlite", port: 8802 },
  informatik: { app: "merici-informatik", db: "nutrotto.sqlite", port: 8803 },
};

const env = process.env;
const faecher = (env.FAECHER ?? "mathe,physik,informatik").split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
for (const f of faecher) if (!ALLE[f]) { console.error(`[verteiler] Unbekanntes Fach „${f}“ in FAECHER (möglich: ${Object.keys(ALLE).join(", ")}).`); process.exit(1); }
if (!faecher.length) { console.error("[verteiler] FAECHER ist leer."); process.exit(1); }
const standard = faecher.includes(env.STANDARD_FACH ?? "") ? env.STANDARD_FACH : faecher[0];
const port = Number(env.PORT ?? 8787);
const publicUrl = (env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, "");
const hops = Math.max(0, Number.parseInt(env.TRUST_PROXY_HOPS ?? "1", 10) || 0);
const datenOrdner = env.DATA_DIR ?? "/data";

if (!env.PUBLIC_URL) console.warn(`[verteiler] PUBLIC_URL ist nicht gesetzt, nehme ${publicUrl}. Für die Anmeldung mit dem Schulkonto muss sie stimmen.`);

// ---------- Fach-Server starten und am Leben halten ----------

const kinder = new Map();
let endet = false;

function umgebungFuer(fach) {
  const { db, port: innen } = ALLE[fach];
  const eigene = {};
  const praefix = fach.toUpperCase() + "__";
  for (const [k, v] of Object.entries(env)) if (k.startsWith(praefix)) eigene[k.slice(praefix.length)] = v;
  const fremd = Object.keys(ALLE).map((f) => f.toUpperCase() + "__");
  const geteilt = Object.fromEntries(Object.entries(env).filter(([k]) => !fremd.some((p) => k.startsWith(p))));
  return {
    ...geteilt,
    NODE_ENV: env.NODE_ENV ?? "production",
    DATABASE_PATH: path.join(datenOrdner, db),
    ...eigene,
    // fest: der Verteiler spricht die Fach-Server intern an
    PORT: String(innen),
    PUBLIC_URL: `${publicUrl}/${fach}`,
    TRUST_PROXY_HOPS: String(hops + 1),
  };
}

function starte(fach) {
  const ordner = path.join(REPO, "apps", ALLE[fach].app);
  const tsx = path.join(REPO, "node_modules", ".bin", "tsx");
  const kind = spawn(tsx, ["server/index.ts"], { cwd: ordner, env: umgebungFuer(fach), stdio: ["ignore", "pipe", "pipe"] });
  const zeilen = (strom, ziel) => {
    let rest = "";
    strom.on("data", (stueck) => {
      const teile = (rest + stueck).split("\n");
      rest = teile.pop() ?? "";
      for (const zeile of teile) ziel.write(`[${fach}] ${zeile}\n`);
    });
  };
  zeilen(kind.stdout, process.stdout);
  zeilen(kind.stderr, process.stderr);
  const gestartet = Date.now();
  kind.on("exit", (code, signal) => {
    kinder.delete(fach);
    if (endet) return;
    // kurz nach dem Start gleich wieder weg: länger warten, damit ein Fehler die Protokolle nicht flutet
    const pause = Date.now() - gestartet < 30_000 ? 15_000 : 2_000;
    console.error(`[verteiler] ${fach} beendet (${signal ?? code}), neuer Start in ${pause / 1000} s.`);
    setTimeout(() => { if (!endet) starte(fach); }, pause);
  });
  kinder.set(fach, kind);
}

function beenden(signal) {
  if (endet) return;
  endet = true;
  console.log(`[verteiler] ${signal}: beende die Fach-Server …`);
  for (const kind of kinder.values()) kind.kill("SIGTERM");
  const ende = setTimeout(() => process.exit(0), 10_000);
  ende.unref();
  const warte = setInterval(() => { if (kinder.size === 0) process.exit(0); }, 200);
  warte.unref();
}
process.on("SIGTERM", () => beenden("SIGTERM"));
process.on("SIGINT", () => beenden("SIGINT"));

// ---------- Startseite ----------

const startHtml = () => {
  let html = fs.readFileSync(path.join(START, "index.html"), "utf8").replaceAll("{{STANDARD}}", standard);
  for (const f of Object.keys(ALLE)) if (!faecher.includes(f)) html = html.replace(new RegExp(`\\s*<li data-fach="${f}">.*?</li>`, "s"), "");
  return html;
};
const TYPEN = { ".svg": "image/svg+xml", ".png": "image/png", ".js": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8" };
const START_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";
const sicherheit = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin" };

function startseite(req, res, pfad) {
  if (pfad === "/" || pfad === "/index.html") {
    res.writeHead(200, { "Content-Type": TYPEN[".html"], "Cache-Control": "no-cache", "Content-Security-Policy": START_CSP, ...sicherheit });
    res.end(req.method === "HEAD" ? undefined : startHtml());
    return true;
  }
  const name = pfad.slice(1);
  if (!/^[a-z0-9-]+\.(svg|png|js)$/.test(name)) return false;
  const datei = path.join(START, name);
  if (!fs.existsSync(datei)) return false;
  res.writeHead(200, { "Content-Type": TYPEN[path.extname(name)], "Cache-Control": "public, max-age=3600", ...sicherheit });
  if (req.method === "HEAD") res.end();
  else fs.createReadStream(datei).pipe(res);
  return true;
}

// ---------- Weiterleiten an die Fach-Server ----------

/** Fach und Pfad für den Fach-Server: aus dem Pfad, sonst aus dem Referer (Bilder mit absolutem Pfad aus einer Fach-Seite) */
function ziel(req, pfad) {
  const teil = pfad.split("/")[1];
  if (faecher.includes(teil)) return { fach: teil, pfad: pfad.slice(teil.length + 1) || "/" };
  if (pfad === "/" || pfad === "/index.html") return null;
  // Sicherheitsnetz: Die Apps schreiben manche Pfade absolut ("/bilder/x.webp", "/anteil/…"). Kommt die Anfrage von einer Seite
  // unter /mathe/, gehört sie zu Mathe. Referrer-Policy der Apps ist same-origin, der Referer ist also da.
  const referer = req.headers.referer;
  if (!referer) return null;
  try {
    const herkunft = new URL(referer);
    if (herkunft.host !== req.headers.host && herkunft.host !== req.headers["x-forwarded-host"]) return null;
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
  return kopf;
}

function weiter(req, res, z) {
  const anfrage = http.request(
    { host: "127.0.0.1", port: ALLE[z.fach].port, method: req.method, path: z.pfad + suche(req.url), headers: kopfzeilen(req, z.fach) },
    (antwort) => {
      const kopf = [...antwort.rawHeaders];
      // gleicher Pfad, je nach Fach andere Datei (/lob/…): der Browser-Cache muss die Herkunft mit beachten
      if (z.ueberReferer) kopf.push("Vary", "Referer");
      res.writeHead(antwort.statusCode ?? 502, antwort.statusMessage, kopf);
      antwort.pipe(res);
    },
  );
  anfrage.on("error", () => {
    if (res.headersSent) { res.destroy(); return; }
    res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "5", ...sicherheit });
    res.end(`${z.fach} startet gerade oder ist nicht erreichbar. Bitte gleich noch einmal versuchen.`);
  });
  req.pipe(anfrage);
}

const suche = (url) => { const i = (url ?? "").indexOf("?"); return i < 0 ? "" : url.slice(i); };
const pfadVon = (url) => (url ?? "/").split("?")[0] || "/";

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
    const stand = await gesund();
    const ok = Object.values(stand).every(Boolean);
    res.writeHead(ok ? 200 : 503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(stand));
    return;
  }
  // /mathe ohne Schrägstrich → /mathe/ (sonst stimmen die relativen Pfade der Oberfläche nicht)
  const teil = pfad.slice(1);
  if (faecher.includes(teil)) {
    res.writeHead(301, { Location: `/${teil}/${suche(req.url)}` });
    res.end();
    return;
  }
  const z = ziel(req, pfad);
  if (z) { weiter(req, res, z); return; }
  if ((req.method === "GET" || req.method === "HEAD") && startseite(req, res, pfad)) return;
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...sicherheit });
  res.end("Nicht gefunden.");
});

// WebSockets (falls ein Fach sie nutzt) ebenso weiterreichen
server.on("upgrade", (req, socket, kopf) => {
  const z = ziel(req, pfadVon(req.url));
  if (!z) { socket.destroy(); return; }
  const anfrage = http.request({ host: "127.0.0.1", port: ALLE[z.fach].port, method: req.method, path: z.pfad + suche(req.url), headers: kopfzeilen(req, z.fach) });
  anfrage.on("upgrade", (antwort, innen, innenKopf) => {
    socket.write(`HTTP/1.1 ${antwort.statusCode} ${antwort.statusMessage}\r\n` + antwort.rawHeaders.reduce((s, v, i, a) => (i % 2 ? s : s + `${v}: ${a[i + 1]}\r\n`), "") + "\r\n");
    if (innenKopf.length) socket.write(innenKopf);
    if (kopf.length) innen.write(kopf);
    innen.pipe(socket).pipe(innen);
  });
  anfrage.on("error", () => socket.destroy());
  anfrage.end();
});

for (const f of faecher) starte(f);
server.listen(port, () => {
  console.log(`[verteiler] Merici auf Port ${port}: ${faecher.map((f) => `${publicUrl}/${f}/`).join(", ")} (Startseite ${publicUrl}/)`);
});
