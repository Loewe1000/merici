// Bausteine der Tests der fachübergreifenden Ansichten: Kennzahlen und Kinder in der Form, wie die Fächer sie liefern (erfundene Werte, ohne Datenbank).
import type { FachKennzahlen, FachKind } from "../../src/shared/kennzahlen.ts";
import { montag } from "../kennzahlen/regeln.ts";

export const HEUTE = "2026-12-14"; // Montag

export function kz(fach: string, teil: Partial<FachKennzahlen> & { tage?: string[] } = {}): FachKennzahlen {
  const tage = teil.tage ?? [];
  const wochen = new Set(tage.map(montag));
  const rest = Object.fromEntries(Object.entries(teil).filter(([k]) => k !== "tage"));
  return {
    fach, zeitraum: { von: "2026-08-01", bis: HEUTE }, runden: tage.length, aufgaben: { zugewiesen: tage.length ? 10 : 0, frei: 0 }, zugewieseneEinheiten: 1,
    ohneHilfe: 5, richtig: 8, aktiveTage: tage.length, letzteAktivitaet: [...tage].sort().at(-1) ?? null,
    aktivitaet: { tage: tage.length, letzterTag: [...tage].sort().at(-1) ?? null, wochen: [...wochen].sort().map((ab) => ({ ab, tage: tage.filter((t) => montag(t) === ab).length })), letzteTage: [...tage].sort() },
    wochenziel: { ziel: 2, erreicht: 0, serie: 0 }, themen: { geuebt: 1, sicher: 0, hilfe: 0, offen: 1 }, kapitel: [], staerken: [], luecken: [],
    hausaufgaben: { faellig: 2, puenktlich: 1, spaet: 1, versaeumt: 0, laufend: 0, naechsteFrist: null }, hausaufgaben4Wochen: { faellig: 2, versaeumt: 0 },
    wochen: [...wochen].sort().map((ab) => ({ ab, aufgaben: 5, uebungstage: 1 })),
    lob: { gesendet: 0 }, anmeldung: { nieAngemeldet: false, letzteAnmeldung: "2026-10-01T08:00:00Z" }, lerneinheiten: { aufgaben: 40, kursLevel: 3 },
    ...rest,
  } as FachKennzahlen;
}
export const kind = (fach: string, kindId: string, personId: string | null, name: string, teil: Parameters<typeof kz>[1] = {}): FachKind => ({ kindId, personId, name, kennzahlen: kz(fach, teil) });
