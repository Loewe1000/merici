// Abmelden im Fach (Plan einheitliche Anmeldung, 2.3 „Abmelden“, Paket 6c). Gemeinsam für POST /api/logout und
// POST /api/konto/abmelden-ueberall aller Apps. Reihenfolge:
//
// Zwei Arten (Paket 19): „Abmelden“ (/api/logout) gilt für diesen Browser, alle Fächer darin, ohne Marke: Andere Geräte bleiben angemeldet, nur die
// Push-Abos dieses Geräts enden. „Überall abmelden“ (/api/konto/abmelden-ueberall, `ueberall`) gilt für alle Geräte und setzt die Marke.
//
//   1. Nur wo dieses Fach Konto-Sitzungen annimmt (laufende Schicht und KONTO_SITZUNG=an): die Konto-Sitzung dieses Browsers löschen
//      (kontoAbmeldenHier; ihre Fach-Sitzungen enden damit, konto/leerlauf.ts), mit `ueberall` vorher die Marke setzen und alle Konto-Sitzungen
//      der Person löschen (kontoAbmelden). Das MUSS vor dem Beenden der Fach-Sitzung geschehen, denn die Person wird aus der Konto-Sitzung dieses Browsers
//      und aus der Fach-Zeile gelesen, die das Beenden gleich löscht. In Fächern mit KONTO_SITZUNG=aus (Stufe „Schicht an“, gestaffelter
//      Rollout) entsteht keine Marke: Abmelden gilt dort wie vorher nur für diesen Browser (Plan 4.3 Nr. 2, E0/E1 ohne Verhaltensänderung;
//      sonst wäre eine Lehrkraft nach dem Abmelden am Schul-PC auch zu Hause abgemeldet und die Push-Abos aller Geräte wären weg). Eine schon
//      gesetzte Marke wirkt dagegen weiter, auch nach einem Ausschalten von KONTO_SITZUNG (sitzung.ts, sitzungsUrteil).
//   2. `beende`: Fach-Zeile und Fach-Cookie dieses Browsers, Konto-Sitzung dieses Browsers samt Cookie (destroySession des Fachs).
//   3. Nur wo dieses Fach Konto-Sitzungen annimmt (KONTO_SITZUNG=an) und die Abmeldung eine Konto-Person betraf: das Fach-Cookie zusätzlich
//      auf den bekannten Unterpfaden und mit den Domain-Varianten löschen, und die Fach-Cookies ALLER anderen Fächer (Path=/) ebenso, auch
//      die fremder Code-Kinder, die sich auf demselben Browser in einem anderen Fach angemeldet hatten (Plan 2.3: die Konto-Sitzung gilt für
//      alle Fächer, und der Server kann Fach-Cookie und Besitzer im Browser nicht unterscheiden). Wird dagegen ein Code-Kind ohne
//      Konto-Person abgemeldet, entfällt Schritt 3 ganz: Zwei Code-Anmeldungen in zwei Fächern bleiben beide gültig. In Fächern mit
//      KONTO_SITZUNG=aus bleiben fremde Fach-Cookies im Browser stehen; sie gelten trotzdem nicht mehr, wenn ihre Person eine Abmelde-Marke hat.
//   `beende` löscht auch in Fächern mit KONTO_SITZUNG=aus die Konto-Sitzung DIESES Browsers (destroySession), damit sie nach dem Abmelden in
//      den Fächern mit „an“ nicht weiter gilt.
//
//   4. Mit laufender Schicht und OIDC_NACH_ABMELDEN: Merkmal-Cookie, damit die nächste IServ-Anmeldung in diesem Browser eine neue Anmeldung beim
//      Anbieter verlangt (konto/neu-anmelden.ts, geteilte Geräte).
//
// Ohne Konto-Schicht (Standard) ist das genau `beende(c)` wie vorher. Ohne Laufzeit-Import von @app.

import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { DatabaseSync } from "node:sqlite";
import { loescheCookieUeberall, loescheFremdeFachCookies } from "./cookie-waechter.ts";
import { kontoAbmelden, kontoAbmeldenHier, kontoKontext, kontoPruefung } from "./sitzung.ts";
import { merkeNeuAnmelden } from "./neu-anmelden.ts";

type Umgebung = Record<string, string | undefined>;

export interface AbmeldenOptionen {
  /** users.id der angemeldeten Fach-Person dieser Anfrage oder null */
  userId: string | null;
  secure: boolean;
  /** „Überall abmelden“: alle Geräte der Person, mit Abmelde-Marke; sonst nur dieser Browser */
  ueberall?: boolean;
  /** Fach-Zeile und Cookies dieses Browsers löschen (destroySession des Fachs) */
  beende: (c: Context) => void;
  /** Name des Fach-Cookies (serverProfil.cookies.session); ohne Angabe bleibt es beim Löschen auf Path=/ durch `beende` */
  fachCookie?: string;
  /** PUBLIC_URL (Basispfad und Domain-Varianten für das Löschen der Cookies) */
  publicUrl?: string;
  env?: Umgebung;
}

/** Meldet die Person dieses Browsers ab. Liefert die betroffenen Konto-Personen (leer ohne Schicht, mit KONTO_SITZUNG=aus im Fach oder ohne Zuordnung). */
export function meldeAb(db: DatabaseSync, c: Context, opt: AbmeldenOptionen): string[] {
  const k = kontoPruefung(() => kontoKontext(db, opt.secure, opt.env));
  const personen = k?.sitzungAn ? kontoPruefung(() => {
    // zuerst die Marke: Sie braucht die Person aus der Konto-Sitzung, die „hier“ gleich löscht
    const ueberall = opt.ueberall ? kontoAbmelden(k, c, opt.userId) : null;
    // „Überall“ bewirkt nie weniger als „Abmelden“: Auch ohne Konto-Person enden die Push-Abos dieses Geräts
    const hier = kontoAbmeldenHier(k, c, opt.userId, opt.fachCookie ? getCookie(c, opt.fachCookie) : undefined);
    return ueberall ?? hier;
  }) : [];
  opt.beende(c);
  // Neu anmelden beim Anbieter nach dem Abmelden (OIDC_NACH_ABMELDEN, Standard aus, konto/neu-anmelden.ts): nur mit laufender Schicht
  if (k) merkeNeuAnmelden(c, opt.secure, opt.env);
  if (k?.sitzungAn && personen.length && opt.fachCookie) {
    loescheCookieUeberall(c, opt.fachCookie, { publicUrl: opt.publicUrl, secure: opt.secure, wurzel: false });
    loescheFremdeFachCookies(c, opt.fachCookie, { publicUrl: opt.publicUrl, secure: opt.secure });
  }
  return personen;
}
