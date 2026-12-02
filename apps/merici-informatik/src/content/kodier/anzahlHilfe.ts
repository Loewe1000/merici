/**
 * BI4 „Wie viele Muster passen in n Bit?“: Rechenhilfen, die Liste der Übungen mit diesem Aufbau und die Rückmeldungen
 * für falsche Antworten. Die Übungen selbst baut anzahlGeneratoren.ts; jede Übung trägt sich beim Bauen hier ein,
 * damit die Diagnose (diagnose.ts) sie erkennt, auch wenn sie in einem anderen Unterkapitel steht (Braille, Farbe, Bild).
 * Ob eine Antwort richtig ist, entscheidet allein pruefen.ts.
 */
import type { AufgabeB, AufgabeT, Pruefung } from "./aufgaben";

/** Wie die Schalter in einem Rahmen heißen, z. B. Schalter, Schalter, Schaltern oder Punkt, Punkte, Punkten */
export interface SchalterWort {
  eins: string;
  viele: string;
  /** nach „mit“: „mit 5 Schaltern“ */
  mitViele: string;
}

export const muster = (n: number): number => 2 ** n;

/** Die kleinste Zahl Schalter, deren Muster für m Dinge reichen */
export function mindestSchalter(m: number): number {
  let k = 0;
  while (2 ** k < m) k++;
  return k;
}

/** Große Zahlen mit festem Leerzeichen gruppiert: 16 777 216 */
export const zahlText = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** „mit 1 Schalter“, „mit 5 Schaltern“ */
export const mitWort = (w: SchalterWort, n: number): string => (n === 1 ? w.eins : w.mitViele);

export type AnzahlEintrag =
  | { art: "muster"; schalter: SchalterWort }
  | { art: "verdoppeln"; schalter: SchalterWort }
  /** `plan(seed)` liefert, was nur der Generator kennt: wie viele Dinge es gibt und wie sie heißen */
  | { art: "schalter"; schalter: SchalterWort; plan: (seed: number) => { m: number; dinge: string } };

/** Kennung der Übung → Art (die Generatoren tragen sich beim Bauen ein) */
export const ANZAHL_ARTEN = new Map<string, AnzahlEintrag>();

const falsch = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/** Eine getippte Zahl; Leerzeichen und Tausenderpunkte werden überlesen */
function zahlAusEingabe(eingabe: string): number | undefined {
  const text = String(eingabe ?? "").replace(/[.,;]+$/, "").replace(/[\s.  ]/g, "");
  return /^\d{1,15}$/.test(text) ? Number(text) : undefined;
}

/** bi4-muster-zaehlen und bi4-schalter-noetig (und ihre Verwandten in anderen Unterkapiteln): typische Denkfehler */
export function anzahlTHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  const eintrag = ANZAHL_ARTEN.get(a.id);
  if (!eintrag || eintrag.art === "verdoppeln" || basis.richtig || basis.fehlercode === "leer") return basis;
  const ist = zahlAusEingabe(eingabe);
  if (ist === undefined) return basis;
  const { eins, viele, mitViele } = eintrag.schalter;
  const soll = Number(a.erwartet[0]);

  if (eintrag.art === "muster") {
    const n = Math.round(Math.log2(soll));
    if (ist === n) return falsch("schalter-gezaehlt", `Du hast die ${viele} gezählt. Gefragt ist, wie viele Muster es gibt.`);
    if (ist === 2 * n) return falsch("mal-statt-hoch", `Nicht 2 mal ${n}. Jeder ${eins} verdoppelt die Zahl der Muster, einer nach dem anderen.`);
    if (ist === n * n) return falsch("quadriert", `Ein ${eins} hat nur 2 Möglichkeiten, nicht so viele wie ${viele} da sind. Verdopple Schritt für Schritt.`);
    if (ist === soll - 1) return falsch("null-vergessen", "Das Muster, bei dem nichts eingeschaltet ist, zählt auch mit.");
    if (ist === soll / 2) return falsch("einmal-zu-selten", `Du hast einmal zu selten verdoppelt. Zähle die ${viele} noch einmal.`);
    if (ist === soll * 2) return falsch("einmal-zu-oft", `Du hast einmal zu oft verdoppelt. Zähle die ${viele} noch einmal.`);
    return { ...basis, hinweis: `Starte bei 1 und verdopple für jeden ${eins} einmal.` };
  }

  const { m, dinge } = eintrag.plan(a.seed);
  if (ist < soll)
    return falsch("zu-wenig-muster", `Mit ${ist} ${ist === 1 ? eins : mitViele} gibt es ${zahlText(muster(ist))} Muster. Das reicht für ${zahlText(m)} ${dinge} nicht.`);
  if (ist === soll + 1)
    return falsch("eins-zu-viel", `Das reicht. Aber geht es auch mit einem ${eins} weniger? Prüfe, wie viele Muster ${ist - 1} ${ist - 1 === 1 ? eins : mitViele} geben.`);
  if (ist >= soll + 2 || ist === m || ist === m - 1)
    return falsch("ein-schalter-je-ding", `Zähle Muster, nicht ${viele}. Ein Muster kann viele ${viele} benutzen.`);
  return basis;
}

/** bi4-verdoppeln-luecken: Zahlen, die durch Addieren statt Verdoppeln entstehen, und falsch beschriebenes Verdoppeln */
export function anzahlBHinweis(a: AufgabeB, antworten: readonly string[], basis: Pruefung): Pruefung {
  const eintrag = ANZAHL_ARTEN.get(a.id);
  if (!eintrag || eintrag.art !== "verdoppeln" || basis.richtig || basis.fehlercode === "unvollstaendig") return basis;
  for (let i = 0; i < a.loesung.length; i++) {
    const soll = Number(a.loesung[i]);
    const ist = Number(antworten[i]);
    if (!Number.isFinite(soll) || !Number.isFinite(ist) || ist === soll) continue;
    const n = Math.round(Math.log2(soll));
    if (ist === soll / 2 + 2 || ist === 2 * n)
      return falsch("schalter-addiert", `Lücke ${i + 1}: Ein ${eintrag.schalter.eins} mehr heißt nicht zwei Muster mehr. Jedes alte Muster gibt es jetzt zweimal.`);
  }
  const wort = a.loesung.findIndex((w) => Number.isNaN(Number(w)));
  if (wort >= 0 && antworten[wort] && antworten[wort] !== a.loesung[wort])
    return falsch("verdoppeln-falsch", `Lücke ${wort + 1}: Der neue ${eintrag.schalter.eins} hat zwei Stellungen. Was passiert dann mit den alten Mustern?`);
  return basis;
}
