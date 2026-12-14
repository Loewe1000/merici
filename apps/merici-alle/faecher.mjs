// Die Fächer des gemeinsamen Containers und die Umgebung, mit der jedes Fach läuft. Gemeinsam für verteiler.mjs (Server)
// und fach.mjs (Skripte wie admin-reset-password), damit beide dieselbe Datenbank und dieselbe Adresse sehen.

import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Die eine Datenbank aller Fächer (Tabellen <fach>__<name>, packages/kern/server/fach-db); die Einzeldateien in ALLE sind nur noch Quelle der Migration */
export const GESAMT = "merici.sqlite";

/** Erster interner Port, wenn nichts anderes verlangt ist (Mathe 8801, Physik 8802, Informatik 8803, Musik 8804) */
export const FACH_PORT_BASIS_STANDARD = 8801;

/**
 * Basis der internen Fach-Ports: FACH_PORT_BASIS aus der Umgebung, sonst 8801. Die Fächer liegen in der Reihenfolge von ALLE direkt
 * hintereinander (Basis, Basis+1, …). Nur für Tests und Entwicklung gedacht: Mehrere Verteiler auf einem Rechner (parallele Testdateien)
 * brauchen verschiedene Blöcke. Im Betrieb bleibt der Wert ungesetzt. Ein ungültiger Wert bricht ab, er wird nie stillschweigend ersetzt.
 */
export function fachPortBasis(env = process.env, anzahl = 4) {
  const roh = env.FACH_PORT_BASIS?.trim();
  if (!roh) return FACH_PORT_BASIS_STANDARD;
  const n = Number(roh);
  if (!/^\d+$/.test(roh) || !Number.isInteger(n) || n < 1024 || n + anzahl - 1 > 65535) {
    throw new Error(`FACH_PORT_BASIS=${roh} ist ungültig (ganze Zahl von 1024 bis ${65535 - anzahl + 1} erwartet).`);
  }
  return n;
}

const BASIS = fachPortBasis();

/** Fach → Ordner, Datenbankdatei (alte Namen aus Kompatibilität, wie in den einzelnen Containern) und interner Port */
export const ALLE = {
  mathe: { app: "merici-mathe", db: "mericimathe.sqlite", port: BASIS },
  physik: { app: "merici-physik", db: "angelektron.sqlite", port: BASIS + 1 },
  informatik: { app: "merici-informatik", db: "nutrotto.sqlite", port: BASIS + 2 },
  musik: { app: "merici-musik", db: "mericimusik.sqlite", port: BASIS + 3 },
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
 * Schalter, die für den ganzen Container gelten und deshalb kein Fach-Präfix haben dürfen (einheitliche Anmeldung): KONTO_SCHICHT, KONTO_ADMIN_UUIDS
 * (die Betreiberliste der Plattform-Admins: je Fach eine andere Liste machte die Rechte vom Fach abhängig) und die Schalter der Klassenleitung
 * KONTO_UEBERSICHT, KLASSENLEHRKRAFT_BESTAETIGUNG, KONTO_KLASSENGRUPPEN (die Rechte hängen nie am Fach). Dazu OIDC_GEMEINSAMER_CALLBACK (eine
 * Redirect-URI für alle Fächer, Paket 1C): Der Verteiler routet den Callback nach dem Fach im state, ein Fach allein mit anderem Wert bräche die Anmeldung.
 * Ein Fach-Präfix (MATHE__KONTO_SCHICHT) würde den geteilten Wert in genau diesem Fach überschreiben, das Konto liefe dann nur in
 * manchen Fächern (Schema, Identitätsabgleich und Löschkette müssen in allen gleich laufen). Liefert die verbotenen Variablen,
 * leer = in Ordnung. Der Verteiler und fach.mjs brechen mit einer Fehlerzeile ab, wenn die Liste nicht leer ist.
 */
export const GLOBALE_KONTO_SCHALTER = ["KONTO_SCHICHT", "KONTO_ADMIN_UUIDS", "KONTO_UEBERSICHT", "KLASSENLEHRKRAFT_BESTAETIGUNG", "KONTO_KLASSENGRUPPEN", "OIDC_GEMEINSAMER_CALLBACK"];
export function kontoSchalterFehler(env) {
  const fehler = [];
  for (const fach of Object.keys(ALLE)) {
    // KONTO_INTERN (das Geheimnis der internen Kennzahlen-Routen) steht nicht in der Liste der Schalter: Es kommt nie aus der .env, der
    // Verteiler erzeugt es bei jedem Start (fachUmgebung). Mit Fach-Präfix gesetzt wäre es ein Versuch, es festzulegen: Start abbrechen.
    for (const name of [...GLOBALE_KONTO_SCHALTER, "KONTO_INTERN"]) {
      const schluessel = `${fach.toUpperCase()}__${name}`;
      if (env[schluessel] !== undefined) fehler.push(schluessel);
    }
  }
  return fehler;
}

/**
 * Ist das ein Pfad zu den internen Kennzahlen-Routen (/api/konto/kennzahlen/…), mit oder ohne Fach-Präfix? Browser-Anfragen dorthin leitet der
 * Verteiler nie weiter (404), weder über den Pfad mit Fach (/mathe/api/konto/kennzahlen/…) noch über den Referer-Rückfall mit absolutem Pfad.
 * Der Pfad wird vorher so gelesen, wie der Fach-Server ihn lesen würde: Prozentkodierung aufgelöst (auch mehrfach), Rückwärts-Schrägstriche und
 * doppelte Schrägstriche zusammengefasst, Punkt-Segmente aufgelöst, Groß- und Kleinschreibung ignoriert. Ein nicht lesbarer Pfad, der das Wort
 * enthält, gilt als gesperrt.
 */
export function istKennzahlenPfad(pfad) {
  let p = String(pfad ?? "");
  for (let i = 0; i < 4; i++) {
    try {
      const d = decodeURIComponent(p);
      if (d === p) break;
      p = d;
    } catch {
      return /kennzahlen/i.test(p);
    }
  }
  const segmente = [];
  for (const teil of p.replace(/\\/g, "/").split("/")) {
    if (teil === "" || teil === ".") continue;
    if (teil === "..") segmente.pop(); else segmente.push(teil.toLowerCase());
  }
  const text = segmente.join("/");
  return text === "api/konto/kennzahlen" || text.startsWith("api/konto/kennzahlen/") || text.includes("/api/konto/kennzahlen/") || text.endsWith("/api/konto/kennzahlen");
}

/**
 * Interne Ports der laufenden Fächer als FACH_PORTS-Wert: „fach:port“, kommagetrennt, in der Reihenfolge von `faecher`
 * (z. B. „mathe:8801,physik:8802“). Nur Fächer aus ALLE. Ein Worker erreicht ein anderes Fach darüber auf 127.0.0.1 (spätere
 * fachübergreifende Übersichten); heute liest nichts den Wert.
 */
export const fachPortsWert = (faecher) => faecher.filter((f) => ALLE[f]).map((f) => `${f}:${ALLE[f].port}`).join(",");

/**
 * Umgebung eines Fachs: alle gemeinsamen Variablen, dazu FACH__XYZ als XYZ (Variablen anderer Fächer fallen weg).
 * PUBLIC_URL endet auf das Fach, PORT und TRUST_PROXY_HOPS gelten für den Weg über den Verteiler.
 * `faecher` (die Fächer, die laufen): wird als FAECHER in jede Worker-Umgebung geschrieben, denn ein Worker kennt die Liste sonst nicht
 * (der Standard gilt nur im Verteiler); das gemeinsame Konto legt sein Schema nur bei mindestens zwei Fächern an. Ohne Angabe bleibt FAECHER
 * wie in der .env. Mit `faecher` steht auch FACH_PORTS (ohne Fach-Präfix, für alle Fächer gleich, siehe fachPortsWert) in der Umgebung; ein
 * Fach-Präfix oder ein Wert aus der .env überschreibt ihn nie. `kontoIntern` (zusammen mit `faecher`): das Zufallsgeheimnis des Verteilers für die
 * internen Kennzahlen-Routen, für alle Fächer gleich als KONTO_INTERN; auch ihn überschreibt weder die .env noch ein Fach-Präfix.
 * Fest: alle Fächer nutzen die Gesamtdatei (DATABASE_PATH aus der .env gilt nicht mehr), MERICI_FACH wählt den Namensraum,
 * MERICI_APP_DIR und TSX_TSCONFIG_PATH ersetzen das Arbeitsverzeichnis (Fach-Worker teilen sich eines, process.chdir gibt es dort nicht).
 */
export function fachUmgebung(fach, env, { publicUrl, hops, datenOrdner, faecher, kontoIntern, warn = () => {} }) {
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
  // globale Konto-Schalter gelten für alle Fächer gleich: ein Fach-Präfix gewinnt hier nie (der Verteiler lehnt es ohnehin ab)
  const global = {};
  delete eigene.FACH_PORTS;
  // KONTO_INTERN kommt nie aus der .env und nie mit Fach-Präfix: nur der Verteiler setzt es (`kontoIntern`, bei jedem Start neu). Ohne die
  // Option bleibt es ungesetzt, und die internen Kennzahlen-Routen antworten dann immer mit 404 (Standard geschlossen).
  delete eigene.KONTO_INTERN;
  delete geteilt.KONTO_INTERN;
  for (const name of GLOBALE_KONTO_SCHALTER) {
    delete eigene[name];
    if (geteilt[name] !== undefined) global[name] = geteilt[name];
  }
  return {
    ...geteilt,
    NODE_ENV: env.NODE_ENV ?? "production",
    ...eigene,
    ...global,
    ...(faecher ? { FAECHER: faecher.join(","), FACH_PORTS: fachPortsWert(faecher) } : {}),
    ...(faecher && kontoIntern ? { KONTO_INTERN: kontoIntern } : {}),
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
