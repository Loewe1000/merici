/**
 * Die Spielfigur: Nutrotto (Nutria + Otto) oder Nutrina (Nutria + Ina). Beide haben dieselben Fähigkeiten und dasselbe
 * Gerüst; sie unterscheiden sich im Aussehen (nutrottoLook.ts) und im Namen, den die Texte nennen.
 *
 * Texte nennen die Figur immer als „Nutrotto“ und schreiben Pronomen, die sich auf die Figur beziehen, als Platzhalter:
 *   {er} {Er}  {ihn} {Ihn}  {ihm} {Ihm}  {sein} {Sein}   („{sein}e Karotte“, „{sein}en Rücken“, „{sein}em Feld“)
 * `figurText` setzt daraus den Namen und die Pronomen der gewählten Figur ein. Ohne Platzhalter ändert es nur den Namen.
 * Eine Regex-Ersetzung von „er“ in beliebigem Text gibt es bewusst nicht (siehe docs/AUFGABENTEXTE.md).
 */
export type Figur = "nutrotto" | "nutrina";
export const FIGUREN: readonly Figur[] = ["nutrotto", "nutrina"];
export const STANDARD_FIGUR: Figur = "nutrotto";

/** Der Name der weiblichen Figur steht nur hier; alle Texte und Bilder holen ihn von hier (Alternativen: Nutrietta, Nutrine). */
export const NUTRINA_NAME = "Nutrina";

export type FigurDaten = {
  name: string;
  /** Pronomen im Nominativ, Akkusativ, Dativ und die Grundform des Possessivpronomens (sein/ihr, dazu Endungen) */
  er: string;
  ihn: string;
  ihm: string;
  sein: string;
};
export const FIGUR_DATEN: Record<Figur, FigurDaten> = {
  nutrotto: { name: "Nutrotto", er: "er", ihn: "ihn", ihm: "ihm", sein: "sein" },
  nutrina: { name: NUTRINA_NAME, er: "sie", ihn: "sie", ihm: "ihr", sein: "ihr" },
};

export const isFigur = (value: unknown): value is Figur => value === "nutrotto" || value === "nutrina";

/** Figur aus der Adresse (?figur=nutrina); sonst undefined. */
export function figurFromSearch(search: string): Figur | undefined {
  const value = new URLSearchParams(search).get("figur")?.toLowerCase();
  return isFigur(value) ? value : undefined;
}

/** Startwert: ?figur=… der Adresse; in Node-Tests die Umgebungsvariable NUTROTTO_FIGUR (ganze Suiten mit Nutrina laufen lassen). */
function startFigur(): Figur {
  try {
    const loc = (globalThis as { location?: { search: string } }).location;
    const fromUrl = loc ? figurFromSearch(loc.search) : undefined;
    if (fromUrl) return fromUrl;
    const fromEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NUTROTTO_FIGUR;
    return isFigur(fromEnv) ? fromEnv : STANDARD_FIGUR;
  } catch {
    return STANDARD_FIGUR;
  }
}
let current: Figur = startFigur();
const listeners = new Set<() => void>();
export const getFigur = (): Figur => current;
export function setFigur(figur: Figur) {
  const next = isFigur(figur) ? figur : STANDARD_FIGUR;
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}
export function subscribeFigur(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export const figurName = (figur: Figur = current): string => FIGUR_DATEN[figur].name;

/** Die gemerkte Wahl eines Kontos (je Gerät und Konto), wie die Befehlssprache. */
const storageKey = (userId: string | undefined) => `nutrotto:${userId ?? "guest"}:figur`; // Speicher-Schlüssel: alter Name aus Kompatibilität
export function readFigur(
  userId: string | undefined,
  storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage,
): Figur {
  try {
    const value = storage?.getItem(storageKey(userId));
    return isFigur(value) ? value : STANDARD_FIGUR;
  } catch {
    return STANDARD_FIGUR;
  }
}
export function writeFigur(
  userId: string | undefined,
  figur: Figur,
  storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage,
) {
  try {
    storage?.setItem(storageKey(userId), figur);
  } catch {
    /* Ohne Speicher gilt die Wahl nur für diese Sitzung. */
  }
}
/** Die Figur, mit der ein Konto spielt: die Adresse (?figur=…) gewinnt, sonst die gemerkte Wahl. */
export function figurFor(userId: string | undefined, search = (globalThis as { location?: { search: string } }).location?.search ?? ""): Figur {
  return figurFromSearch(search) ?? readFigur(userId);
}

/** Platzhalter für Pronomen der Figur. */
export const PRONOMEN_PLATZHALTER = /\{(er|Er|ihn|Ihn|ihm|Ihm|sein|Sein)\}/g;
/** „Nutrotto“, auch als Genitiv („Nutrottos“) und vor Bindestrich, aber nicht als Teil eines längeren Wortes. */
const NAME = /Nutrotto(?![A-Za-zÄÖÜäöüß])|Nutrotto(?=s(?![A-Za-zÄÖÜäöüß]))/g;
const cap = (word: string) => word[0].toUpperCase() + word.slice(1);

/** Name und Pronomen der Figur in einen Text setzen. Ohne Angabe gilt die gewählte Figur. */
export function figurText(text: string, figur: Figur = current): string {
  if (!text) return text;
  const data = FIGUR_DATEN[figur];
  let out = text;
  if (out.includes("{"))
    out = out.replace(PRONOMEN_PLATZHALTER, (_whole, key: string) => {
      const word = data[key.toLowerCase() as "er" | "ihn" | "ihm" | "sein"];
      return key[0] === key[0].toUpperCase() ? cap(word) : word;
    });
  if (figur !== "nutrotto") out = out.replace(NAME, data.name);
  return out;
}

/** Wie figurText, aber über den ganzen JSON-Text einer Antwort (Platzhalter und Name stehen unverändert in JSON-Zeichenketten). */
export const figurJson = (json: string, figur: Figur): string => figurText(json, figur);
