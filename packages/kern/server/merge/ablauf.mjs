// Löschfrist einer Testkopie (Testsystem). Die Datei <Datenordner>/.testkopie-ablauf enthält ein Datum (JJJJ-MM-TT) oder einen
// Zeitpunkt (ISO 8601) und wird nur vom Host geschrieben (scripts/testkopie-holen.sh, Eigner root, Modus 0444).
// Reines JavaScript ohne Abhängigkeiten, damit der Verteiler des Containers (apps/merici-alle/verteiler.mjs) und das Werkzeug
// merici-daten dieselbe Regel nutzen. Ohne die Datei ist alles wie immer: die Produktion hat sie nie.
//
// Ergebnis von pruefeAblauf:
//   keine         Datei fehlt: kein Testsystem, nichts zu prüfen
//   gueltig       Frist liegt in der Zukunft
//   abgelaufen    Frist vorbei: der Container startet nicht mehr und meldet sich im Healthcheck als nicht gesund
//   unlesbar      Inhalt kein Datum: wie abgelaufen behandelt (im Zweifel nicht laufen)
//   manipulierbar der Prozess selbst ist Eigner der Datei und könnte die Frist verlängern: wie abgelaufen behandelt

import fs from "node:fs";
import path from "node:path";

export const ABLAUF_DATEI = ".testkopie-ablauf";

/** Zeitpunkt aus dem Dateiinhalt; ein reines Datum gilt bis Ende dieses Tages (UTC). null, wenn kein Datum. */
export function leseZeitpunkt(text) {
  const t = String(text).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) {
    const d = new Date(`${t}T23:59:59Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (/^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(t)) {
    const d = new Date(t);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function pruefeAblauf(ordner, { jetzt = new Date(), uid = typeof process.getuid === "function" ? process.getuid() : -1 } = {}) {
  const datei = path.join(ordner, ABLAUF_DATEI);
  let st;
  try {
    st = fs.statSync(datei);
  } catch (e) {
    if (e?.code === "ENOENT") return { art: "keine" };
    return { art: "unlesbar", grund: "Datei nicht lesbar" };
  }
  if (!st.isFile()) return { art: "unlesbar", grund: "keine gewöhnliche Datei" };
  // Gehört die Datei dem Prozess, kann er (und alles, was in ihm läuft) die Frist verlängern: nur der Host darf sie schreiben
  if (uid > 0 && st.uid === uid) return { art: "manipulierbar", grund: "Eigner der Datei ist der Containernutzer, sie muss dem Host gehören" };
  if (uid > 0 && (st.mode & 0o002) !== 0) return { art: "manipulierbar", grund: "für alle beschreibbar" };
  let text;
  try {
    text = fs.readFileSync(datei, "utf8");
  } catch {
    return { art: "unlesbar", grund: "Datei nicht lesbar" };
  }
  const bis = leseZeitpunkt(text);
  if (!bis) return { art: "unlesbar", grund: "kein Datum" };
  return jetzt.getTime() <= bis.getTime() ? { art: "gueltig", bis: bis.toISOString() } : { art: "abgelaufen", bis: bis.toISOString() };
}

/** true, wenn der Betrieb weitergehen darf (keine Datei oder gültige Frist) */
export const darfLaufen = (ergebnis) => ergebnis.art === "keine" || ergebnis.art === "gueltig";
