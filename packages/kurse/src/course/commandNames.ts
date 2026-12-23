/**
 * Befehlssprache: Alle Befehle, Sensoren und eingebauten Funktionen der Lernsprache haben einen deutschen und einen
 * englischen Namen. Intern (im Programm-Baum, in Blöcken, in der Engine) gilt der englische camelCase-Name als
 * kanonisch. Deutsch ist die Voreinstellung der Anzeige; der Parser akzeptiert immer beide Sprachen.
 *
 *   JavaScript: camelCase     (`wegFreiVorne()`),  Python: snake_case (`weg_frei_vorne()`)
 *   nur ASCII:  ä→ae, ö→oe, ü→ue, ß→ss
 *
 * Python-Schlüsselwörter (if, while, def, …) bleiben Python. `range`, `append` und `push` gehören zur Sprache
 * Python bzw. JavaScript und bleiben unverändert.
 */
export type CommandLanguage = "de" | "en";
export type CodeLanguage = "javascript" | "python";
export const COMMAND_LANGUAGES: readonly CommandLanguage[] = ["de", "en"];
export const COMMAND_LANGUAGE_LABEL: Record<CommandLanguage, string> = {
  de: "Deutsch",
  en: "Englisch",
};

let current: CommandLanguage = "de";
const listeners = new Set<() => void>();
/** Die Befehlssprache, in der Code angezeigt und erzeugt wird, wenn nichts anderes angegeben ist. */
export const getCommandLanguage = (): CommandLanguage => current;
export function setCommandLanguage(language: CommandLanguage) {
  const next = language === "en" ? "en" : "de";
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}
export function subscribeCommandLanguage(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Die gemerkte Wahl eines Kontos (je Gerät und Konto), wie andere Voreinstellungen im Browser. */
const storageKey = (userId: string | undefined) =>
  `nutrotto:${userId ?? "guest"}:commandLanguage`; // Speicher-Schlüssel: alter Name aus Kompatibilität
export function readCommandLanguage(
  userId: string | undefined,
  storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage,
): CommandLanguage {
  try {
    const value = storage?.getItem(storageKey(userId));
    return value === "en" ? "en" : "de";
  } catch {
    return "de";
  }
}
export function writeCommandLanguage(
  userId: string | undefined,
  language: CommandLanguage,
  storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage,
) {
  try {
    storage?.setItem(storageKey(userId), language);
  } catch {
    /* Ohne Speicher gilt die Wahl nur für diese Sitzung. */
  }
}
export const isCommandLanguage = (value: unknown): value is CommandLanguage =>
  value === "de" || value === "en";

/** Welche Welt einen Namen kennt. „sprache“ gilt überall, „garten“ in Nutrottos Garten, sonst die Welt-ID. */
export type NameWorld =
  | "sprache"
  | "garten"
  | "lager"
  | "rakete"
  | "turtle"
  | "pixel"
  | "musik"
  | "kodier"
  | "werkstatt"
  | "archiv"
  | "automat"
  | "haus"
  | "netz"
  | "ki"
  | "kueche"
  | "kitz"
  | "treibgut";

/** [englischer camelCase-Name, deutscher camelCase-Name]; Python leitet beide mit snake_case ab. */
const TABLE: Record<NameWorld, [string, string][]> = {
  sprache: [
    ["read", "naechsteEingabe"],
    ["write", "ausgeben"],
    ["length", "laengeVon"],
    ["item", "listeneintrag"],
    ["number", "zahlAusText"],
    ["textPart", "teiltext"],
  ],
  garten: [
    ["move", "vorwaerts"],
    ["left", "links"],
    ["right", "rechts"],
    ["collect", "sammeln"],
    ["build", "bauen"],
    ["interact", "benutzen"],
    ["putDown", "ablegen"],
    ["frontClear", "wegFreiVorne"],
    ["carrotAhead", "karotteVorne"],
    ["atGoal", "amZiel"],
    ["waterAhead", "wasserVorne"],
    ["switchAhead", "schalterVorne"],
    ["stationAhead", "stationVorne"],
    ["iceAhead", "eisVorne"],
    ["rockAhead", "felsVorne"],
    ["gateClosedAhead", "torZuVorne"],
    ["edgeAhead", "kanteVorne"],
    ["wallAhead", "wandVorne"],
    ["carrotHere", "karotteHier"],
    ["turnipHere", "ruebeHier"],
    ["babyHere", "jungtierHier"],
    ["nestHere", "nestHier"],
    ["burrowHere", "bauHier"],
    ["babyNumber", "jungtierNummer"],
    ["backCount", "rueckenAnzahl"],
    ["collected", "gesammelteKarotten"],
  ],
  lager: [
    ["armLeft", "armLinks"],
    ["armRight", "armRechts"],
    ["grab", "greifen"],
    ["drop", "absetzen"],
    ["swap", "tauschen"],
    ["armBack", "armZumHilfsregal"],
    ["armFront", "armZumRegal"],
    ["towerEnter", "turmEinfahren"],
    ["towerLeft", "turmLinksUnten"],
    ["towerRight", "turmRechtsUnten"],
    ["towerUp", "turmNachOben"],
    ["placeNode", "knotenAblegen"],
    ["towerExit", "turmVerlassen"],
    ["crateValue", "zahlUnterArm"],
    ["slotEmpty", "platzLeer"],
    ["heldValue", "zahlImGreifer"],
    ["armPosition", "armPosition"],
    ["slotCount", "anzahlPlaetze"],
    ["crateAt", "zahlAufPlatz"],
    ["stackHeight", "kistenAufStapel"],
    ["stackTop", "obersteZahl"],
    ["beltFront", "vordersteZahlAmBand"],
    ["beltLength", "kistenAufBand"],
    ["armRow", "armReihe"],
    ["auxAt", "zahlHintenAufPlatz"],
    ["crateTag", "kistenKennung"],
    ["nodeValue", "zahlImKnoten"],
    ["nodeAt", "zahlInKnoten"],
    ["hasLeft", "linkesKindBelegt"],
    ["hasRight", "rechtesKindBelegt"],
    ["atRoot", "anDerWurzel"],
    ["slotMiddle", "mitteVon"],
  ],
  rakete: [
    ["fly", "fliegen"],
    ["steerLeft", "linksLenken"],
    ["steerRight", "rechtsLenken"],
    ["asteroidAhead", "asteroidVoraus"],
    ["asteroidLeft", "asteroidLinksVoraus"],
    ["asteroidRight", "asteroidRechtsVoraus"],
    ["lane", "spurDerRakete"],
    ["rowsLeft", "reihenBisStation"],
    ["underway", "nochUnterwegs"],
    ["docked", "stationErreicht"],
    ["starsCollected", "gesammelteSterne"],
    ["stationLane", "spurDerStation"],
    ["alphabet", "alphabet"],
  ],
  turtle: [
    ["forward", "gehe"],
    ["turnLeft", "dreheLinks"],
    ["turnRight", "dreheRechts"],
    ["penUp", "stiftHeben"],
    ["penDown", "stiftSenken"],
    ["penColor", "stiftFarbe"],
    ["roomFor", "platzFuer"],
    ["heading", "blickrichtung"],
    ["penIsDown", "stiftUnten"],
    ["turtleX", "xPosition"],
    ["turtleY", "yPosition"],
  ],
  pixel: [
    ["goUp", "nachOben"],
    ["goDown", "nachUnten"],
    ["goLeft", "nachLinks"],
    ["goRight", "nachRechts"],
    ["nextField", "zumNaechstenFeld"],
    ["paint", "malen"],
    ["erase", "loeschen"],
    ["fieldNumber", "zahlAufFeld"],
    ["isMarked", "feldMarkiert"],
    ["fieldColour", "feldFarbe"],
    ["column", "spalte"],
    ["row", "zeile"],
    ["canvasWidth", "leinwandBreite"],
    ["canvasHeight", "leinwandHoehe"],
  ],
  musik: [
    ["play", "spiele"],
    ["rest", "pause"],
    ["drum", "trommel"],
    ["setInstrument", "instrument"],
    ["setVolume", "lautstaerke"],
    ["playCard", "spieleKarte"],
    ["bar", "takt"],
    ["beat", "schlag"],
    ["isAccent", "istBetont"],
    ["isUnaccented", "istUnbetont"],
    ["cardHasNotes", "karteHatNoten"],
  ],
  kodier: [
    ["toggleSwitch", "schalte"],
    ["setBit", "setzeBit"],
    ["allOff", "alleAus"],
    ["targetNumber", "zielZahl"],
    ["bitIsOn", "bitAn"],
    ["switchCount", "stellenAnzahl"],
    ["displayedNumber", "anzeige"],
  ],
  werkstatt: [
    ["showText", "gibAus"],
    ["targetValue", "auftragsZahl"],
    ["klarBuchstaben", "klarBuchstaben"],
    ["codeBuchstaben", "codeBuchstaben"],
    ["code", "code"],
  ],
  // SQL bleibt SQL; die Abfrage ist ein Dokument, kein Befehl der Lernsprache.
  archiv: [],
  automat: [
    ["nextSymbol", "bandWeiter"],
    ["accept", "akzeptieren"],
    ["reject", "ablehnen"],
    ["emit", "ausgabe"],
    ["symbol", "zeichen"],
    ["hasSymbol", "bandHatZeichen"],
  ],
  haus: [
    ["lampOn", "lampeAn"],
    ["lampOff", "lampeAus"],
    ["heaterOn", "heizungAn"],
    ["heaterOff", "heizungAus"],
    ["windowOpen", "fensterAuf"],
    ["windowClose", "fensterZu"],
    ["alarmOn", "alarmAn"],
    ["alarmOff", "alarmAus"],
    ["showValue", "zeige"],
    ["displayText", "zeigeText"],
    ["nextTick", "warte"],
    ["temperature", "temperatur"],
    ["brightness", "helligkeit"],
    ["motion", "bewegung"],
    ["doorOpen", "tuerOffen"],
    ["raining", "regen"],
    ["hour", "uhrzeit"],
    ["dayRunning", "tagLaeuft"],
  ],
  netz: [
    ["routePacket", "weiterleiten"],
    ["floodPacket", "anAlleWeiterleiten"],
    ["dropPacket", "verwerfen"],
    ["nextPacket", "naechstesPaket"],
    ["sendPacket", "paketSenden"],
    ["askAgain", "nachfordern"],
    ["ackPacket", "bestaetigen"],
    ["askDns", "dnsFragen"],
    ["askServer", "anfragen"],
    ["cacheStore", "imCacheMerken"],
    ["replyWith", "antworten"],
    ["packetWaiting", "paketDa"],
    ["packetTarget", "ziel"],
    ["packetFrom", "absender"],
    ["packetNo", "nummer"],
    ["packetData", "inhalt"],
    ["netPart", "netzanteil"],
    ["hostPart", "geraeteteil"],
    ["routeCount", "routenAnzahl"],
    ["routeNet", "netzDerRoute"],
    ["inPort", "eingang"],
    ["dnsResult", "dnsAntwort"],
    ["serverResult", "antwort"],
    ["cacheHas", "imCache"],
    ["cacheGet", "ausCache"],
    ["requestWaiting", "anfrageDa"],
    ["requested", "gefragt"],
    ["hasEntry", "gespeichert"],
    ["entryOf", "nachschlagen"],
    ["packetTotal", "paketeGesamt"],
    ["clockHour", "stunde"],
    ["clockTime", "paketZeit"],
    ["isEncrypted", "verschluesselt"],
    ["packetTtl", "ttl"],
    ["valueCount", "anzahlZahlen"],
    ["valueAt", "zahlImPaket"],
    ["checksum", "pruefsumme"],
    ["ackReceived", "quittungDa"],
  ],
  ki: [
    ["rowCount", "anzahlDaten"],
    ["feature", "merkmal"],
    ["classOf", "klasse"],
    ["testRowCount", "anzahlTest"],
    ["testFeature", "testMerkmal"],
    ["testClassOf", "testKlasse"],
    ["assignClass", "ordneZu"],
    ["markRow", "markiere"],
    ["showLine", "zeigeGerade"],
  ],
  kueche: [
    ["cook", "mache"],
    ["turnOn", "starte"],
    ["waitMinutes", "warte"],
    ["waitUntil", "warteAuf"],
    ["serve", "serviere"],
    ["sayMinute", "sageDauer"],
    ["clockMinute", "uhr"],
    ["isReady", "fertig"],
    ["minutesLeft", "restzeit"],
    ["hobFree", "herdFrei"],
    ["durationOf", "dauer"],
  ],
  kitz: [
    ["flyTo", "fliegeZu"],
    ["placeFlag", "markiere"],
    ["landDrone", "lande"],
    ["climbUp", "steige"],
    ["descend", "sinke"],
    ["heat", "waerme"],
    ["battery", "akku"],
    ["droneColumn", "spalte"],
    ["droneRow", "reihe"],
    ["fieldColumns", "spalten"],
    ["fieldRows", "reihen"],
  ],
  treibgut: [
    ["grasp", "greife"],
    ["scoop", "kescher"],
    ["moveUp", "hoch"],
    ["moveDown", "runter"],
    ["holdStill", "warte"],
    ["tryNumber", "probiere"],
    ["answerNote", "liesVor"],
    ["craft", "baue"],
    ["sailTo", "fahre"],
    ["notePut", "tafelSchreiben"],
    ["riverClock", "uhr"],
    ["myLane", "bahn"],
    ["drifts", "kommt"],
    ["barrelColumn", "fassSpalte"],
    ["barrelLane", "fassBahn"],
    ["barrelDirection", "fassRichtung"],
    ["noteGet", "tafel"],
    ["chestCount", "kisten"],
    ["chestMax", "hoechsteZahl"],
    ["wasOpen", "istOffen"],
    ["wasTooSmall", "zuKlein"],
    ["noteCount", "post"],
    ["noteText", "zettel"],
    ["orderName", "bestellung"],
    ["recipe", "rezept"],
    ["stockOf", "vorrat"],
    ["raftPlace", "ort"],
    ["raftGoal", "ziel"],
    ["neighbours", "nachbarn"],
  ],
};

export const snake = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

export interface NameEntry {
  world: NameWorld;
  /** Englischer camelCase-Name (kanonisch, so steht er im Programm-Baum). */
  en: string;
  /** Deutscher camelCase-Name. */
  de: string;
}
export const NAME_ENTRIES: NameEntry[] = (
  Object.entries(TABLE) as [NameWorld, [string, string][]][]
).flatMap(([world, rows]) => rows.map(([en, de]) => ({ world, en, de })));

/** Der angezeigte Name einer Sache in einer Code-Sprache und Befehlssprache. */
const spell = (camel: string, code: CodeLanguage) =>
  code === "python" ? snake(camel) : camel;

const byEnglish = new Map(NAME_ENTRIES.map((entry) => [entry.en, entry]));
/** Alte englische Nebennamen, die der Parser weiter versteht (nur Eingabe). */
const ENGLISH_ALIASES: Record<string, string> = { onCarrot: "carrotAhead" };

/** `front_clear` → `frontClear`; camelCase bleibt. */
export const camelOf = (name: string) =>
  name.includes("_")
    ? name.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
    : name;

/** Der Name eines kanonischen (englischen camelCase) Namens in der gewünschten Sprache. */
export function codeName(
  canonical: string,
  code: CodeLanguage,
  language: CommandLanguage = current,
): string {
  const entry = byEnglish.get(canonical);
  return spell(entry && language === "de" ? entry.de : canonical, code);
}

const inWorld = (entry: NameEntry, universe: string | undefined) =>
  entry.world === "sprache" ||
  universe === undefined ||
  entry.world === (universe === "garten" ? "garten" : universe);

/**
 * Jede bekannte Schreibweise (deutsch/englisch, camelCase/snake_case) → Einträge und Sprache. Dieselbe Schreibweise kann in
 * verschiedenen Welten Verschiedenes bedeuten („warte“ im Smarthaus und in der Küche); ohne Welt gilt der erste Eintrag.
 */
type Form = { entry: NameEntry; language: CommandLanguage };
const forms = new Map<string, Form[]>();
for (const entry of NAME_ENTRIES) {
  for (const form of [entry.en, snake(entry.en)])
    forms.set(form, [{ entry, language: "en" }, ...(forms.get(form) ?? []).filter((f) => f.entry !== entry)]);
  for (const form of [entry.de, snake(entry.de)]) {
    const liste = forms.get(form) ?? [];
    if (!liste.some((f) => f.entry === entry)) forms.set(form, [...liste, { entry, language: "de" }]);
  }
}
for (const [alias, canonical] of Object.entries(ENGLISH_ALIASES))
  for (const form of [alias, snake(alias)])
    forms.set(form, [{ entry: byEnglish.get(canonical)!, language: "en" }]);
const formIn = (name: string, universe: string | undefined): Form | undefined =>
  forms.get(name)?.find((f) => inWorld(f.entry, universe));

/** Einzelne Wörter („links“, „row“) sind auch gewöhnliche Variablennamen; sie zählen nur mit folgender Klammer. */
const isWeak = (form: string) => !/[A-Z_]/.test(form);

/** Alle bekannten Namen einer Welt (beide Sprachen, beide Schreibweisen), für Rechtschreibhilfen. */
export function knownNames(
  universe: string | undefined,
): { canonical: string; name: string; language: CommandLanguage; code: CodeLanguage }[] {
  const out: ReturnType<typeof knownNames> = [];
  for (const entry of NAME_ENTRIES) {
    if (!inWorld(entry, universe)) continue;
    for (const code of ["javascript", "python"] as const) {
      out.push({ canonical: entry.en, name: spell(entry.en, code), language: "en", code });
      if (entry.de !== entry.en)
        out.push({ canonical: entry.en, name: spell(entry.de, code), language: "de", code });
    }
  }
  return out;
}

type Token =
  | { kind: "skip"; text: string; literal?: boolean }
  | { kind: "name"; text: string; end: number };

/** Zerlegt Quelltext in Namen und Überspringbares (Texte, Kommentare, Zahlen). */
function tokenize(source: string, code: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  const pattern =
    code === "python"
      ? /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|#[^\n]*)|([0-9][A-Za-z0-9_.]*)|([A-Za-z_][A-Za-z_0-9]*)/g
      : /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|([0-9][A-Za-z0-9_.]*)|([A-Za-z_$][A-Za-z_0-9$]*)/g;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const index = match.index!;
    if (index > last) tokens.push({ kind: "skip", text: source.slice(last, index) });
    if (match[3] !== undefined)
      tokens.push({ kind: "name", text: match[3], end: index + match[3].length });
    else tokens.push({ kind: "skip", text: match[0], literal: true });
    last = index + match[0].length;
  }
  if (last < source.length) tokens.push({ kind: "skip", text: source.slice(last) });
  return tokens;
}

/** Ersetzt die Namen im Quelltext; `pick` gibt den neuen Namen oder undefined (unverändert). */
function rewrite(
  source: string,
  code: CodeLanguage,
  pick: (name: string, followedByParen: boolean) => string | undefined,
): string {
  let out = "";
  let previous = "";
  for (const token of tokenize(source, code)) {
    if (token.kind === "skip") {
      out += token.text;
      // Texte, Kommentare und Zahlen sind abgeschlossen: Ein Punkt an ihrem Ende („# Hallo.“) gehört nicht zum nächsten Namen.
      if (token.literal) previous = "a";
      else if (token.text.trim()) previous = token.text.trim().slice(-1);
      continue;
    }
    out += (previous === "." ? undefined : pick(token.text, source[token.end] === "(")) ?? token.text;
    previous = "a";
  }
  return out;
}

/**
 * Wandelt Quelltext mit deutschen Namen in die kanonische (englische) Schreibweise, bevor er geparst wird.
 * Zeilen und Spalten bleiben gleich. Nur Namen der Welt (`universe`) werden erkannt; Texte, Kommentare und
 * Namen hinter einem Punkt bleiben unberührt, einzelne Wörter („links“) zählen nur mit folgender Klammer.
 */
export function normalizeSource(
  source: string,
  code: CodeLanguage,
  universe?: string,
): string {
  // Wer einen Namen selbst definiert („def zeichen(…)“), meint damit die eigene Funktion.
  const own = new Set(
    [...source.matchAll(/\b(?:def|function)\s+([A-Za-z_][A-Za-z_0-9]*)/g)].map((m) => m[1]),
  );
  return rewrite(source, code, (name, paren) => {
    const hit = formIn(name, universe);
    if (!hit || hit.language !== "de" || own.has(name))
      return undefined;
    if (isWeak(name) && !paren) return undefined;
    return spell(hit.entry.en, code);
  });
}

/**
 * Zeigt Quelltext in einer Befehlssprache: kanonische und deutsche Namen (auch die der anderen Code-Sprache)
 * werden in die gewünschte Sprache gesetzt; die Schreibweise richtet sich nach `code`.
 */
export function translateNames(
  source: string,
  code: CodeLanguage,
  language: CommandLanguage = current,
  universe?: string,
): string {
  return rewrite(source, code, (name, paren) => {
    const hit = formIn(name, universe);
    if (!hit) return undefined;
    if (isWeak(name) && !paren) return undefined;
    return codeName(hit.entry.en, code, language);
  });
}

/**
 * Fließtext einer Aufgabe oder Meldung: Namen mit Klammer (`move()`, `front_clear()`, `weg_frei_vorne()`) erscheinen
 * in der Befehlssprache; die Schreibweise (snake_case oder camelCase) bleibt, wie sie im Text steht.
 */
export function localizeText(
  text: string,
  language: CommandLanguage = current,
  universe?: string,
): string {
  if (!text || !text.includes("(")) return text;
  return text.replace(/\b([A-Za-z][A-Za-z0-9_]*)(?=\()/g, (whole, name: string) => {
    const hit = formIn(name, universe);
    if (!hit) return whole;
    return codeName(hit.entry.en, name.includes("_") ? "python" : "javascript", language);
  });
}
