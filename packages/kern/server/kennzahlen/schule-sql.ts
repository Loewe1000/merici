// Schulzahlen eines Fachs, Stufe 1 (Plan 8.3 „Kosten der Abfragen“, Paket 12): reine SQL-Aggregate über `results`, ohne `classCtx` und ohne
// JSON-Inhalt der Runden. Je Kind eine Bereichsabfrage über den Index (user_id, created_at), kein Scan über das ganze Fach; Kinder kommen aus
// `memberships` der Klassen im Einsatz. Dazu die Hooks `aktivTageSql` (Kurs-Abgaben, Spieltage) und `genutzt` der Aktivitäten-Registry.
//
// Liefert dieselbe Form wie die Berechnung über classCtx (`FachSchule`), aber mit den Feldern der Schulübersicht: Wochenmasken und Übungstage je
// Kind-Schlüssel (nur für die Zusammenführung auf dem Server), die letzten 28 Tage, Fristen für V1, Wochenvergleich, Monate für V7, Rekorde.
// Der Tag ist überall derselbe wie im Bestand: `date(created_at, 'localtime')` (der Container setzt TZ=Europe/Berlin, Dockerfile), Woche = Montag.
// Keine Namen, keine users.id in der Antwort: Schlüssel sind `opakerSchluessel` (der Koordinator-Weg schreibt sie auf Konto-Personen um).
//
// Läuft im Haupt-Thread des Fachs, gibt aber nach jeder Klasse den Takt ab. Die Antwort wird im Speicher der Kennzahlen gehalten (15 Minuten),
// nicht je Anfrage gerechnet.
import { all, get, type Db } from "@app/server/db.ts";
import type { FachFenster, FachSchule, FachSchuleKlasse } from "../../src/shared/kennzahlen.ts";
import { aktiveTageDerAktivitaeten, fachGenutzt, opakerSchluessel } from "./fach.ts";
import { fasseKleineZellen, montag, plusTage } from "./regeln.ts";

/** Wie weit die Auswertung zurückreicht (die Daten selbst gibt es höchstens 365 Tage) */
export const SCHULE_TAGE = 365;
/** Fenster „2 Tage vor einer Frist“ für V1 */
export const FRIST_TAGE_VORHER = 2;

export interface SchuleSqlOptionen {
  fach: string;
  /** heute (JJJJ-MM-TT, deutsche Zeit) */
  heute: string;
  /** Jetzt-Zeitpunkt für `fachGenutzt` (Tests) */
  jetzt?: Date;
  /** Montag der letzten Schulwoche für den Wochenvergleich (vom Koordinator nach dem Referenzkalender bestimmt); ohne Angabe kein Vorher-Fenster */
  vergleichAb?: string | null;
  /** Beginn des Schuljahres (JJJJ-08-01), für die Rekorde */
  schuljahrAb: string;
}

const startIso = (tag: string) => new Date(tag + "T00:00:00").toISOString();
const wochenTag = (tag: string) => (new Date(tag + "T12:00:00Z").getUTCDay() + 6) % 7;
const tageZwischen = (von: string, bis: string) => Math.round((Date.parse(bis + "T12:00:00Z") - Date.parse(von + "T12:00:00Z")) / 86_400_000);
const takt = () => new Promise<void>((weiter) => setImmediate(weiter));
const leereHausaufgaben = () => ({ faellig: 0, puenktlich: 0, spaet: 0, versaeumt: 0, laufend: 0, naechsteFrist: null as string | null });

interface TagesZeile { tag: string; z: number; f: number; r: number }
interface KindTage { aufgabenTag: Map<string, { z: number; f: number; r: number }>; aktiv: Set<string>; uebung: Set<string> }

const leeresFenster = (von: string, bis: string): FachFenster => ({ von, bis, aufgaben: { zugewiesen: 0, frei: 0 }, runden: 0, aktive: [], lehrkraefte: [] });

/** Schulzahlen eines Fachs aus reinen SQL-Aggregaten */
export async function berechneSchuleSql(db: Db, opt: SchuleSqlOptionen): Promise<FachSchule> {
  const { fach, heute } = opt;
  const jetzt = opt.jetzt ?? new Date(heute + "T12:00:00");
  const von = plusTage(heute, -(SCHULE_TAGE - 1));
  const wochenAb = montag(von);
  const wochenZahl = Math.floor(tageZwischen(wochenAb, montag(heute)) / 7) + 1;
  const wocheIndex = (tag: string) => Math.floor(tageZwischen(wochenAb, montag(tag)) / 7);
  const bereich = { from: von, to: heute };

  let klassenZeilen: { id: string; iserv_key: string | null; name?: string | null; jahrgang: number | null }[];
  try {
    klassenZeilen = all(db, "SELECT id, iserv_key, name, COALESCE(grade_override, grade) AS jahrgang FROM classes ORDER BY id");
  } catch {
    klassenZeilen = all(db, "SELECT id, iserv_key, name, grade AS jahrgang FROM classes ORDER BY id");
  }

  const kindSql = `SELECT date(created_at, 'localtime') AS tag,
      COALESCE(SUM(CASE WHEN assignment_id IS NOT NULL THEN total ELSE 0 END), 0) AS z,
      COALESCE(SUM(CASE WHEN assignment_id IS NULL THEN total ELSE 0 END), 0) AS f,
      COUNT(*) AS r
    FROM results WHERE user_id = ? AND created_at >= ? GROUP BY tag`;
  const ab = startIso(von);
  const kinderTage = new Map<string, KindTage>();
  const klassen: FachSchuleKlasse[] = [];
  let klassenImEinsatz = 0;
  const alleKlassenKinder = new Map<string, string[]>();

  for (const k of klassenZeilen) {
    const ids = all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student' ORDER BY user_id", k.id).map((m) => m.user_id);
    if (!ids.length) continue;
    alleKlassenKinder.set(k.id, ids);
    const imEinsatz = fachGenutzt(db, k.id, jetzt).genutzt;
    if (imEinsatz) klassenImEinsatz++;
    if (imEinsatz) {
      const neu = ids.filter((id) => !kinderTage.has(id));
      for (const id of neu) {
        const t: KindTage = { aufgabenTag: new Map(), aktiv: new Set(), uebung: new Set() };
        for (const z of all<TagesZeile>(db, kindSql, id, ab)) {
          if (z.tag < von || z.tag > heute) continue;
          t.aufgabenTag.set(z.tag, { z: z.z, f: z.f, r: z.r });
          t.uebung.add(z.tag);
          t.aktiv.add(z.tag);
        }
        kinderTage.set(id, t);
      }
      for (const [id, tage] of aktiveTageDerAktivitaeten(db, neu, bereich)) for (const tag of tage) kinderTage.get(id)?.aktiv.add(tag);
    }
    klassen.push(klasseZeile(db, k, ids, imEinsatz, kinderTage, { fach, von, heute, wochenZahl, wocheIndex }));
    await takt();
  }

  // ---- Fach-weit (Kinder je users.id einmal, auch wenn sie in zwei Klassen stehen) ----
  const einsatzKinder = [...kinderTage.keys()];
  const schluessel = (id: string) => opakerSchluessel(fach, id);
  // Klassen im Einsatz und ohne getrennt zusammenfassen, damit keine Zelle beide Arten mischt
  const einsatzZellen = fasseKleineZellen(klassen.filter((k) => k.imEinsatz));
  // Woche und Monate zählen dieselben Kinder wie der Verlauf: Entfällt eine zu kleine Gruppe dort, fehlt sie auch hier, sonst verriete der Unterschied sie
  const inZellen = new Set(einsatzZellen.flatMap((k) => k.alle ?? []));
  const gezaehlt = einsatzKinder.filter((id) => inZellen.has(schluessel(id)));
  const fenster = (vonTag: string, bisTag: string): FachFenster => {
    const f = leeresFenster(vonTag, bisTag);
    for (const id of gezaehlt) {
      const t = kinderTage.get(id)!;
      let aktiv = false;
      for (const tag of t.aktiv) if (tag >= vonTag && tag <= bisTag) aktiv = true;
      for (const [tag, a] of t.aufgabenTag) if (tag >= vonTag && tag <= bisTag) { f.aufgaben.zugewiesen += a.z; f.aufgaben.frei += a.f; f.runden += a.r; }
      if (aktiv) f.aktive.push(schluessel(id));
    }
    f.lehrkraefte = lehrkraefteImFenster(db, fach, vonTag, bisTag);
    return f;
  };
  const dieseVon = montag(heute);
  const diese = fenster(dieseVon, heute);
  let vorher: FachFenster | null = null;
  if (opt.vergleichAb) vorher = fenster(opt.vergleichAb, plusTage(opt.vergleichAb, wochenTag(heute)));

  // Monate seit der Einführung (höchstens 13 Monate, V7)
  const monate = new Map<string, Set<string>>();
  for (const id of gezaehlt) for (const tag of kinderTage.get(id)!.aktiv) { const m = tag.slice(0, 7); (monate.get(m) ?? monate.set(m, new Set()).get(m)!).add(id); }
  const monatsListe = [...monate.keys()].sort();
  const ersterMonat = monatsListe[0] ?? heute.slice(0, 7);
  const monateAusgabe: { monat: string; aktiveKinder: number }[] = [];
  for (let m = ersterMonat; m <= heute.slice(0, 7); m = naechsterMonat(m)) monateAusgabe.push({ monat: m, aktiveKinder: monate.get(m)?.size ?? 0 });

  // Rekorde seit Schuljahresbeginn
  let aufgaben = 0;
  let runden = 0;
  let kinder = 0;
  for (const id of einsatzKinder) {
    let r = 0;
    for (const [tag, a] of kinderTage.get(id)!.aufgabenTag) if (tag >= opt.schuljahrAb) { aufgaben += a.z + a.f; r += a.r; }
    runden += r;
    if (r > 0) kinder++;
  }
  let lob = 0;
  try { lob = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM praise_cards WHERE created_at >= ?", startIso(opt.schuljahrAb))?.n ?? 0; } catch { /* Tabelle fehlt: kein Lob */ }

  const lehrkraefte = lehrkraefteImFenster(db, fach, von, heute);
  return {
    fach, zeitraum: { von, bis: heute }, stufe: 1, wochenAb,
    klassen: [...einsatzZellen, ...fasseKleineZellen(klassen.filter((k) => !k.imEinsatz))],
    klassenZahl: { gesamt: klassenZeilen.filter((k) => alleKlassenKinder.has(k.id)).length, imEinsatz: klassenImEinsatz },
    woche: { diese, vorher },
    monate: monateAusgabe.slice(-13),
    lehrkraefte,
    rekorde: { aufgaben, runden, kinder, lob },
  };
}

const naechsterMonat = (m: string): string => { const [j, mm] = m.split("-").map(Number) as [number, number]; return mm === 12 ? `${j + 1}-01` : `${j}-${String(mm + 1).padStart(2, "0")}`; };

/** Lehrkräfte (Schlüssel), die im Fenster eine Zuweisung angelegt haben; ohne Tabelle oder Spalte leer */
function lehrkraefteImFenster(db: Db, fach: string, vonTag: string, bisTag: string): string[] {
  try {
    return all<{ id: string }>(db, "SELECT DISTINCT created_by AS id FROM assignments WHERE created_by IS NOT NULL AND created_at >= ? AND created_at < ?", startIso(vonTag), startIso(plusTage(bisTag, 1)))
      .map((z) => opakerSchluessel(fach, z.id)).sort();
  } catch { return []; }
}

/** Eine Fach-Klasse als Zeile der Schulzahlen */
function klasseZeile(
  db: Db, k: { id: string; iserv_key: string | null; name?: string | null; jahrgang: number | null }, ids: readonly string[], imEinsatz: boolean,
  kinderTage: ReadonlyMap<string, KindTage>, o: { fach: string; von: string; heute: string; wochenZahl: number; wocheIndex: (tag: string) => number },
): FachSchuleKlasse {
  const schluessel = (id: string) => opakerSchluessel(o.fach, id);
  const zeile: FachSchuleKlasse = {
    iservKey: k.iserv_key, name: k.name ?? null, jahrgang: k.jahrgang, kinder: ids.length, aktiveKinder: 0, aufgaben: { zugewiesen: 0, frei: 0 },
    hausaufgaben: leereHausaufgaben(), wochenmaske: {}, zusammengefasst: false, imEinsatz, alle: ids.map(schluessel),
  };
  if (!imEinsatz) return zeile;
  zeile.aktiv28 = [];
  zeile.uebungstage = {};
  const tagSumme = new Map<string, number>();
  const seit28 = plusTage(o.heute, -27);
  for (const id of ids) {
    const t = kinderTage.get(id);
    if (!t) continue;
    const key = schluessel(id);
    for (const [tag, a] of t.aufgabenTag) { zeile.aufgaben.zugewiesen += a.z; zeile.aufgaben.frei += a.f; tagSumme.set(tag, (tagSumme.get(tag) ?? 0) + a.z + a.f); }
    if (!t.aktiv.size) continue;
    zeile.aktiveKinder++;
    const maske = Array.from({ length: o.wochenZahl }, () => false);
    const uebung = Array.from({ length: o.wochenZahl }, () => 0);
    for (const tag of t.aktiv) { const i = o.wocheIndex(tag); if (i >= 0 && i < o.wochenZahl) maske[i] = true; }
    for (const tag of t.uebung) { const i = o.wocheIndex(tag); if (i >= 0 && i < o.wochenZahl) uebung[i]!++; }
    zeile.wochenmaske[key] = maske;
    zeile.uebungstage[key] = uebung;
    if ([...t.aktiv].some((tag) => tag >= seit28)) zeile.aktiv28.push(key);
  }
  // V1: Aufgaben in den 2 Tagen vor einer Frist, nur Klassen, die im Zeitraum eine Frist hatten
  let fristen: string[] = [];
  try { fristen = all<{ d: string }>(db, "SELECT DISTINCT due_date AS d FROM assignments WHERE class_id = ? AND due_date IS NOT NULL AND due_date >= ? AND due_date <= ?", k.id, o.von, o.heute).map((x) => x.d); } catch { /* ohne Fristen */ }
  if (fristen.length) {
    const fenster = new Set<string>();
    for (const d of fristen) for (let i = 1; i <= FRIST_TAGE_VORHER; i++) fenster.add(plusTage(d, -i));
    let vor = 0;
    let gesamt = 0;
    for (const [tag, n] of tagSumme) { gesamt += n; if (fenster.has(tag)) vor += n; }
    zeile.fristAufgaben = { vorFrist: vor, gesamt };
  } else zeile.fristAufgaben = null;
  return zeile;
}
