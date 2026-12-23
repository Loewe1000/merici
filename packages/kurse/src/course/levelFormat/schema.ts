/**
 * Das Levelformat: ein Level ist ein JSON-Dokument (`format: 1`), das Lehrkräfte und KI schreiben,
 * prüfen und weitergeben können. Die Typen unten sind die einzige Quelle: Aus ihnen entstehen die
 * TypeScript-Typen (`LevelDoc`), die JSON-Schema-Datei (docs/level.schema.json, `npm run levels:schema`)
 * und die Prüfung mit deutschen Meldungen (validate.ts). Beschreibung für Menschen: docs/LEVELFORMAT.md.
 */
import { z } from "zod";

export const FORMAT_VERSION = 1;

export const WELTEN = [
  "garten",
  "lager",
  "rakete",
  "turtle",
  "pixel",
  "musik",
  "kodier",
  "archiv",
  "automat",
  "haus",
  "netz",
  "ki",
  "kueche",
  "treibgut",
  "burg",
] as const;
export type Welt = (typeof WELTEN)[number];
export const FREMDWELTEN = WELTEN.filter((welt) => welt !== "garten") as Exclude<
  Welt,
  "garten"
>[];

/** Bedeutung der Zeichen einer Gartenkarte (`karte`). */
export const KARTENZEICHEN = {
  "~": "Wasser (nicht begehbar, außer eine Brücke wird gebaut)",
  ".": "Land",
  "#": "Fels (nicht begehbar)",
  "^": "Start, Nutrotto blickt nach oben (Norden)",
  ">": "Start, Nutrotto blickt nach rechts (Osten)",
  v: "Start, Nutrotto blickt nach unten (Süden)",
  "<": "Start, Nutrotto blickt nach links (Westen)",
  F: "Fahne (Ziel)",
  k: "Karotte",
  f: "Fahne mit Karotte",
  "=": "Schilfstelle: Wasserfeld mit Schilf am Ufer, auf dem `bauen()` eine Brücke legen darf",
  i: "Eis (begehbar; Nutrotto rutscht in Blickrichtung weiter, bis ein Hindernis oder ein Feld ohne Eis kommt)",
  "1": "Jungtier mit Nummer 1 (auf Land; die Ziffern 1 bis 9 sind die Nummern)",
  "2": "Jungtier mit Nummer 2",
  "3": "Jungtier mit Nummer 3",
  "4": "Jungtier mit Nummer 4",
  "5": "Jungtier mit Nummer 5",
  "6": "Jungtier mit Nummer 6",
  "7": "Jungtier mit Nummer 7",
  "8": "Jungtier mit Nummer 8",
  "9": "Jungtier mit Nummer 9",
  N: "Nest (auf Land; hier legt `ablegen()` die Jungtiere vom Rücken ab)",
  A: "Bau-Eingang A (jeder der Buchstaben A bis E steht genau zweimal: die beiden Eingänge eines Baus; die Richtung, in die sich jeder Eingang öffnet, steht in `baue`)",
  B: "Bau-Eingang B",
  C: "Bau-Eingang C",
  D: "Bau-Eingang D",
  E: "Bau-Eingang E",
  r: "Riegelrübe r (gehört zum Steintor R)",
  s: "Riegelrübe s (gehört zum Steintor S)",
  t: "Riegelrübe t (gehört zum Steintor T)",
  R: "Steintor R auf Land (kippt um, wenn die Rübe r gefressen wird)",
  S: "Steintor S auf Land (Rübe s)",
  T: "Steintor T auf Land (Rübe t)",
  X: "Steintor X über Wasser (Rübe r): kippt als Brücke",
  Y: "Steintor Y über Wasser (Rübe s)",
  Z: "Steintor Z über Wasser (Rübe t)",
} as const;

const text = (beschreibung: string) => z.string().describe(beschreibung);
const ganz = (beschreibung: string) => z.number().int().describe(beschreibung);

/** Beliebiger JSON-Wert, den das Programm lesen oder ausgeben kann. */
export type Wert = number | string | boolean | Wert[];
export const WertSchema: z.ZodType<Wert> = z.lazy(() =>
  z.union([z.number(), z.string(), z.boolean(), z.array(WertSchema)]),
);

export const PunktSchema = z
  .strictObject({
    x: ganz("Spalte, links = 0"),
    z: ganz("Zeile, oben = 0"),
  })
  .describe("Ein Feld der Gartenkarte");

export const ZielSchema = z
  .strictObject({
    position: z
      .union([PunktSchema, z.literal("start"), z.literal(false)])
      .optional()
      .describe(
        "Wo Nutrotto am Ende stehen muss: ein Feld, \"start\" oder false (egal)",
      ),
    direction: z
      .number()
      .int()
      .min(0)
      .max(3)
      .optional()
      .describe("Blickrichtung am Ende: 0 oben, 1 rechts, 2 unten, 3 links"),
    collected: z
      .union([z.number().int().min(0), z.literal("all")])
      .optional()
      .describe("Zahl der Karotten, die eingesammelt sein müssen, oder \"all\""),
    collectedPoints: z.array(PunktSchema).optional().describe("Felder, deren Karotten eingesammelt sein müssen"),
    variables: z
      .record(z.string(), WertSchema)
      .optional()
      .describe("Variablen mit den Werten, die sie am Ende haben müssen"),
    output: z
      .array(WertSchema)
      .optional()
      .describe("Ausgaben („gib … aus“), die das Programm in dieser Reihenfolge machen muss"),
    visited: z.array(PunktSchema).optional().describe("Felder, über die Nutrotto gelaufen sein muss"),
    built: z
      .union([z.array(PunktSchema), z.literal("all")])
      .optional()
      .describe("Felder mit gebauten Brücken oder \"all\""),
    activated: z
      .union([z.array(z.string()), z.literal("all")])
      .optional()
      .describe("Schalter (Ids), die betätigt sein müssen, oder \"all\""),
    serviced: z
      .union([z.array(z.string()), z.literal("all")])
      .optional()
      .describe("Stationen (Ids), die bedient sein müssen, oder \"all\""),
    cargo: z.number().int().optional().describe("Ladung, die Nutrotto am Ende trägt"),
    babiesInNest: z
      .union([z.number().int().min(0), z.literal("all")])
      .optional()
      .describe("Jungtiere, die am Ende im Nest sitzen müssen: eine Zahl oder \"all\""),
    nestOrder: z
      .literal("ascending")
      .optional()
      .describe("\"ascending\": die Jungtiere müssen in aufsteigender Nummer ins Nest gekommen sein"),
  })
  .describe("Was am Ende einer Runde gelten muss (Siegbedingung)");
export type Ziel = z.infer<typeof ZielSchema>;

export const AuflagenSchema = z
  .strictObject({
    types: z
      .array(z.string())
      .optional()
      .describe("Bausteine, die das Programm benutzen muss (z. B. \"while\", \"if\")"),
    maxBlocks: ganz("Höchstzahl der Blöcke").min(1).optional(),
    maxActions: ganz("Höchstzahl der ausgeführten Aktionen").min(1).optional(),
    commands: z
      .record(z.string(), z.number().int().min(0))
      .optional()
      .describe("Genaue Zahl bestimmter Befehle, z. B. {\"move\": 2}"),
    editLimit: ganz("Höchstzahl der Änderungen am Starter-Plan").min(0).optional(),
    minFunctions: ganz("Mindestzahl eigener Funktionen").min(0).optional(),
    minCalls: ganz("So oft muss eine eigene Funktion beim Lauf aufgerufen werden").min(1).optional(),
    parameter: z.boolean().optional().describe("Eine eigene Funktion braucht einen Parameter"),
    nested: z.boolean().optional().describe("Verschachtelte Schleifen oder Bedingungen sind Pflicht"),
    recursive: z.boolean().optional().describe("Eine Funktion muss sich selbst aufrufen"),
    startCalls: z.boolean().optional().describe("Die Aufrufe des Startprogramms laufen mit denselben Werten"),
    tragend: z
      .array(z.enum(["while", "for", "if", "change", "variable", "return"]))
      .optional()
      .refine((liste) => !liste || new Set(liste).size === liste.length, "Jedes Merkmal höchstens einmal")
      .describe(
        "Diese Bausteine müssen die Arbeit tragen, nicht nur vorkommen: Ohne sie löst das Programm die Aufgabe nicht, Schleifen laufen mindestens zweimal, eine Zählvariable wird gebraucht (\"while\", \"for\", \"if\", \"change\", \"variable\", \"return\")",
      ),
    extraRounds: ganz("Zahl versteckter Zufallsrunden, die zusätzlich geprüft werden")
      .min(0)
      .max(20)
      .optional(),
    authoredCases: z
      .boolean()
      .optional()
      .describe("Auch die selbst geschriebenen Runden zählen als Testfälle"),
    outputAfterCollection: z.boolean().optional().describe("Ausgabe erst nach dem Sammeln"),
    inputFlow: z.boolean().optional().describe("Die Eingaben müssen wirklich verarbeitet werden"),
  })
  .describe("Zusätzliche Auflagen an das Programm (nicht an die Welt)");
export type Auflagen = z.infer<typeof AuflagenSchema>;

export const ZufallSchema = z
  .strictObject({
    generator: text(
      "Name eines Zufallsgenerators der Welt, z. B. \"lager.zufall\" (Liste: docs/LEVELFORMAT.md, `npm run levels:check -- --generatoren`)",
    ),
    parameter: z
      .record(z.string(), z.unknown())
      .optional()
      .describe("Einstellungen des Generators; fehlende Werte füllt die Standardeinstellung"),
  })
  .describe("Zufall: Wie die Runde bei jedem Start neu entsteht");
export type Zufall = z.infer<typeof ZufallSchema>;

export const SchalterSchema = z.strictObject({
  id: text("Eindeutiger Name des Schalters, z. B. \"tor-1\""),
  position: PunktSchema.describe("Feld des Schalters"),
  tore: z.array(PunktSchema).describe("Felder der Tore, die der Schalter öffnet"),
});
export const StationSchema = z.strictObject({
  id: text("Eindeutiger Name der Station"),
  position: PunktSchema.describe("Feld der Station"),
  art: z.enum(["beacon", "garden", "pickup", "delivery"]).describe(
    "beacon = Leuchtfeuer, garden = Beet, pickup = Abholung, delivery = Lieferung",
  ),
  menge: ganz("Menge, die abgeholt oder geliefert wird").optional(),
});

export const RICHTUNGEN = ["N", "O", "S", "W"] as const;
export const BauSchema = z.strictObject({
  id: text("Buchstabe des Baus in der Karte, A bis E"),
  oeffnungen: z
    .array(z.enum(RICHTUNGEN))
    .length(2)
    .describe(
      "Richtung, in die sich die beiden Eingänge öffnen: N oben, O rechts, S unten, W links. Der erste Eintrag gehört zum Eingang, der in der Karte zuerst kommt (Zeile für Zeile, links vor rechts), der zweite zum anderen. Wer an einem Eingang herauskommt, schaut in dessen Richtung",
    ),
});
export type Bau = z.infer<typeof BauSchema>;

export const GartenRundeSchema = z
  .strictObject({
    name: text("Sprechender Name der Runde (erscheint, wenn sie scheitert)"),
    karte: z
      .array(z.string())
      .min(1)
      .describe(
        "Die Karte, eine Zeile je Eintrag, alle gleich lang. Zeichen: ~ Wasser, . Land, # Fels, ^ > v < Start mit Blickrichtung, F Fahne, k Karotte, f Fahne mit Karotte, = Schilfstelle (Wasserfeld mit Brückenplatz), i Eis, 1 bis 9 Jungtier mit Nummer, N Nest, A bis E Bau-Eingänge (je zwei), r s t Riegelrüben mit Steintor R S T (auf Land) oder X Y Z (über Wasser)",
      ),
    hoehen: z
      .array(z.string())
      .optional()
      .describe(
        "Höhenstufen der Felder (optional): gleich viele Zeilen und Spalten wie `karte`, je Feld eine Ziffer 0 bis 3 (eine Stufe ist ein halbes Feld hoch). Hinunter geht es mit einem Hüpfer über genau eine Stufe, hinauf nur durch einen Bau oder über die Rampe eines Steintors, das genau eine Stufe unter der Wand steht. Fehlt die Liste, ist alles Höhe 0",
      ),
    ziel: PunktSchema.optional().describe(
      "Fahne an einem Feld, das sich nicht in der Karte zeichnen lässt (z. B. Fahne am Start). Ersetzt F und f der Karte",
    ),
    karotten: z
      .array(PunktSchema)
      .optional()
      .describe("Karotten, wenn sich ihre Lage nicht in der Karte zeichnen lässt. Ersetzt k und f der Karte"),
    bruecken: z
      .array(PunktSchema)
      .optional()
      .describe("Schilfstellen: Wasserfelder, auf denen eine Brücke gebaut werden darf. Ersetzt = der Karte"),
    baue: z
      .array(BauSchema)
      .optional()
      .describe("Öffnungsrichtung der Bau-Eingänge: Pflicht für jeden Buchstaben A bis E, der in der Karte steht"),
    schalter: z.array(SchalterSchema).optional().describe("Schalter mit ihren Toren"),
    stationen: z.array(StationSchema).optional().describe("Stationen (Leuchtfeuer, Beete, Abholung, Lieferung)"),
    eingaben: z
      .array(WertSchema)
      .optional()
      .describe("Werte, die „nächste Eingabe“ nacheinander liefert"),
    startwerte: z
      .record(z.string(), WertSchema)
      .optional()
      .describe("Variablen, die zu Beginn schon gesetzt sind"),
    erwartet: ZielSchema.optional().describe(
      "Siegbedingung dieser Runde. Ohne Angabe: auf der Fahne stehen und alle Karotten sammeln, wenn es welche gibt",
    ),
    musterloesung: text(
      "Eigene Musterlösung nur dieser Runde (Python), wenn der Weg von der Karte abhängt",
    ).optional(),
  })
  .describe("Eine Welt des Gartens");
export type GartenRunde = z.infer<typeof GartenRundeSchema>;

export const WeltRundeSchema = z
  .strictObject({
    name: text("Sprechender Name der Runde").optional(),
    setup: z
      .record(z.string(), z.unknown())
      .describe(
        "Die Welt dieser Runde. Die Felder hängen von der Welt ab (siehe Abschnitt der Welt in docs/LEVELFORMAT.md und level.schema.json)",
      ),
    zufall: ZufallSchema.nullable()
      .optional()
      .describe("Zufall nur für diese Runde; null = die Runde bleibt fest, auch wenn das Level `zufall` hat"),
  })
  .describe("Eine Runde einer Welt außerhalb des Gartens");
export type WeltRunde = z.infer<typeof WeltRundeSchema>;

const SqlWertSchema = z.union([z.number(), z.string(), z.null()]);
/**
 * Eigene Tabellen für das Archiv (`setup.database` einer Archiv-Runde). NOCH NICHT SPIELBAR: Die Welt
 * baut ihre Datenbank bisher nur aus dem `seed` der Naturstation. Das Format steht fest, damit Level
 * schon so geschrieben werden können; die Prüfung meldet es, bis `archiv.create` es liest (siehe docs/LEVELFORMAT.md).
 * Versteckte Varianten sind weitere Runden mit anderen Daten und derselben `reference`.
 */
export const DatenbankSchema = z
  .strictObject({
    tables: z
      .array(
        z.strictObject({
          name: text("Tabellenname, z. B. \"tiere\""),
          columns: z.array(z.string()).min(1).describe("Spaltennamen"),
          rows: z.array(z.array(SqlWertSchema)).describe("Zeilen; jede Zeile hat so viele Werte wie Spalten (Zahl, Text oder null)"),
          primaryKey: text("Spalte des Primärschlüssels").optional(),
          foreignKeys: z
            .array(
              z.strictObject({
                column: text("Spalte dieser Tabelle"),
                references: z.strictObject({ table: z.string(), column: z.string() }),
              }),
            )
            .optional()
            .describe("Fremdschlüssel (werden den Kindern angezeigt)"),
        }),
      )
      .min(1),
  })
  .describe("Eigene Datenbank für eine Archiv-Runde (noch nicht spielbar)");
export type ArchivDatenbank = z.infer<typeof DatenbankSchema>;

export const PruefungSchema = z
  .strictObject({
    prompt: text("Die Frage zum Verständnis"),
    answer: text("Die richtige Antwort"),
    distractors: z
      .array(text("Eine falsche, aber verlockende Antwort"))
      .min(1)
      .max(3)
      .describe("Falsche Antworten"),
    explanation: text("Warum die richtige Antwort stimmt"),
    misconception: text("Die Fehlvorstellung hinter den falschen Antworten"),
  })
  .describe("Die Verständnisfrage am Ende (drei Antworten, die richtige wechselt die Stelle)");
export type Pruefung = z.infer<typeof PruefungSchema>;

export const ID_MUSTER = /^[a-z0-9][a-z0-9-]{1,63}$/;

const gemeinsam = {
  format: z.literal(FORMAT_VERSION).describe("Version des Formats, immer 1"),
  id: z
    .string()
    .regex(ID_MUSTER, "kleine Buchstaben, Ziffern und Bindestriche, 2 bis 64 Zeichen")
    .describe("Eindeutiger Name des Levels, z. B. \"gartenweg-mit-bruecke\""),
  title: text("Titel als Handlung, z. B. \"Brücken bauen\""),
  subtitle: text("Untertitel (Konzept in einem Satz); ohne Angabe gilt `concept`").optional(),
  description: text(
    "Aufgabentext für die Kinder (60 bis 400 Zeichen): Was ist das Ziel, was gilt?",
  ),
  concept: text("Das Lernziel in wenigen Worten, z. B. \"Schleife mit Zähler\""),
  difficulty: z.number().int().min(1).max(5).describe("1 sehr leicht bis 5 sehr schwer"),
  rolle: z
    .enum(["kern", "transfer", "herausforderung"])
    .optional()
    .describe("Kern-Level, Transfer oder Herausforderung (Standard: kern)"),
  version: ganz("Inhaltsversion; bei inhaltlicher Änderung erhöhen").min(1).optional(),
  basedOn: z
    .strictObject({
      id: text("Id des Levels, von dem dieses eine Kopie ist"),
      version: ganz("Version des Originals bei der Kopie").optional(),
    })
    .optional()
    .describe("Von welchem Level dieses abgeleitet ist"),
  sprache: z
    .enum(["python", "sql", "automat"])
    .optional()
    .describe(
      "Sprache von `starter` und `solution`: python (Standard), sql (nur Archiv) oder automat (Automat als JSON)",
    ),
  blocks: z
    .array(z.string())
    .min(1)
    .describe(
      "Vorrat: die Befehle, Sensoren und Sprachbausteine, die angeboten werden (Namen wie move, left, repeat, if, while, set, math, grab …)",
    ),
  ablenker: z
    .array(z.string())
    .max(2)
    .optional()
    .describe("Bausteine aus `blocks`, die bewusst überflüssig sind (höchstens zwei)"),
  maxBloecke: ganz("Höchstzahl der Blöcke im Programm").min(1).optional(),
  schrittgrenze: ganz("Programmschritte bis zum Abbruch (Standard 1000 im Garten, 3000 sonst)")
    .min(10)
    // 60000: Training des Perzeptrons im KI-Labor (mehrere Epochen über alle Datensätze)
    .max(60000)
    .optional(),
  starter: text("Vorgegebener Anfang des Programms (in `sprache`); leer lassen für ein leeres Feld").optional(),
  solution: text("Die Musterlösung (in `sprache`); sie muss jede Runde lösen"),
  hint: text("Kurzer Hinweis, der beim ersten Steckenbleiben hilft").optional(),
  tips: z
    .array(text("Ein Tipp"))
    .length(3, { message: "Es braucht genau 3 Tipps (von vage bis konkret)" })
    .describe("Drei Tipps, vom Allgemeinen zum Konkreten; keiner darf die Lösung verraten"),
  check: PruefungSchema.optional(),
  requirements: AuflagenSchema.optional(),
  kriterien: z
    .array(z.string())
    .optional()
    .describe("Bewertungsraster für Lehrkräfte: woran man ein gutes Programm erkennt (nicht für Kinder)"),
  optimaleSchritte: ganz("Länge der Musterlösung in Aktionen (wird sonst gemessen)").min(0).optional(),
  zufall: ZufallSchema.optional().describe(
    "Wie die Runden bei jedem Start neu gewürfelt werden. Im Garten ersetzt es die Karte, in den anderen Welten wird es auf jede Runde angewandt, die nicht eigenes `zufall` hat",
  ),
};

export const GartenLevelSchema = z.strictObject({
  ...gemeinsam,
  welt: z.literal("garten").describe("Die Welt des Levels"),
  nurSicht: z
    .boolean()
    .optional()
    .describe(
      "Im Dunkeln: Die Kinder sehen nur Nutrottos Sicht (Ich-Perspektive), keine Übersicht und keine Karte als Text, bis das Level geschafft ist. Das Programm muss auf die Welt reagieren, darum braucht das Level mehrere Runden, die alle geprüft werden (`zufall` oder `requirements.authoredCases`)",
    ),
  runden: z
    .array(GartenRundeSchema)
    .min(1)
    .max(12)
    .describe("Die Welten des Levels. Alle werden geprüft; die erste sieht das Kind zuerst"),
});
export const WeltLevelSchema = z.strictObject({
  ...gemeinsam,
  welt: z
    .enum(["lager", "rakete", "turtle", "pixel", "musik", "kodier", "archiv", "automat", "haus", "netz", "ki", "kueche", "treibgut", "burg"])
    .describe("Die Welt des Levels"),
  erwartet: ZielSchema.optional().describe(
    "Zusätzliche Siegbedingung über Variablen und Ausgaben (selten; die Welt hat ihre eigenen Ziele im `setup`)",
  ),
  eingaben: z
    .array(WertSchema)
    .optional()
    .describe("Werte, die „nächste Eingabe“ nacheinander liefert (für alle Runden)"),
  runden: z
    .array(WeltRundeSchema)
    .min(1)
    .max(12)
    .describe("Die Runden des Levels. Alle werden geprüft; die erste sieht das Kind zuerst"),
});

export const LevelDocSchema = z.discriminatedUnion("welt", [GartenLevelSchema, WeltLevelSchema]);
export type GartenLevel = z.infer<typeof GartenLevelSchema>;
export type WeltLevel = z.infer<typeof WeltLevelSchema>;
export type LevelDoc = z.infer<typeof LevelDocSchema>;
