// Neu anmelden nach dem Abmelden (Plan einheitliche Anmeldung, 2.3 „IServ-Sitzung“, Risiko R19). Merici beendet die IServ-Sitzung nicht
// (kein end_session). Auf einem geteilten Schul-iPad hieße das: Kind A meldet sich ab, Kind B tippt „Mit IServ anmelden“, die IServ-Sitzung
// von A gilt noch, und B ist ohne Passwort als A angemeldet, mit der Konto-Sitzung sogar in allen Fächern.
//
// Abwehr (Schalter OIDC_NACH_ABMELDEN, global, ohne Fach-Präfix, Standard AUS):
//   - Beim Abmelden setzt das Fach ein kurzlebiges Merkmal-Cookie `mer_neu_anmelden` (Path=/, HttpOnly, SameSite=Lax, 8 Stunden: ein Schultag).
//   - Der nächste Start einer IServ-Anmeldung in diesem Browser (nicht die Testanmeldung, nicht die stille Anmeldung) verlangt dann eine neue
//     Anmeldung beim Anbieter: Wert `login` (oder an, ja, …) setzt prompt=login, Wert `max_age` setzt max_age=0. Welche Form der Anbieter
//     unterstützt, muss vor dem Einschalten am echten IServ geprüft sein. Das Merkmal gilt einmal und wird beim Start gelöscht.
//   - Nur mit laufender Konto-Schicht (gemeinsamer Container): Einzel-Container und Schalter aus verhalten sich wie vorher.
// Solange der Schalter aus ist, sagt „Mein Konto“ beim Abmelden, dass die IServ-Sitzung im Browser bleibt (Hinweis in der Oberfläche).
//
// Ohne Laufzeit-Import von @app.

import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

type Umgebung = Record<string, string | undefined>;

export const NEU_ANMELDEN_COOKIE = "mer_neu_anmelden";
/** Lebensdauer des Merkmals in Sekunden (ein Schultag) */
export const NEU_ANMELDEN_SEKUNDEN = 8 * 60 * 60;

const AN = new Set(["an", "ein", "ja", "true", "1", "on", "login"]);

export type NeuAnmeldenArt = "login" | "max_age";

/** Art der erzwungenen Neuanmeldung (OIDC_NACH_ABMELDEN) oder null: aus (Standard, auch bei einem Tippfehler) */
export function neuAnmeldenArt(env: Umgebung = process.env): NeuAnmeldenArt | null {
  const wert = (env.OIDC_NACH_ABMELDEN ?? "").trim().toLowerCase();
  if (wert === "max_age" || wert === "max-age") return "max_age";
  return AN.has(wert) ? "login" : null;
}

/** Beim Abmelden: Merkmal setzen (nur mit Schalter; der Aufrufer prüft die laufende Konto-Schicht) */
export function merkeNeuAnmelden(c: Context, secure: boolean, env: Umgebung = process.env) {
  if (!neuAnmeldenArt(env)) return;
  setCookie(c, NEU_ANMELDEN_COOKIE, "1", { httpOnly: true, sameSite: "Lax", secure, path: "/", maxAge: NEU_ANMELDEN_SEKUNDEN });
}

/**
 * Beim Start einer IServ-Anmeldung: Parameter für den Anbieter, wenn das Merkmal da ist (und löscht es), sonst null. Ohne Schalter immer null
 * (ein liegengebliebenes Merkmal wird dann nur gelöscht).
 */
export function neuAnmeldenParameter(c: Context, secure: boolean, env: Umgebung = process.env): Record<string, string> | null {
  if (!getCookie(c, NEU_ANMELDEN_COOKIE)) return null;
  deleteCookie(c, NEU_ANMELDEN_COOKIE, { path: "/", secure });
  const art = neuAnmeldenArt(env);
  if (art === "login") return { prompt: "login" };
  if (art === "max_age") return { max_age: "0" };
  return null;
}
