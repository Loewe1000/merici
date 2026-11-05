/**
 * Morse-Dauer (zc3-morse-dauer): die Regeln der Zeit und die Rückmeldung für typische falsche Ergebnisse.
 * Ein Punkt dauert 1 Einheit, ein Strich 3. Zwischen zwei Zeichen eines Buchstabens ist 1 Einheit Pause,
 * zwischen zwei Buchstaben 3. Die Rückmeldung rechnet die typischen Irrwege aus der Aufgabe nach und nennt nie die Lösung.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";

export interface DauerRegeln {
  punkt: number;
  strich: number;
  /** Pause zwischen zwei Zeichen eines Buchstabens */
  innen: number;
  /** Pause zwischen zwei Buchstaben */
  zwischen: number;
}

export const DAUER_REGELN: DauerRegeln = { punkt: 1, strich: 3, innen: 1, zwischen: 3 };

/** Dauer einer Folge (Buchstaben durch Leerzeichen getrennt) mit frei wählbaren Regeln */
export function dauerVon(code: string, regeln: DauerRegeln = DAUER_REGELN): number {
  const gruppen = code.split(" ").filter(Boolean);
  const signale = gruppen.map((g) => [...g].reduce((s, z) => s + (z === "." ? regeln.punkt : regeln.strich), 0) + (g.length - 1) * regeln.innen);
  return signale.reduce((s, n) => s + n, 0) + (gruppen.length - 1) * regeln.zwischen;
}

/** Die Rechnung für einen Buchstaben, z. B. „3 + 1 + 3 + 1 + 3“ (ein Strich allein: „3“) */
export function buchstabenRechnung(gruppe: string): string {
  return [...gruppe].map((z) => (z === "." ? DAUER_REGELN.punkt : DAUER_REGELN.strich)).join(` + ${DAUER_REGELN.innen} + `);
}

const leerzeichenWeg = (text: string): string => String(text ?? "").replace(/\s+/g, "").replace(/[.,;]+$/, "");

export function pruefeMorseDauer(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const reiz = a.reiz[0];
  if (!reiz || reiz.art !== "morse") return basis;
  const ist = leerzeichenWeg(eingabe);
  if (!/^\d+$/.test(ist)) return basis;
  const wert = Number(ist);
  const soll = Number(a.erwartet[0]);
  const code = reiz.code;
  const gruppen = code.split(" ").filter(Boolean);
  const mehrere = gruppen.length > 1;
  const innenPausen = gruppen.some((g) => g.length > 1);
  const R = DAUER_REGELN;
  const ohneAlles = dauerVon(code, { ...R, innen: 0, zwischen: 0 });
  const nurInnen = dauerVon(code, { ...R, zwischen: 0 });
  const nurZwischen = dauerVon(code, { ...R, innen: 0 });
  const allesEins = dauerVon(code, { ...R, zwischen: R.innen });
  const strichZwei = dauerVon(code, { ...R, strich: 2 });

  const innenHinweis = "Die Pausen zählen auch. Zwischen den Zeichen eines Buchstabens ist 1 Einheit Pause.";
  const zwischenHinweis = "Zwischen zwei Buchstaben ist eine längere Pause. Sie ist länger als die Pause innerhalb eines Buchstabens.";
  const treffer = (kandidat: number) => kandidat !== soll && kandidat === wert;

  if (treffer(ohneAlles)) {
    return innenPausen
      ? { richtig: false, fehlercode: "dauer-pausen-vergessen", hinweis: mehrere ? `${innenHinweis} Zwischen den Buchstaben sind es mehr.` : innenHinweis }
      : { richtig: false, fehlercode: "dauer-buchstabenpause", hinweis: zwischenHinweis };
  }
  if (mehrere && treffer(nurInnen)) return { richtig: false, fehlercode: "dauer-buchstabenpause", hinweis: zwischenHinweis };
  if (innenPausen && mehrere && treffer(nurZwischen)) return { richtig: false, fehlercode: "dauer-pausen-vergessen", hinweis: innenHinweis };
  if (innenPausen && mehrere && treffer(allesEins)) return { richtig: false, fehlercode: "dauer-buchstabenpause", hinweis: zwischenHinweis };
  if (treffer(strichZwei)) return { richtig: false, fehlercode: "dauer-strich", hinweis: "Ein Strich ist dreimal so lang wie ein Punkt. Wie viele Einheiten sind das?" };
  const richtung = wert > soll ? "Deine Zahl ist zu groß." : "Deine Zahl ist zu klein.";
  return {
    richtig: false,
    fehlercode: basis.fehlercode === "laenge-falsch" ? "laenge-falsch" : "zeichen-falsch",
    hinweis: mehrere
      ? `${richtung} Rechne jeden Buchstaben einzeln und zähle dann die Pausen zwischen den Buchstaben dazu.`
      : `${richtung} Zähle die Punkte und Striche und dann die Pausen dazwischen.`,
  };
}
