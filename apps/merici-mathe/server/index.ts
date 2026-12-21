// Einstieg: npm run dev:server (Entwicklung) bzw. npm start (Produktion, liefert auch dist/ aus).

import { serve } from "@hono/node-server";
import { config } from "./config.ts";
import { compactLogs } from "@schule/luecken/server/log-pack.ts";
import { openDatabase, purgeOldLogs, resolveSecret } from "./db.ts";
import { purgePausedRounds } from "./paused.ts";
import { purgeOldAnonymousReports } from "./reports.ts";
import { createInvitedTeacherSeeder, seedDemoData } from "./demo.ts";
import { loescheInaktiveKinder } from "@schule/kern/server/inaktive-kinder.ts";
import type { InvitedTeacherSeeder } from "@schule/kern/server/invitations.ts";
import { syncInputErrors } from "@schule/luecken/server/fehler.ts";
import type { DemoLogger, DemoMistakes } from "./demo-logs.ts";
import { cleanupExpired } from "./sessions.ts";
import { cleanupMcp } from "@schule/kern/server/mcp/access.ts";
import { createApp } from "./app.ts";
import { ISERV_BASE, authState, redirectUriFuer } from "@schule/kern/server/sso-providers.ts";
import { setupLinkOf } from "@schule/kern/server/local-admin.ts";
import { classComputeOf } from "@schule/kern/server/class-compute.ts";
import { createFingerprinter, warmReviewPrints } from "@schule/luecken/server/reviews.ts";
import { loadBlockCatalog, loadBuiltinSheets, loadTaskFactory, type BlockCatalog, type TaskFactory } from "./blocks.ts";
import { applyTextFixesToContent } from "@schule/luecken/server/textfix.ts";
import { loadWorkshopIntoContent } from "@schule/luecken/server/workshop.ts";
import { killTestChildren } from "@schule/luecken/server/workshop-test-runner.ts";
import type { PracticeSheet } from "../src/shared/api-types.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { startMail } from "@schule/kern/server/mail/index.ts";
import { readPublished } from "@schule/kern/server/entwurf.ts";

const db = openDatabase(config.databasePath);
const secret = resolveSecret(db, config.sessionSecret);
if (!config.sessionSecret) {
  console.warn("[server] SESSION_SECRET ist nicht gesetzt. Ein zufälliges Geheimnis wurde in der Datenbank abgelegt.");
}

let catalog: BlockCatalog;
try {
  catalog = await loadBlockCatalog(readPublished(db));
} catch (error) {
  console.error(`[server] Die Inhalte (src/content) konnten nicht geladen werden: ${(error as Error).message}`);
  process.exit(1);
}
// freigegebene Werkstatt-Übungen (Datenbank) in Inhalt und Katalog einhängen
try {
  const loaded = await loadWorkshopIntoContent({ db, catalog });
  if (loaded.blocks || loaded.sections) console.log(`[server] Werkstatt: ${loaded.blocks} freigegebene Übung(en), ${loaded.sections} neue(r) Abschnitt(e) geladen.`);
  await applyTextFixesToContent(db);
} catch (error) {
  console.warn(`[server] Werkstatt-Übungen nicht geladen: ${(error as Error).message}`);
}
let builtinSheets: PracticeSheet[] = [];
try {
  builtinSheets = await loadBuiltinSheets();
} catch (error) {
  console.warn(`[server] Eingebaute Übungsseiten nicht geladen: ${(error as Error).message}`);
}
// Aufgaben erzeugen für Blätter, die der Server zusammenstellt (POST /api/assign) – fehlt es, gehen nur diese Arten nicht.
let makeTask: TaskFactory | undefined;
try {
  makeTask = await loadTaskFactory();
} catch (error) {
  console.warn(`[server] Aufgaben-Generatoren nicht geladen: ${(error as Error).message}`);
}
{
  const blocks = [...catalog.values()];
  const ready = blocks.filter((b) => b.ready).length;
  console.log(`[server] Katalog: ${blocks.length} Blöcke, davon ${ready} mit Aufgaben (übbar/zuweisbar); ${builtinSheets.length} eingebaute Übungsseite(n).`);
}

if (config.demoMode) {
  let makeLog: DemoLogger | undefined;
  let makeMistakes: DemoMistakes | undefined;
  try {
    const demoLogs = await import("./demo-logs.ts");
    makeLog = demoLogs.createDemoLogger();
    makeMistakes = demoLogs.createDemoMistakes();
  } catch (error) {
    console.warn(`[demo] Demo-Protokolle nicht verfügbar: ${(error as Error).message}`);
  }
  let seeded: ReturnType<typeof seedDemoData> = false;
  try {
    seeded = seedDemoData(db, catalog, makeLog, builtinSheets, makeMistakes);
  } catch (error) {
    // z. B. ein Generator wirft gerade – dann ohne Protokolle
    console.warn(`[demo] Demo-Protokolle fehlgeschlagen (${(error as Error).message}). Demo-Daten ohne Protokolle.`);
    seeded = seedDemoData(db, catalog, undefined, builtinSheets);
  }
  if (seeded) console.log(`[demo] Beispieldaten ${seeded === "reseeded" ? "neu erzeugt" : "angelegt"}: Klasse 5a mit Frau Demo und zehn Schüler:innen.`);
}

function housekeeping() {
  // Statistiken für den Abfrageplaner aktuell halten (stündlich; analysiert nur, was sich stark verändert hat)
  try { db.exec("PRAGMA optimize"); } catch (error) { console.warn("[server] PRAGMA optimize fehlgeschlagen:", (error as Error).message); }
  cleanupExpired(db);
  cleanupMcp(db);
  // pausierte Runden verfallen nach 14 Tagen
  purgePausedRounds(db);
  // erledigte Meldungen ohne Anmeldung nach 90 Tagen
  purgeOldAnonymousReports(db);
  // Konten von Kindern ohne Aktivität nach KINDER_LOESCHEN_TAGE (Standard aus)
  loescheInaktiveKinder(db);
  // ATTEMPT_LOG_DAYS=0: keine Protokolle speichern → auch vorhandene löschen
  const purged = purgeOldLogs(db, config.attemptLogDays);
  if (purged) console.log(`[server] ${purged} Lösungsprotokoll(e) älter als ${config.attemptLogDays} Tage gelöscht.`);
}
housekeeping();
const cleanupTimer = setInterval(housekeeping, 60 * 60 * 1000);
cleanupTimer.unref();
// Fehler-Auswertung der Admins (server/fehler.ts): ältere Runden im Hintergrund in kleinen Portionen auswerten (20 ms Rechenzeit, dann
// 300 ms Pause: der Haupt-Thread bleibt für Kinder-Anfragen frei; vorher 100 ms am Stück alle 400 ms)
const backfillErrors = () => {
  let more = false;
  try { more = syncInputErrors(db, 20); } catch (error) { console.error("[fehler] Nachziehen fehlgeschlagen:", error); }
  if (more) setTimeout(backfillErrors, 300).unref();
};
setTimeout(backfillErrors, 5000).unref();

// Prüfung der Aufgaben (server/reviews.ts): Fingerabdrücke der geprüften Einheiten im Hintergrund vorberechnen
const prints = createFingerprinter(makeTask);
const warmPrints = () => {
  let more = false;
  try { more = warmReviewPrints({ db, catalog, prints }, 20); } catch (error) { console.error("[pruefung] Fingerabdrücke fehlgeschlagen:", error); }
  if (more) setTimeout(warmPrints, 150).unref();
};
setTimeout(warmPrints, 3000).unref();

// Lösungsprotokolle älter als 120 Tage verdichten (gzip, luecken/server/log-pack.ts): gedrosselt in Portionen (20 ms Rechenzeit,
// dann 250 ms Pause), nach dem Start und danach alle 6 Stunden; die Ansichten lesen sie unverändert weiter
const compactOldLogs = () => {
  let more = false;
  try { more = compactLogs(db, { budgetMs: 20 }); } catch (error) { console.error("[protokolle] Verdichten fehlgeschlagen:", error); }
  setTimeout(compactOldLogs, more ? 250 : 6 * 60 * 60 * 1000).unref();
};
setTimeout(compactOldLogs, 60_000).unref();

// Einladungen (EINLADUNGEN=true): Beispielklasse eingeladener Lehrkräfte mit Lösungsprotokollen und Fehlerarten wie im
// Demo-Modus; wirft ein Generator, fehlt nur das Protokoll dieser Runde (das Einlösen läuft in einer Transaktion)
let seedInvitedTeacher: InvitedTeacherSeeder | undefined;
if (config.invitations) {
  try {
    const demoLogs = await import("./demo-logs.ts");
    const log = demoLogs.createDemoLogger();
    const mistakes = demoLogs.createDemoMistakes();
    const safeLog: DemoLogger = (...args) => { try { return log(...args); } catch { return null; } };
    const safeMistakes: DemoMistakes = (...args) => { try { return mistakes(...args); } catch { return []; } };
    seedInvitedTeacher = createInvitedTeacherSeeder(catalog, builtinSheets, safeLog, safeMistakes);
  } catch (error) {
    console.warn(`[einladung] Lösungsprotokolle für Beispielklassen nicht verfügbar: ${(error as Error).message}`);
  }
}

const app = createApp({ db, config, secret, catalog, builtinSheets, makeTask, prints, seedInvitedTeacher });
// nach dem Start: Klassen mit Runden der letzten Tage im Hintergrund vorrechnen (gedrosselt; nur mit Worker)
classComputeOf(db)?.warmStart();
// E-Mail-Benachrichtigungen: Warteschlange, Duelle, Antworten, Tagesübersichten (ohne SMTP_HOST nur Probelauf; kern/server/mail)
const mail = startMail({ db, secret, config, appName: profil.name, catalog });

// LISTEN_HOST: im gemeinsamen Container 127.0.0.1 (nur der Verteiler spricht das Fach an), sonst alle Schnittstellen
const server = serve({ fetch: app.fetch, port: config.port, hostname: process.env.LISTEN_HOST || undefined }, (info) => {
  console.log(`[server] ${profil.name}-Server läuft auf http://localhost:${info.port} (${config.isProduction ? "Produktion" : "Entwicklung"})`);
  console.log(`[server] Datenbank: ${config.databasePath}`);
  console.log(`[server] Öffentliche Adresse (PUBLIC_URL): ${config.publicUrl}`);
  if (config.sso.enabled) {
    console.log(`[sso] IServ-SSO aktiv. Issuer: ${config.sso.issuer}, Client-ID: ${config.sso.clientId ? config.sso.clientId.slice(0, 4) + "…" : "fehlt"} (gekürzt)`);
    console.log(`[sso] Im IServ-Client als Redirect-URI eintragen: ${redirectUriFuer(config, ISERV_BASE, config.sso.redirectUri)}`);
    console.log(`[sso] Scopes: ${config.sso.scopes}${config.sso.pkce ? " (mit PKCE)" : " (ohne PKCE)"}`);
  } else {
    console.log("[sso] IServ-SSO aus der .env nicht aktiv (ISERV_URL, OIDC_CLIENT_ID und OIDC_CLIENT_SECRET setzen oder in der Verwaltung unter „Anmeldung“ einrichten).");
  }
  const auth = authState(db, config);
  const dbButtons = auth.buttons.filter((button) => button.id !== "env").length;
  if (dbButtons) console.log(`[sso] ${dbButtons} Anmeldeanbieter aus der Verwaltung eingeschaltet.`);
  if (auth.setupNeeded) console.warn(`[sso] Noch keine Anmeldung eingerichtet. Die Anmeldeseite verweist auf ${config.publicUrl}${setupLinkOf(db, config) ?? "/verwaltung/anmelden (ausgeschaltet, LOCAL_ADMIN=force)"}.`);
  console.log(`[demo] Demo-Anmeldung ${auth.demo ? "AN" : "aus"}.`);
  console.log(`[einladung] Einladungscodes ${config.invitations ? "AN (Verwaltung › Einladungen)" : "aus (EINLADUNGEN=true zum Einschalten)"}.`);
  console.log(`[mcp] MCP-Server ${config.mcpEnabled ? `AN: ${config.publicUrl}/mcp (nur mit Rolle „MCP“ und Schlüssel)` : "aus (MCP_ENABLED=true zum Einschalten)"}.`);
  if (config.isProduction && !config.cookieSecure) {
    console.warn("[server] Achtung: Cookies ohne Secure-Flag. In Produktion bitte HTTPS verwenden (PUBLIC_URL=https://…).");
  }
  if (config.isProduction && auth.demo && auth.enabled) {
    console.warn("[demo] Achtung: Demo-Anmeldung ist neben der Schulanmeldung aktiv. Jede:r kann sich als Demo-Lehrkraft anmelden.");
  }
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`[server] Port ${config.port} ist schon belegt. Läuft ${profil.name} bereits in einem anderen Terminal?`);
    console.error(`[server] Anderen Prozess beenden (lsof -i :${config.port}) oder einen anderen Port wählen: PORT=8788 npm run dev`);
  } else {
    console.error("[server] Server konnte nicht starten:", error.message);
  }
  db.close();
  process.exit(1);
});

function shutdown() {
  mail.stop();
  // laufende Prüfläufe der Werkstatt (Kindprozesse) mitnehmen, sonst laufen sie weiter
  killTestChildren();
  server.close();
  db.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
