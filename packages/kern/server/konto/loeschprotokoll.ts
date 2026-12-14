// Löschprotokoll außerhalb der Datenbank (Plan einheitliche Anmeldung, 5.1, Runde 6): Eine Wiederherstellung der Datenbank (Sicherung,
// Rollback des Aktualisierers) bringt gelöschte Kinder, Sperren und Abmelde-Marken zurück. Dieses Protokoll liegt deshalb als Datei im
// Datenordner, bleibt bei einer Wiederherstellung liegen und gehört nicht in die Sicherung der Datenbank.
//
// Inhalt: nur gesalzene Hashes und Zeitpunkte, nie Klartext (keine users.id, keine iserv_uuid, keine sub, keine Namen). Das Salz steht
// im Kopf der Datei selbst, nicht in konto__meta: Nach konten-zurueck und neuem Einschalten entsteht dort ein neues Salz, das Protokoll
// muss aber auch dann dieselben Hashes wiederfinden. Rechte 600, die Datei wird nur angehängt (eine JSON-Zeile je Ereignis).
//
// Hashes je Fach-Person: der Griff (Fach, users.id), weil auch Kinder ohne Schlüssel (Code, Einladung, CSV ohne sub) so erfasst sind
// (die Wiederherstellung bringt dieselbe users.id zurück), und je Identitätsschlüssel (u:<iserv_uuid>, s:<aussteller>:<sub>) mit Fach.
// Was das Protokoll nicht leistet (Plan 5.1): Es gibt es erst ab Einführung, es erfasst nur Ereignisse, die über das Werkzeug oder die
// Löschkette laufen (nicht Demo-Reset, nicht fach-import --ersetzen). Das Anwenden nach einer Wiederherstellung ist konten-wiederanwenden.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const PROTOKOLL_DATEI = ".konten-loeschprotokoll";
export const PROTOKOLL_VERSION = 1;

export const PROTOKOLL_ARTEN = [
  /** Fach-Person eines Kindes gelöscht (deleteStudent) */
  "kind-geloescht",
  /** Person über alle Fächer gelöscht (Betreiberwerkzeug konten-loeschen; Lehrkräfte nur mit ausdrücklichem Flag) */
  "person-geloescht",
  /** Person gesperrt (alle ihre Fach-Personen) */
  "gesperrt",
  /** Sperre aufgehoben: hebt eine frühere „gesperrt“ für dieselben Hashes auf */
  "entsperrt",
  /** Abmelde-Marke gesetzt (Abmelden überall, Trennen, Sperren) */
  "abmeldung",
] as const;
export type ProtokollArt = (typeof PROTOKOLL_ARTEN)[number];

export interface ProtokollEintrag {
  zeit: string;
  art: ProtokollArt;
  /** gesalzene Hashes der betroffenen Fach-Personen (Griff und Schlüssel) */
  hashes: string[];
}

export interface Protokoll {
  salz: string;
  eintraege: ProtokollEintrag[];
}

export const protokollPfad = (ordner: string) => path.join(ordner, PROTOKOLL_DATEI);

/** Gesalzener Hash eines Werts im Protokoll; Art und Fach gehen mit ein, damit ein Griff nie mit einem Schlüssel kollidiert */
export function protokollHash(salz: string, art: "griff" | "schluessel", fach: string, wert: string): string {
  return crypto.createHash("sha256").update(`${PROTOKOLL_VERSION}\0${salz}\0${art}\0${fach}\0${wert}`).digest("hex");
}

/** Alle Hashes einer Fach-Person: Griff und je Schlüssel (leer, wenn die Person keine Schlüssel hat, dann nur der Griff) */
export function hashesDerFachPerson(salz: string, fach: string, userId: string, schluessel: string[]): string[] {
  return [protokollHash(salz, "griff", fach, userId), ...schluessel.map((s) => protokollHash(salz, "schluessel", fach, s))];
}

function legeAn(datei: string): string {
  const salz = crypto.randomBytes(32).toString("hex");
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  // wx: nie eine fremde Datei überschreiben; 0o600 schon beim Anlegen (kein Fenster mit weiteren Rechten)
  const fd = fs.openSync(datei, "wx", 0o600);
  try {
    fs.writeSync(fd, JSON.stringify({ v: PROTOKOLL_VERSION, salz }) + "\n");
  } finally {
    fs.closeSync(fd);
  }
  return salz;
}

function parse(text: string, datei: string): Protokoll {
  const zeilen = text.split("\n").filter(Boolean);
  let kopf: { v?: number; salz?: string };
  try {
    kopf = JSON.parse(zeilen[0] ?? "");
  } catch {
    throw new Error(`${datei}: Kopfzeile des Löschprotokolls nicht lesbar.`);
  }
  if (kopf.v !== PROTOKOLL_VERSION || typeof kopf.salz !== "string" || kopf.salz.length < 32) throw new Error(`${datei}: unbekannte Fassung oder kein Salz im Löschprotokoll.`);
  const eintraege = zeilen.slice(1).map((z, i) => {
    try {
      const e = JSON.parse(z) as ProtokollEintrag;
      if (!PROTOKOLL_ARTEN.includes(e.art) || typeof e.zeit !== "string" || !Array.isArray(e.hashes)) throw new Error("Form");
      return e;
    } catch {
      throw new Error(`${datei}: Zeile ${i + 2} des Löschprotokolls ist beschädigt.`);
    }
  });
  return { salz: kopf.salz, eintraege };
}

/** Liest das Protokoll; null, wenn es die Datei noch nicht gibt */
export function liesProtokoll(ordner: string): Protokoll | null {
  const datei = protokollPfad(ordner);
  if (!fs.existsSync(datei)) return null;
  return parse(fs.readFileSync(datei, "utf8"), datei);
}

/** Salz des Protokolls; legt die Datei an, wenn es sie noch nicht gibt */
export function protokollSalz(ordner: string): string {
  const datei = protokollPfad(ordner);
  if (!fs.existsSync(datei)) {
    try {
      return legeAn(datei);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e; // ein anderer Prozess war schneller: lesen
    }
  }
  return liesProtokoll(ordner)!.salz;
}

/**
 * Hängt ein Ereignis an. Wirft, wenn die Datei nicht beschrieben werden kann: Ein Aufrufer, der damit ein Löschen oder Sperren
 * absichert, bricht dann ab, statt ohne Protokoll weiterzumachen. Stellt Rechte 600 wieder her, falls sie jemand gelockert hat.
 */
export function protokolliere(ordner: string, art: ProtokollArt, hashes: string[], zeit: string = new Date().toISOString()): void {
  if (!hashes.length) return;
  protokollSalz(ordner);
  const datei = protokollPfad(ordner);
  fs.chmodSync(datei, 0o600);
  const eintrag: ProtokollEintrag = { zeit, art, hashes: [...new Set(hashes)] };
  fs.appendFileSync(datei, JSON.stringify(eintrag) + "\n", { mode: 0o600 });
}

/** Was das Protokoll über einen Hash sagt, getrennt nach Löschung, Sperre und Abmelde-Marke (die eine Auswertung, auf der alles andere aufbaut) */
export interface HashSpur {
  /** Art und Zeit der ersten Löschung (endgültig: spätere Ereignisse ändern daran nichts) */
  geloescht: { art: "kind-geloescht" | "person-geloescht"; zeit: string } | null;
  /** jüngstes Ereignis der Sperre: „entsperrt“ hebt „gesperrt“ auf, „abmeldung“ berührt es nicht */
  sperre: { art: "gesperrt" | "entsperrt"; zeit: string } | null;
  /** späteste Abmelde-Marke (aus „gesperrt“ und „abmeldung“) */
  marke: string | null;
}

/**
 * Die einzige Auswertung des Protokolls (Zeit aufsteigend, bei gleicher Zeit gilt die Reihenfolge in der Datei). Eine „abmeldung“ nach
 * „entsperrt“ darf die Freigabe nicht verdecken, deshalb getrennte Felder. Grundlage von `wirksamerStand` und von konten-wiederanwenden.
 */
export function spurenJeHash(p: Protokoll): Map<string, HashSpur> {
  const je = new Map<string, HashSpur>();
  const sortiert = p.eintraege.map((e, i) => ({ e, i })).sort((a, b) => (a.e.zeit < b.e.zeit ? -1 : a.e.zeit > b.e.zeit ? 1 : a.i - b.i));
  for (const { e } of sortiert) {
    for (const h of e.hashes) {
      const s = je.get(h) ?? je.set(h, { geloescht: null, sperre: null, marke: null }).get(h)!;
      if (e.art === "kind-geloescht" || e.art === "person-geloescht") s.geloescht ??= { art: e.art, zeit: e.zeit };
      else if (e.art === "gesperrt") { s.sperre = { art: "gesperrt", zeit: e.zeit }; if (!s.marke || e.zeit > s.marke) s.marke = e.zeit; }
      else if (e.art === "entsperrt") s.sperre = { art: "entsperrt", zeit: e.zeit };
      else if (e.art === "abmeldung" && (!s.marke || e.zeit > s.marke)) s.marke = e.zeit;
    }
  }
  return je;
}

/**
 * Wirksamer Stand je Hash in einem Wert: Löschung vor Sperre vor Abmeldung (die Löschung ist endgültig, „entsperrt“ hebt „gesperrt“ auf,
 * eine spätere Abmeldung hebt eine Sperre nicht auf und trägt nur ihre Zeit nach). Abgeleitet aus `spurenJeHash`, damit es nur eine
 * Auswertung gibt; konten-wiederanwenden benutzt die Spuren selbst.
 */
export function wirksamerStand(p: Protokoll): Map<string, { art: ProtokollArt; zeit: string }> {
  const stand = new Map<string, { art: ProtokollArt; zeit: string }>();
  for (const [h, s] of spurenJeHash(p)) {
    if (s.geloescht) stand.set(h, s.geloescht);
    else if (s.sperre) stand.set(h, { art: s.sperre.art, zeit: s.sperre.art === "gesperrt" && s.marke ? s.marke : s.sperre.zeit });
    else if (s.marke) stand.set(h, { art: "abmeldung", zeit: s.marke });
  }
  return stand;
}

export interface ProtokollBefund {
  vorhanden: boolean;
  eintraege: number;
  nachArt: Record<string, number>;
  hashes: number;
  /** Dateirechte als Oktalzahl, z. B. "600" */
  rechte: string | null;
  rechteIn600: boolean;
}

/** Zahlen über das Protokoll, ohne Inhalte (für konten-protokoll und konten-pruefen) */
export function protokollBefund(ordner: string): ProtokollBefund {
  const datei = protokollPfad(ordner);
  if (!fs.existsSync(datei)) return { vorhanden: false, eintraege: 0, nachArt: {}, hashes: 0, rechte: null, rechteIn600: true };
  const p = liesProtokoll(ordner)!;
  const rechte = (fs.statSync(datei).mode & 0o777).toString(8);
  const nachArt: Record<string, number> = {};
  for (const e of p.eintraege) nachArt[e.art] = (nachArt[e.art] ?? 0) + 1;
  return { vorhanden: true, eintraege: p.eintraege.length, nachArt, hashes: new Set(p.eintraege.flatMap((e) => e.hashes)).size, rechte, rechteIn600: rechte === "600" };
}
