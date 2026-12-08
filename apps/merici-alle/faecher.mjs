// Die Fächer des gemeinsamen Containers und die Umgebung, mit der jedes Fach läuft. Gemeinsam für verteiler.mjs (Server)
// und fach.mjs (Skripte wie admin-reset-password), damit beide dieselbe Datenbank und dieselbe Adresse sehen.

import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Die eine Datenbank aller Fächer (Tabellen <fach>__<name>, packages/kern/server/fach-db); die Einzeldateien in ALLE sind nur noch Quelle der Migration */
export const GESAMT = "merici.sqlite";

/** Fach → Ordner, Datenbankdatei (alte Namen aus Kompatibilität, wie in den einzelnen Containern) und interner Port */
export const ALLE = {
  mathe: { app: "merici-mathe", db: "mericimathe.sqlite", port: 8801 },
  physik: { app: "merici-physik", db: "angelektron.sqlite", port: 8802 },
  informatik: { app: "merici-informatik", db: "nutrotto.sqlite", port: 8803 },
  musik: { app: "merici-musik", db: "mericimusik.sqlite", port: 8804 },
};

/**
 * Quelle der Migration: die bisherige Einzeldatei eines Fachs. Früher konnte FACH__DATABASE_PATH sie verlegen (die Demo hält Mathe
 * so unter eigenem Namen); das gilt weiter, aber nur noch als Quelle. Gleiche Regel in packages/kern/server/merge/faecher.ts (quellDatei).
 */
export function einzelDatei(fach, datenOrdner, env = {}) {
  const eigen = env[`${fach.toUpperCase()}__DATABASE_PATH`]?.trim();
  if (eigen && path.resolve(datenOrdner, eigen) !== gesamtDatei(datenOrdner)) return path.resolve(datenOrdner, eigen);
  return path.join(datenOrdner, ALLE[fach].db);
}
/** Ziel: die Gesamtdatei */
export const gesamtDatei = (datenOrdner) => path.join(datenOrdner, GESAMT);
/** Ordner der App eines Fachs */
export const appOrdner = (fach) => path.join(REPO, "apps", ALLE[fach].app);

/**
 * Umgebung eines Fachs: alle gemeinsamen Variablen, dazu FACH__XYZ als XYZ (Variablen anderer Fächer fallen weg).
 * PUBLIC_URL endet auf das Fach, PORT und TRUST_PROXY_HOPS gelten für den Weg über den Verteiler.
 * Fest: alle Fächer nutzen die Gesamtdatei (DATABASE_PATH aus der .env gilt nicht mehr), MERICI_FACH wählt den Namensraum,
 * MERICI_APP_DIR und TSX_TSCONFIG_PATH ersetzen das Arbeitsverzeichnis (Fach-Worker teilen sich eines, process.chdir gibt es dort nicht).
 */
export function fachUmgebung(fach, env, { publicUrl, hops, datenOrdner, warn = () => {} }) {
  const { port: innen } = ALLE[fach];
  const eigene = {};
  const praefix = fach.toUpperCase() + "__";
  for (const [k, v] of Object.entries(env)) if (k.startsWith(praefix)) eigene[k.slice(praefix.length)] = v;
  const fremd = Object.keys(ALLE).map((f) => f.toUpperCase() + "__");
  const geteilt = Object.fromEntries(Object.entries(env).filter(([k]) => !fremd.some((p) => k.startsWith(p))));
  const ziel = gesamtDatei(datenOrdner);
  const gesetzt = eigene.DATABASE_PATH ?? geteilt.DATABASE_PATH;
  if (gesetzt && path.resolve(gesetzt) !== ziel) warn(`${fach}: DATABASE_PATH=${gesetzt} gilt nur noch als Quelle der Übernahme, alle Fächer nutzen ${ziel}.`);
  const app = appOrdner(fach);
  return {
    ...geteilt,
    NODE_ENV: env.NODE_ENV ?? "production",
    ...eigene,
    DATABASE_PATH: ziel,
    MERICI_FACH: fach,
    MERICI_LAYOUT: "2",
    MERICI_APP_DIR: app,
    TSX_TSCONFIG_PATH: path.join(app, "tsconfig.json"),
    // fest: der Verteiler spricht die Fach-Server intern an, nur über die Loopback-Schnittstelle (auch in fremden Docker-Netzen
    // wie dem der KI-Schnittstelle ist so nur der Verteiler auf 8787 erreichbar)
    PORT: String(innen),
    LISTEN_HOST: "127.0.0.1",
    PUBLIC_URL: `${publicUrl}/${fach}`,
    TRUST_PROXY_HOPS: String(hops + 1),
  };
}
