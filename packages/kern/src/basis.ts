// Basispfad der Oberfläche: Eine App kann ganz oben auf ihrer Adresse liegen (https://mathe.schule.example/) oder unter einem Pfad
// (https://merici.schule.example/mathe/, alle Fächer in einem Container, apps/merici-alle). Die gebaute Oberfläche lädt ihre Dateien
// relativ (Vite base "./"); den Basispfad liest sie zur Laufzeit aus der Adresse ihres eigenen Skripts (…/mathe/assets/x.js → /mathe).
//
// Plattformcode schreibt Pfade weiter absolut ("/api/…", "/bilder/…"). Anfragen per fetch bekommen den Basispfad automatisch
// (installBasis); für Adressen in href, src, location und Ähnlichem mitBasis() verwenden.

function ermittleBasis(): string {
  if (!import.meta.env?.PROD) return ""; // ohne Vite (Servertests mit tsx) gibt es import.meta.env nicht
  try {
    // Gebaute Chunks liegen alle unter <Basis>/assets/
    const pfad = new URL(import.meta.url).pathname;
    const i = pfad.lastIndexOf("/assets/");
    return i > 0 ? pfad.slice(0, i) : "";
  } catch {
    return "";
  }
}

/** "" (App liegt oben auf der Adresse) oder z. B. "/mathe", ohne Schrägstrich am Ende */
export const BASIS: string = ermittleBasis();

/** "/api/x" → "/mathe/api/x". Unverändert bleiben: fremde und relative Adressen, data:/blob:, "//host" und schon versehene Pfade. */
export function mitBasis(pfad: string): string;
export function mitBasis(pfad: string | undefined): string | undefined;
export function mitBasis(pfad: string | undefined): string | undefined {
  if (!pfad || !BASIS || pfad[0] !== "/" || pfad[1] === "/") return pfad;
  if (pfad === BASIS || pfad.startsWith(BASIS + "/") || pfad.startsWith(BASIS + "?") || pfad.startsWith(BASIS + "#")) return pfad;
  return BASIS + pfad;
}

let installiert = false;

/** Einmal beim Start (main.tsx): fetch und sendBeacon setzen den Basispfad vor absolute Pfade der eigenen Adresse. */
export function installBasis(): void {
  if (installiert || !BASIS || typeof window === "undefined") return;
  installiert = true;
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (eingabe: RequestInfo | URL, init?: RequestInit) =>
    fetchOriginal(typeof eingabe === "string" ? mitBasis(eingabe) : eingabe, init);
  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const beaconOriginal = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url: string | URL, daten?: BodyInit | null) => beaconOriginal(typeof url === "string" ? mitBasis(url) : url, daten);
  }
}

installBasis();
