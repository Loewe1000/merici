// Kurse in Trainingsplänen: Ein Eintrag kann statt Übungen einen Kurs, ein Kapitel oder ein einzelnes Level nennen
// (SheetItem.kurs). Der Kern kennt keine Kurse, sondern fragt den Anbieter der App (Weiche `@app/server/plan-kurse.app.ts`;
// Fächer ohne Kurse liefern dort null). Titel und Adresse kommen immer frisch aus dem Katalog, gespeichert wird nur Art und ID.
import type { EntryTally, PlanRowRef, PracticeSheet, SheetItem, SheetKurs, SheetKursInfo } from "@app/src/shared/api-types.ts";
import type { Db } from "@app/server/db.ts";
import { planKurse } from "@app/server/plan-kurse.app.ts";
import { HttpError } from "./errors.ts";

export interface PlanKurse {
  /** Gibt es das Ziel im Katalog (auch als Entwurf)? */
  bekannt(kurs: SheetKurs): boolean;
  /** Ziel, wie die Kinder es bekommen; undefined = gibt es nicht oder noch Entwurf */
  ziel(db: Db, kurs: SheetKurs): SheetKursInfo | undefined;
  /** Kurse laufen auch ohne Anmeldung; sonst ist die Zeile im öffentlichen Plan nur ein Link zum Anmelden */
  ohneAnmeldung: boolean;
  /** gelöste Level je Kind: Level-ID → Zeitpunkt */
  geloest(db: Db, studentIds: readonly string[], levelIds: readonly string[]): Map<string, Map<string, string>>;
}

const ARTEN: readonly SheetKurs["art"][] = ["kurs", "kapitel", "level"];

/** Kurs-Verweis aus einer Anfrage prüfen */
export function pruefeKurs(raw: unknown, wo: string): SheetKurs {
  const { art, id } = (raw ?? {}) as Record<string, unknown>;
  const kurs = { art, id } as SheetKurs;
  if (!planKurse || !ARTEN.includes(kurs.art) || typeof id !== "string" || !planKurse.bekannt(kurs)) {
    throw new HttpError(400, `${wo}: Diesen Kurs, dieses Kapitel oder dieses Level gibt es nicht.`);
  }
  return kurs;
}

export const kursDa = (db: Db, kurs: SheetKurs): boolean => !!planKurse?.ziel(db, kurs);

/**
 * Titel, Adresse und Level der Kurs-Einträge ergänzen. Kinder und Gäste sehen statt eines fehlenden Ziels einen Platzhalter
 * (die Stelle bleibt, damit Adressen nicht wandern); die Lehrkraft behält den Eintrag, dort fehlt dann `kursInfo`.
 */
export function mitKursen(db: Db, sheet: PracticeSheet, fuer: "lehrkraft" | "kind" | "gast"): PracticeSheet {
  if (!sheet.sections.some((section) => section.items.some((item) => item.kurs))) return sheet;
  return {
    ...sheet,
    sections: sheet.sections.map((section) => ({
      ...section,
      items: section.items.map((item): SheetItem => {
        if (!item.kurs) return item;
        const kursInfo = planKurse?.ziel(db, item.kurs);
        if (kursInfo) return { ...item, kursInfo: fuer === "gast" && !planKurse?.ohneAnmeldung ? { ...kursInfo, nurAngemeldet: true } : kursInfo };
        return fuer === "lehrkraft" ? item : { text: "", blockIds: [], unavailable: true };
      }),
    })),
  };
}

/**
 * Stand der Kinder in den Kurs-Zeilen eines Plans (Kind → Zeilenschlüssel → Stand). Er kommt aus dem Kursfortschritt, nicht aus
 * Runden: `tasks` = gelöste Level, `rounds` = 1, sobald alle gelöst sind. Zeilen ohne ein gelöstes Level fehlen.
 */
export function kursStaende(db: Db, rows: readonly PlanRowRef[], studentIds: readonly string[]): Map<string, Record<string, EntryTally>> {
  const out = new Map<string, Record<string, EntryTally>>();
  const kurse = rows.flatMap((row) => (row.item.kursInfo?.levelIds.length ? [{ key: row.key, levelIds: row.item.kursInfo.levelIds }] : []));
  if (!planKurse || !kurse.length || !studentIds.length) return out;
  const geloest = planKurse.geloest(db, studentIds, [...new Set(kurse.flatMap((k) => k.levelIds))]);
  for (const [studentId, level] of geloest) {
    const stand: Record<string, EntryTally> = {};
    for (const { key, levelIds } of kurse) {
      const zeiten = levelIds.flatMap((id) => level.get(id) ?? []);
      if (!zeiten.length) continue;
      const n = zeiten.length;
      stand[key] = { rounds: n === levelIds.length ? 1 : 0, tasks: n, solved: n, last: zeiten.reduce((a, b) => (a > b ? a : b)), level: 1, best: Math.round((n / levelIds.length) * 100) };
    }
    if (Object.keys(stand).length) out.set(studentId, stand);
  }
  return out;
}
