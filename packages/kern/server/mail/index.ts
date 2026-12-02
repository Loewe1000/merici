// Mail-Modul starten (aus server/index.ts jeder App): Zeitgeber für Warteschlange (jede Minute), Ereignisse (alle 5 Minuten)
// und Tagesjobs (stündlich: wer seine gewählte Uhrzeit erreicht hat, Berlin). Ohne SMTP_HOST läuft alles als Probelauf. Fehler werden
// protokolliert, nie geworfen: der Server läuft weiter.

import type { Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { dailyJobs, mailWatermark, scanEvents, type MailContext } from "./jobs.ts";
import { processQueue, purgeMail } from "./queue.ts";
import { mailEnv, transportFromEnv, type MailTransport } from "./transport.ts";

const MINUTE = 60 * 1000;

export interface StartMailOptions {
  db: Db;
  secret: string;
  config: { publicUrl: string; adminAccounts: readonly string[] };
  appName: string;
  catalog?: BlockCatalog;
  transport?: MailTransport;
}

/** Ist echter Versand eingerichtet? (für die Einstellungen: „noch im Probelauf“) */
export const mailLive = () => !!mailEnv().host;

export function startMail(options: StartMailOptions): { stop: () => void } {
  const { db } = options;
  const env = mailEnv();
  setMailAdmins(options.config.adminAccounts);
  const transport = options.transport ?? transportFromEnv(options.appName);
  const ctx: MailContext = { db, secret: options.secret, publicUrl: options.config.publicUrl, appName: options.appName, catalog: options.catalog };
  if (transport.live) console.log(`[mail] Versand über ${env.host}:${env.port} als ${env.from}.`);
  else console.log("[mail] Probelauf: SMTP_HOST ist nicht gesetzt, Mails werden nur protokolliert.");
  try { mailWatermark(db); } catch (error) { console.error("[mail] Start fehlgeschlagen:", (error as Error).message); }

  let sending = false;
  let lastScan = 0;
  let lastPurge = "";
  const tick = async () => {
    const now = new Date();
    try {
      if (now.getTime() - lastScan >= 5 * MINUTE) { lastScan = now.getTime(); scanEvents(ctx, now); }
      dailyJobs(ctx, now);
      const day = now.toISOString().slice(0, 10);
      if (lastPurge !== day) { lastPurge = day; purgeMail(db, now); }
    } catch (error) {
      console.error("[mail] Zeitgeber:", error);
    }
    if (sending) return;
    sending = true;
    try { await processQueue(db, transport, now); }
    catch (error) { console.error("[mail] Versand:", error); }
    finally { sending = false; }
  };
  const first = setTimeout(() => void tick(), 20_000);
  const timer = setInterval(() => void tick(), MINUTE);
  first.unref();
  timer.unref();
  return { stop: () => { clearTimeout(first); clearInterval(timer); } };
}

export { rememberAddress } from "./prefs.ts";
import { setMailAdmins } from "./prefs.ts";
export { ensureMailSchema } from "./schema.ts";
