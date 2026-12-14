// merici-daten: Daten des gemeinsamen Containers (eine Datei merici.sqlite, Tabellen <fach>__<name>).
// Alle Befehle außer inventar, sichern, checkpoint und den konten-Befehlen des Betriebs (trennen, zusammenfuehren, sperren, entsperren,
// abmeldungen-anwenden, bereinigen, auskunft, loeschen, protokoll) nur bei gestopptem Container; diese sind für den laufenden Betrieb gedacht.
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
//   checkpoint                     WAL der Gesamtdatei in die Hauptdatei schreiben und kürzen (vor Sicherung und Stillstand-Läufen); Ausgang 1, wenn ein Leser es hinderte
//
//   Betrieb des Kontos (Plan einheitliche Anmeldung, 3.4; laufen bei laufenden Fach-Workern: busy_timeout und kurze Transaktionen, nur Zahlen in der Ausgabe):
//   konten-trennen --fach F --user ID              trennt eine Fach-Person von ihrer Konto-Person (eigene neue Person, Sperrliste „getrennt“, Abmelde-Marken)
//   konten-zusammenfuehren --a A --b B [--rollen-ausnahme] [--kinder-rechte-bestaetigen] [--trotz-sperrliste]
//                                                  führt zwei Personen zusammen; A und B sind eine Person-ID oder <fach>:<users.id>; die ältere bleibt
//   konten-sperren --person P                      sperrt die Person in allen Fächern; löscht ihre Fach-Sitzungen und widerruft ihre MCP-Schlüssel
//   konten-entsperren --person P                   hebt die Sperre auf (die Abmelde-Marke bleibt: die Person meldet sich neu an)
//   konten-abmeldungen-anwenden [--trocken]        löscht Fach-Sitzungen älter als die Abmelde-Marke oder von gesperrten Personen, widerruft deren MCP-Schlüssel
//   konten-bereinigen [--ausfuehren] [--monate 24] [--ohne-sicherung]
//                                                  Fristen und Aufbewahrung des Kontos (5.1); ohne --ausfuehren nur ein Trockenlauf, davor immer eine Sicherung
//   konten-auskunft --person P                     alles zu einer Person über alle Fächer: Zeilen je Fach-Tabelle und Konto-Seite (nur Zahlen, keine Inhalte)
//   konten-loeschen --person P [--ausfuehren] [--lehrkraefte] [--ohne-sicherung]
//                                                  löscht die Person in ALLEN Fächern samt Konto-Spuren; ohne --ausfuehren ein Trockenlauf. Lehrkräfte nur mit
//                                                  --lehrkraefte (ihre eigenen Inhalte wie Übungsblätter, Serien und Pläne gehen mit). Davor immer eine Sicherung
//   konten-protokoll                               Zahlen über das Löschprotokoll (<ordner>/.konten-loeschprotokoll); Ausgang 1, wenn die Rechte nicht 600 sind
//
// Geheimnisse für die Probe kommen aus der Umgebung: <FACH>__SESSION_SECRET bzw. SESSION_SECRET (wie im Container).
// Ausgaben enthalten nie Inhalte, nur Namen, Zahlen und Hashes.

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { kopiere, existiert } from "../server/merge/dateien.ts";
import { FAECHER } from "../server/merge/faecher.ts";
import { klassenMessung, kursAnteil, mitKopie, subMessung, verknuepfbarkeit, zeilenMessung } from "../server/merge/messung.ts";
import { sichereGesamt, sicherungsName } from "../server/merge/sichern.ts";
import { KontoFehler } from "../server/konto/operationen.ts";
import {
  checkpoint,
  kontenAbmeldungenAnwenden,
  kontenAuskunft,
  kontenBereinigen,
  kontenEntsperren,
  kontenLoeschen,
  kontenProtokoll,
  kontenSperren,
  kontenTrennen,
  kontenZusammenfuehren,
} from "../server/merge/konten-betrieb.ts";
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
      // sichereGesamt prüft selbst, dass die Gesamtdatei da ist und das Ziel noch nicht
      const ziel = path.resolve(opt("ziel") ?? sicherungsName(ordner));
      await sichereGesamt(gesamt, ziel);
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
    case "checkpoint": {
      const c = checkpoint(ordner);
      log(`Checkpoint: ${c.checkpointed} von ${c.log} Seiten geschrieben${c.busy ? ", NICHT vollständig: ein Leser hat es gehindert" : ""}.`);
      process.exitCode = c.busy ? 1 : 0;
      return;
    }
    case "konten-trennen": {
      const fach = opt("fach");
      const user = opt("user");
      if (!fach || !user) throw new Error("konten-trennen braucht --fach und --user");
      const b = kontenTrennen(ordner, { fach, userId: user });
      log(`Getrennt: neue Person angelegt, ${b.verbleibendeFachPersonen} Fach-Person(en) bleiben bei der alten, ${b.sperrmarken} Sperrmarke(n) eingetragen, beide Personen abgemeldet.`);
      return;
    }
    case "konten-zusammenfuehren": {
      const a = opt("a");
      const b = opt("b");
      if (!a || !b) throw new Error("konten-zusammenfuehren braucht --a und --b (Person-ID oder <fach>:<users.id>)");
      const e = kontenZusammenfuehren(ordner, a, b, {
        rollenAusnahme: flag("rollen-ausnahme"),
        kinderRechteBestaetigt: flag("kinder-rechte-bestaetigen"),
        trotzSperrliste: flag("trotz-sperrliste"),
      });
      log(`Zusammengeführt: ${e.zuordnungen} Zuordnung(en) und ${e.sitzungen} Konto-Sitzung(en) umgehängt, ${e.fachPersonen} Fach-Person(en) bei der Zielperson${e.rollenAusnahme ? ", Rollen-Ausnahme" : ""}${e.neuGesperrt ? ", Zielperson ist jetzt gesperrt" : ""}, ${e.kinderRechte} Einzelkind-Recht(e).`);
      return;
    }
    case "konten-sperren":
    case "konten-entsperren": {
      const person = opt("person");
      if (!person) throw new Error(`${befehl} braucht --person (Person-ID oder <fach>:<users.id>)`);
      if (befehl === "konten-sperren") {
        const b = kontenSperren(ordner, person);
        log(`${b.geaendert ? "Gesperrt" : "War schon gesperrt, Marke erneuert"}: ${b.fachPersonen} Fach-Person(en), ${b.kontoSitzungen} Konto-Sitzung(en) gelöscht.`);
        for (const f of b.faecher) log(`  ${f.fach.padEnd(11)} ${f.sessionsGeloescht} Fach-Sitzung(en) gelöscht, ${f.schluesselWiderrufen} MCP-Schlüssel widerrufen`);
      } else {
        const b = kontenEntsperren(ordner, person);
        log(`${b.geaendert ? "Entsperrt" : "War nicht gesperrt"}: ${b.fachPersonen} Fach-Person(en). Die Abmelde-Marke bleibt, widerrufene MCP-Schlüssel bleiben widerrufen.`);
      }
      return;
    }
    case "konten-abmeldungen-anwenden": {
      const faecher = kontenAbmeldungenAnwenden(ordner, { trocken: flag("trocken") });
      for (const f of faecher) log(`${f.fach.padEnd(11)} ${f.sessionsGeloescht} Fach-Sitzung(en) ${flag("trocken") ? "würden gelöscht" : "gelöscht"}, ${f.schluesselWiderrufen} MCP-Schlüssel ${flag("trocken") ? "würden widerrufen" : "widerrufen"}`);
      if (!faecher.length) log("Kein Konto-Schema: nichts anzuwenden.");
      return;
    }
    case "konten-bereinigen": {
      const monate = opt("monate") ? Number(opt("monate")) : undefined;
      if (monate !== undefined && !(monate >= 1 && monate <= 120)) throw new Error("--monate: eine Zahl von 1 bis 120");
      const b = await kontenBereinigen(ordner, { ausfuehren: flag("ausfuehren"), ohneSicherung: flag("ohne-sicherung"), monate });
      if (b.sicherung) log(`Gesichert und geprüft: ${b.sicherung}`);
      const { trocken, sicherung, ...zahlen } = b;
      void sicherung;
      for (const [k, v] of Object.entries(zahlen)) log(`  ${k.padEnd(28)} ${v}`);
      log(trocken ? "Trockenlauf: nichts geändert. Mit --ausfuehren anwenden." : "Bereinigt.");
      return;
    }
    case "konten-auskunft": {
      const person = opt("person");
      if (!person) throw new Error("konten-auskunft braucht --person (Person-ID oder <fach>:<users.id>)");
      log(JSON.stringify(kontenAuskunft(ordner, person), null, 2));
      return;
    }
    case "konten-loeschen": {
      const person = opt("person");
      if (!person) throw new Error("konten-loeschen braucht --person (Person-ID oder <fach>:<users.id>)");
      const b = await kontenLoeschen(ordner, person, { ausfuehren: flag("ausfuehren"), mitLehrkraeften: flag("lehrkraefte"), ohneSicherung: flag("ohne-sicherung") });
      if (b.sicherung) log(`Gesichert und geprüft: ${b.sicherung}`);
      for (const f of b.faecher) log(`  ${f.fach.padEnd(11)} ${f.rolle.padEnd(8)} Fach-Zeile ${f.fachZeileGeloescht ? (b.trocken ? "würde gelöscht" : "gelöscht") : "war schon weg"}`);
      if (b.eigeneInhalteMitgeloescht) log(`  ${b.eigeneInhalteMitgeloescht} Zeile(n) eigener Inhalte (Übungsblätter, Serien, Pläne …) ${b.trocken ? "würden" : "wurden"} mitgelöscht.`);
      log(b.trocken ? "Trockenlauf: nichts geändert. Mit --ausfuehren anwenden." : "Gelöscht, Löschprotokoll fortgeschrieben.");
      return;
    }
    case "konten-protokoll": {
      const p = kontenProtokoll(ordner);
      if (!p.vorhanden) { log("Kein Löschprotokoll vorhanden (noch kein Ereignis)."); return; }
      log(`Löschprotokoll: ${p.eintraege} Eintrag/Einträge, ${p.hashes} Hash(es), Rechte ${p.rechte}`);
      for (const [art, n] of Object.entries(p.nachArt)) log(`  ${art.padEnd(16)} ${n}`);
      if (!p.rechteIn600) { log("Rechte sind NICHT 600: mit chmod 600 beheben."); process.exitCode = 1; }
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
  // Eine Regel des Kontos verbietet die Operation: Ausgang 3, nichts wurde geändert (Skripte unterscheiden das von einem Fehler)
  if (e instanceof KontoFehler) {
    console.error(`Abgebrochen (${e.code}), nichts geändert: ${e.message}`);
    process.exitCode = 3;
    return;
  }
  console.error(`Abbruch: ${(e as Error).message}`);
  process.exitCode = 1;
});
