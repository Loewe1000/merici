// Worker-Thread der Klassen-Auswertungen (class-compute.ts): eigene schreibgeschützte Verbindung zur Datenbank (WAL), eigener
// Katalog (vom Haupt-Thread als JSON geschickt), eigener Kontext-Speicher. Rechnet Aufträge nacheinander (class-jobs.ts).
// Dieselbe Datei läuft in zwei Bahnen (workerData.lane): „normal“ (Lernstand, Übersicht, …) und „kennzahlen“ (Schul- und
// Personenlisten-Aufträge); die Bahn „kennzahlen“ lädt vorher das Modul der App, das den Kennzahlen-Rechner einträgt.
import { parentPort, workerData } from "node:worker_threads";
import { fachSchluessel, openFachConnection } from "./fach-db/fach-database.ts";
import { profil } from "../src/shared/profil.ts";
import type { BlockCatalog, CatalogBlock } from "@app/server/blocks.ts";
import type { Db } from "@app/server/db.ts";
import { cachedClassCtx, listCtx } from "@app/server/lernstand.ts";
import { configureCache, invalidate, invalidateAll } from "./cache.ts";
import { jobClassId, jobTags, runClassJob, type ClassJob } from "./class-jobs.ts";
import { loadFerien } from "./ferien.ts";

const { dbPath, sheets, kennzahlenModul } = workerData as { dbPath: string; sheets: never[]; lane?: "normal" | "kennzahlen"; kennzahlenModul?: string | null };
// Rechner der Kennzahlen eintragen (nur Bahn „kennzahlen“); die Nachrichten warten solange im Anschluss des Ports
if (kennzahlenModul) await import(kennzahlenModul);
// eigene Verbindung mit demselben Namensraum wie der Haupt-Thread (Gesamtdatei: Tabellen <fach>__…)
const db = openFachConnection(dbPath, fachSchluessel(profil.key), { readOnly: true }) as unknown as Db;
db.exec("PRAGMA busy_timeout = 5000; PRAGMA cache_size = -32768;");
// der Kontext-Speicher des Workers (kein Zeitablauf-Ersatz: ungültig wird er über den Stand, den der Haupt-Thread mitschickt)
configureCache(db, { enabled: true });

let catalog: BlockCatalog = new Map<string, CatalogBlock>();
let catalogKey = "";
const lastStamp = new Map<string, string>();

interface JobMessage { type: "job"; id: number; job: ClassJob; stamp: string; catalogKey: string; catalog?: string }

parentPort!.on("message", (message: JobMessage) => {
  try {
    if (message.catalog !== undefined) {
      catalog = new Map((JSON.parse(message.catalog) as CatalogBlock[]).map((block) => [block.id, block] as const));
    }
    if (message.catalogKey !== catalogKey) {
      catalogKey = message.catalogKey;
      // globale Änderung (Ferien, Werkstatt, Einstellungen): alles verwerfen, Ferien neu laden
      invalidateAll(db);
      lastStamp.clear();
      loadFerien(db);
    }
    // Aufträge ohne Klasse (Personenlisten) bauen ihren Kontext jedes Mal neu (listCtx): kein Stempel nötig
    const classId = jobClassId(message.job);
    if (classId && lastStamp.get(classId) !== message.stamp) {
      lastStamp.set(classId, message.stamp);
      invalidate(db, ...jobTags(message.job));
    }
    const text = runClassJob({
      db, catalog, builtinSheets: sheets,
      ctxOf: (id) => cachedClassCtx(db, catalog, sheets, id),
      listCtx: (userIds) => listCtx(db, catalog, sheets, userIds),
    }, message.job);
    parentPort!.postMessage({ id: message.id, ok: true, text });
  } catch (error) {
    parentPort!.postMessage({ id: message.id, ok: false, error: (error as Error)?.stack ?? String(error) });
  }
});
