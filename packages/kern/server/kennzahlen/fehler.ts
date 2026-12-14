// Fehler und Antwort für „das Fach kann gerade nicht rechnen“ (Kennzahlen-Aufträge, class-compute.ts): Für Kennzahlen gibt es
// keinen Rückfall in den Haupt-Thread und kein stilles Verwerfen, das Fach antwortet mit 503 und Retry-After. Der Koordinator
// (Paket 11) zeigt dann „nicht erreichbar“ bzw. fragt später nach.

export type BusyGrund = "warteschlange-voll" | "zeitueberschreitung" | "ausgefallen" | "kein-worker" | "beendet";

export class KennzahlenBusy extends Error {
  constructor(readonly grund: BusyGrund, readonly retryAfterSec: number, message?: string) {
    super(message ?? `Kennzahlen gerade nicht berechenbar (${grund})`);
    this.name = "KennzahlenBusy";
  }
}

export const istKennzahlenBusy = (error: unknown): error is KennzahlenBusy => error instanceof KennzahlenBusy;

/** Antwortteile für die Route: HTTP 503, Retry-After in Sekunden, JSON `{ error, code }` (Text sachlich, ohne Anrede) */
export function busyAntwort(error: KennzahlenBusy): { status: 503; headers: { "Retry-After": string }; body: { error: string; code: "ueberlastet" } } {
  const sek = Math.max(1, Math.min(300, Math.ceil(error.retryAfterSec)));
  return { status: 503, headers: { "Retry-After": String(sek) }, body: { error: "Die Berechnung ist gerade ausgelastet, bitte später erneut versuchen.", code: "ueberlastet" } };
}
