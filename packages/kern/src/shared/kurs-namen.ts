// Kursnamen aus IServ (Gruppennamen) – ein Schema für alle Fächer (Schritt 7, Ziel B).
//
//   Jahrgang 12/13:  <Niveau><Jahrgang><Fachkürzel><Nummer>, z. B. ea12ma1, ga13ph2, ea12if1 (auch „eA12-MA2“, „ga13-ma1“)
//   Einführungsphase (Jahrgang 11):  EP-<Fachkürzel><Nummer>, z. B. EP-ma1, EP_ph2, EP-if1 (die Ziffer ist die Kursnummer)
//   sonst Klassen: „Klasse 5a“, „MA-10b“ → Jahrgang aus der Zahl
//
// Das Fachkürzel kommt aus dem App-Profil (`profil.kursCode`: ma, ph, if); erkannt wird Jahrgang und Niveau unabhängig davon,
// damit Gruppen anderer Fächer (Kinder in mehreren Kursen) nicht stolpern. Reine Funktionen, ohne Server und ohne Oberfläche.
import { profil } from "./profil";

/** Anforderungsniveau (Qualifikationsphase): "gA" = grundlegend, "eA" = erhöht (gleicher Typ wie `Niveau` der Inhalte) */
export type KursNiveau = "gA" | "eA";

/** Jahrgang aus dem Gruppennamen, z. B. „Klasse 5a“ → 5, „MA-10b“ → 10, „EP-if1“ → 11. */
export function parseGrade(text: string, pattern?: RegExp | null): number | null {
  const named = pattern?.exec(text)?.groups?.grade;
  // Einführungsphase („EP-if1“, „EP_ph2“): Jahrgang 11, die Ziffer dahinter ist die Kursnummer
  if (!named && /(?:^|[^a-z])ep(?:[^a-z]|$)/i.test(text)) return 11;
  const raw = named ?? /(?<!\d)(1[0-3]|0?[1-9])(?!\d)/.exec(text)?.[1];
  if (!raw) return null;
  const grade = Number(raw);
  return grade >= 1 && grade <= 13 ? grade : null;
}

/**
 * Kursniveau aus dem Gruppennamen (Jahrgang 12/13): „eA12-MA2“ → eA, „ga13-ma1“ → gA; sonst null.
 * Erkannt wird nur ein eigenständiges Kürzel (ea/lk/erhöht bzw. ga/gk/grund), nicht „Klasse 12a“.
 */
export function parseLevel(text: string): KursNiveau | null {
  const t = text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
  if (/(?<![a-z])(ea|lk|erhoeht\w*)(?![a-z])/.test(t)) return "eA";
  if (/(?<![a-z])(ga|gk|grund\w*)(?![a-z])/.test(t)) return "gA";
  return null;
}

/** Name eines Kurses nach dem Schema der Schule für das Fach dieser App: kursName("eA", 12, 1) → „ea12ma1“, kursName(null, 11, 2) → „EP-ma2“ */
export function kursName(niveau: KursNiveau | null, jahrgang: number, nummer: number, fach: string = profil.kursCode): string {
  if (jahrgang === 11) return `EP-${fach}${nummer}`;
  return `${niveau === "eA" ? "ea" : "ga"}${jahrgang}${fach}${nummer}`;
}
