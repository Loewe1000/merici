// Uhr der zeitabhängigen Simulationen (Schwingkreis, RC-Kreis, Induktion): Sie läuft in Simulationssekunden mit festem Schritt ds.
// Pro echter Sekunde vergehen `tempo` Simulationssekunden (Zeitdehnung: tempo < 1 dehnt schnelle Vorgänge, Zeitraffer: tempo > 1).
// Wer rechnet (ODE-Löser im Panel), hängt sich mit `schritt` ein und bekommt jeden festen Schritt einzeln; wer nur zeichnet (Szene, Diagramme),
// liest `t`. Ein Durchlauf endet nach `dauer`: danach beginnt er von vorn (schleife) oder die Uhr hält an (Einzelschuss).
export class Uhr {
  t = 0;
  laeuft = true;
  /** Vorhersage noch nicht festgelegt: Die Zeit steht bei 0, egal was Panels tun */
  gesperrt = false;
  tempo = 1;
  ds = 1e-3;
  dauer = Infinity;
  schleife = false;
  /** Durchlauf zu Ende (nur ohne Schleife) */
  fertig = false;
  /** zählt, wie oft die Uhr auf 0 gestellt wurde; Rechner prüfen damit, ob sie neu beginnen müssen */
  epoche = 0;
  /** wird mit jedem Bild erhöht, in dem sich etwas geändert hat (für useSyncExternalStore) */
  version = 0;
  schritt: ((ds: number, t: number) => void) | null = null;
  private rest = 0;
  private readonly lauscher = new Set<() => void>();
  /** höchstens so viele feste Schritte pro Bild (ein hängendes Gerät rechnet nicht minutenlang nach) */
  maxSchritte = 4000;

  vor(vergangen: number): void {
    if (this.gesperrt || !this.laeuft || this.fertig || !(vergangen > 0)) return;
    this.rest += Math.min(vergangen, 0.1) * this.tempo;
    this.lauf();
  }

  /** Einzelschritt: genau `sim` Simulationssekunden weiter (auch bei Pause) */
  weiter(sim: number): void {
    if (this.gesperrt || this.fertig) return;
    this.rest += sim;
    this.lauf();
    this.aendere();
  }

  private lauf(): void {
    let n = 0;
    // kleine Rundungsfehler (0,05 s / 1 ms ergibt 49,999 …) kosten keinen Schritt
    while (this.rest >= this.ds * (1 - 1e-9) && n < this.maxSchritte) {
      if (this.t + this.ds > this.dauer + 1e-12) {
        if (this.schleife) { this.zuruecksetzen(); continue; }
        this.fertig = true; this.rest = 0;
        break;
      }
      this.t += this.ds;
      this.rest -= this.ds;
      this.schritt?.(this.ds, this.t);
      n++;
    }
    if (n >= this.maxSchritte) this.rest = 0;
  }

  zuruecksetzen(): void {
    this.t = 0; this.rest = 0; this.fertig = false; this.epoche++;
    this.aendere();
  }

  setLaeuft(b: boolean): void { if (b && this.fertig) this.zuruecksetzen(); this.laeuft = b; this.aendere(); }

  /** Ein Bild zeichnen lassen, auch wenn die Uhr steht (Regler verstellt) */
  aendere(): void { this.version++; for (const f of this.lauscher) f(); }

  abonnieren = (f: () => void): (() => void) => { this.lauscher.add(f); return () => { this.lauscher.delete(f); }; };
  stand = (): number => this.version;
}
