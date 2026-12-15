// Aus den .env-Dateien einzelner Fach-Container die eine .env des gemeinsamen Containers machen (Umstieg auf einen Container).
// Läuft dort, wo die Dateien liegen (auf dem Server, im Image: node env-zusammenfuehren.mjs …). Gibt NIE Werte aus, nur Namen.
//
//   node env-zusammenfuehren.mjs --ziel /pfad/.env --public-url https://merici.example \
//        mathe=/alt/mathe/.env physik=/alt/physik/.env informatik=/alt/informatik/.env [musik=/alt/musik/.env] [--trocken]
//
// Regeln:
// - Gleicher Wert in allen Dateien → einmal ohne Präfix. Sonst je Fach mit Präfix (MATHE__XYZ=…), nur für die Fächer, die ihn haben.
// - SESSION_SECRET immer je Fach (MATHE__SESSION_SECRET …): verschlüsselte Einstellungen hängen am Geheimnis ihres Fachs.
// - Nicht übernommen: DATABASE_PATH (alle Fächer nutzen merici.sqlite), PORT, PUBLIC_URL, START_URL, TRUST_PROXY_HOPS, NODE_ENV
//   (setzt der gemeinsame Container selbst), Compose-Variablen der alten Container (MERICIMATHE_PORT …) und schon vorhandene Fach-Präfixe.
// - Neu: PUBLIC_URL (ohne Fach), FAECHER (die genannten Fächer), TRUST_PROXY_HOPS=1, dazu --zusatz KEY=WERT (mehrfach, z. B. MERICI_NAME).
// - Neu, wenn keine Quelle es hat: KONTO_CODE_GEHEIMNIS (zufällig, 43 Zeichen). Ohne gemeinsames SESSION_SECRET (siehe oben: immer je Fach)
//   gäbe es sonst mit KONTO_SITZUNG=an keine Codes für alle Fächer und keine Mitteilungen der Merici-App. Ohne die Konto-Schalter wirkt es nicht.
// - Das Ziel wird nie überschrieben und mit Rechten 600 angelegt.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALLE } from "./faecher.mjs";

export const NICHT_UEBERNEHMEN = new Set(["DATABASE_PATH", "PORT", "PUBLIC_URL", "START_URL", "TRUST_PROXY_HOPS", "NODE_ENV"]);
export const IMMER_JE_FACH = new Set(["SESSION_SECRET"]);
/** Compose-Variablen der alten Container (Port, Besitzer, Name): gehören nicht in den gemeinsamen Container */
export const ALT_COMPOSE = /^(MERICIMATHE|ANGELEKTRON|NUTROTTO|MERICIMUSIK|MERICI)_(PORT|UID|GID|NAME)$/;

/** .env lesen: KEY=WERT je Zeile, Kommentare und Leerzeilen übergehen; der Wert bleibt roh (auch Anführungszeichen) */
export function leseEnv(text) {
  const out = new Map();
  for (const zeile of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(zeile);
    if (m) out.set(m[1], m[2]);
  }
  return out;
}

/**
 * @param {Record<string, Map<string, string>>} quellen  Fach → gelesene .env
 * @param {{ publicUrl: string, zusatz?: string[], geheimnis?: () => string }} optionen  geheimnis: nur für Tests (sonst zufällig)
 * @returns {{ zeilen: string[], bericht: { name: string, art: "gleich" | "je Fach" | "weggelassen" | "neu", faecher: string[] }[] }}
 */
export function fuehreZusammen(quellen, { publicUrl, zusatz = [], geheimnis }) {
  const faecher = Object.keys(quellen);
  const praefixe = Object.keys(ALLE).map((f) => f.toUpperCase() + "__");
  const namen = [...new Set(faecher.flatMap((f) => [...quellen[f].keys()]))].sort();
  const zeilen = [
    "# Gemeinsamer Merici-Container, zusammengeführt aus den .env der einzelnen Fächer (apps/merici-alle/env-zusammenfuehren.mjs)",
    `PUBLIC_URL=${publicUrl}`,
    `FAECHER=${faecher.join(",")}`,
    "TRUST_PROXY_HOPS=1",
    ...zusatz,
    "",
  ];
  const bericht = [];
  for (const name of namen) {
    const mit = faecher.filter((f) => quellen[f].has(name));
    if (NICHT_UEBERNEHMEN.has(name) || ALT_COMPOSE.test(name) || praefixe.some((p) => name.startsWith(p))) {
      bericht.push({ name, art: "weggelassen", faecher: mit });
      continue;
    }
    const werte = new Set(mit.map((f) => quellen[f].get(name)));
    if (!IMMER_JE_FACH.has(name) && mit.length === faecher.length && werte.size === 1) {
      zeilen.push(`${name}=${quellen[mit[0]].get(name)}`);
      bericht.push({ name, art: "gleich", faecher: mit });
    } else {
      for (const f of mit) zeilen.push(`${f.toUpperCase()}__${name}=${quellen[f].get(name)}`);
      bericht.push({ name, art: "je Fach", faecher: mit });
    }
  }
  // Geheimnis der Codes für alle Fächer (faecher.mjs kontoCodeGeheimnisWert): ohne gemeinsames SESSION_SECRET gibt es sonst keines
  if (!faecher.some((f) => quellen[f].has("KONTO_CODE_GEHEIMNIS"))) {
    zeilen.push("# Geheimnis der Codes für alle Fächer und der Mitteilungen der Merici-App: NIE MEHR ÄNDERN (sonst gelten keine Karten mehr)");
    zeilen.push(`KONTO_CODE_GEHEIMNIS=${(geheimnis ?? (() => crypto.randomBytes(32).toString("base64url")))()}`);
    bericht.push({ name: "KONTO_CODE_GEHEIMNIS", art: "neu", faecher: [] });
  }
  return { zeilen, bericht };
}

function main(argv) {
  const opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
  const ziel = opt("ziel");
  const publicUrl = opt("public-url")?.replace(/\/+$/, "");
  const trocken = argv.includes("--trocken");
  const zusatz = argv.flatMap((a, i) => (a === "--zusatz" && /^[A-Z_][A-Z0-9_]*=/.test(argv[i + 1] ?? "") ? [argv[i + 1]] : []));
  const paare = argv.filter((a, i) => /^[a-z]+=/.test(a) && !["--ziel", "--public-url", "--zusatz"].includes(argv[i - 1]));
  if ((!ziel && !trocken) || !publicUrl || !paare.length) {
    console.error("Aufruf: node env-zusammenfuehren.mjs --ziel <.env> --public-url <https://…> mathe=<alte .env> … [--zusatz KEY=WERT] [--trocken]");
    process.exit(2);
  }
  if (!/^https?:\/\/[^/]+$/.test(publicUrl)) { console.error(`✗ --public-url ohne Pfad angeben (${publicUrl}).`); process.exit(2); }
  const quellen = {};
  for (const p of paare) {
    const [fach, datei] = [p.slice(0, p.indexOf("=")), p.slice(p.indexOf("=") + 1)];
    if (!ALLE[fach]) { console.error(`✗ Unbekanntes Fach „${fach}“.`); process.exit(2); }
    if (!fs.existsSync(datei)) { console.error(`✗ ${datei} fehlt.`); process.exit(1); }
    quellen[fach] = leseEnv(fs.readFileSync(datei, "utf8"));
  }
  const { zeilen, bericht } = fuehreZusammen(quellen, { publicUrl, zusatz });
  for (const b of bericht) console.log(`  ${b.name.padEnd(28)} ${b.art.padEnd(11)} ${b.faecher.join(", ")}`);
  const fehlt = Object.keys(quellen).filter((f) => !quellen[f].has("SESSION_SECRET"));
  if (fehlt.length) console.log(`  Hinweis: ohne SESSION_SECRET: ${fehlt.join(", ")} (dann gilt das selbst erzeugte Geheimnis aus der Datenbank).`);
  if (trocken) { console.log("Trockenlauf: nichts geschrieben."); return; }
  if (fs.existsSync(ziel)) { console.error(`✗ ${ziel} existiert schon, nichts überschrieben.`); process.exit(1); }
  fs.writeFileSync(ziel, zeilen.join("\n") + "\n", { mode: 0o600, flag: "wx" });
  console.log(`✓ ${ziel} geschrieben (${zeilen.filter((z) => z && !z.startsWith("#")).length} Einträge, Rechte 600).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main(process.argv.slice(2));
