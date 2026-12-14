// Abmelden im Fach (Plan einheitliche Anmeldung, 2.3 „Abmelden“, Paket 6c). Gemeinsam für POST /api/logout und
// POST /api/konto/abmelden-ueberall aller Apps. Reihenfolge:
//
//   1. Mit laufender Konto-Schicht: Marke setzen und alle Konto-Sitzungen der Person löschen (kontoAbmelden). Das MUSS vor dem Beenden der
//      Fach-Sitzung geschehen, denn die Person wird aus der Konto-Sitzung dieses Browsers und aus der Fach-Zeile gelesen, die das Beenden
//      gleich löscht. Die Marke läuft unabhängig von KONTO_SITZUNG (ein Ausschalten hebt keine Abmeldung auf).
//   2. `beende`: Fach-Zeile und Fach-Cookie dieses Browsers, Konto-Sitzung dieses Browsers samt Cookie (destroySession des Fachs).
//   3. Nur wo dieses Fach Konto-Sitzungen annimmt (KONTO_SITZUNG=an) und die Abmeldung eine Konto-Person betraf: das Fach-Cookie zusätzlich
//      auf den bekannten Unterpfaden und mit den Domain-Varianten löschen, und die Fach-Cookies ALLER anderen Fächer (Path=/) ebenso, auch
//      die fremder Code-Kinder, die sich auf demselben Browser in einem anderen Fach angemeldet hatten (Plan 2.3: die Konto-Sitzung gilt für
//      alle Fächer, und der Server kann Fach-Cookie und Besitzer im Browser nicht unterscheiden). Wird dagegen ein Code-Kind ohne
//      Konto-Person abgemeldet, entfällt Schritt 3 ganz: Zwei Code-Anmeldungen in zwei Fächern bleiben beide gültig. In Fächern mit
//      KONTO_SITZUNG=aus bleiben fremde Fach-Cookies im Browser stehen; sie gelten trotzdem nicht mehr, wenn ihre Person eine Abmelde-Marke hat.
//
// Ohne Konto-Schicht (Standard) ist das genau `beende(c)` wie vorher. Ohne Laufzeit-Import von @app.

import type { Context } from "hono";
import type { DatabaseSync } from "node:sqlite";
import { loescheCookieUeberall, loescheFremdeFachCookies } from "./cookie-waechter.ts";
import { kontoAbmelden, kontoKontext, kontoPruefung } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

export interface AbmeldenOptionen {
  /** users.id der angemeldeten Fach-Person dieser Anfrage oder null */
  userId: string | null;
  secure: boolean;
  /** Fach-Zeile und Cookies dieses Browsers löschen (destroySession des Fachs) */
  beende: (c: Context) => void;
  /** Name des Fach-Cookies (serverProfil.cookies.session); ohne Angabe bleibt es beim Löschen auf Path=/ durch `beende` */
  fachCookie?: string;
  /** PUBLIC_URL (Basispfad und Domain-Varianten für das Löschen der Cookies) */
  publicUrl?: string;
  env?: Umgebung;
}

/** Meldet die Person dieses Browsers ab. Liefert die Konto-Personen, für die eine Marke gesetzt wurde (leer ohne Schicht oder Zuordnung). */
export function meldeAb(db: DatabaseSync, c: Context, opt: AbmeldenOptionen): string[] {
  const k = kontoPruefung(() => kontoKontext(db, opt.secure, opt.env));
  const personen = k ? kontoPruefung(() => kontoAbmelden(k, c, opt.userId)) : [];
  opt.beende(c);
  if (k?.sitzungAn && personen.length && opt.fachCookie) {
    loescheCookieUeberall(c, opt.fachCookie, { publicUrl: opt.publicUrl, secure: opt.secure, wurzel: false });
    loescheFremdeFachCookies(c, opt.fachCookie, { publicUrl: opt.publicUrl, secure: opt.secure });
  }
  return personen;
}
