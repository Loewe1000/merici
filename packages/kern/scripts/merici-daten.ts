// merici-daten: Daten des gemeinsamen Containers (eine Datei merici.sqlite, Tabellen <fach>__<name>).
// Alle Befehle außer inventar und sichern nur bei gestopptem Container; sichern ist für den laufenden Betrieb gedacht.
//
//   npx tsx packages/kern/scripts/merici-daten.ts <befehl> [--ordner /data] …
//
//   --quelle mathe=/data/x.sqlite  abweichende Einzeldatei eines Fachs (sonst <FACH>__DATABASE_PATH, sonst der alte Name)
//   inventar                       Einzeldateien und Gesamtdatei im Ordner: Tabellen und Zeilen (nur Zahlen, über Kopien)
//   zusammenfuehren [--trocken] [--faecher mathe,physik] [--geheimnis-ignorieren]
//                                  Einzeldateien → merici.sqlite (Originale bleiben unberührt; Ziel darf nicht existieren)
//   pruefen                        merici.sqlite gegen die Einzeldateien: jede Tabelle Hash-gleich
//   heraus --fach mathe --ziel d   ein Fach als neue Einzeldatei (Ziel darf nicht existieren)
//   zurueck --ziel-ordner d        alle Fächer als Einzeldateien mit den alten Namen in einen leeren Ordner (Rückweg)
//   sichern [--ziel d]             Sicherung von merici.sqlite (Online-Backup in einem Schritt, auch im laufenden Betrieb), danach geprüft
//
//   testkopie [--pruefen]          Testsystem: bereinigt eine KOPIE der Gesamtdatei (Push, Mail, KI, Sitzungen, Codes, Fremdanbieter-Geheimnisse,
//                                  MCP-Schlüssel) und prüft danach „leer“. Läuft nur, wenn im Ordner .testkopie-ablauf mit einem Datum in der
//                                  Zukunft liegt. --pruefen: nur prüfen (schreibt nichts, Ausgang 1 bei Verstoß), z. B. vor dem ersten Start
//   sub-messung [--vor 2026-12-08] Messung: gleiche iserv_uuid, gleiche oder verschiedene sub je Fächerpaar, Risikozahl je Fach und Rolle
//   klassen-messung                Messung: Klassenschlüssel je Fach (uuid, act, id, name, ohne), Schlüssel in mehreren Fächern, nackte Namen, Kurse ab 11
//   verknuepfbarkeit               Messung: Anteil der Kinder mit gleicher iserv_uuid in mindestens zwei Fächern, je Klasse in Eimern
//   kurs-anteil                    Messung: Anteil der Kurs-Versuche an der Gesamtnutzung in Physik und Informatik
//   zeilen-messung                 Messung: Zeilen von results, Anteil items_json an der Dateigröße, Dauer des Wochen-Aggregats
// Die Messungen arbeiten auf einer Kopie, schreiben nichts und geben nur Zahlen aus (nie Namen oder Kennungen).
//
// Geheimnisse für die Probe kommen aus der Umgebung: <FACH>__SESSION_SECRET bzw. SESSION_SECRET (wie im Container).
// Ausgaben enthalten nie Inhalte, nur Namen, Zahlen und Hashes.

import fs from "node:fs";
import path from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { kopiere, entferne, existiert } from "../server/merge/dateien.ts";
import { FAECHER } from "../server/merge/faecher.ts";
import { klassenMessung, kursAnteil, mitKopie, subMessung, verknuepfbarkeit, zeilenMessung } from "../server/merge/messung.ts";
import { pruefeLeer, testkopieAusfuehren } from "../server/merge/testkopie.ts";
import {
  GESAMT_DATEI,
  fachHeraus,
  inventarEinzel,
  inventarGesamt,
  quellenFinden,
  vergleicheMitQuellen,
  zusammenfuehren,
} from "../server/merge/zusammenfuehren.ts";

const [befehl, ...rest] = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
const flag = (name: string) => rest.includes(`--${name}`);
const ordner = path.resolve(opt("ordner") ?? process.env.DATA_DIR ?? "/data");
const gesamt = path.join(ordner, GESAMT_DATEI);
const log = (z: string) => console.log(z);
/** abweichende Quellen: --quelle mathe=/data/x.sqlite (mehrfach); sonst <FACH>__DATABASE_PATH aus der Umgebung, sonst der alte Name */
const quellenOpt: Record<string, string> = {};
rest.forEach((a, i) => {
  if (a === "--quelle" && rest[i + 1]?.includes("=")) {
    const [fach, datei] = rest[i + 1].split("=");
    quellenOpt[fach.trim()] = path.resolve(datei.trim());
  }
});

/** Arbeitsordner für Kopien (Einzeldateien im WAL-Betrieb nie direkt öffnen) */
function mitArbeitsordner<T>(name: string, fn: (dir: string) => T): T {
  const dir = path.join(ordner, `.${name}-laufend`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  switch (befehl) {
    case "inventar": {
      mitArbeitsordner("inventar", (dir) => {
        for (const q of quellenFinden({ ordner, quellen: quellenOpt, env: process.env })) {
          const i = inventarEinzel(q.datei, dir);
          log(`${q.fach.padEnd(11)} ${path.basename(q.datei).padEnd(20)} ${String(i.tabellen).padStart(4)} Tabellen ${String(i.zeilen).padStart(9)} Zeilen  ${(i.groesse / 1e6).toFixed(1)} MB + wal ${(i.wal / 1e6).toFixed(1)} MB`);
        }
      });
      if (existiert(gesamt)) {
        const g = inventarGesamt(gesamt);
        log(`${GESAMT_DATEI}: Marke ${g.marke ? "ja" : "NEIN"}, Aufbau ${g.layout}`);
        for (const f of g.faecher) log(`  ${f.fach.padEnd(11)} ${String(f.tabellen).padStart(4)} Tabellen ${String(f.zeilen).padStart(9)} Zeilen`);
        if (g.konto.length) log(`  Konto-Tabellen (konto__): ${g.konto.length}`);
        if (g.fremd.length) log(`  Tabellen ohne Fach-Präfix: ${g.fremd.join(", ")}`);
      } else log(`${GESAMT_DATEI}: noch nicht vorhanden`);
      return;
    }
    case "zusammenfuehren": {
      const b = zusammenfuehren({
        ordner,
        env: process.env,
        trocken: flag("trocken"),
        geheimnisIgnorieren: flag("geheimnis-ignorieren"),
        faecher: opt("faecher")?.split(",").map((s) => s.trim()).filter(Boolean),
        quellen: quellenOpt,
        log,
      });
      for (const f of b.faecher) {
        log(`${f.fach.padEnd(11)} ${String(f.tabellen).padStart(4)} Tabellen ${String(f.zeilen).padStart(9)} Zeilen ${String(f.indexe).padStart(4)} Indexe  Fremdschlüssel-Altlasten ${f.fremdschluesselAltlasten}`);
        log(`            Geheimnis aus ${f.geheimnis.quelle} (${f.geheimnis.fingerabdruck ?? "keins"}): ${f.geheimnis.geprueft.map((g) => `${g.wert} ${g.ok ? "ok" : "NICHT LESBAR"}`).join(", ") || "nichts verschlüsselt"}`);
        for (const w of f.geheimnis.warnungen) log(`            Hinweis: ${w}`);
      }
      log(b.trocken ? "Trockenlauf: alle Nachweise gleich, nichts angelegt." : `Angelegt und geprüft: ${b.ziel}`);
      return;
    }
    case "pruefen": {
      if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
      mitArbeitsordner("pruefen", (dir) => {
        const quellen = quellenFinden({ ordner, quellen: quellenOpt, env: process.env }).map((q) => {
          const k = path.join(dir, path.basename(q.datei));
          kopiere(q.datei, k);
          const db = new DatabaseSync(k);
          db.exec("PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode = DELETE");
          db.close();
          return { fach: q.fach, datei: k };
        });
        for (const r of vergleicheMitQuellen(gesamt, quellen)) log(`${r.fach.padEnd(11)} ${String(r.tabellen).padStart(4)} Tabellen ${String(r.zeilen).padStart(9)} Zeilen  gleich`);
      });
      return;
    }
    case "heraus": {
      const fach = opt("fach");
      const ziel = opt("ziel");
      if (!fach || !ziel) throw new Error("heraus braucht --fach und --ziel");
      const b = fachHeraus(gesamt, fach, path.resolve(ziel));
      log(`${fach}: ${b.tabellen.length} Tabellen, ${b.tabellen.reduce((s, t) => s + t.zeilen, 0)} Zeilen → ${ziel}`);
      return;
    }
    case "zurueck": {
      const zielOrdner = opt("ziel-ordner");
      if (!zielOrdner) throw new Error("zurueck braucht --ziel-ordner");
      const g = inventarGesamt(gesamt);
      for (const f of g.faecher) {
        const info = FAECHER.find((x) => x.fach === f.fach)!;
        const ziel = path.resolve(zielOrdner, info.datei);
        const b = fachHeraus(gesamt, f.fach, ziel);
        log(`${f.fach.padEnd(11)} ${b.tabellen.length} Tabellen → ${ziel}`);
      }
      return;
    }
    case "sichern": {
      if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
      const stempel = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
      const ziel = path.resolve(opt("ziel") ?? path.join(ordner, "backups", `merici-${stempel}.sqlite`));
      if (existiert(ziel)) throw new Error(`${ziel} existiert schon.`);
      fs.mkdirSync(path.dirname(ziel), { recursive: true });
      const tmp = `${ziel}.entsteht`;
      entferne(tmp);
      // rate -1: alle Seiten in einem Schritt unter einer Lesesperre. Mit kleineren Schritten setzt SQLite das Backup neu an,
      // sobald eine andere Verbindung schreibt; im laufenden Betrieb wurde es so nie fertig.
      const db = new DatabaseSync(gesamt, { readOnly: true });
      try {
        await backup(db, tmp, { rate: -1 });
      } finally {
        db.close();
      }
      // Geprüft wird die Sicherung selbst (Unversehrtheit, Marke, Aufbau, Tabellen je Fach). Zeilenzahlen nicht: die Fächer
      // schreiben weiter, die laufende Datei ist einen Augenblick später schon eine andere.
      const struktur = (i: ReturnType<typeof inventarGesamt>) => JSON.stringify({ ...i, faecher: i.faecher.map((f) => [f.fach, f.tabellen]) });
      const a = inventarGesamt(gesamt);
      const b = inventarGesamt(tmp);
      const chk = new DatabaseSync(tmp, { readOnly: true });
      const ic = (chk.prepare("PRAGMA integrity_check").all() as { integrity_check: string }[]).map((r) => r.integrity_check).join();
      chk.close();
      if (ic !== "ok" || !b.marke || struktur(a) !== struktur(b)) {
        entferne(tmp);
        throw new Error("Sicherung weicht ab oder ist beschädigt; nicht abgelegt.");
      }
      fs.renameSync(tmp, ziel);
      log(`Gesichert und geprüft: ${ziel}`);
      return;
    }
    case "testkopie": {
      if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
      if (flag("pruefen")) {
        const v = pruefeLeer(gesamt);
        for (const x of v) log(`${x.tabelle}: ${x.was} (${x.anzahl})`);
        log(v.length ? `Prüfung „leer“ ROT: ${v.length} Verstöße.` : "Prüfung „leer“ in Ordnung: nichts mit Versandbezug vorhanden.");
        process.exitCode = v.length ? 1 : 0;
        return;
      }
      const b = testkopieAusfuehren(ordner, gesamt);
      for (const x of b.tabellen.filter((y) => y.art !== "behalten")) log(`${x.name.padEnd(34)} ${x.art.padEnd(10)} ${String(x.zeilenVorher).padStart(8)} → ${String(x.zeilenNachher).padStart(8)} Zeilen`);
      log(`app_settings: ${b.appSettingsEntfernt} Schlüssel entfernt; meta entfernt: ${b.metaEntfernt.join(", ") || "nichts"}; push_enabled überall 0.`);
      log("Prüfung „leer“ in Ordnung.");
      return;
    }
    case "sub-messung":
    case "klassen-messung":
    case "verknuepfbarkeit":
    case "kurs-anteil":
    case "zeilen-messung": {
      if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
      const ergebnis = mitKopie(gesamt, ordner, (db, groesse) => {
        if (befehl === "sub-messung") return subMessung(db, { vor: opt("vor") });
        if (befehl === "klassen-messung") return klassenMessung(db);
        if (befehl === "verknuepfbarkeit") return verknuepfbarkeit(db);
        if (befehl === "kurs-anteil") return kursAnteil(db);
        return zeilenMessung(db, groesse);
      });
      log(JSON.stringify(ergebnis, null, 2));
      return;
    }
    default:
      console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((z) => z.startsWith("//")).map((z) => z.slice(3)).join("\n"));
      process.exitCode = befehl ? 2 : 0;
  }
}

main().catch((e) => {
  console.error(`Abbruch: ${(e as Error).message}`);
  process.exitCode = 1;
});
