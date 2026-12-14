// Drosselung der fachübergreifenden Ansichten (Plan 8.2, „Drosselung“, Übersichten Runde 3 Nr. 9 und Runde 4 Nr. 7). Rein, ohne @app.
//
// Jedes der vier Fächer kann Koordinator sein. Die Zähler lebten sonst in vier Workern: Eine Lehrkraft erreichte über vier Pfade die
// vierfache Grenze (bis 120 Exporte je Stunde mit Namen). Deshalb führt die Zähler immer das ERSTE Fach aus FAECHER, jeder andere
// Koordinator fragt dort über die interne Route POST /api/konto/kennzahlen/drossel an, bevor er rechnet. Nachfragen zu „wird-gerechnet“
// mit Auftrags-Kennung zählen nicht mit. Die internen Teilaufrufe zählen nicht mit, sie sind von außen nicht erreichbar.
//
// Grenzen je Lehrkraft (Konto-Person) und Art getrennt: Ansichten (Klasse, Kind, Schule) 20 je Minute, Live 6 je Minute, Export 30 je
// Stunde, sonst 429 mit Retry-After. Ausfall des Zählers (erstes Fach im Neustart): Ansichten fail-open mit einem lokalen Notzähler im
// Koordinator (dieselbe Klasse `Drossel`), Exporte fail-closed (503 mit Retry-After), das entscheidet der Koordinator (Paket 11).

export type DrosselArt = "ansicht" | "live" | "export";

export const DROSSEL_GRENZEN: Readonly<Record<DrosselArt, { n: number; fensterMs: number }>> = {
  ansicht: { n: 20, fensterMs: 60_000 },
  live: { n: 6, fensterMs: 60_000 },
  export: { n: 30, fensterMs: 3_600_000 },
};

export const istDrosselArt = (wert: unknown): wert is DrosselArt => wert === "ansicht" || wert === "live" || wert === "export";

export type DrosselUrteil = { erlaubt: true; rest: number } | { erlaubt: false; warteSek: number };

/** Gleitendes Fenster je (Person, Art). Zeit ist einspritzbar (Tests). */
export class Drossel {
  private readonly zeiten = new Map<string, number[]>();
  private letzteAufraeumung = 0;

  constructor(private readonly uhr: () => number = Date.now, private readonly grenzen: Readonly<Record<DrosselArt, { n: number; fensterMs: number }>> = DROSSEL_GRENZEN) {}

  /** Zählt einen Aufruf, wenn er erlaubt ist; sonst Wartezeit in Sekunden (mindestens 1). `nachfrage`: zählt nie (Nachfrage zu „wird-gerechnet“). */
  pruefe(person: string, art: DrosselArt, nachfrage = false): DrosselUrteil {
    const jetzt = this.uhr();
    const { n, fensterMs } = this.grenzen[art];
    const schluessel = `${art}|${person}`;
    const liste = (this.zeiten.get(schluessel) ?? []).filter((t) => jetzt - t < fensterMs);
    if (nachfrage) return { erlaubt: true, rest: Math.max(0, n - liste.length) };
    if (liste.length >= n) {
      this.zeiten.set(schluessel, liste);
      return { erlaubt: false, warteSek: Math.max(1, Math.ceil((liste[0]! + fensterMs - jetzt) / 1000)) };
    }
    liste.push(jetzt);
    this.zeiten.set(schluessel, liste);
    this.aufraeumen(jetzt);
    return { erlaubt: true, rest: n - liste.length };
  }

  /** Nimmt die letzte Zählung zurück (der Export kam nicht zustande, weil noch gerechnet wurde: Ein Wiederholungsversuch verbraucht kein Kontingent) */
  erstatte(person: string, art: DrosselArt): void {
    const liste = this.zeiten.get(`${art}|${person}`);
    if (liste?.length) liste.pop();
  }

  /** Abgelaufene Einträge entfernen (höchstens einmal je Minute), damit der Speicher nicht mit den Personen wächst */
  private aufraeumen(jetzt: number) {
    if (jetzt - this.letzteAufraeumung < 60_000 && this.zeiten.size < 5000) return;
    this.letzteAufraeumung = jetzt;
    for (const [schluessel, liste] of this.zeiten) {
      const art = schluessel.slice(0, schluessel.indexOf("|")) as DrosselArt;
      const fenster = this.grenzen[art]?.fensterMs ?? 3_600_000;
      if (!liste.length || jetzt - liste[liste.length - 1]! >= fenster) this.zeiten.delete(schluessel);
    }
  }

  /** Zahl der geführten (Person, Art) (Tests, Diagnose) */
  get groesse(): number { return this.zeiten.size; }
}
