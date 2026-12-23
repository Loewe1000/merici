// Eigene interne Fach-Ports für jeden Test mit einem echten Verteiler. `npm run test` lässt die Testdateien parallel laufen, und jeder Verteiler
// startet seine Fach-Worker standardmäßig auf 8801 bis 8809 (apps/merici-alle/faecher.mjs). Über FACH_PORT_BASIS bekommt jeder Verteiler einen
// eigenen Block aus neun Ports. Der Block folgt aus dem Port des Verteilers, der je Testdatei eindeutig sein muss (prüft fach-ports.test.ts); so können zwei
// Dateien nie denselben Block wählen (kein Wettlauf um „freie“ Ports), und er liegt unter dem Bereich, den das Betriebssystem für
// ausgehende Verbindungen nutzt (ab 32768).

/** Verteiler-Ports der Tests liegen in 18000 bis 18999 */
const VERTEILER_AB = 18000;
const BASIS_AB = 20000;
const BLOCK = 9;

/** Erster interner Fach-Port für den Verteiler auf `verteilerPort` (neun aufeinanderfolgende Ports in der Reihenfolge von ALLE: Mathe, Physik, Informatik, Musik, dann die Sprachfächer) */
export function fachPortBasisFuer(verteilerPort: number): number {
  if (!Number.isInteger(verteilerPort) || verteilerPort < VERTEILER_AB || verteilerPort >= VERTEILER_AB + 1000) {
    throw new Error(`Verteiler-Port ${verteilerPort} liegt nicht in ${VERTEILER_AB} bis ${VERTEILER_AB + 999}`);
  }
  return BASIS_AB + (verteilerPort - VERTEILER_AB) * BLOCK;
}

/** Umgebung für den Verteiler: nur FACH_PORT_BASIS, alles andere bleibt Sache der Testdatei */
export const fachPortsUmgebung = (verteilerPort: number): Record<string, string> => ({ FACH_PORT_BASIS: String(fachPortBasisFuer(verteilerPort)) });

/** Interner Port des Fachs mit Nummer `index` (0 = Mathe) hinter dem Verteiler auf `verteilerPort` */
export const fachPort = (verteilerPort: number, index: number): number => fachPortBasisFuer(verteilerPort) + index;
