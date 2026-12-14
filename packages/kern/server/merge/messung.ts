// Messungen auf der Gesamtdatei (merici-daten sub-messung, klassen-messung, verknuepfbarkeit, kurs-anteil, zeilen-messung).
// Sie entscheiden über Umfang und Reihenfolge der einheitlichen Anmeldung (Paket 0 der Umsetzung).
// Grundsätze: nur Zahlen, nie Namen, Kennungen oder andere Inhalte; die Originaldatei wird nicht geöffnet, sondern eine Kopie
// (samt -wal) in einem Arbeitsordner, den der Aufrufer anlegt und wieder löscht. Alles nur SELECT.

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { kopiere } from "./dateien.ts";

/** Fächer, die ein Schulkonto gemeinsam haben können (Musik ist im Aufbau und nimmt an den Vergleichen nicht teil) */
export const MESS_FAECHER = ["mathe", "physik", "informatik"] as const;

const q = (n: string) => `"${n}"`;

/** Öffnet eine Kopie der Gesamtdatei lesend, ruft fn auf und räumt die Kopie weg. */
export function mitKopie<T>(gesamt: string, arbeitsordner: string, fn: (db: DatabaseSync, groesse: number) => T): T {
  const dir = fs.mkdtempSync(path.join(arbeitsordner, ".messung-"));
  const k = path.join(dir, "kopie.sqlite");
  try {
    kopiere(gesamt, k);
    const groesse = fs.statSync(k).size + (fs.existsSync(k + "-wal") ? fs.statSync(k + "-wal").size : 0);
    const db = new DatabaseSync(k, { readOnly: true });
    try {
      return fn(db, groesse);
    } finally {
      db.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const hat = (db: DatabaseSync, name: string) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
const zahl = (db: DatabaseSync, sql: string, ...p: (string | number)[]) => Number((db.prepare(sql).get(...p) as { n: number | bigint } | undefined)?.n ?? 0);
const vorhandene = (db: DatabaseSync, tabelle: string, faecher: readonly string[] = MESS_FAECHER) => faecher.filter((f) => hat(db, `${f}__${tabelle}`));
const t = (f: string, n: string) => q(`${f}__${n}`);
const leer = (spalte: string) => `(${spalte} IS NULL OR ${spalte} = '')`;

// ---------- sub-messung ----------

export interface SubMessung {
  /** Stichtag der Vergleichspersonen (nur Personen, deren letzter Login vor diesem Tag liegt) */
  vor: string;
  /** je Fach und Rolle: Personen mit sub, aber ohne iserv_uuid (Risiko: ohne uuid keine sichere Verknüpfung) */
  risiko: { fach: string; rolle: string; anzahl: number }[];
  /** je Fach: aktive Personen (Login in den letzten 90 Tagen) und davon mit iserv_uuid */
  aktiv: { fach: string; aktive: number; mitUuid: number }[];
  /** je Paar: gleiche iserv_uuid, Vergleichspersonen mit gleicher bzw. verschiedener sub */
  paare: { a: string; b: string; gleicheUuid: number; vergleichspersonen: number; gleicheSub: number; verschiedeneSub: number }[];
}

export function subMessung(db: DatabaseSync, opt: { vor?: string; jetzt?: Date } = {}): SubMessung {
  const vor = opt.vor ?? "2026-12-08";
  const grenze = new Date((opt.jetzt ?? new Date()).getTime() - 90 * 86_400_000).toISOString();
  const fs_ = vorhandene(db, "users");
  const risiko: SubMessung["risiko"] = [];
  const aktiv: SubMessung["aktiv"] = [];
  for (const f of fs_) {
    for (const r of db.prepare(`SELECT role, count(*) AS n FROM ${t(f, "users")} WHERE sub IS NOT NULL AND ${leer("iserv_uuid")} GROUP BY role ORDER BY role`).all() as { role: string; n: number }[])
      risiko.push({ fach: f, rolle: r.role, anzahl: Number(r.n) });
    aktiv.push({
      fach: f,
      aktive: zahl(db, `SELECT count(*) AS n FROM ${t(f, "users")} WHERE last_login_at >= ?`, grenze),
      mitUuid: zahl(db, `SELECT count(*) AS n FROM ${t(f, "users")} WHERE last_login_at >= ? AND NOT ${leer("iserv_uuid")}`, grenze),
    });
  }
  const paare: SubMessung["paare"] = [];
  for (let i = 0; i < fs_.length; i++)
    for (let j = i + 1; j < fs_.length; j++) {
      const [a, b] = [fs_[i], fs_[j]];
      const von = `${t(a, "users")} x JOIN ${t(b, "users")} y ON x.iserv_uuid = y.iserv_uuid WHERE NOT ${leer("x.iserv_uuid")}`;
      const alt = `${von} AND x.last_login_at < ? AND y.last_login_at < ?`;
      paare.push({
        a, b,
        gleicheUuid: zahl(db, `SELECT count(*) AS n FROM ${von}`),
        vergleichspersonen: zahl(db, `SELECT count(*) AS n FROM ${alt}`, vor, vor),
        gleicheSub: zahl(db, `SELECT count(*) AS n FROM ${alt} AND x.sub IS y.sub`, vor, vor),
        verschiedeneSub: zahl(db, `SELECT count(*) AS n FROM ${alt} AND x.sub IS NOT y.sub`, vor, vor),
      });
    }
  return { vor, risiko, aktiv, paare };
}

// ---------- klassen-messung ----------

export interface KlassenMessung {
  /** je Fach: Klassen nach Art des Schlüssels (uuid, act, id, name, ohne) */
  schluessel: { fach: string; art: string; anzahl: number }[];
  /** je Fach: Klassen nach Quelle (iserv, csv, manual …) */
  quellen: { fach: string; quelle: string; anzahl: number }[];
  /** iserv_key, die in mindestens zwei Fächern vorkommen */
  keysInMindestensZweiFaechern: number;
  /** iserv_key, die nur in einem Fach vorkommen */
  keysNurInEinemFach: number;
  /** je Fach: Klassen mit nacktem Namen (z. B. „7b“) und Kurse ab Jahrgang 11 */
  nackteNamen: { fach: string; anzahl: number }[];
  kurseAbJahrgang11: { fach: string; anzahl: number }[];
}

export function klassenMessung(db: DatabaseSync): KlassenMessung {
  const fs_ = vorhandene(db, "classes");
  const out: KlassenMessung = { schluessel: [], quellen: [], keysInMindestensZweiFaechern: 0, keysNurInEinemFach: 0, nackteNamen: [], kurseAbJahrgang11: [] };
  const keyFaecher = new Map<string, Set<string>>();
  for (const f of fs_) {
    const zeilen = db.prepare(`SELECT iserv_key, source, name, grade FROM ${t(f, "classes")}`).all() as { iserv_key: string | null; source: string | null; name: string | null; grade: number | string | null }[];
    const art = new Map<string, number>();
    const quelle = new Map<string, number>();
    let nackt = 0, kurs = 0;
    for (const z of zeilen) {
      const k = z.iserv_key ?? "";
      const a = k === "" ? "ohne" : /^(uuid|act|id|name):/.exec(k)?.[1] ?? "anderer";
      art.set(a, (art.get(a) ?? 0) + 1);
      const s = z.source ?? "ohne";
      quelle.set(s, (quelle.get(s) ?? 0) + 1);
      if (k !== "") (keyFaecher.get(k) ?? keyFaecher.set(k, new Set()).get(k)!).add(f);
      if (/^\d{1,2}[a-z]$/i.test((z.name ?? "").trim())) nackt++;
      if (Number(z.grade) >= 11) kurs++;
    }
    for (const [k, n] of [...art].sort()) out.schluessel.push({ fach: f, art: k, anzahl: n });
    for (const [k, n] of [...quelle].sort()) out.quellen.push({ fach: f, quelle: k, anzahl: n });
    out.nackteNamen.push({ fach: f, anzahl: nackt });
    out.kurseAbJahrgang11.push({ fach: f, anzahl: kurs });
  }
  for (const set of keyFaecher.values()) if (set.size >= 2) out.keysInMindestensZweiFaechern++; else out.keysNurInEinemFach++;
  return out;
}

// ---------- verknuepfbarkeit ----------

export interface Verknuepfbarkeit {
  kinder: number;
  /** Kinder mit gleicher iserv_uuid in mindestens zwei Fächern */
  inMindestensZweiFaechern: number;
  /** Kinder mit iserv_uuid in nur einem Fach */
  mitUuidNurEinFach: number;
  /** Kinder ohne iserv_uuid, mit sub bzw. ohne sub */
  ohneUuidMitSub: number;
  ohneUuidOhneSub: number;
  /** Klassen (je Fach) nach Anteil der Kinder mit iserv_uuid in mindestens zwei Fächern: Eimer 0, bis 25, bis 50, bis 75, unter 100, 100 Prozent */
  klassenNachAnteil: { eimer: string; klassen: number }[];
}

export function verknuepfbarkeit(db: DatabaseSync): Verknuepfbarkeit {
  const fs_ = vorhandene(db, "users");
  const uuidFaecher = new Map<string, Set<string>>();
  type Kind = { id: string; uuid: string; sub: string | null };
  const kinder = new Map<string, Kind[]>();
  for (const f of fs_) {
    const rows = db.prepare(`SELECT id, iserv_uuid AS uuid, sub FROM ${t(f, "users")} WHERE role = 'student'`).all() as { id: string; uuid: string | null; sub: string | null }[];
    kinder.set(f, rows.map((r) => ({ id: r.id, uuid: r.uuid ?? "", sub: r.sub })));
    for (const r of rows) if (r.uuid) (uuidFaecher.get(r.uuid) ?? uuidFaecher.set(r.uuid, new Set()).get(r.uuid)!).add(f);
  }
  const m: Verknuepfbarkeit = { kinder: 0, inMindestensZweiFaechern: 0, mitUuidNurEinFach: 0, ohneUuidMitSub: 0, ohneUuidOhneSub: 0, klassenNachAnteil: [] };
  for (const list of kinder.values())
    for (const k of list) {
      m.kinder++;
      if (k.uuid) (uuidFaecher.get(k.uuid)!.size >= 2 ? m.inMindestensZweiFaechern++ : m.mitUuidNurEinFach++);
      else if (k.sub) m.ohneUuidMitSub++;
      else m.ohneUuidOhneSub++;
    }
  const eimer = [0, 0, 0, 0, 0, 0];
  for (const f of fs_) {
    if (!hat(db, `${f}__memberships`)) continue;
    const verknuepft = new Set((kinder.get(f) ?? []).filter((k) => k.uuid && uuidFaecher.get(k.uuid)!.size >= 2).map((k) => k.id));
    const schueler = new Set((kinder.get(f) ?? []).map((k) => k.id));
    const klassen = new Map<string, { gesamt: number; verknuepft: number }>();
    for (const r of db.prepare(`SELECT class_id, user_id FROM ${t(f, "memberships")} WHERE role = 'student'`).all() as { class_id: string; user_id: string }[]) {
      if (!schueler.has(r.user_id)) continue;
      const c = klassen.get(r.class_id) ?? klassen.set(r.class_id, { gesamt: 0, verknuepft: 0 }).get(r.class_id)!;
      c.gesamt++;
      if (verknuepft.has(r.user_id)) c.verknuepft++;
    }
    for (const c of klassen.values()) {
      const p = (100 * c.verknuepft) / c.gesamt;
      eimer[p === 0 ? 0 : p <= 25 ? 1 : p <= 50 ? 2 : p <= 75 ? 3 : p < 100 ? 4 : 5]++;
    }
  }
  m.klassenNachAnteil = ["0 Prozent", "bis 25", "bis 50", "bis 75", "unter 100", "100 Prozent"].map((e, i) => ({ eimer: e, klassen: eimer[i] }));
  return m;
}

// ---------- kurs-anteil ----------

export interface KursAnteil {
  faecher: { fach: string; ergebnisse: number; kursVersuche: number | null; anteilKurs: number | null }[];
}

export function kursAnteil(db: DatabaseSync): KursAnteil {
  const out: KursAnteil = { faecher: [] };
  for (const f of vorhandene(db, "results", ["mathe", "physik", "informatik", "musik"])) {
    const ergebnisse = zahl(db, `SELECT count(*) AS n FROM ${t(f, "results")}`);
    const kurs = hat(db, `${f}__course_attempts`) ? zahl(db, `SELECT count(*) AS n FROM ${t(f, "course_attempts")}`) : null;
    out.faecher.push({ fach: f, ergebnisse, kursVersuche: kurs, anteilKurs: kurs === null ? null : ergebnisse + kurs === 0 ? 0 : Math.round((1000 * kurs) / (ergebnisse + kurs)) / 10 });
  }
  return out;
}

// ---------- zeilen-messung ----------

export interface ZeilenMessung {
  dateiMB: number;
  faecher: {
    fach: string;
    zeilenResults: number;
    /** Anteil von items_json an der Dateigröße in Prozent */
    anteilItemsJson: number;
    /** Dauer von SUM(total) je Kind und Woche über results (Millisekunden) und Zahl der Ergebniszeilen der Gruppen */
    aggregatMs: number;
    aggregatGruppen: number;
    /** Kinder, die in mehr als einer Klasse dieses Fachs stehen (Kurse, Wahlpflicht) */
    kinderInMehrerenKlassen: number;
    /** Nutzer, die nur Spiele nutzen (game_results, aber kein results) */
    nurSpiele: number | null;
  }[];
}

export function zeilenMessung(db: DatabaseSync, dateiGroesse: number): ZeilenMessung {
  const out: ZeilenMessung = { dateiMB: Math.round(dateiGroesse / 1e5) / 10, faecher: [] };
  for (const f of vorhandene(db, "results", ["mathe", "physik", "informatik", "musik"])) {
    const R = t(f, "results");
    const items = zahl(db, `SELECT coalesce(sum(length(items_json)), 0) AS n FROM ${R}`);
    const t0 = performance.now();
    const gruppen = (db.prepare(`SELECT user_id, strftime('%Y-%W', created_at) AS woche, sum(total) AS s FROM ${R} GROUP BY user_id, woche`).all() as unknown[]).length;
    const ms = performance.now() - t0;
    out.faecher.push({
      fach: f,
      zeilenResults: zahl(db, `SELECT count(*) AS n FROM ${R}`),
      anteilItemsJson: dateiGroesse ? Math.round((1000 * items) / dateiGroesse) / 10 : 0,
      aggregatMs: Math.round(ms),
      aggregatGruppen: gruppen,
      kinderInMehrerenKlassen: hat(db, `${f}__memberships`)
        ? zahl(db, `SELECT count(*) AS n FROM (SELECT user_id FROM ${t(f, "memberships")} WHERE role = 'student' GROUP BY user_id HAVING count(DISTINCT class_id) > 1)`)
        : 0,
      nurSpiele: hat(db, `${f}__game_results`)
        ? zahl(db, `SELECT count(DISTINCT g.user_id) AS n FROM ${t(f, "game_results")} g WHERE NOT EXISTS (SELECT 1 FROM ${R} r WHERE r.user_id = g.user_id)`)
        : null,
    });
  }
  return out;
}
