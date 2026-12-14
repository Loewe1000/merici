// Schalter der einheitlichen Anmeldung (Plan einheitliche Anmeldung, 2.2). Alles hier liest nur Umgebungsvariablen und ist ohne
// Datenbank und ohne @app nutzbar.
//
// KONTO_SCHICHT  global, ohne Fach-Präfix (der Verteiler bricht ab, wenn MATHE__KONTO_SCHICHT o. ä. gesetzt ist, faecher.mjs).
//                Schema konto__*, Zuordnungen, Identitätsabgleich. Standard AUS: ohne den Schalter legt der Code nichts an und
//                verhält sich wie vorher. Die Zahl der Fächer allein schaltet nie ein.
// FAECHER        setzt der Verteiler ausdrücklich in jeder Worker-Umgebung (ohne die Variable kennt ein Worker die Fächerliste
//                nicht). Nur mit mindestens zwei Fächern entsteht ein Konto: bei einem einzelnen Fach gibt es nichts zu verknüpfen.

type Umgebung = Record<string, string | undefined>;

/** Werte, die als „an“ gelten (alles andere, auch ein Tippfehler, gilt als aus: lieber zu wenig als ungewollt ein) */
const AN = new Set(["an", "ein", "ja", "true", "1", "on"]);

/** Ist die Konto-Schicht eingeschaltet? Standard: nein. */
export function kontoSchichtAn(env: Umgebung = process.env): boolean {
  return AN.has((env.KONTO_SCHICHT ?? "").trim().toLowerCase());
}

/** Fächer aus FAECHER (klein, ohne Leerzeichen und Dubletten); leer, wenn die Variable fehlt */
export function faecherListe(env: Umgebung = process.env): string[] {
  const roh = (env.FAECHER ?? "").split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
  return [...new Set(roh)];
}

/**
 * Darf für dieses Fach ein Konto-Schema angelegt und geschrieben werden? Schicht an, mindestens zwei Fächer in FAECHER
 * und das eigene Fach gehört dazu.
 */
export function kontoSchichtAktiv(fach: string, env: Umgebung = process.env): boolean {
  if (!kontoSchichtAn(env)) return false;
  const faecher = faecherListe(env);
  return faecher.length > 1 && faecher.includes(fach);
}
