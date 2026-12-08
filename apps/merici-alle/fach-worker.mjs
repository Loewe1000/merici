// Ein Fach als Worker-Thread im Merici-Prozess (verteiler.mjs). Der Verteiler gibt dem Thread eine eigene Umgebung (faecher.mjs,
// fachUmgebung) und den tsx-Lader mit; TSX_TSCONFIG_PATH zeigt auf die tsconfig der App, damit @app/* auf diese App zeigt.
// Jeder Thread hat eigene Module (auch die des gemeinsamen Kerns), eine eigene Datenbankverbindung auf die Gesamtdatei und
// lauscht auf seinem internen Port, wie bisher der Fach-Prozess.
//
// art "server": startet server/index.ts der App. Signale erreichen Threads nicht: „stopp“ vom Verteiler löst den
//   SIGTERM-Ablauf der App aus (Mail anhalten, Prüfläufe beenden, Datenbank schließen, process.exit beendet nur den Thread).
// art "schema": öffnet die Datenbank einmal mit openDatabase (Schema-Schritte des Fachs), schließt sie und meldet sich ab.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { parentPort, workerData } from "node:worker_threads";

const app = process.env.MERICI_APP_DIR;
if (!app) throw new Error("MERICI_APP_DIR fehlt");

if (workerData?.art === "schema") {
  const { openDatabase } = await import(pathToFileURL(path.join(app, "server", "db.ts")).href);
  const db = openDatabase(process.env.DATABASE_PATH);
  db.close();
  parentPort?.postMessage({ schema: "ok" });
} else {
  // Die App meldet ihren SIGTERM-Ablauf erst am Ende von index.ts an. Kommt „stopp“ vorher (Stopp während des Starts),
  // vormerken und nach dem Laden auslösen; sonst ginge er verloren und erst der harte Abbruch nach 8 s beendete den Thread.
  let stoppVorgemerkt = false;
  parentPort?.on("message", (nachricht) => {
    if (nachricht !== "stopp") return;
    stoppVorgemerkt = true;
    process.emit("SIGTERM", "SIGTERM");
  });
  await import(pathToFileURL(path.join(app, "server", "index.ts")).href);
  if (stoppVorgemerkt) process.emit("SIGTERM", "SIGTERM");
  else parentPort?.postMessage({ gestartet: true });
}
