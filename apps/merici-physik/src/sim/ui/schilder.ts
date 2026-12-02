// Gemeinsame Wahl „Beschriftung an/aus“ für alle 3D-Simulationen. Kein three-Import: Der Player (Hauptteil der App) und die Bühne (Chunk mit three.js) teilen sich diesen Zustand.
// Die Wahl steht in localStorage (gilt für alle Simulationen); ohne Speicher (privates Fenster) gilt sie bis zum Neuladen.
const SCHLUESSEL = "angelektron.sim.beschriftung"; // Speicher-Schlüssel: alter Name aus Kompatibilität

let an: boolean | null = null;

/** Schilder in den 3D-Szenen zeigen (Standard ja) */
export function schilderAn(): boolean {
  if (an === null) {
    an = true;
    try { if (localStorage.getItem(SCHLUESSEL) === "aus") an = false; } catch { /* kein Speicher: Standard */ }
  }
  return an;
}

export function setzeSchilderAn(b: boolean) {
  an = b;
  try { localStorage.setItem(SCHLUESSEL, b ? "an" : "aus"); } catch { /* kein Speicher */ }
}
