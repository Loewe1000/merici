// Schutzschalter für KI-Aufrufe: nach 3 Ausfällen in Folge (429, 5xx, Zeitüberschreitung, Netz, „loading“ im /health)
// bleibt der Anbieter 5 Minuten offen, dann darf genau ein Probeaufruf durch. Ist das Kontingent des Schlüssels erschöpft,
// sperrt schon der erste Fehler, für 30 Minuten. Die Uhr ist einspeisbar (Tests).
import type { KiAnbieter, KiEinordnung } from "./anbieter.ts";
import { KONTINGENT_PAUSE_MS, ZAEHLT_ALS_AUSFALL } from "./anbieter.ts";

export type SchalterZustand = "zu" | "offen" | "probe";

export interface SchutzschalterOptionen {
  schwelle?: number;
  offenMs?: number;
  jetzt?: () => number;
}

export class Schutzschalter {
  private readonly schwelle: number;
  private readonly offenMs: number;
  private readonly jetzt: () => number;
  private ausfaelle = 0;
  private offenBis = 0;
  private probeLaeuft = false;
  /** gesetzt, solange die Sperre wegen eines erschöpften Kontingents besteht */
  private kontingent = false;

  constructor(o: SchutzschalterOptionen = {}) {
    this.schwelle = o.schwelle ?? 3;
    this.offenMs = o.offenMs ?? 5 * 60 * 1000;
    this.jetzt = o.jetzt ?? Date.now;
  }

  /** zu: normal; offen: gesperrt; probe: Sperrzeit vorbei, ein Probeaufruf erlaubt */
  zustand(): SchalterZustand {
    if (this.ausfaelle < this.schwelle) return "zu";
    return this.jetzt() < this.offenBis ? "offen" : "probe";
  }

  /** darf jetzt ein Aufruf gemacht werden? Im Zustand „probe“ nur für den ersten, bis sein Ergebnis gemeldet ist. */
  erlaubt(): boolean {
    const z = this.zustand();
    if (z === "zu") return true;
    if (z === "offen" || this.probeLaeuft) return false;
    this.probeLaeuft = true;
    return true;
  }

  /** Sekunden bis zur nächsten Probe (0, wenn nicht offen) */
  restSekunden(): number {
    return this.zustand() === "offen" ? Math.ceil((this.offenBis - this.jetzt()) / 1000) : 0;
  }

  meldeErfolg(): void {
    this.ausfaelle = 0;
    this.offenBis = 0;
    this.probeLaeuft = false;
    this.kontingent = false;
  }

  /** Kontingent des Schlüssels erschöpft: sofort sperren (ohne drei Ausfälle abzuwarten), länger als bei Störungen */
  meldeKontingent(ms = KONTINGENT_PAUSE_MS): void {
    this.probeLaeuft = false;
    this.ausfaelle = Math.max(this.ausfaelle, this.schwelle);
    this.offenBis = this.jetzt() + ms;
    this.kontingent = true;
  }

  /** Sperre wegen erschöpften Kontingents (für den Hinweis in der Verwaltung) */
  wegenKontingent(): boolean {
    return this.kontingent && this.zustand() !== "zu";
  }

  meldeAusfall(): void {
    this.probeLaeuft = false;
    this.ausfaelle += 1;
    if (this.ausfaelle >= this.schwelle) this.offenBis = this.jetzt() + this.offenMs;
  }
}

/**
 * Umhüllt einen Anbieter mit dem Schalter. Ist der Schalter offen, wird gar nicht angefragt (Ergebnis `fehler`, Grund
 * "schalter"). Vor der Probe prüft die Hülle, falls vorhanden, die Gesundheit; „loading“ gilt als Ausfall.
 */
export function mitSchutzschalter(anbieter: KiAnbieter, schalter: Schutzschalter): KiAnbieter {
  return {
    name: anbieter.name,
    gesundheit: anbieter.gesundheit?.bind(anbieter),
    async einordnen(name: string): Promise<KiEinordnung> {
      const t0 = Date.now();
      const gesperrt = (): KiEinordnung => ({ status: "fehler", sicher: false, modell: anbieter.name, ms: Date.now() - t0, grund: "schalter" });
      const probe = schalter.zustand() === "probe";
      if (!schalter.erlaubt()) return gesperrt();
      if (probe && anbieter.gesundheit) {
        const g = await anbieter.gesundheit().catch(() => "fehler" as const);
        if (g !== "ok") {
          schalter.meldeAusfall();
          return gesperrt();
        }
      }
      const e = await anbieter.einordnen(name);
      if (e.status === "fehler" && e.grund === "kontingent") schalter.meldeKontingent();
      else if (e.status === "fehler" && e.grund && ZAEHLT_ALS_AUSFALL.has(e.grund)) schalter.meldeAusfall();
      else if (e.status === "ok" || e.status === "offen") schalter.meldeErfolg();
      else if (probe) schalter.meldeAusfall();
      return e;
    },
  };
}
