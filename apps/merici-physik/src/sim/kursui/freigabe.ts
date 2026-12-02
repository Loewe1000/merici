// Welche Kurse, Kapitel und Level ein Kind sehen und öffnen darf. Reine Logik ohne React.
// `zugang` ist null, wenn es keine Freigaben gibt (Gast, Server nicht erreichbar): dann ist alles offen wie bisher.
import type { KursKapitel } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import type { KursZugang } from "./api";

export const GESPERRT_TEXT = "Deine Lehrkraft hat das noch nicht freigegeben.";
export const FOLGE_TEXT = "Löse zuerst die Level davor.";

const alles = (z: KursZugang | null): boolean => !z || z.mode === "all";

export function kursSichtbar(z: KursZugang | null, kurs: Pick<KursEintrag, "id">): boolean {
  return alles(z) || z!.visibleCourseIds.includes(kurs.id);
}
export function kapitelSichtbar(z: KursZugang | null, kapitel: Pick<KursKapitel, "id">): boolean {
  return alles(z) || z!.visibleChapterIds.includes(kapitel.id);
}
/** Level ist freigegeben (sichtbar) */
export function levelFreigegeben(z: KursZugang | null, levelId: string): boolean {
  return alles(z) || z!.releasedTaskIds.includes(levelId);
}
/** Level darf jetzt geöffnet werden (freigegeben und Pflichtfolge erfüllt) */
export function levelOffen(z: KursZugang | null, levelId: string): boolean {
  return alles(z) || z!.unlockedTaskIds.includes(levelId);
}
/** Freies Experimentieren eines Kurses offen: ohne Freigaben (Gast, Lehrkraft, Demo, „alles offen“) immer, sonst nur, wenn die Lehrkraft es für die Klasse freigeschaltet hat */
export function laborOffen(z: KursZugang | null, kursId: string): boolean {
  return alles(z) || (z!.openLabCourseIds ?? []).includes(kursId);
}
export const LABOR_GESPERRT_TEXT = "Deine Lehrkraft hat das freie Experimentieren für diesen Kurs noch nicht freigeschaltet.";
/** Text für ein gesperrtes Level */
export function sperrText(z: KursZugang | null, levelId: string): string {
  return z?.locked[levelId] === "sequence" ? FOLGE_TEXT : GESPERRT_TEXT;
}
/** Kapitel eines Kurses, wie das Kind sie sieht: nur sichtbare Kapitel, darin nur freigegebene Level */
export function sichtbareKapitel(z: KursZugang | null, kurs: Pick<KursEintrag, "kapitel">): KursKapitel[] {
  if (alles(z)) return kurs.kapitel;
  return kurs.kapitel.filter((k) => kapitelSichtbar(z, k)).map((k) => ({ ...k, level: k.level.filter((l) => levelFreigegeben(z, l.id)) })).filter((k) => k.level.length > 0);
}
/** Kapitel nur mit Leveln, die jetzt offen sind (für „Weiter üben“ und „Nächstes Level“) */
export function offeneKapitel(z: KursZugang | null, kurs: Pick<KursEintrag, "kapitel">): KursKapitel[] {
  if (alles(z)) return kurs.kapitel;
  return sichtbareKapitel(z, kurs).map((k) => ({ ...k, level: k.level.filter((l) => levelOffen(z, l.id)) })).filter((k) => k.level.length > 0);
}

/**
 * Jahrgang, nach dem die Kursliste filtert: Hat die Lehrkraft freigegeben (mode „released“), gilt die Freigabe auch über Jahrgänge hinweg
 * (eine 11 darf einen 12er-Kurs bekommen); nur wenn ohnehin alles offen ist, zeigt die Liste die Kurse des gewählten Jahrgangs.
 */
export const filterJahrgang = (z: KursZugang | null, jahrgang: number | null): number | null => (z && z.mode === "released" ? null : jahrgang);
