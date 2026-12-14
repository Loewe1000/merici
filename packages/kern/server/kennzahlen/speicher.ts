// Eigene Speicherschicht der Kennzahlen (Plan 8.2 „Zwischenspeicher“, Paket 10a). Der allgemeine Speicher (cache.ts) trägt die
// Zielzeiten nicht: Einträge leben höchstens 60 Sekunden, und jede schreibende Anfrage einer Lehrkraft und jede Anmeldung setzt
// ALL_TAG. Morgens mit Hunderten Anmeldungen wäre alles kalt.
//
// Diese Schicht:
// - hat eine eigene Zeit-Frist (Klassen- und Kindansichten 5 Minuten, Schulzahlen 15 Minuten) und ist NICHT an ALL_TAG gebunden.
//   ANNAHME (steht hier ausdrücklich, Paket 14 / T6 misst sie zu Schulbeginn): Anmeldungen und Schreibzugriffe der Lehrkräfte
//   leeren diese Schicht nicht. Sie wird ungültig über die Tags der Fach-Klassen und der Kinder (neue Runde: invalidateUser) und
//   zusätzlich über die Frist als Rückfall (z. B. geänderte Mitgliedschaft, Katalog).
// - schlüsselt jedes Teilergebnis nach (Art, Gruppe, Zeitraum, Hash der Personenliste): Das Fach rechnet für eine von außen
//   übergebene Liste, unabhängig von seinen eigenen Klassen. Ohne die Liste im Schlüssel blieben Ergebnisse nach geänderter Liste
//   falsch.
// - hängt jeden Eintrag an die Tags ALLER Fach-Klassen der beteiligten Kinder (classTagsOfUser je Kind) und an userTag je Kind,
//   nicht nur an die Klassen des Kindes im Fach der Anfrage (Kinder ohne Mitgliedschaft hängen so nur an userTag).
// - teilt eine laufende Berechnung (gleicher Schlüssel, Tags seit dem Start unverändert) und speichert ein Ergebnis nur, wenn es
//   beim Eintreffen noch gültig ist.
// - kann mit `warteMs` kurz auf das Ergebnis warten und sonst `wird-gerechnet` mit Auftrags-Kennung melden (der Koordinator
//   fragt mit denselben Angaben erneut nach), und mit `veraltetOk` den letzten Stand sofort liefern, während neu gerechnet wird.
// Die Rechteprüfung wird nie hier zwischengespeichert (8.1): nur das Ergebnis der Berechnung.

import crypto from "node:crypto";
import { all, type Db } from "@app/server/db.ts";
import { classTag, tagVersion, userTag } from "../cache.ts";

export const KENNZAHLEN_TTL_MS = 5 * 60_000;
export const SCHULZAHLEN_TTL_MS = 15 * 60_000;
/** höchstens so viele Einträge je Datenbank (älteste zuerst verdrängt) */
export const KENNZAHLEN_MAX = 200;

export interface KennzahlenSchluessel {
  /** Art der Antwort (z. B. "klasse", "kind", "schule-klasse") */
  art: string;
  /** Gruppenschlüssel G bzw. Klassen-Id */
  gruppe: string;
  /** Zeitraum als Text (z. B. "jahr|2026-08-01|2026-12-14") */
  zeitraum: string;
  /** Personenliste (Reihenfolge und Doppelte egal) */
  personen?: readonly string[];
}

/** Hash der Personenliste: unabhängig von Reihenfolge und Doppelten, 32 Hexzeichen */
export function listenHash(personen: readonly string[]): string {
  const sortiert = [...new Set(personen)].sort();
  return crypto.createHash("sha256").update(sortiert.join("\n")).digest("hex").slice(0, 32);
}

export const schluesselText = (s: KennzahlenSchluessel): string => `${s.art}|${s.gruppe}|${s.zeitraum}|${s.personen ? listenHash(s.personen) : "-"}`;

/** Auftrags-Kennung für „wird-gerechnet“ (kein Rückschluss auf Gruppe oder Personen) */
export const auftragsKennung = (s: KennzahlenSchluessel): string => crypto.createHash("sha256").update(schluesselText(s)).digest("hex").slice(0, 16);

/** Tags, an denen ein Ergebnis hängt: je Kind userTag und die Tags aller seiner Fach-Klassen, dazu ausdrücklich genannte Klassen */
export function kennzahlenTags(db: Db, personen: readonly string[], klassen: readonly string[] = []): string[] {
  const tags = new Set<string>(klassen.map(classTag));
  const ids = [...new Set(personen)];
  for (const id of ids) tags.add(userTag(id));
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500);
    for (const row of all<{ class_id: string }>(db, `SELECT DISTINCT class_id FROM memberships WHERE user_id IN (${chunk.map(() => "?").join(",")})`, ...chunk)) tags.add(classTag(row.class_id));
  }
  return [...tags];
}

interface Eintrag { at: number; text: string; tags: [string, number][] }
interface Flug { tags: [string, number][]; promise: Promise<{ text: string; stand: number }> }
interface Lager { eintraege: Map<string, Eintrag>; fluege: Map<string, Flug> }

const lager = new WeakMap<object, Lager>();
const lagerVon = (db: object): Lager => { let l = lager.get(db); if (!l) lager.set(db, (l = { eintraege: new Map(), fluege: new Map() })); return l; };

const stand = (db: object, tags: readonly string[]): [string, number][] => tags.map((tag) => [tag, tagVersion(db, tag)]);
const unveraendert = (db: object, tags: readonly [string, number][]) => tags.every(([tag, v]) => tagVersion(db, tag) === v);

export type KennzahlenAbfrage =
  | { status: "fertig"; text: string; stand: number; veraltet: boolean }
  | { status: "wird-gerechnet"; auftrag: string };

export interface KennzahlenOptionen {
  schluessel: KennzahlenSchluessel;
  /** Tags, an denen das Ergebnis hängt (kennzahlenTags) */
  tags: readonly string[];
  /** Lebensdauer, Standard KENNZAHLEN_TTL_MS (Schulzahlen: SCHULZAHLEN_TTL_MS) */
  ttlMs?: number;
  /** so lange auf eine laufende oder neue Berechnung warten, danach `wird-gerechnet`; Standard: bis zum Ergebnis */
  warteMs?: number;
  /** abgelaufenen oder ungültigen Eintrag sofort liefern (veraltet: true) und im Hintergrund neu rechnen */
  veraltetOk?: boolean;
  /** Uhr für Tests */
  jetzt?: number;
}

/**
 * Ergebnis aus der Schicht oder neu berechnet (`compute` liefert den fertigen JSON-Text, Fehler gehen unverändert an den
 * Aufrufer, z. B. KennzahlenBusy; ein Fehler wird nie gemerkt). Nach dem Ablauf von `warteMs` läuft die Berechnung im
 * Hintergrund weiter und ein erneuter Aufruf mit demselben Schlüssel schließt sich ihr an.
 */
export async function kennzahlenHole(db: Db, options: KennzahlenOptionen, compute: () => Promise<string>): Promise<KennzahlenAbfrage> {
  const l = lagerVon(db);
  const key = schluesselText(options.schluessel);
  const jetzt = options.jetzt ?? Date.now();
  const ttl = options.ttlMs ?? KENNZAHLEN_TTL_MS;
  const treffer = l.eintraege.get(key);
  const gueltig = !!treffer && jetzt - treffer.at >= 0 && jetzt - treffer.at < ttl && unveraendert(db, treffer.tags);
  if (gueltig) {
    l.eintraege.delete(key);
    l.eintraege.set(key, treffer!);
    return { status: "fertig", text: treffer!.text, stand: treffer!.at, veraltet: false };
  }
  let flug = l.fluege.get(key);
  // eine laufende Berechnung nur teilen, solange sich seit ihrem Start nichts geändert hat (nie das Ergebnis einer älteren Rechnung)
  if (flug && !unveraendert(db, flug.tags)) flug = undefined;
  if (!flug) {
    const tags = stand(db, options.tags);
    const promise = compute().then((text) => {
      const at = options.jetzt ?? Date.now();
      if (unveraendert(db, tags)) {
        l.eintraege.delete(key);
        l.eintraege.set(key, { at, text, tags });
        if (l.eintraege.size > KENNZAHLEN_MAX) for (const k of l.eintraege.keys()) { if (l.eintraege.size <= KENNZAHLEN_MAX) break; if (k !== key) l.eintraege.delete(k); }
      }
      return { text, stand: at };
    });
    const neu: Flug = { tags, promise };
    l.fluege.set(key, neu);
    const ende = () => { if (l.fluege.get(key) === neu) l.fluege.delete(key); };
    // das Ergebnis geht an die Wartenden; der Hintergrund-Zweig darf nie als unbehandelter Fehler enden
    promise.then(ende, ende);
    flug = neu;
  }
  if (options.veraltetOk && treffer) {
    flug.promise.catch(() => { /* beim nächsten Aufruf neu */ });
    return { status: "fertig", text: treffer.text, stand: treffer.at, veraltet: true };
  }
  const laufend = flug.promise;
  if (options.warteMs === undefined) { const r = await laufend; return { status: "fertig", text: r.text, stand: r.stand, veraltet: false }; }
  let timer: NodeJS.Timeout | undefined;
  const frist = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), options.warteMs); timer.unref(); });
  laufend.catch(() => { /* wird unten oder beim nächsten Aufruf sichtbar */ });
  try {
    const r = await Promise.race([laufend, frist]);
    if (r) return { status: "fertig", text: r.text, stand: r.stand, veraltet: false };
    return { status: "wird-gerechnet", auftrag: auftragsKennung(options.schluessel) };
  } finally { clearTimeout(timer); }
}

/** nur Tests: Schicht dieser Datenbank leeren */
export function kennzahlenLeeren(db: object): void { const l = lager.get(db); if (l) { l.eintraege.clear(); l.fluege.clear(); } }
/** Zahl der gespeicherten Einträge (Tests, Diagnose) */
export const kennzahlenAnzahl = (db: object): number => lager.get(db)?.eintraege.size ?? 0;
