// Fiktive Namen in Aufgaben und die Namenssperre: Kein Kind soll in einer ausgedachten Aufgabe den Vornamen eines Kindes
// seiner Klasse (oder einer seiner Lehrkräfte) lesen – „Tim hat falsch gerechnet“ trifft sonst den echten Tim.
//
// Die Generatoren bleiben unverändert. Nach dem Erzeugen ersetzt guardTask() jeden gesperrten fiktiven Namen im ganzen
// Aufgabenobjekt (Texte, Optionen, Beschriftungen, Lösungsweg, Rückmeldungen, Formeln) durch einen erlaubten Ersatz aus
// derselben Gruppe (gleiches grammatisches Geschlecht → Pronomen passen weiter). Das ist reine Anzeige: der Fingerabdruck
// (taskKey) wird vorher berechnet, alle Prüfungen arbeiten mit Indizes bzw. Zahlen.
//
// Datenfluss: Der Server berechnet aus den Namen der Klassenmitglieder nur die Menge der zu sperrenden FIKTIVEN Namen
// (blockedFictionalNames) – aufs Gerät gelangen keine echten Namen.
//
// Neue Namen in Generatoren: hier eintragen (der Test names.test.ts sucht Namenslisten in den Generatoren ab).

export type NameGroup = "f" | "m" | "u" | "adult-f" | "adult-m" | "surname";

/** used = kommt in Generatoren vor, reserve = nur als Ersatz */
const GROUPS: Record<NameGroup, { used: string[]; reserve: string[] }> = {
  // Kinder, weiblich (Pronomen sie/ihr)
  f: {
    used: [
      "Lea", "Mia", "Emma", "Hanna", "Mila", "Ida", "Lina", "Aylin", "Sophie", "Nele", "Frieda", "Zoe", "Ella", "Greta",
      "Karla", "Maja", "Mira", "Leni", "Paula", "Lotta", "Samira", "Frida", "Marla", "Lena", "Anna", "Jana", "Fiona",
      "Bea", "Dana", "Ina", "Nicole", "Peggy", "Mona", "Carla", "Eva", "Cara", "Clara", "Dina",
    ],
    reserve: ["Wanda", "Selma", "Esra", "Ronja", "Thea", "Malin", "Juna", "Elif", "Liv", "Nora", "Yara", "Enya", "Merle", "Tilda", "Svea", "Alma"],
  },
  // Kinder, männlich (er/sein)
  m: {
    used: [
      "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Can", "Luca", "Mats", "Luis", "Karl", "Emil", "Elias",
      "Jonte", "Tom", "Leon", "Levi", "Yusuf", "Anton", "Theo", "Hamza", "Karim", "Ali", "Carl", "Felix", "Sven", "Lars",
      "Jannik", "Moritz", "Faruk",
    ],
    reserve: ["Ruben", "Arne", "Bruno", "Kilian", "Malte", "Ivo", "Oskar", "Piet", "Rafael", "Emre", "Jakob", "Hannes", "Bastian", "Till", "Vincent", "Lasse"],
  },
  // Kinder, ohne Pronomen verwendet bzw. für beide üblich
  u: {
    used: ["Janne", "Deniz", "Sam", "Dilan"],
    reserve: ["Kim", "Robin", "Toni", "Sascha", "Charlie", "Eike", "Luan", "Noel"],
  },
  // Erwachsene (Tante …, Patentante …)
  "adult-f": {
    used: ["Birgit", "Anke", "Sevgi", "Maren", "Julia", "Katrin", "Sabine"],
    reserve: ["Ute", "Doris", "Gisela", "Petra", "Monika", "Heike", "Renate", "Silke"],
  },
  // Erwachsene (Opa …)
  "adult-m": {
    used: ["Heinz", "Klaus", "Jürgen", "Mehmet"],
    reserve: ["Rolf", "Dieter", "Uwe", "Bernd", "Werner", "Gerd", "Holger", "Ralf"],
  },
  // Nachnamen (Frau …, Herr …, Familie …) – gesperrt, wenn z. B. eine Lehrkraft so heißt
  surname: {
    used: [
      "Kaya", "Schulz", "Meyer", "Weber", "Schmidt", "Novak", "Nowak", "Lorenz", "Müller", "Becker", "Krüger",
      "Brandt", "Yilmaz", "Hoffmann", "Berger", "Petersen", "Larsen", "Nilsen", "Dubois", "Rossi", "Kowalski", "Brunner", "Nolte", "Öztürk", "Özdemir", "Schöller", "Nguyen", "Fischer", "Wagner",
    ],
    reserve: ["Lindner", "Albers", "Hansen", "Vogt", "Kramer", "Seidel", "Winkler", "Ahrens", "Brinkmann", "Janssen"],
  },
};

const GROUP_ORDER: NameGroup[] = ["f", "m", "u", "adult-f", "adult-m", "surname"];

/** alle fiktiven Namen (Vorkommen + Ersatz) → Gruppe */
export const FICTIONAL_NAMES: ReadonlyMap<string, NameGroup> = new Map(
  GROUP_ORDER.flatMap((group) => [...GROUPS[group].used, ...GROUPS[group].reserve].map((name) => [name, group] as const)),
);

/** Namen einer Gruppe in fester Reihenfolge (erst die verwendeten, dann die Reserve) */
export function namesOfGroup(group: NameGroup): readonly string[] {
  return [...GROUPS[group].used, ...GROUPS[group].reserve];
}

// ---------------------------------------------------------------------------
// Ähnlichkeit: Tim/Timm, Lena/Lina, Ben/Benn, Frieda/Frida, Carl/Karl, Leah/Lea …

/** Vergleichsform eines Namens: klein, Umlaute ausgeschrieben, ähnliche Schreibweisen vereinheitlicht, Doppelbuchstaben einfach */
export function normalizeName(name: string): string {
  let s = name.toLowerCase().trim()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z]/g, "");
  s = s.replace(/ph/g, "f").replace(/th/g, "t").replace(/ck/g, "k").replace(/c/g, "k").replace(/tz/g, "z").replace(/y/g, "i").replace(/ie/g, "i");
  // Dehnungs-h nach Vokal (Leah, Noah, Sarah)
  s = s.replace(/([aeiou])h(?![aeiou])/g, "$1");
  return s.replace(/(.)\1+/g, "$1");
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = temp;
    }
  }
  return prev[b.length];
}

/**
 * Gelten zwei Namen als „gleich“? Gleiche Vergleichsform – oder, wenn beide mindestens 4 Buchstaben haben,
 * Vergleichsformen mit Abstand ≤ 1 (Lena/Lina, Paul/Paula, Luca/Lukas).
 */
export function similarNames(a: string, b: string): boolean {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const letters = (s: string) => s.replace(/[^\p{L}]/gu, "").length;
  if (letters(a) < 4 || letters(b) < 4) return false;
  return levenshtein(na, nb) <= 1;
}

/** Teile eines echten Namens bzw. Accountnamens („Anna-Lena Muster“, „Muster, Tim“, „tim.muster“) – ohne Initialen */
export function personNameTokens(fullName: string): string[] {
  return fullName.split(/[\s,.;_\-‐–/()]+/).map((part) => part.trim()).filter((part) => part.replace(/[^\p{L}]/gu, "").length >= 2);
}

/**
 * Welche fiktiven Namen dürfen nicht vorkommen, weil sie einem echten Namen (Vor-, Nach- oder Accountname eines
 * Klassenmitglieds bzw. einer Lehrkraft) gleichen oder ähneln? Ergebnis sortiert, nur Namen aus FICTIONAL_NAMES.
 */
export function blockedFictionalNames(realNames: Iterable<string>): string[] {
  const tokens = new Set<string>();
  for (const name of realNames) for (const token of personNameTokens(name)) tokens.add(token);
  const blocked: string[] = [];
  for (const fictional of FICTIONAL_NAMES.keys()) {
    for (const token of tokens) {
      if (similarNames(fictional, token)) { blocked.push(fictional); break; }
    }
  }
  return blocked.sort((a, b) => a.localeCompare(b, "de"));
}

// ---------------------------------------------------------------------------
// Ersetzen im Aufgabenobjekt

/** Genitiv: „Linas“, aber „Mats’“, „Max’“ (wie gen() in util-f6-k7) */
export const genitive = (name: string) => (/[sßxz]$/.test(name) ? name + "’" : name + "s");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const NAME_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(${[...FICTIONAL_NAMES.keys()].sort((a, b) => b.length - a.length).map(escape).join("|")})(’|'|s)?(?![\\p{L}\\p{N}])`,
  "gu",
);

/** Schlüssel, deren Strings keine Anzeigetexte sind (Typen, IDs, Terme/Gleichungen, Funktionsvorschriften) */
const SKIP_KEYS = new Set(["t", "gap", "kind", "key", "blockId", "context", "code", "mark", "fn", "answer", "term", "equation", "interval", "accept", "vars"]);

function collectStrings(node: unknown, out: string[]): void {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) for (const item of node) collectStrings(item, out);
  else if (node && typeof node === "object") for (const [key, value] of Object.entries(node)) if (!SKIP_KEYS.has(key)) collectStrings(value, out);
}

/** fiktive Namen, die in den Texten vorkommen (Grundform, auch aus dem Genitiv) */
export function namesInTask(task: unknown): Set<string> {
  const strings: string[] = [];
  collectStrings(task, strings);
  const found = new Set<string>();
  for (const text of strings) for (const match of text.matchAll(NAME_PATTERN)) found.add(match[1]);
  return found;
}

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Ersatz für die gesperrten Namen einer Aufgabe: gleiche Gruppe, nicht gesperrt, nicht schon in der Aufgabe, nicht zweimal
 * vergeben; bevorzugt gleicher Anfangsbuchstabe (Reihenfolgen wie Ali, Bea, Carl bleiben erhalten) und nicht ähnlich
 * zu anderen Namen der Aufgabe. Deterministisch (dieselbe Aufgabe → derselbe Ersatz).
 */
export function replacementsFor(present: ReadonlySet<string>, blocked: ReadonlySet<string>, salt = ""): Map<string, string> {
  const map = new Map<string, string>();
  const taken = new Set(present);
  const hit = [...present].filter((name) => blocked.has(name)).sort();
  for (const name of hit) {
    const group = FICTIONAL_NAMES.get(name)!;
    const fallbackGroups = group === "f" || group === "m" ? [group, "u" as const] : group === "adult-f" ? [group, "f" as const] : group === "adult-m" ? [group, "m" as const] : [group];
    const others = [...taken].filter((other) => other !== name);
    let choice: string | undefined;
    for (const g of fallbackGroups) {
      const seed = hashString(salt + "|" + name);
      const pool = [...namesOfGroup(g)];
      // feste, aber je Name verschiedene Reihenfolge
      const ordered = pool.map((candidate, i) => ({ candidate, rank: hashString(seed + ":" + i + candidate) })).sort((a, b) => a.rank - b.rank).map((e) => e.candidate);
      const allowed = ordered.filter((candidate) => !blocked.has(candidate) && !taken.has(candidate));
      const unlike = allowed.filter((candidate) => !others.some((other) => similarNames(candidate, other)));
      const sameInitial = (list: string[]) => list.find((candidate) => candidate[0] === name[0]);
      choice = sameInitial(unlike) ?? unlike[0] ?? sameInitial(allowed) ?? allowed[0];
      if (choice) break;
    }
    if (!choice) continue; // kein Ersatz frei (praktisch ausgeschlossen), dann bleibt der Name
    map.set(name, choice);
    taken.add(choice);
  }
  return map;
}

function replaceIn(text: string, map: ReadonlyMap<string, string>): string {
  return text.replace(NAME_PATTERN, (whole, name: string, suffix: string | undefined) => {
    const replacement = map.get(name);
    if (!replacement) return whole;
    return suffix ? genitive(replacement) : replacement;
  });
}

/** Kopie mit ersetzten Strings; gemeinsame Teilobjekte bleiben gemeinsam (Identität wie im Original) */
function rewrite(node: unknown, map: ReadonlyMap<string, string>, memo: Map<object, unknown>, skip = false): unknown {
  if (typeof node === "string") return skip ? node : replaceIn(node, map);
  if (!node || typeof node !== "object") return node;
  if (memo.has(node)) return memo.get(node);
  if (Array.isArray(node)) {
    const copy: unknown[] = [];
    memo.set(node, copy);
    for (const item of node) copy.push(rewrite(item, map, memo, skip));
    return copy;
  }
  const copy: Record<string, unknown> = {};
  memo.set(node, copy);
  for (const [key, value] of Object.entries(node)) copy[key] = rewrite(value, map, memo, skip || SKIP_KEYS.has(key));
  return copy;
}

/**
 * Ersetzt gesperrte fiktive Namen im ganzen Aufgabenobjekt (neues Objekt; ohne Treffer dasselbe Objekt).
 * key/blockId/level bleiben unverändert – Fingerabdruck und Statistik hängen nicht an der Anzeige.
 */
export function guardTask<T>(task: T, blocked: ReadonlySet<string> | readonly string[] | null | undefined): T {
  const set = blocked instanceof Set ? blocked as ReadonlySet<string> : new Set(blocked as readonly string[] | null | undefined ?? []);
  if (set.size === 0 || !task) return task;
  const present = namesInTask(task);
  if (![...present].some((name) => set.has(name))) return task;
  const salt = (task as { key?: unknown }).key;
  const map = replacementsFor(present, set, typeof salt === "string" ? salt : [...present].sort().join(","));
  if (map.size === 0) return task;
  return rewrite(task, map, new Map()) as T;
}

// ---------------------------------------------------------------------------
// Aktive Sperre auf diesem Gerät (Kind: aus /api/me; Lehrkraft: Klasse im Kontext). generateTask wendet sie an.

let active: ReadonlySet<string> = new Set();

export function setNameGuard(blocked: Iterable<string> | null | undefined): void {
  active = new Set(blocked ?? []);
}

export function activeNameGuard(): ReadonlySet<string> {
  return active;
}
