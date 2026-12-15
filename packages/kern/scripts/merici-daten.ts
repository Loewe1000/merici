// merici-daten: Daten des gemeinsamen Containers (eine Datei merici.sqlite, Tabellen <fach>__<name>).
// Alle Befehle außer inventar, sichern, checkpoint, konten-inventar, konten-pruefen, konten-export, den Trockenläufen von konten-verknuepfen, -import, -zurueck, -wiederanwenden und den konten-Befehlen
// des Betriebs (trennen, zusammenfuehren, sperren, entsperren, abmeldungen-anwenden, bereinigen, auskunft, loeschen, protokoll) nur bei gestopptem
// Container; diese sind für den laufenden Betrieb gedacht.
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
//   Export und Rückweg (Plan einheitliche Anmeldung, 3.4, 4.4, 5.1). Die Passphrase wird nie als Argument übergeben: auf der Tastatur ohne Anzeige
//   (Terminal nötig, beim Anlegen einer Datei zweimal) oder mit --passphrase-stdin als erste Zeile der Standardeingabe; mindestens 16 Zeichen.
//   konten-export [--datei konten-export-NAME.enc] [--passphrase-stdin]
//                                                  schreibt die Entscheidungen von Menschen (manuelle Verknüpfungen, Zweifelsfälle samt Sperrliste und Sperrmarken
//                                                  gelöschter Kinder, Sperren, Klassenlehrkraft, Rechte, Salz, Einschaltstichtage, Audit) verschlüsselt (scrypt, AES-256-GCM)
//                                                  in den Datenordner (Rechte 600, nie überschrieben), mit Schlüsseln statt Konto-IDs. Läuft im laufenden Betrieb
//   konten-import --datei NAME [--trocken] [--behalten] [--widersprueche-hinnehmen] [--sperrmarken-verlieren] [--ohne-sicherung] [--passphrase-stdin]
//                                                  spielt einen Export zurück. --trocken: auf einer Kopie. Echtlauf NUR im Stillstand (Sperre, Checkpoint, Sicherung, eine
//                                                  Transaktion); löscht die Datei danach nur, wenn nichts übrig blieb (nicht mit --behalten, nicht bei Konflikten, abweichendem
//                                                  Stand oder verworfenen Zeilen: der Grund steht in der Ausgabe). Bricht ohne --widersprueche-hinnehmen ab, wenn die Sperrliste
//                                                  einer bestehenden Verknüpfung widerspricht, und ohne --sperrmarken-verlieren, wenn im Konto schon Sperrmarken gelöschter
//                                                  Kinder mit dem neuen Salz liegen. Hebt die Sperre nach konten-zurueck auf. Reihenfolge: erst konten-import, dann KONTO_SCHICHT=an und Neustart
//   konten-zurueck [--export NAME] [--ausfuehren] [--ohne-sicherung] [--passphrase-stdin]
//                                                  entfernt alle konto__*-Tabellen (Rückweg); Fach-Tabellen unverändert (Hash vorher/nachher). Ohne --ausfuehren ein Trockenlauf
//                                                  auf einer Kopie. --ausfuehren NUR im Stillstand; ohne --export schreibt der Befehl den Export im selben Lauf, mit --export muss
//                                                  dessen Stand dem aktuellen entsprechen (sonst Abbruch, nichts entfernt). Sitzungen gesperrter Personen werden vorher gelöscht
//                                                  und setzt die Sperre `konto_rueckweg` (kein Start legt das Schema neu an, bis konten-import lief). Verweigert den Echtlauf,
//                                                  wenn KONTO_SCHICHT in der eigenen Umgebung an ist
//   konten-rueckweg-aufheben                       NUR im Stillstand: hebt die Sperre nach konten-zurueck ohne Import auf (bewusster Neubeginn mit leerem Konto)
//   konten-wiederanwenden [--ausfuehren] [--auch-schluessel] [--ohne-sicherung]
//                                                  wendet das Löschprotokoll nach einer Wiederherstellung der Datenbank erneut an (gelöschte Kinder und Personen, Sperren,
//                                                  Abmelde-Marken). Löschen nur über (Fach, users.id); Treffer nur über einen Schlüssel nur mit --auch-schluessel. Ohne --ausfuehren
//                                                  ein Trockenlauf; Echtlauf NUR im Stillstand. Wiederholbar
//
//   Messen und Verknüpfen (Plan einheitliche Anmeldung, 3.4 und 4.3 bis 4.6):
//   konten-inventar                                Zahlen über die Fach-Personen aller Fächer: Kennungen, Lücken, Demo, lokale Konten, Namensdubletten, Code-Kinder,
//                                                  Anbieter der Verwaltung, Gegenüberstellung der Fächer (gleiche iserv_uuid, gleiche oder verschiedene sub), was
//                                                  konten-verknuepfen daraus machen würde. Schreibt nichts, arbeitet auf einer Online-Kopie (auch bei laufendem Container)
//   konten-verknuepfen [--ausfuehren] [--ohne-sicherung] [--abweichungen-freigeben N] [--vergleiche-mit bericht.json] [--bericht bericht.json]
//                                                  legt das Konto-Schema an und baut konto__person, -zuordnung und -identitaet aus den Fach-Tabellen (nur Rang 1, iserv_uuid;
//                                                  auch für Personen, die nur in einem Fach stehen). Ohne --ausfuehren (oder mit --trocken) ein Trockenlauf auf einer Kopie, der
//                                                  verbindliche Bericht vor jedem Echtlauf. --ausfuehren: NUR im Stillstand des ganzen Containers (die Datei wird gesperrt; läuft
//                                                  noch etwas, bricht der Befehl mit Ausgang 3 ab), mit Checkpoint, Sicherung, einer einzigen Transaktion und Fach-Hash vorher/nachher.
//                                                  Abweichungen bei account oder Nachname verknüpfter Personen brechen ab, bis --abweichungen-freigeben mit der Zahl aus dem
//                                                  Trockenlauf gesetzt ist. --bericht schreibt die Zahlen (Rechte 600; die Datei darf noch nicht existieren, das wird vor dem Lauf geprüft),
//                                                  --vergleiche-mit bricht ab, wenn sie vom Trockenlauf abweichen. Ein fehlender Wert nach einer Option ist ein Fehler.
//                                                  ABWEICHUNG VOM PLAN (3.4, 4.3: „--trocken und ohne --trocken“): Der Echtlauf braucht ausdrücklich --ausfuehren, ohne das Flag läuft
//                                                  immer der Trockenlauf. Skripte (konten-test.sh, Betriebsanleitung) müssen --ausfuehren setzen. Nach dem Echtlauf: konten-pruefen
//   konten-pruefen                                 Invarianten der Konto-Tabellen, Nachweise des letzten Laufs neu berechnet, unabhängiges Gegenprüfen, Abweichungen bei account
//                                                  und Nachname; ändert nichts; Ausgang 1 bei einem Fehler. Warnt vor Exportdateien über 30 Tage
//
// Geheimnisse für die Probe kommen aus der Umgebung: <FACH>__SESSION_SECRET bzw. SESSION_SECRET (wie im Container).
// Ausgaben enthalten nie Inhalte, nur Namen, Zahlen und Hashes.

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { kopiere, existiert } from "../server/merge/dateien.ts";
import { FAECHER } from "../server/merge/faecher.ts";
import { klassenMessung, kursAnteil, mitKopie, subMessung, verknuepfbarkeit, zeilenMessung } from "../server/merge/messung.ts";
import { mitOnlineKopie, sichereGesamt, sicherungsName } from "../server/merge/sichern.ts";
import { KontoFehler } from "../server/konto/operationen.ts";
import { fehlendeFaecher, kontenInventar } from "../server/merge/konten-inventar.ts";
import { pruefeKonten } from "../server/merge/konten-pruefen.ts";
import { kontenExport } from "../server/merge/konten-export.ts";
import { kontenImport } from "../server/merge/konten-import.ts";
import { liesPassphrase } from "../server/merge/konten-passphrase.ts";
import { kontenWiederanwenden } from "../server/merge/konten-wiederanwenden.ts";
import { kontenRueckwegAufheben, kontenZurueck } from "../server/merge/konten-zurueck.ts";
import { kontenVerknuepfen, type PlanZahlen } from "../server/merge/konten-verknuepfen.ts";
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
/** Wert einer Option, die einen braucht: fehlt er (Ende der Zeile oder gleich die nächste Option), ist das ein Fehler statt still ignoriert zu werden */
const pflichtOpt = (name: string): string | undefined => {
  const i = rest.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = rest[i + 1];
  if (v === undefined || v.startsWith("--")) throw new Error(`--${name} braucht einen Wert.`);
  return v;
};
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
    case "konten-export": {
      const passphrase = await liesPassphrase({ ausStdin: flag("passphrase-stdin"), bestaetigen: true });
      const b = kontenExport(ordner, { passphrase, datei: pflichtOpt("datei") });
      log(`Export geschrieben: ${b.datei} (${b.bytes} Byte, Rechte 600, verschlüsselt). Stand ${b.stand.gesamt.slice(0, 16)}`);
      for (const [k, v] of Object.entries(b.zahlen)) log(`  ${k.padEnd(28)} ${typeof v === "object" ? JSON.stringify(v) : v}`);
      log("Die Passphrase wird nirgends gespeichert: ohne sie ist die Datei nicht lesbar. Aufbewahrung höchstens 30 Tage (konten-pruefen warnt).");
      return;
    }
    case "konten-import": {
      const datei = pflichtOpt("datei");
      if (!datei) throw new Error("konten-import braucht --datei NAME (eine Exportdatei im Datenordner)");
      const passphrase = await liesPassphrase({ ausStdin: flag("passphrase-stdin"), bestaetigen: false });
      const b = await kontenImport(ordner, {
        datei, passphrase, trocken: flag("trocken"), behalten: flag("behalten"),
        widerspruecheHinnehmen: flag("widersprueche-hinnehmen"), sperrmarkenVerlieren: flag("sperrmarken-verlieren"), ohneSicherung: flag("ohne-sicherung"),
      });
      if (b.sicherung) log(`Gesichert und geprüft: ${b.sicherung}`);
      const { trocken, sicherung, warnungen, abmeldungen, ...zahlen } = b;
      void sicherung;
      for (const [k, v] of Object.entries(zahlen)) log(`  ${k.padEnd(24)} ${typeof v === "object" ? JSON.stringify(v) : v}`);
      for (const f of abmeldungen) log(`  ${f.fach.padEnd(11)} ${f.sessionsGeloescht} Fach-Sitzung(en) gelöscht, ${f.schluesselWiderrufen} MCP-Schlüssel widerrufen`);
      for (const w of warnungen) log(`  Warnung ${w.code}: ${w.anzahl}`);
      if (b.behaltenGruende.length) log(`Die Exportdatei ${trocken ? "bliebe" : "bleibt"} liegen, sie ist die einzige Quelle des Übrigen: ${b.behaltenGruende.join("; ")}.`);
      log(trocken ? "Trockenlauf auf einer Kopie: nichts geändert." : b.dateiGeloescht ? "Zurückgespielt, Exportdatei gelöscht." : "Zurückgespielt, Exportdatei behalten.");
      return;
    }
    case "konten-zurueck": {
      const ausfuehren = flag("ausfuehren");
      const exportDatei = pflichtOpt("export");
      const passphrase = await liesPassphrase({ ausStdin: flag("passphrase-stdin"), bestaetigen: !exportDatei && ausfuehren });
      const b = await kontenZurueck(ordner, { passphrase, exportDatei, ausfuehren, ohneSicherung: flag("ohne-sicherung") });
      if (b.sicherung) log(`Gesichert und geprüft: ${b.sicherung}`);
      log(`Export: ${b.export.datei ?? "(im Echtlauf wird einer geschrieben)"}${b.export.neuGeschrieben ? " (neu geschrieben und zurückgelesen)" : ""}, Stand ${b.export.stand.gesamt.slice(0, 16)}`);
      for (const [k, v] of Object.entries(b.export.zahlen)) log(`  ${k.padEnd(28)} ${typeof v === "object" ? JSON.stringify(v) : v}`);
      for (const f of b.abmeldungen) log(`  ${f.fach.padEnd(11)} ${f.sessionsGeloescht} Fach-Sitzung(en) gelöscht, ${f.schluesselWiderrufen} MCP-Schlüssel widerrufen`);
      log(`  ${b.tabellen} konto__-Tabelle(n) mit ${b.zeilen} Zeile(n) ${b.trocken ? "würden entfernt" : "entfernt"}; Fach-Tabellen vorher und nachher gleich (${b.fachTabellen?.tabellen} Tabellen, ${b.fachTabellen?.zeilen} Zeilen).`);
      log(b.trocken ? "Trockenlauf auf einer Kopie: nichts geändert. Mit --ausfuehren (im Stillstand) anwenden." : "Konto-Schema entfernt, Sperre gesetzt: Kein Start legt es neu an, bis konten-import (oder konten-rueckweg-aufheben) gelaufen ist. KONTO_SCHICHT=aus lassen.");
      return;
    }
    case "konten-rueckweg-aufheben": {
      const zeit = kontenRueckwegAufheben(ordner);
      log(zeit ? `Sperre nach dem Rückweg vom ${zeit} aufgehoben: Der nächste Start mit KONTO_SCHICHT=an legt ein LEERES Konto an (ohne die alten Entscheidungen).` : "Es stand keine Sperre nach einem Rückweg: nichts geändert.");
      return;
    }
    case "konten-wiederanwenden": {
      const b = await kontenWiederanwenden(ordner, { ausfuehren: flag("ausfuehren"), auchSchluessel: flag("auch-schluessel"), ohneSicherung: flag("ohne-sicherung") });
      if (b.sicherung) log(`Gesichert und geprüft: ${b.sicherung}`);
      const { trocken, sicherung, abmeldungen, ...zahlen } = b;
      void sicherung;
      for (const [k, v] of Object.entries(zahlen)) log(`  ${k.padEnd(28)} ${typeof v === "object" ? JSON.stringify(v) : v}`);
      for (const f of abmeldungen) log(`  ${f.fach.padEnd(11)} ${f.sessionsGeloescht} Fach-Sitzung(en) gelöscht, ${f.schluesselWiderrufen} MCP-Schlüssel widerrufen`);
      log(trocken ? "Trockenlauf auf einer Kopie: nichts geändert. Mit --ausfuehren (im Stillstand) anwenden." : "Löschprotokoll angewendet.");
      return;
    }
    case "konten-inventar": {
      const ergebnis = await mitOnlineKopie(gesamt, ordner, (db) => ({ ...kontenInventar(db), fehlendeFaecher: fehlendeFaecher(db) }));
      log(JSON.stringify(ergebnis, null, 2));
      return;
    }
    case "konten-verknuepfen": {
      if (flag("ausfuehren") && flag("trocken")) throw new Error("konten-verknuepfen: --ausfuehren und --trocken schließen sich aus.");
      // alle Angaben prüfen, bevor etwas geschieht (der Bericht darf erst nach dem Echtlauf nicht mehr an einer Kleinigkeit scheitern)
      const vergleichDatei = pflichtOpt("vergleiche-mit");
      const berichtDatei = pflichtOpt("bericht");
      const freigabe = pflichtOpt("abweichungen-freigeben");
      if (freigabe !== undefined && !/^\d+$/.test(freigabe)) throw new Error("--abweichungen-freigeben: eine ganze Zahl (aus dem Trockenlauf)");
      let vergleichMit: PlanZahlen | null = null;
      if (vergleichDatei) {
        const v = JSON.parse(fs.readFileSync(path.resolve(vergleichDatei), "utf8")) as { zahlen?: PlanZahlen };
        if (!v.zahlen) throw new Error("--vergleiche-mit: die Datei enthält keinen Bericht von konten-verknuepfen (Feld „zahlen“ fehlt).");
        vergleichMit = v.zahlen;
      }
      const ziel = berichtDatei ? path.resolve(berichtDatei) : null;
      if (ziel) {
        if (fs.existsSync(ziel)) throw new Error(`--bericht: ${ziel} gibt es schon (wird nie überschrieben): anderen Namen wählen. Nichts geändert.`);
        if (!fs.existsSync(path.dirname(ziel))) throw new Error(`--bericht: der Ordner ${path.dirname(ziel)} fehlt. Nichts geändert.`);
      }
      const b = await kontenVerknuepfen(ordner, {
        ausfuehren: flag("ausfuehren"),
        ohneSicherung: flag("ohne-sicherung"),
        abweichungenFreigabe: freigabe === undefined ? undefined : Number(freigabe),
        vergleichMit,
      });
      const text = JSON.stringify(b, null, 2);
      // erst ausgeben, dann ablegen: scheitert das Ablegen nach einem Echtlauf, ist der Bericht trotzdem sichtbar (und alles ist committet)
      log(text);
      if (ziel) {
        try {
          fs.writeFileSync(ziel, text + "\n", { mode: 0o600, flag: "wx" });
          fs.chmodSync(ziel, 0o600);
        } catch (e) {
          console.error(`Der Bericht konnte nicht in ${ziel} gespeichert werden (${(e as Error).message}); die Ausgabe oben ist vollständig.${b.trocken ? "" : " Der Echtlauf ist trotzdem abgeschlossen."}`);
          process.exitCode = 1;
        }
      }
      log(b.trocken
        ? `Trockenlauf auf einer Kopie: nichts in ${GESAMT_DATEI} geändert.${b.freigabeNoetig ? ` Für den Echtlauf: --abweichungen-freigeben ${b.zahlen.abweichungen.personen}.` : ""}`
        : `Echtlauf abgeschlossen: ${b.geschrieben.personen} Person(en), ${b.geschrieben.zuordnungen} Zuordnung(en), ${b.geschrieben.identitaeten} Identität(en), ${b.geschrieben.vorschlaege} Vorschlag/Vorschläge. Fach-Tabellen vor und nach gleich.`);
      return;
    }
    case "konten-pruefen": {
      const b = await mitOnlineKopie(gesamt, ordner, (db) => pruefeKonten(db, { ordner }));
      log(JSON.stringify(b, null, 2));
      log(b.ok ? `Prüfung in Ordnung${b.warnungen.length ? `, ${b.warnungen.length} Warnung(en)` : ""}.` : `Prüfung ROT: ${b.fehler.length} Fehler.`);
      process.exitCode = b.ok ? 0 : 1;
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
