// Stücke auf Fächer verteilen (Krüge in Schüsseln, Münzen in Automaten, Steine in Reihen): Züge für alle Bretter, deren Stand { faecher } ist.
// Ein Fach ist die Liste der Nummern seiner Stücke in der Reihenfolge, in der sie liegen. Jedes Stück liegt höchstens einmal.
type MitFaechern = { faecher: number[][] };

/** Nummer des Fachs, in dem das Stück liegt; -1 = noch draußen */
export const fachVon = (stand: MitFaechern, stueck: number): number => stand.faecher.findIndex((fach) => fach.includes(stueck));
/** Stücke, die noch draußen liegen */
export const draussen = (stand: MitFaechern, anzahl: number): number[] => Array.from({ length: anzahl }, (_, i) => i).filter((i) => fachVon(stand, i) < 0);

/** Stück in ein Fach legen, an die Stelle (Zahl der Stücke davor, gezählt wie es gerade liegt; fehlt = ans Ende). Volles Fach: nichts ändert sich. */
export function insFach<S extends MitFaechern>(stand: S, stueck: number, fach: number, hoechstens = 99, stelle?: number): S {
  const vorher = stand.faecher[fach]?.indexOf(stueck) ?? -1, ohne = stand.faecher.map((f) => f.filter((k) => k !== stueck)), ziel = ohne[fach];
  if (!ziel || ziel.length >= hoechstens) return stand;
  const bei = stelle === undefined ? ziel.length : Math.max(0, Math.min(ziel.length, stelle - (vorher >= 0 && vorher < stelle ? 1 : 0)));
  if (vorher === bei) return stand;
  return { ...stand, faecher: ohne.map((f, i) => (i === fach ? [...f.slice(0, bei), stueck, ...f.slice(bei)] : f)) };
}
export const ausFach = <S extends MitFaechern>(stand: S, stueck: number): S => (fachVon(stand, stueck) < 0 ? stand : { ...stand, faecher: stand.faecher.map((f) => f.filter((k) => k !== stueck)) });

const nummer = (n: unknown): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < 60;
/** für istStand: Listen von Nummern, begrenzt */
export const istFaecher = (wert: unknown): boolean => Array.isArray(wert) && wert.length <= 8 && wert.every((f) => Array.isArray(f) && f.length <= 30 && f.every(nummer));
/** für passt: so viele Fächer, Nummern gibt es, keine doppelt, kein Fach zu voll */
export const faecherPassen = (stand: MitFaechern, faecher: number, stuecke: number, hoechstens = 99): boolean => {
  const alle = stand.faecher.flat();
  return stand.faecher.length === faecher && stand.faecher.every((f) => f.length <= hoechstens) && alle.every((k) => k < stuecke) && new Set(alle).size === alle.length;
};
/** Stände einen Zug daneben: ein Stück weg, ein Stück dazu, ein Stück im anderen Fach */
export const faecherNachbarn = <S extends MitFaechern>(stand: S, stuecke: number, hoechstens = 99): S[] => Array.from({ length: stuecke }, (_, k) => k).flatMap((k) => [ausFach(stand, k), ...stand.faecher.map((_, i) => insFach(stand, k, i, hoechstens))]).filter((s) => s !== stand);
/** für teile: „Stück k im Fach i“ */
export const faecherTeile = (stand: MitFaechern): string[] => stand.faecher.flatMap((f, i) => f.map((k) => `${i}:${k}`));
