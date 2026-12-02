/**
 * Zeitlupe für die Durchsicht von Animationen: ?zeitlupe=0.1 (ohne Wert 0.1), ?zeitlupe=1 schaltet sie ab.
 * Wird beim Start gelesen (die App räumt die URL später auf) und gilt für diesen Tab weiter.
 */
const KEY = "nutrotto:zeitlupe"; // Speicher-Schlüssel: alter Name aus Kompatibilität

function read(): number {
  if (typeof window === "undefined") return 1;
  const value = new URLSearchParams(window.location.search).get("zeitlupe");
  if (value !== null) {
    const factor = value === "" ? 0.1 : Number(value);
    const valid = Number.isFinite(factor) && factor > 0 && factor <= 4 ? factor : 1;
    try {
      if (valid === 1) sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, String(valid));
    } catch {
      /* ohne Speicher gilt die Zeitlupe nur bis zum Neuladen */
    }
    return valid;
  }
  try {
    const stored = Number(sessionStorage.getItem(KEY));
    return Number.isFinite(stored) && stored > 0 && stored <= 4 ? stored : 1;
  } catch {
    return 1;
  }
}

export const SLOW_MOTION = read();
