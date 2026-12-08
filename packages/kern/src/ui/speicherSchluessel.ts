// Speicherschlüssel früherer Schreibweisen im Browser einmalig übernehmen (main.tsx jeder App, vor allem anderen Lesen).
//   legacyDot:  „alt.x“ → „<dot>.x“ (u. a. noch nicht gesendete Ergebnisse), immer
//   legacyDash: „alt-x“ / „alt.x“ → „<dash>-x“ / „<dash>.x“, nur wenn die App oben auf ihrer Adresse liegt (Basispfad leer).
//               Im gemeinsamen Container liegen alle Fächer unter einer Adresse und teilen den Speicher; dort kann der alte
//               Präfix einem anderen Fach gehören (Informatik hatte „mm“ wie Mathe), also nichts übernehmen.
// Übernommene Schlüssel werden entfernt: sonst kämen beim Abmelden gelöschte Entwürfe beim nächsten Start zurück.

export interface SpeicherPraefixe { readonly dot: string; readonly dash: string; readonly legacyDot?: string; readonly legacyDash?: string }

export function uebernehmeAlteSpeicherSchluessel(praefixe: SpeicherPraefixe, speicher: Storage, basis: string): void {
  const umbenennen = (alt: string, neu: string, trenner: string[]) => {
    const schluessel: string[] = [];
    for (let i = 0; i < speicher.length; i++) { const k = speicher.key(i); if (k !== null) schluessel.push(k); }
    for (const key of schluessel) {
      const t = trenner.find((z) => key.startsWith(alt + z));
      if (!t) continue;
      const next = neu + t + key.slice(alt.length + 1);
      if (speicher.getItem(next) === null) speicher.setItem(next, speicher.getItem(key) ?? "");
      speicher.removeItem(key);
    }
  };
  try {
    if (praefixe.legacyDot && praefixe.legacyDot !== praefixe.dot) umbenennen(praefixe.legacyDot, praefixe.dot, ["."]);
    if (praefixe.legacyDash && praefixe.legacyDash !== praefixe.dash && !basis) umbenennen(praefixe.legacyDash, praefixe.dash, ["-", "."]);
  } catch { /* Speicher gesperrt (privates Fenster): dann gibt es auch nichts zu übernehmen */ }
}
