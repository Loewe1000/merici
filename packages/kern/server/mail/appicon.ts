// App-Icon im Kopf der Mails: als eingebettetes Bild (Content-ID) direkt in der Mail, also ohne Nachladen von außen. Quelle ist das Icon
// der App: im Container dist/ (Vite kopiert public/ dorthin), beim Entwickeln public/. Fehlt es, kommt die Mail einfach ohne Icon.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { MailAttachment } from "./transport.ts";

export const APP_ICON_CID = "app-icon@merici";

let cached: Buffer | null | undefined;

function iconFile(): Buffer | null {
  if (cached !== undefined) return cached;
  cached = null;
  for (const dir of ["dist", "public"]) {
    // MERICI_APP_DIR: im gemeinsamen Container setzt der Host den Ordner der App je Fach-Worker (gemeinsames Arbeitsverzeichnis)
    try { cached = readFileSync(join(process.env.MERICI_APP_DIR || process.cwd(), dir, "icon-192.png")); break; } catch { /* nächster Ort */ }
  }
  return cached;
}

export const hasAppIcon = () => iconFile() !== null;

/** Anhang für eine Mail, deren HTML das Icon einbindet (sonst keiner) */
export function appIconAttachments(html: string): MailAttachment[] | undefined {
  const content = iconFile();
  if (!content || !html.includes(`cid:${APP_ICON_CID}`)) return undefined;
  return [{ filename: "icon.png", content, contentType: "image/png", cid: APP_ICON_CID }];
}
