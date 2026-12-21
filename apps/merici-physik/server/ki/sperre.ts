// Sperre für die KI-Auswertung der Freitextaufgaben (Datenschutz). Mit KI_FREITEXT=aus geht kein Text eines Kindes mehr an eine KI, weder an
// OpenRouter noch an die Schul-KI, egal was in der Verwaltung eingestellt oder an Schlüsseln gespeichert ist. Die Kinder bekommen Karten oder
// Satzbausteine. MCP-Zugang und Werkstatt-KI der Lehrkräfte sind davon nicht betroffen (eigene Einstellungen).
// Ohne die Variable gilt die Verwaltung. Jeder andere Wert als an, ein, ja, true, 1 oder on sperrt, auch ein Tippfehler.

const AN = new Set(["an", "ein", "ja", "true", "1", "on"]);

export function kiFreitextGesperrt(env: Record<string, string | undefined> = process.env): boolean {
  const wert = (env.KI_FREITEXT ?? "").trim().toLowerCase();
  return wert !== "" && !AN.has(wert);
}

export const TEXT_KI_GESPERRT = "KI-Freitext ist auf dem Server gesperrt (KI_FREITEXT). Die Kinder wählen dann aus Karten oder Satzbausteinen.";
