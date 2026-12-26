// Meldungen aus Kursen und Spielen („Fehler melden“): prüft die Angaben zum Kurs (context.kurs). Kurs und Level müssen im Katalog der App stehen
// (Weiche reports.app.ts: kursFuerMeldung); Titel und Adresse kommen von dort und nie vom Gerät. Alles andere sind enge Formen ohne Freitext, nur der
// Spielstand ist Text: gekürzt und ohne Anmeldung gar nicht gespeichert (wie Aufgabe und Eingaben).
import { KURS_BEREICHE, KURS_STAND_MAX, type ReportCategory, type ReportGeraet, type ReportKurs, type ReportKursArt } from "../src/shared/reports.ts";
import { HttpError } from "./errors.ts";
import { cleanText, isObject } from "./reports-basis.ts";

/** Was der Katalog der App zu Kurs und Level weiß */
export type KursTreffer = Pick<ReportKurs, "id" | "titel" | "level" | "adresse">;
/** null = diesen Kurs oder dieses Level gibt es nicht */
export type KursSuche = (kursId: string, levelId: string | null) => KursTreffer | null;

const KURS_ID = /^[a-z0-9][a-z0-9._-]{0,79}$/i;
const ARTEN: readonly ReportKursArt[] = ["spiel", "kurs"];
const GERAETE: readonly ReportGeraet[] = ["handy", "tablet", "rechner"];

/** Angaben prüfen; wirft HttpError bei unbekanntem Kurs oder Level, unpassende Beigaben (Fenster, Gerät, Version) fallen weg */
export function sanitizeKurs(raw: unknown, anonymous: boolean, suche: KursSuche): ReportKurs {
  const input = isObject(raw) ? raw : {};
  const level = isObject(input.level) ? input.level.id : input.level ?? null;
  if (typeof input.id !== "string" || !KURS_ID.test(input.id) || (level !== null && (typeof level !== "string" || !KURS_ID.test(level)))) throw new HttpError(400, "Die Meldung enthält ungültige Angaben.");
  const treffer = suche(input.id, level);
  if (!treffer) throw new HttpError(400, level === null ? "Diesen Kurs gibt es nicht." : "Dieses Level gibt es nicht.");
  const kurs: ReportKurs = {
    id: treffer.id, titel: treffer.titel, art: ARTEN.includes(input.art as ReportKursArt) ? (input.art as ReportKursArt) : "kurs",
    ...(treffer.level ? { level: { id: treffer.level.id, titel: treffer.level.titel } } : {}),
    adresse: treffer.adresse,
  };
  if (!anonymous && typeof input.stand === "string") {
    const stand = cleanText(input.stand.slice(0, KURS_STAND_MAX * 4)).slice(0, KURS_STAND_MAX);
    if (stand) kurs.stand = stand;
  }
  if (isObject(input.fenster)) {
    const mass = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 20_000 ? Math.round(value) : null);
    const w = mass(input.fenster.w), h = mass(input.fenster.h);
    if (w !== null && h !== null) kurs.fenster = { w, h };
  }
  if (GERAETE.includes(input.geraet as ReportGeraet)) kurs.geraet = input.geraet as ReportGeraet;
  if (typeof input.version === "string" && /^[0-9a-f]{4,40}\+?$/.test(input.version)) kurs.version = input.version;
  return kurs;
}

/** Den Bereich gibt es nur bei Aufgaben (z. B. „Lösungsweg“): nicht annehmen, die Ansicht hätte keine Beschriftung dafür */
export function pruefeKursBereich(kurs: ReportKurs, category: ReportCategory): void {
  if (!KURS_BEREICHE[kurs.art][category]) throw new HttpError(400, "Bitte wähle aus, was nicht stimmt.");
}
