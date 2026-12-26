// Rätsel (Knobelaufgaben): Übungen, bei denen eine Runde aus EINER Aufgabe besteht, an der man beliebig lange probiert. Danach fragt die
// App, ob noch eines folgen soll. Ein Fach meldet seine Rätsel beim Laden der Übungen an; ohne Anmeldung ändert sich nichts.
const raetsel = new Set<string>();

export function meldeRaetsel(blockId: string): void { raetsel.add(blockId); }

/** Ist diese Übung ein Rätsel? */
export const istRaetsel = (blockId: string | null | undefined): boolean => !!blockId && raetsel.has(blockId);
/** nur Rätsel (gemischte Einträge zählen erst dann als Rätsel) */
export const nurRaetsel = (blockIds: readonly string[] | null | undefined): boolean => !!blockIds?.length && blockIds.every(istRaetsel);
