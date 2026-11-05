// Fester Zeitschritt: Die Physik rechnet immer mit demselben dt, unabhängig davon, wie schnell gezeichnet wird.
// Das Zeichnen läuft mit der Bildwiederholrate des Geräts und bekommt alpha (0 bis 1), den Bruchteil bis zum nächsten Schritt,
// damit Bewegungen zwischen zwei Schritten glatt aussehen. Bleibt das Gerät hängen (Tab im Hintergrund), werden höchstens
// maxSchritte nachgeholt, der Rest verfällt (sonst rechnet die Simulation minutenlang hinterher).
export class FestZeit {
  private rest = 0;
  constructor(readonly dt = 1 / 120, readonly maxSchritte = 6) {}

  /** vergangene echte Zeit (Sekunden) einspeisen; schritt() läuft pro vollem dt; gibt alpha zurück */
  vor(vergangen: number, schritt: (dt: number) => void): number {
    if (!(vergangen > 0)) return this.rest / this.dt;
    this.rest += Math.min(vergangen, this.maxSchritte * this.dt);
    while (this.rest >= this.dt) {
      schritt(this.dt);
      this.rest -= this.dt;
    }
    return this.rest / this.dt;
  }

  zuruecksetzen() { this.rest = 0; }
}
