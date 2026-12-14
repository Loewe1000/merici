// Zusammenführen der Einzel-Datenbanken der Fächer in die Gesamtdatei merici.sqlite (Namensraum je Fach), Prüfen und Rückweg.
// Grundsätze (docs/EIN-CONTAINER-PLAN.md, Stufe 3):
// - Die Originale werden NIE geöffnet, verändert, verschoben oder gelöscht. Gearbeitet wird auf Byte-Kopien (samt -wal), deren SHA-256
//   mit dem Original verglichen wird. Am Ende werden die Originale erneut gehasht: hat sich etwas geändert (Container lief doch), Abbruch.
// - Das Ziel entsteht als Arbeitsdatei und wird erst nach allen Nachweisen an seinen Platz gelegt; ein vorhandenes Ziel wird nie überschrieben.
//   Jeder Lauf hat einen eigenen Arbeitsordner; laufen zwei gleichzeitig, legt genau einer das Ziel an, der andere bricht ab.
// - Nachweise je Tabelle: Zeilenzahl und SHA-256 über alle Spalten samt rowid; Struktur nach Rückübersetzung gleich; foreign_key_check gleich;
//   integrity_check der Gesamtdatei; Geheimnisprobe je Fach. Ein zweiter, unabhängiger Durchgang nach dem Schließen wiederholt die Hashes.
// - Das Fachschema wird hier NICHT angehoben: Tabellen kommen 1:1 hinüber, die Schema-Migrationen laufen danach im Fach selbst.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MERICI_ANWENDUNG, MERICI_LAYOUT_VERSION, markiereGesamtdatei } from "../fach-db/fach-database.ts";
import { dateiStand, entferne, existiert, freierPlatz, kopiere, teile, verschiebe } from "./dateien.ts";
import { FAECHER, fachInfo, quellDatei } from "./faecher.ts";
import { pruefeGeheimnis, type GeheimnisErgebnis } from "./geheimnis.ts";
import { haengeAn, kopiereFach, loese, objekte, tabellenHash, type KopierBericht } from "./kopieren.ts";

export const GESAMT_DATEI = "merici.sqlite";
export const BERICHT_DATEI = "merici-migration-bericht.json";
const ARBEIT = ".migration-laufend";
const ARBEIT_MARKE = "MERICI-MIGRATION";

export interface ZusammenOptionen {
  /** Ordner mit den Einzeldateien (im Container /data) */
  ordner: string;
  /** Ziel, Standard <ordner>/merici.sqlite */
  ziel?: string;
  /** nur diese Fächer; Standard: alle, deren Datei existiert */
  faecher?: string[];
  /** abweichende Pfade der Einzeldateien je Fach */
  quellen?: Record<string, string>;
  /** Umgebung für die Geheimnisprobe (FACH__SESSION_SECRET, SESSION_SECRET) */
  env: NodeJS.ProcessEnv;
  /** alles durchführen und prüfen, aber nichts an seinen Platz legen */
  trocken?: boolean;
  /** Geheimnisprobe darf fehlschlagen (verschlüsselte Werte müssen danach neu eingetragen werden) */
  geheimnisIgnorieren?: boolean;
  log?: (zeile: string) => void;
}

export interface FachBericht {
  fach: string;
  quelle: string;
  stand: ReturnType<typeof dateiStand>;
  tabellen: number;
  zeilen: number;
  indexe: number;
  fremdschluesselAltlasten: number;
  sequenz: Record<string, number>;
  geheimnis: GeheimnisErgebnis;
  tabellenNachweis: KopierBericht["tabellen"];
}

export interface ZusammenBericht {
  zeit: string;
  ziel: string;
  trocken: boolean;
  faecher: FachBericht[];
  integritaet: string;
  zweiterDurchgang: "gleich";
  originaleUnveraendert: true;
}

/** URI für ATTACH, nur lesend (Pfad je Abschnitt kodiert, damit ? und # im Namen nichts bedeuten) */
const nurLesen = (datei: string) => `file:${path.resolve(datei).split("/").map(encodeURIComponent).join("/")}?mode=ro`;

const ohneNachweis = (b: ZusammenBericht) => ({ ...b, faecher: b.faecher.map(({ tabellenNachweis, ...f }) => ({ ...f, tabellenNachweis: tabellenNachweis.map((t) => `${t.tabelle}:${t.zeilen}:${t.sha256.slice(0, 16)}`) })) });

/** Welche Einzeldateien es im Ordner gibt */
export function quellenFinden(opts: Pick<ZusammenOptionen, "ordner" | "faecher" | "quellen"> & { env?: NodeJS.ProcessEnv }): { fach: string; datei: string }[] {
  const gewuenscht = opts.faecher ?? FAECHER.map((f) => f.fach);
  const out: { fach: string; datei: string }[] = [];
  for (const fach of gewuenscht) {
    const datei = opts.quellen?.[fach] ?? quellDatei(fach, opts.ordner, opts.env);
    if (existiert(datei)) out.push({ fach, datei });
    else if (opts.faecher) throw new Error(`${fach}: Datei ${datei} fehlt.`);
  }
  return out;
}

/** Läuft der Prozess noch? (Signal 0 prüft nur, ob es ihn gibt; EPERM heißt: es gibt ihn, er gehört nur jemand anderem) */
function prozessLebt(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** Reste anderer Läufe auf einem anderen Rechner (Container) werden erst nach so langer Zeit weggeräumt: deren Prozess sehen wir nicht */
const FREMD_ALT_MS = 24 * 3600 * 1000;

/**
 * Räumt Arbeitsordner abgebrochener Läufe weg. Ein Ordner wird nur entfernt, wenn er unsere Marke trägt und sein Lauf sicher nicht mehr
 * läuft: gleicher Rechner und Prozess tot, oder anderer Rechner und Marke älter als FREMD_ALT_MS. Ordner ohne Marke (fremd oder gerade
 * erst angelegt) bleiben liegen; der alte gemeinsame Ordner .migration-laufend ohne Marke bricht ab wie bisher.
 */
function raeumeReste(ordner: string) {
  const alt = path.join(ordner, ARBEIT);
  if (fs.existsSync(alt)) {
    if (!fs.existsSync(path.join(alt, ARBEIT_MARKE))) throw new Error(`${alt} existiert und stammt nicht von merici-daten. Bitte von Hand prüfen.`);
  }
  for (const name of fs.readdirSync(ordner)) {
    if (name !== ARBEIT && !name.startsWith(ARBEIT + "-")) continue;
    const dir = path.join(ordner, name);
    const marke = path.join(dir, ARBEIT_MARKE);
    let inhalt: string;
    let alter: number;
    try {
      inhalt = fs.readFileSync(marke, "utf8");
      alter = Date.now() - fs.statSync(marke).mtimeMs;
    } catch {
      continue;
    }
    const pid = Number(/^pid: (\d+)$/m.exec(inhalt)?.[1]);
    const rechner = /^rechner: (.*)$/m.exec(inhalt)?.[1];
    // Marke ohne pid stammt aus der Zeit des gemeinsamen Ordners: Lauf damals ohne Schutz, Rest wie bisher wegräumen
    const tot = !pid ? true : rechner === os.hostname() ? !prozessLebt(pid) : alter > FREMD_ALT_MS;
    if (tot) fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Eigener Arbeitsordner je Lauf (.migration-laufend-<zufall>): zwei gleichzeitige Läufe kommen sich nie in die Quere */
function arbeitsordner(ordner: string): string {
  raeumeReste(ordner);
  const dir = fs.mkdtempSync(path.join(ordner, ARBEIT + "-"));
  fs.writeFileSync(
    path.join(dir, ARBEIT_MARKE),
    `Arbeitsordner von merici-daten zusammenfuehren. Enthält nur Kopien; darf gelöscht werden, wenn der Lauf nicht mehr läuft.\npid: ${process.pid}\nrechner: ${os.hostname()}\nstart: ${new Date().toISOString()}\n`,
  );
  return dir;
}

/** Byte-Kopie einer Einzeldatei in den Arbeitsordner, Hash-gleich mit dem Original, danach mit eingespieltem WAL im DELETE-Betrieb */
function arbeitskopie(fach: string, quelle: string, dir: string): { kopie: string; stand: ReturnType<typeof dateiStand> } {
  if (existiert(quelle + "-journal")) throw new Error(`${fach}: Neben ${quelle} liegt ein -journal (abgebrochene Transaktion). Fach sauber starten und stoppen, dann erneut.`);
  const stand = dateiStand(quelle);
  const kopie = path.join(dir, `${fach}.sqlite`);
  kopiere(quelle, kopie);
  const k = dateiStand(kopie);
  if (k.datei !== stand.datei || k.wal !== stand.wal) throw new Error(`${fach}: Kopie weicht vom Original ab (läuft das Fach noch?). Abbruch.`);
  const db = new DatabaseSync(kopie);
  try {
    const id = (db.prepare("PRAGMA application_id").get() as { application_id: number }).application_id;
    if (id === MERICI_ANWENDUNG) throw new Error(`${fach}: ${quelle} ist schon eine Gesamtdatei.`);
    db.exec("PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode = DELETE");
    const ic = (db.prepare("PRAGMA integrity_check").all() as { integrity_check: string }[]).map((r) => r.integrity_check);
    if (ic.join() !== "ok") throw new Error(`${fach}: integrity_check der Quelle meldet Fehler (${ic.slice(0, 3).join("; ")}). Abbruch.`);
  } finally {
    db.close();
  }
  return { kopie, stand };
}

/** Führt die Einzeldateien zusammen. Wirft bei jedem Zweifel; dann ist am Ziel nichts verändert. */
export function zusammenfuehren(opts: ZusammenOptionen): ZusammenBericht {
  const log = opts.log ?? (() => {});
  const ziel = opts.ziel ?? path.join(opts.ordner, GESAMT_DATEI);
  if (!opts.trocken) for (const t of teile(ziel)) if (existiert(t)) throw new Error(`${t} existiert schon. Es wird nichts überschrieben.`);
  const quellen = quellenFinden({ ...opts, env: opts.env });
  if (!quellen.length) throw new Error(`Keine Einzeldateien in ${opts.ordner} gefunden.`);

  const bedarf = quellen.reduce((s, q) => s + dateiStand(q.datei).groesse + dateiStand(q.datei).walGroesse, 0) * 3;
  const frei = freierPlatz(opts.ordner);
  if (frei < bedarf) throw new Error(`Zu wenig Platz: frei ${Math.round(frei / 1e6)} MB, nötig etwa ${Math.round(bedarf / 1e6)} MB.`);

  const dir = arbeitsordner(opts.ordner);
  try {
    const kopien = quellen.map((q) => {
      log(`${q.fach}: Kopie von ${path.basename(q.datei)}`);
      return { ...q, ...arbeitskopie(q.fach, q.datei, dir) };
    });

    const neu = path.join(dir, GESAMT_DATEI);
    const db = new DatabaseSync(neu);
    const faecher: FachBericht[] = [];
    try {
      db.exec("PRAGMA journal_mode = DELETE");
      markiereGesamtdatei(db);
      for (const k of kopien) {
        log(`${k.fach}: Tabellen übernehmen`);
        haengeAn(db, k.kopie, "quelle");
        try {
          const geheimnis = pruefeGeheimnis(db, { fach: k.fach, schema: "quelle", env: opts.env });
          if (!geheimnis.ok && !opts.geheimnisIgnorieren) {
            const kaputt = geheimnis.geprueft.filter((g) => !g.ok).map((g) => g.wert).join(", ");
            throw new Error(`${k.fach}: Mit dem Geheimnis (${geheimnis.quelle}) lassen sich ${kaputt} nicht öffnen. SESSION_SECRET bzw. ${k.fach.toUpperCase()}__SESSION_SECRET prüfen. Abbruch.`);
          }
          const b = kopiereFach(db, { fach: k.fach, richtung: "hinein", quelle: "quelle", ziel: "main" });
          faecher.push({
            fach: k.fach,
            quelle: k.datei,
            stand: k.stand,
            tabellen: b.tabellen.length,
            zeilen: b.tabellen.reduce((s, t) => s + t.zeilen, 0),
            indexe: b.indexe.length,
            fremdschluesselAltlasten: b.fremdschluessel.length,
            sequenz: b.sequenz,
            geheimnis,
            tabellenNachweis: b.tabellen,
          });
        } finally {
          loese(db, "quelle");
        }
      }
      const ic = (db.prepare("PRAGMA integrity_check").all() as { integrity_check: string }[]).map((r) => r.integrity_check);
      if (ic.join() !== "ok") throw new Error(`integrity_check der Gesamtdatei meldet Fehler (${ic.slice(0, 3).join("; ")}). Abbruch.`);
      const setze = db.prepare("INSERT INTO merici_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
      setze.run("layout", String(MERICI_LAYOUT_VERSION));
      setze.run("faecher", JSON.stringify(faecher.map((f) => f.fach)));
      setze.run("migration_zeit", new Date().toISOString());
      for (const f of faecher) {
        setze.run(`migration:${f.fach}`, JSON.stringify({ quelle: path.basename(f.quelle), sha256: f.stand.datei, wal: f.stand.wal, tabellen: f.tabellen, zeilen: f.zeilen }));
        setze.run(`secret_check:${f.fach}`, JSON.stringify({ quelle: f.geheimnis.quelle, fingerabdruck: f.geheimnis.fingerabdruck, ok: f.geheimnis.ok }));
      }
    } finally {
      db.close();
    }

    // zweiter, unabhängiger Durchgang: frisch geöffnet, jede Tabelle erneut gegen die Kopie
    log("Zweiter Durchgang: alle Tabellen erneut vergleichen");
    vergleicheMitQuellen(neu, kopien.map((k) => ({ fach: k.fach, datei: k.kopie })));

    // Originale unverändert?
    for (const k of kopien) {
      const jetzt = dateiStand(k.datei);
      if (jetzt.datei !== k.stand.datei || jetzt.wal !== k.stand.wal) throw new Error(`${k.fach}: ${k.datei} hat sich während der Migration geändert (lief das Fach?). Abbruch, Ziel nicht angelegt.`);
    }

    const bericht: ZusammenBericht = { zeit: new Date().toISOString(), ziel, trocken: !!opts.trocken, faecher, integritaet: "ok", zweiterDurchgang: "gleich", originaleUnveraendert: true };
    if (!opts.trocken) {
      for (const t of teile(ziel)) if (existiert(t)) throw new Error(`${t} ist während der Migration entstanden. Es wird nichts überschrieben.`);
      // verschiebe legt die Hauptdatei exklusiv ab (EEXIST): entsteht das Ziel erst nach der Prüfung oben (zweiter Lauf), bricht es hier ab
      try {
        verschiebe(neu, ziel);
      } catch (e) {
        if (/existiert schon/.test((e as Error).message)) throw new Error(`${ziel} ist während der Migration entstanden (zweiter Lauf?). Es wird nichts überschrieben.`);
        throw e;
      }
      fs.writeFileSync(path.join(path.dirname(ziel), BERICHT_DATEI), JSON.stringify(ohneNachweis(bericht), null, 2) + "\n");
      log(`Fertig: ${ziel}`);
    }
    return bericht;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Vergleicht die Tabellen der Fächer in einer Gesamtdatei mit Einzeldateien (Zeilenzahl und Hash jeder Tabelle, gleiche Tabellenmenge).
 * Öffnet beide nur lesend (Einzeldateien werden über ATTACH gelesen; die Gesamtdatei wird nicht verändert).
 */
export function vergleicheMitQuellen(gesamt: string, quellen: { fach: string; datei: string }[]): { fach: string; tabellen: number; zeilen: number }[] {
  const db = new DatabaseSync(gesamt, { readOnly: true });
  const out: { fach: string; tabellen: number; zeilen: number }[] = [];
  try {
    for (const q of quellen) {
      db.prepare("ATTACH DATABASE ? AS quelle").run(nurLesen(q.datei));
      try {
        const praefix = `${q.fach}__`;
        const a = objekte(db, "quelle").filter((o) => o.type === "table").map((o) => o.name).sort();
        const b = objekte(db, "main", praefix).filter((o) => o.type === "table").map((o) => o.name).sort();
        if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${q.fach}: Tabellenmenge weicht ab (${a.length} → ${b.length}).`);
        let zeilen = 0;
        for (const t of a) {
          const x = tabellenHash(db, "quelle", t);
          const y = tabellenHash(db, "main", praefix + t);
          if (x.zeilen !== y.zeilen || x.sha256 !== y.sha256) throw new Error(`${q.fach}: Tabelle ${t} weicht ab (Zeilen ${x.zeilen} → ${y.zeilen}).`);
          zeilen += x.zeilen;
        }
        out.push({ fach: q.fach, tabellen: a.length, zeilen });
      } finally {
        db.exec("DETACH DATABASE quelle");
      }
    }
  } finally {
    db.close();
  }
  return out;
}

/** Schreibt ein Fach aus der Gesamtdatei in eine neue Einzeldatei (Rückweg, Ausfuhr). Ziel darf nicht existieren. */
export function fachHeraus(gesamt: string, fach: string, ziel: string): KopierBericht {
  fachInfo(fach);
  for (const t of teile(ziel)) if (existiert(t)) throw new Error(`${t} existiert schon. Es wird nichts überschrieben.`);
  const tmp = `${ziel}.entsteht`;
  entferne(tmp);
  const db = new DatabaseSync(tmp);
  let bericht: KopierBericht;
  try {
    db.exec("PRAGMA journal_mode = DELETE");
    db.prepare("ATTACH DATABASE ? AS gesamt").run(nurLesen(gesamt));
    try {
      const id = (db.prepare("PRAGMA gesamt.application_id").get() as { application_id: number }).application_id;
      if (id !== MERICI_ANWENDUNG) throw new Error(`${gesamt} ist keine Gesamtdatei.`);
      bericht = kopiereFach(db, { fach, richtung: "heraus", quelle: "gesamt", ziel: "main" });
      if (!bericht.tabellen.length) throw new Error(`${fach}: keine Tabellen in der Gesamtdatei.`);
    } finally {
      db.exec("DETACH DATABASE gesamt");
    }
    db.exec("PRAGMA journal_mode = WAL");
  } catch (e) {
    db.close();
    entferne(tmp);
    throw e;
  }
  db.close();
  verschiebe(tmp, ziel);
  return bericht;
}

/**
 * Überblick über eine Gesamtdatei (nur lesend): Fächer, Tabellen, Zeilen, Marke, Meta ohne Werte von Geheimnissen.
 * `konto` nennt Tabellen mit dem Präfix konto__ (gemeinsames Konto, kein Fach): sie zählen nicht als `fremd`.
 */
export function inventarGesamt(gesamt: string): GesamtInventar {
  const db = new DatabaseSync(gesamt, { readOnly: true });
  try {
    return inventarVonVerbindung(db);
  } finally {
    db.close();
  }
}

export type GesamtInventar = { marke: boolean; layout: number; faecher: { fach: string; tabellen: number; zeilen: number }[]; konto: string[]; fremd: string[] };

/** Dasselbe über eine schon offene Verbindung (z. B. die gesperrte des Echtlaufs von konten-verknuepfen, neben der keine zweite öffnen darf) */
export function inventarVonVerbindung(db: DatabaseSync): GesamtInventar {
  const marke = (db.prepare("PRAGMA application_id").get() as { application_id: number }).application_id === MERICI_ANWENDUNG;
  const layout = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  const alle = objekte(db, "main").filter((o) => o.type === "table");
  const faecher = FAECHER.map((f) => {
    const tabs = alle.filter((o) => o.name.startsWith(f.fach + "__"));
    const zeilen = tabs.reduce((s, t) => s + (db.prepare(`SELECT count(*) AS n FROM "${t.name}"`).get() as { n: number }).n, 0);
    return { fach: f.fach, tabellen: tabs.length, zeilen };
  }).filter((f) => f.tabellen > 0);
  const konto = alle.map((o) => o.name).filter((n) => n.startsWith("konto__"));
  const fremd = alle.map((o) => o.name).filter((n) => n !== "merici_meta" && !n.startsWith("konto__") && !FAECHER.some((f) => n.startsWith(f.fach + "__")));
  return { marke, layout, faecher, konto, fremd };
}

/** Überblick über eine Einzeldatei (nur lesend, über eine Kopie, weil das Öffnen eines WAL-Betriebs -shm schreiben kann) */
export function inventarEinzel(datei: string, arbeitsdir: string): { tabellen: number; zeilen: number; groesse: number; wal: number } {
  const kopie = path.join(arbeitsdir, `inventar-${path.basename(datei)}`);
  entferne(kopie);
  kopiere(datei, kopie);
  try {
    const db = new DatabaseSync(kopie);
    try {
      const tabs = objekte(db, "main").filter((o) => o.type === "table");
      const zeilen = tabs.reduce((s, t) => s + (db.prepare(`SELECT count(*) AS n FROM "${t.name.replace(/"/g, '""')}"`).get() as { n: number }).n, 0);
      const st = dateiStand(datei);
      return { tabellen: tabs.length, zeilen, groesse: st.groesse, wal: st.walGroesse };
    } finally {
      db.close();
    }
  } finally {
    entferne(kopie);
  }
}
