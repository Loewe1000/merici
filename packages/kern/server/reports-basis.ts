// Gemeinsame Kleinteile der Rückmeldungen (Kern: reports.ts; die Weichen reports.app.ts der Apps nutzen sie ebenfalls,
// deshalb eine eigene Datei: so gibt es keinen Importkreis zwischen reports.ts und der Weiche).

export const COMMENT_MIN = 3;
export const COMMENT_MAX = 500;
export const NOTE_MAX = 1000;
export const FEEDBACK_MAX = 1000;
export const COMPETENCE_MIN = 10;
export const COMPETENCE_MAX = 600;
export const EXAMPLE_MAX = 1000;
export const TOPIC_MAX = 120;
/** Idee für ein neues Fach: Name des Fachs und Jahrgang (frei) */
export const SUBJECT_MIN = 3;
export const SUBJECT_MAX = 60;
export const GRADES_MAX = 40;
/** Aufgabe (JSON) höchstens so groß – größere werden ohne Aufgabe gespeichert (nur angemeldete Meldende; Anonyme speichern keine Aufgabe) */
export const MAX_TASK_BYTES = 20_000;
/** Erledigte Meldungen ohne Anmeldung werden nach so vielen Tagen gelöscht */
export const ANONYMOUS_KEEP_DAYS = 90;
/** Versuche und Eingaben bzw. Protokoll höchstens so groß – sonst weggelassen */
export const MAX_TRACE_BYTES = 40_000;
/** Meldungen je Person bzw. IP und Stunde */
export const REPORTS_PER_HOUR = 20;
/** alle Meldungen ohne Anmeldung zusammen je Stunde (falls die IP wechselt) */
export const ANONYMOUS_PER_HOUR = 200;
export const HOUR = 60 * 60 * 1000;

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
export const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value) ?? "");

/** Freitext säubern: Steuerzeichen raus, Leerraum zusammenfassen (Zeilenumbrüche bleiben) */
export function cleanText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const length = (text: string) => [...text].length;

/** Form eines taskKey: echte Schlüssel sind Base36-Hashes mit genau 14 Zeichen (geprüft an allen Übungen × Stufen × Seeds) – alles andere ist Freitext vom Gerät und wird weder gespeichert noch in MCP ausgegeben */
export const TASK_KEY_PATTERN = /^[a-z0-9]{14}$/;

/** Adresse innerhalb der App (#/…): nur Zeichen, die in App-Adressen vorkommen – sonst leer (kein Freitext über die Route) */
export const appRoute = (value: string) => (value === "mcp" || /^#?\/[\w/#%.,:;=&?~+-]*$/.test(value) ? value : "");
