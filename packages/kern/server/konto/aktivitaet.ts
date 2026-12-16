// Aktivitätsroute (Plan einheitliche Anmeldung, Paket 19): Die Oberfläche meldet echte Eingaben (Maus, Tippen, Scrollen, Tasten) gedrosselt, der Server
// schiebt damit die Leerlauf-Frist weiter und sagt, wie viel Zeit bleibt. Nur diese Route verlängert; Hintergrund-Abfragen tun es nie.
//
//   GET  /api/konto/aktivitaet   Restzeit, ohne zu verlängern (zweiter Tab, aufgeklappter Laptop)
//   POST /api/konto/aktivitaet   { eingabe?: true, app?: true }: eingabe schiebt die Frist weiter, app meldet die installierte App (ohne Frist). Nur JSON
//                                und nur von der eigenen Adresse (zusätzlich zu csrfGuard), sonst könnte eine fremde Seite die Sitzung wach halten.
//
// Die Sitzungsmiddleware des Fachs lief vorher (loadSession): Eine verstrichene Anmeldung ist hier schon beendet und lässt sich nicht wieder aufwecken.
// Verlängert werden die Konto-Sitzung dieses Browsers und die Anmeldung, zu der die Fach-Sitzung gehört (sonst liefe beim Nebeneinander von Konto
// und Fach-Code eine der beiden ab). Geschrieben wird höchstens alle SCHREIB_ABSTAND_MS, die Frist ist also um höchstens so viel kürzer.
// Ohne Laufzeit-Import von @app.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AktivitaetStand } from "../../src/shared/konto-types.ts";
import { eine, schreibe } from "./db.ts";
import { beginneFachFrist, endeteDurchLeerlauf, geraetAus, leerlaufRest, liesFachSitzung, merkeAboAnmeldung, type LeerlaufZeile } from "./leerlauf.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

const SCHREIB_ABSTAND_MS = 20_000;
/** Abstand zweier Schreibvorgänge: 20 Sekunden, bei sehr kurzen Fristen (Test) ein Zehntel der Frist */
const schreibAbstand = (k: Pick<KontoKontext, "leerlaufMs">) => Math.min(SCHREIB_ABSTAND_MS, k.leerlaufMs / 10);

/** Anmeldungen dieser Anfrage: Konto-Sitzung dieses Browsers und Fach-Sitzung des mitgesendeten Fach-Cookies (nur wenn es ihre Zeile gibt) */
function anmeldungen(k: KontoKontext, c: Context, fachUserId: string | null, fachCookie: string | undefined, jetzt: number): { sitzungen: string[]; fachSitzung: string | null; fachSitzungEigen: boolean } {
  const konto = kontoSitzungDesBrowsers(k, c, jetzt)?.idHash ?? null;
  const wert = fachUserId && fachCookie ? getCookie(c, fachCookie) : undefined;
  const hash = wert && wert.length <= 200 ? crypto.createHash("sha256").update(wert).digest("hex") : null;
  const fachSitzung = hash && k.db.prepare("SELECT 1 AS x FROM sessions WHERE id_hash = ? AND user_id = ?").get(hash, fachUserId) ? hash : null;
  const ueberFach = fachSitzung ? liesFachSitzung(k, fachSitzung)?.sitzung ?? null : null;
  // zuerst die Anmeldung, mit der diese Anfrage arbeitet (sie bestimmt die Restzeit), dann die andere
  return { sitzungen: [...new Set([ueberFach, konto].filter((s): s is string => s !== null))], fachSitzung, fachSitzungEigen: fachSitzung !== null && ueberFach === null };
}

const kontoZeile = (k: KontoKontext, h: string) => eine<LeerlaufZeile>(k.roh, "SELECT aktiv_am, geraet FROM konto__sitzung WHERE id_hash = ?", h);

/** Eingabe oder installierte App an einer Anmeldung vermerken (gedrosselt); liefert den neuen Stand */
function vermerke(z: LeerlaufZeile, k: KontoKontext, jetzt: number, m: { eingabe: boolean; app: boolean }, schreiben: (neu: LeerlaufZeile) => void): LeerlaufZeile {
  const faellig = m.eingabe && !geraetAus(z.geraet) && (z.aktiv_am === null || !(jetzt - Date.parse(z.aktiv_am) < schreibAbstand(k)));
  const neu = { aktiv_am: faellig ? new Date(jetzt).toISOString() : z.aktiv_am, geraet: geraetAus(z.geraet) ?? (m.app ? "app" : null) };
  if (neu.aktiv_am !== z.aktiv_am || neu.geraet !== z.geraet) schreiben(neu);
  return neu;
}

/** Stand der Leerlauf-Frist für diese Anfrage; mit `melde` vorher Eingabe oder App vermerken. Fail-closed wie die anderen Prüfungen (503). */
export function aktivitaet(
  db: DatabaseSync, c: Context,
  opt: { userId: string | null; secure: boolean; fachCookie?: string; melde?: { eingabe: boolean; app: boolean }; env?: Umgebung; jetzt?: number },
): AktivitaetStand {
  return kontoPruefung(() => {
    const k = kontoKontext(db, opt.secure, opt.env);
    if (!k || k.leerlaufMs <= 0) return { an: false };
    const jetzt = opt.jetzt ?? Date.now();
    const melde = opt.melde ?? { eingabe: false, app: false };
    const a = anmeldungen(k, c, opt.userId, opt.fachCookie, jetzt);
    let stand: LeerlaufZeile | null = null;
    if (a.fachSitzungEigen && a.fachSitzung) {
      const h = a.fachSitzung;
      if (!liesFachSitzung(k, h)) beginneFachFrist(k, h, null, jetzt);
      stand = vermerke(liesFachSitzung(k, h)!, k, jetzt, melde, (neu) => schreibe(k.roh, "UPDATE konto__fach_sitzung SET aktiv_am = ?, geraet = ? WHERE fach = ? AND id_hash = ? AND sitzung IS NULL", neu.aktiv_am, neu.geraet, k.fach, h));
    }
    for (const h of a.sitzungen) {
      const z = kontoZeile(k, h);
      if (!z) continue;
      const neu = vermerke(z, k, jetzt, melde, (n) => schreibe(k.roh, "UPDATE konto__sitzung SET aktiv_am = ?, geraet = ? WHERE id_hash = ?", n.aktiv_am, n.geraet, h));
      stand ??= neu;
    }
    const fest = { an: true as const, minuten: k.leerlaufMs / 60_000, meldeAbstandSekunden: Math.max(1, Math.round(schreibAbstand(k) / 1000)) };
    if (stand) return { ...fest, angemeldet: true, restSekunden: leerlaufRest(k, stand, jetzt), geraet: geraetAus(stand.geraet) };
    // ohne auffindbare Zeile (Fach-Sitzung in dieser Anfrage erst entstanden): angemeldet, die Frist nennt die nächste Anfrage
    return { ...fest, angemeldet: opt.userId !== null, restSekunden: null, geraet: null, ...(opt.userId === null && endeteDurchLeerlauf(c) ? { abgelaufen: true as const } : {}) };
  });
}

/**
 * Vermerkt, in welcher Anmeldung dieser Anfrage ein Push-Abo angemeldet wurde (Gerät dieses Fachs, oder der Merici-App mit fach ''), damit es mit
 * ihr endet. Nur mit KONTO_SITZUNG=an im Fach. `merici`: Abo der Konto-Person, zuerst ihre Konto-Sitzung.
 */
export function merkeAboDerAnfrage(db: DatabaseSync, c: Context, endpoint: string, opt: { userId: string | null; secure: boolean; fachCookie?: string; merici?: boolean; env?: Umgebung }) {
  kontoPruefung(() => {
    const k = kontoKontext(db, opt.secure, opt.env);
    if (!k?.sitzungAn) return;
    const a = anmeldungen(k, c, opt.userId, opt.fachCookie, Date.now());
    const eigen = a.fachSitzungEigen && !(opt.merici && a.sitzungen.length);
    merkeAboAnmeldung(k, opt.merici ? "" : k.fach, endpoint, eigen ? { sitzung: null, fachSitzung: a.fachSitzung } : { sitzung: a.sitzungen[0] ?? null, fachSitzung: a.fachSitzung });
  });
}
