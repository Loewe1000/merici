// Berechnung der Kennzahlen eines Fachs (Paket 10b): `berechneKind`, `berechneKlasse`, `berechneSchuleKlasse`, `fachGenutzt`.
// Alles auf Grundlage der Kontexte der App (classCtx, kidCtx, listCtx) und ihrer Fassade `kennzahlen-quelle.ts`; die Regeln
// („sicher“, Hausaufgaben, Wochenziel) rechnet die App, hier wird nur auf den Vertrag abgebildet. Nur lesend, kein Aufruf anderer
// Fächer. Zusätze (Kurse, Spiele) kommen aus der Registry `quelle.ts`, aktive Tage aus den Hooks der Aktivitäten-Registry.
import crypto from "node:crypto";
import { all, get, type Db } from "@app/server/db.ts";
import type { Ctx } from "@app/server/lernstand.ts";
import { kindRoh } from "@app/server/kennzahlen-quelle.ts";
import type {
  FachGenutzt, FachKennzahlen, FachKind, FachKlasse, FachSchule, FachSchuleKlasse, KennzahlenHausaufgaben, KennzahlenZeitraum,
} from "../../src/shared/kennzahlen.ts";
import { MIN_VERKNUEPFUNG } from "../../src/shared/kennzahlen.ts";
import { activityAktivTageSql, activityGenutzt } from "../activities.ts";
import { isSchoolDay } from "../../src/shared/schoolcalendar.ts";
import { fasseKleineZellen, montag, plusTage } from "./regeln.ts";
import { kennzahlenZusaetze, type KennzahlenZusatz, type QuelleZeitraum } from "./quelle.ts";

/** Wie viele Wochen der Verlauf (`wochen`) zurückreicht */
export const VERLAUF_WOCHEN = 12;
/** „Im Einsatz“: innerhalb der letzten so vielen Schulwochen (Ferien nicht gezählt) */
export const EINSATZ_SCHULWOCHEN = 8;
/** „Im Einsatz“ ohne Zuweisung: so viele Kinder mit einer Runde oder Kurs-Abgabe */
export const EINSATZ_KINDER = 3;

export const zeitraumVon = (range: QuelleZeitraum): KennzahlenZeitraum => ({ von: range.from, bis: range.to });
const startIso = (tag: string) => new Date(tag + "T00:00:00").toISOString();

const platzhalter = (n: number) => Array.from({ length: n }, () => "?").join(",");

/** Aktive Tage aus den Hooks `aktivTageSql` der Aktivitäten (Kurs-Abgaben, Spieltage), je Kind */
export function aktiveTageDerAktivitaeten(db: Db, kidIds: readonly string[], range: QuelleZeitraum): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  if (!kidIds.length) return out;
  for (const sql of activityAktivTageSql()) {
    let zeilen: { user_id: string; tag: string }[];
    try {
      zeilen = all<{ user_id: string; tag: string }>(db, `SELECT user_id, tag FROM (${sql}) WHERE user_id IN (${platzhalter(kidIds.length)})`, startIso(range.from), ...kidIds);
    } catch { continue; /* Tabelle der Aktivität fehlt (noch nie benutzt): keine Tage */ }
    for (const z of zeilen) {
      if (z.tag < range.from || z.tag > range.to) continue;
      out.set(z.user_id, (out.get(z.user_id) ?? new Set()).add(z.tag));
    }
  }
  return out;
}

export interface KindOptionen {
  fach: string;
  zusatz?: KennzahlenZusatz;
  /** Tage der Kurs-Abgaben und Spiele (Hooks `aktivTageSql`); ohne Angabe nur die Übungstage */
  weitereTage?: ReadonlySet<string>;
}

/** Kennzahlen eines Kindes in einem Kontext der App (kidCtx, listCtx oder classCtx) */
export function berechneKind(ctx: Ctx, kidId: string, range: QuelleZeitraum, opt: KindOptionen): FachKennzahlen {
  const roh = kindRoh(ctx, kidId, range);
  const alleTage = new Set([...roh.tage, ...(opt.weitereTage ?? [])]);
  const sortiert = [...alleTage].sort();
  const erste = montag(range.from);
  const letzte = montag(range.to);
  const wochen: FachKennzahlen["wochen"] = [];
  const aktiv: FachKennzahlen["aktivitaet"]["wochen"] = [];
  for (let ab = letzte, i = 0; ab >= erste && i < VERLAUF_WOCHEN; ab = plusTage(ab, -7), i++) {
    const bis = plusTage(ab, 6);
    wochen.unshift({ ab, aufgaben: roh.wocheAufgaben[ab] ?? 0, uebungstage: roh.tage.filter((t) => t >= ab && t <= bis).length });
    aktiv.unshift({ ab, tage: sortiert.filter((t) => t >= ab && t <= bis).length });
  }
  const kennzahlen: FachKennzahlen = {
    fach: opt.fach, zeitraum: zeitraumVon(range),
    runden: roh.runden,
    aufgaben: { zugewiesen: roh.aufgabenZugewiesen, frei: roh.aufgabenFrei },
    zugewieseneEinheiten: roh.zugewieseneEinheiten,
    ohneHilfe: roh.ohneHilfe, richtig: roh.richtig,
    aktiveTage: roh.tage.length,
    letzteAktivitaet: roh.tage.at(-1) ?? null,
    aktivitaet: { tage: sortiert.length, letzterTag: sortiert.at(-1) ?? null, wochen: aktiv, letzteTage: sortiert.filter((t) => t >= plusTage(range.to, -27)) },
    wochenziel: roh.wochenziel,
    themen: roh.themen, kapitel: roh.kapitel, staerken: roh.staerken, luecken: roh.luecken,
    // Nenner aller Quoten: Hausaufgaben mit Ergebnis. Die Fächer zählen auch heute fällige, noch laufende als fällig, das senkte „pünktlich“ vor der Zeit
    hausaufgaben: { ...roh.hausaufgaben, faellig: roh.hausaufgaben.puenktlich + roh.hausaufgaben.spaet + roh.hausaufgaben.versaeumt },
    hausaufgaben4Wochen: roh.hausaufgaben4Wochen, wochen,
    lob: roh.lob, anmeldung: roh.anmeldung,
    // Kurs-Level getrennt von den Aufgaben, nie in `aufgaben`
    lerneinheiten: { aufgaben: roh.aufgabenZugewiesen + roh.aufgabenFrei, kursLevel: opt.zusatz?.kursLevel ?? 0 },
  };
  if (opt.zusatz?.kurse) kennzahlen.kurse = opt.zusatz.kurse;
  if (opt.zusatz?.spiele) kennzahlen.spiele = opt.zusatz.spiele;
  return kennzahlen;
}

export interface KlassenOptionen {
  fach: string;
  gruppenKey?: string | null;
  /** Konto-Personen der Kinder (users.id → person_id), vom Aufrufer gelesen; fehlt ein Kind, steht `personId: null` */
  personIds?: ReadonlyMap<string, string>;
}

/** Kennzahlen aller Kinder eines Kontexts (classCtx der Fach-Klasse oder listCtx-Kontexte einzeln über `berechneListe`) */
export function berechneKlasse(ctx: Ctx, range: QuelleZeitraum, opt: KlassenOptionen): FachKlasse {
  const ids = ctx.students.map((s) => s.id);
  const kinder = kennzahlenFuer(ctx.db, ids, range, opt.fach, ctx.now, () => ctx);
  const personIds = opt.personIds;
  const mitKonto = personIds ? ids.filter((id) => personIds.has(id)).length : 0;
  return {
    fach: opt.fach, zeitraum: zeitraumVon(range), gruppenKey: opt.gruppenKey ?? null,
    genutzt: ctx.classId ? fachGenutzt(ctx.db, ctx.classId, ctx.now) : { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 },
    verknuepfungsgrad: personIds && ids.length ? mitKonto / ids.length : null,
    kinder: kinder.map((k) => ({ ...k, personId: personIds?.get(k.kindId) ?? null })),
  };
}

/** Kennzahlen einer Personenliste: je Kind der Kontext aus `listCtx` (Personen ohne Kontext fehlen) */
export function berechneListe(db: Db, kontexte: ReadonlyMap<string, Ctx>, range: QuelleZeitraum, opt: KlassenOptionen): FachKind[] {
  const ids = [...kontexte.keys()];
  const first = kontexte.values().next().value as Ctx | undefined;
  return kennzahlenFuer(db, ids, range, opt.fach, first?.now ?? new Date(), (id) => kontexte.get(id)!)
    .map((k) => ({ ...k, personId: opt.personIds?.get(k.kindId) ?? null }));
}

function kennzahlenFuer(db: Db, ids: readonly string[], range: QuelleZeitraum, fach: string, now: Date, ctxOf: (id: string) => Ctx): FachKind[] {
  const weitere = aktiveTageDerAktivitaeten(db, ids, range);
  const zusaetze = kennzahlenZusaetze(db, ids, range, now);
  return ids.map((id) => {
    const ctx = ctxOf(id);
    const name = ctx.students.find((s) => s.id === id)?.name ?? "";
    return { kindId: id, personId: null, name, kennzahlen: berechneKind(ctx, id, range, { fach, zusatz: zusaetze.get(id), weitereTage: weitere.get(id) }) };
  });
}

// ---------------------------------------------------------------------------
// Fach im Einsatz

/** Beginn (Montag) der letzten `n` Schulwochen einschließlich der laufenden; Ferienwochen zählen nicht mit */
export function einsatzBeginn(heute: string, n = EINSATZ_SCHULWOCHEN): string {
  let ab = montag(heute);
  let gezaehlt = 0;
  let beginn = ab;
  for (let i = 0; i < 80 && gezaehlt < n; i++, ab = plusTage(ab, -7)) {
    if (Array.from({ length: 5 }, (_, d) => plusTage(ab, d)).some((t) => isSchoolDay(t))) { gezaehlt++; beginn = ab; }
  }
  return beginn;
}

const zaehle = (db: Db, sql: string, ...params: string[]): number => {
  try { return get<{ n: number }>(db, sql, ...params)?.n ?? 0; } catch { return 0; }
};

/**
 * Ist das Fach für die Klasse im Einsatz? Mindestens eine Zuweisung (Hausaufgabe, Freigabe, Kurs-Freigabe oder -Hausaufgabe) oder
 * mindestens drei Kinder mit einer Runde oder Kurs-Abgabe in den letzten 8 Schulwochen. Nicht die bloße Fach-Klasse: die entsteht
 * schon beim Login des ersten Mitglieds.
 */
export function fachGenutzt(db: Db, classId: string, now = new Date()): FachGenutzt {
  const heute = now.toLocaleDateString("sv-SE");
  const seit = startIso(einsatzBeginn(heute));
  const extra = activityGenutzt(db, classId, seit);
  const zuweisungen = zaehle(db, "SELECT COUNT(*) AS n FROM assignments WHERE class_id = ? AND created_at >= ?", classId, seit)
    + zaehle(db, "SELECT COUNT(*) AS n FROM class_releases WHERE class_id = ? AND created_at >= ?", classId, seit)
    + extra.zuweisungen;
  const runden = zaehle(db,
    `SELECT COUNT(DISTINCT r.user_id) AS n FROM results r JOIN memberships m ON m.user_id = r.user_id AND m.role = 'student' WHERE m.class_id = ? AND r.created_at >= ?`,
    classId, seit);
  const kinderMitAktivitaet = runden + extra.kinder;
  return { genutzt: zuweisungen > 0 || kinderMitAktivitaet >= EINSATZ_KINDER, zuweisungen, kinderMitAktivitaet };
}

// ---------------------------------------------------------------------------
// Schulzahlen

/** Opaker Schlüssel eines Kindes für die Mengen der Schulzahlen: stabil, aber nicht die users.id (nie an den Browser) */
export const opakerSchluessel = (fach: string, kidId: string): string => crypto.createHash("sha256").update(`kennzahlen:${fach}:${kidId}`).digest("hex").slice(0, 16);

const leereHausaufgaben = (): KennzahlenHausaufgaben => ({ faellig: 0, puenktlich: 0, spaet: 0, versaeumt: 0, laufend: 0, naechsteFrist: null });

/** Teilauftrag einer Fach-Klasse für die Schulzahlen: Zahlen und Wochenmasken, keine Namen */
export function berechneSchuleKlasse(ctx: Ctx, range: QuelleZeitraum, info: { fach: string; iservKey: string | null; jahrgang: number | null }): FachSchuleKlasse {
  const kinder = kennzahlenFuer(ctx.db, ctx.students.map((s) => s.id), range, info.fach, ctx.now, () => ctx);
  const hausaufgaben = leereHausaufgaben();
  const fristen: string[] = [];
  const wochenmaske: Record<string, boolean[]> = {};
  const alle: string[] = [];
  const aktiv28: string[] = [];
  const mitZuweisung: string[] = [];
  const haKind: Record<string, number[]> = {};
  let zugewiesen = 0;
  let frei = 0;
  let aktiveKinder = 0;
  for (const k of kinder) {
    const z = k.kennzahlen;
    zugewiesen += z.aufgaben.zugewiesen; frei += z.aufgaben.frei;
    if (z.aktivitaet.tage > 0) aktiveKinder++;
    for (const feld of ["faellig", "puenktlich", "spaet", "versaeumt", "laufend"] as const) hausaufgaben[feld] += z.hausaufgaben[feld];
    if (z.hausaufgaben.naechsteFrist) fristen.push(z.hausaufgaben.naechsteFrist);
    const key = opakerSchluessel(info.fach, k.kindId);
    wochenmaske[key] = z.aktivitaet.wochen.map((w) => w.tage > 0);
    alle.push(key);
    if ((z.aktivitaet.letzteTage?.length ?? 0) > 0) aktiv28.push(key);
    if (z.zugewieseneEinheiten > 0) mitZuweisung.push(key);
    if (z.hausaufgaben.faellig > 0) haKind[key] = [z.hausaufgaben.faellig, z.hausaufgaben.puenktlich, z.hausaufgaben.spaet, z.hausaufgaben.versaeumt];
  }
  hausaufgaben.naechsteFrist = fristen.sort()[0] ?? null;
  const imEinsatz = ctx.classId ? fachGenutzt(ctx.db, ctx.classId, ctx.now).genutzt : false;
  return {
    iservKey: info.iservKey, jahrgang: info.jahrgang, kinder: kinder.length, aktiveKinder, aufgaben: { zugewiesen, frei }, hausaufgaben, wochenmaske, zusammengefasst: false,
    imEinsatz, alle, aktiv28, mitZuweisung, haKind,
  };
}

/** Schulzahlen eines Fachs aus den Teilergebnissen je Fach-Klasse; Zellen unter 5 Kindern werden zusammengefasst oder ausgelassen (Klassen im Einsatz und nicht im Einsatz getrennt, wie in Stufe 1) */
export function berechneSchule(fach: string, range: QuelleZeitraum, klassen: readonly FachSchuleKlasse[]): FachSchule {
  return { fach, zeitraum: zeitraumVon(range), stufe: 2, klassen: [...fasseKleineZellen(klassen.filter((k) => k.imEinsatz)), ...fasseKleineZellen(klassen.filter((k) => !k.imEinsatz))] };
}

/** Ob ein Verknüpfungsgrad die fachübergreifenden Zahlen „vorläufig“ macht */
export const istVorlaeufig = (grad: number | null): boolean => grad === null || grad < MIN_VERKNUEPFUNG;
