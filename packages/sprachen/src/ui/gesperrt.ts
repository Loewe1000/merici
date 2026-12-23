// Solange ein Sprachfach nur für Plattform-Admins sichtbar ist (FAECHER_NUR_ADMIN), antwortet der Verteiler ohne gültige Admin-Sitzung auf
// alles mit 404: Die offene App kann sich dann weder neu anmelden noch den Grund erfahren. Dann hilft nur die Startseite. Zur Sicherheit fragt
// die Funktion erst /api/config, das sonst immer antwortet (eine einzelne 404 aus der Schnittstelle führt so nirgendwohin). Ohne Importe.

let laeuft: Promise<boolean> | null = null;

/** Liefert true, wenn das Fach zu ist und die Seite zur Startseite wechselt. Gleichzeitige Aufrufe fragen einmal. */
export function zurStartseiteFallsGesperrt(o: { holen: (pfad: string, init: RequestInit) => Promise<{ status: number }>; vorher: () => void; wechsle: (ziel: string) => void }): Promise<boolean> {
  laeuft ??= (async () => {
    try {
      if ((await o.holen("/api/config", { cache: "no-store", credentials: "same-origin" })).status !== 404) return false;
    } catch {
      return false;
    }
    o.vorher();
    o.wechsle("../");
    return true;
  })().finally(() => { laeuft = null; });
  return laeuft;
}
