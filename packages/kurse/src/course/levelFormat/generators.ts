/**
 * Zufallsgeneratoren je Welt, mit Namen und Parameterbeschreibung. Ein Level verweist nur auf den Namen
 * und die Einstellungen (`zufall: { generator, parameter }`); der Code der Welt bleibt Code.
 * Jeder Parameter hat ein deutsches Etikett und Grenzen, damit eine Oberfläche („Zufall einstellen“)
 * daraus ein Formular bauen und die Prüfung die Werte kontrollieren kann.
 *
 * Zwei Arten:
 *  - `setup`: Welten außerhalb des Gartens. Der Generator trägt die Zufallsregel in das `setup` der Runde
 *    ein (`setup.random`); gewürfelt wird von der Welt selbst (`universe.vary`).
 *  - `karte`: Garten. Der Generator liefert bei jedem Weltschlüssel eine Karte (`Round`); die Musterlösung
 *    des Levels muss sie lösen (außer `eigeneLoesung`, dann bringt der Generator sie mit).
 */
import { gardenGenerators } from "../gardenGenerators.ts";
import { lay, type Ctx, type Round } from "../gardenRounds.ts";
import { kanonisch } from "./json.ts";

/** Die eingebauten Welt-Generatoren der Gartenlevel, bevor eigene Level eigene eintragen. */
const EINGEBAUT = { ...gardenGenerators };
import type { Welt } from "./schema.ts";

export type ParamWert = number | string | boolean | (number | string)[];

interface ParamBasis {
  key: string;
  /** Deutsches Etikett für das Formular. */
  label: string;
  hilfe?: string;
  /** Ohne Angabe wird der Parameter weggelassen (Standard der Welt). */
  optional?: boolean;
}
export type ParamSpec =
  | (ParamBasis & { art: "ganzzahl"; min: number; max: number; standard: number })
  | (ParamBasis & { art: "dezimal"; min: number; max: number; schritt: number; standard: number })
  | (ParamBasis & { art: "bereich"; min: number; max: number; standard: [number, number] })
  | (ParamBasis & { art: "ja-nein"; standard: boolean })
  | (ParamBasis & { art: "auswahl"; auswahl: { wert: string | number; label: string }[]; standard: string | number })
  | (ParamBasis & { art: "mehrfach"; auswahl: { wert: string | number; label: string }[]; standard: (string | number)[] })
  | (ParamBasis & { art: "text"; standard: string; muster?: string; musterHilfe?: string });

export type Parameter = Record<string, ParamWert>;
type Setup = Record<string, unknown>;

interface GeneratorBasis {
  /** z. B. "lager.zufall" */
  name: string;
  welt: Welt;
  label: string;
  beschreibung: string;
  /** Was das Setup der Runde mitbringen muss, damit der Generator sinnvoll ist. */
  voraussetzung?: string;
  parameter: ParamSpec[];
}
export interface SetupGenerator extends GeneratorBasis {
  typ: "setup";
  anwenden(setup: Setup, parameter: Parameter): Setup;
  /** Gegenstück zu `anwenden`: Einstellungen aus einer fertigen Zufallsregel, oder null, wenn sie sich nicht abbilden lässt. */
  lesen(setup: Setup): Parameter | null;
}
export type RundeOhneLoesung = Omit<Round, "solution"> & { solution?: Round["solution"] };
export interface KartenGenerator extends GeneratorBasis {
  typ: "karte";
  /** Der Generator bringt zu jeder Karte die Musterlösung selbst mit (nur Übernahmen eingebauter Level). */
  eigeneLoesung?: boolean;
  runde(parameter: Parameter, ctx: Ctx): RundeOhneLoesung;
}
export type GeneratorDef = SetupGenerator | KartenGenerator;

const zahl = (min: number, max: number, standard: number, key: string, label: string, hilfe?: string): ParamSpec => ({
  key,
  label,
  hilfe,
  art: "ganzzahl",
  min,
  max,
  standard,
});
const bereich = (
  min: number,
  max: number,
  standard: [number, number],
  key: string,
  label: string,
  hilfe?: string,
): ParamSpec => ({ key, label, hilfe, art: "bereich", min, max, standard });
const anteil = (standard: number, key: string, label: string, hilfe?: string): ParamSpec => ({
  key,
  label,
  hilfe,
  art: "dezimal",
  min: 0,
  max: 1,
  schritt: 0.05,
  standard,
});

const random = (setup: Setup): Record<string, unknown> | undefined =>
  setup.random && typeof setup.random === "object" && !Array.isArray(setup.random)
    ? (setup.random as Record<string, unknown>)
    : undefined;
const mitRandom = (setup: Setup, regel: unknown): Setup => ({ ...setup, random: regel });
const nurSchluessel = (objekt: Record<string, unknown>, erlaubt: string[]) =>
  Object.keys(objekt).every((k) => erlaubt.includes(k));
const istBereich = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number");
/** Zahlenpaar als Bereich (von <= bis). */
const paar = (v: unknown, standard: [number, number]): [number, number] =>
  istBereich(v) ? [Math.min(v[0], v[1]), Math.max(v[0], v[1])] : standard;
const ohneLeere = <T extends Record<string, unknown>>(obj: T): T =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;

/* ------------------------------ Lager ------------------------------ */

const LAGER_ARTEN: [string, string][] = [
  ["zeile", "Eine Reihe zufälliger Kisten (Standard)"],
  ["selectionDup", "Auswahlsortierung mit Doppelten"],
  ["search", "Suche nach einem Wert"],
  ["sortedSearch", "Suche in sortierter Reihe (halbieren)"],
  ["reverse", "Stapel umdrehen"],
  ["parity", "Gerade und ungerade trennen"],
  ["band", "Förderband"],
  ["rangier", "Rangieren"],
  ["brackets", "Klammern prüfen"],
  ["insertRow", "In die Reihe einfügen"],
  ["tags", "Kisten mit Farbmarken"],
  ["nearlySorted", "Fast sortierte Reihe"],
  ["insertion", "Einfügesortierung"],
  ["mergesort", "Mischsortierung"],
  ["quicksort", "Schnellsortierung"],
  ["selection", "Auswahlsortierung"],
  ["tree", "Baumturm"],
  ["treeSearch", "Suche im Baum"],
  ["insertTree", "In den Baum einfügen"],
  ["chain", "Kette"],
  ["inventory", "Inventur mit Lücken"],
  ["reports", "Meldungslisten lesen"],
  ["flip", "Reihe spiegeln"],
  ["sortedLinear", "Lineare Suche in sortierter Reihe"],
  ["sortedCheck", "Prüfen, ob sortiert"],
  ["searchDup", "Suche mit Doppelten"],
  ["sortedDup", "Sortierte Reihe mit Doppelten"],
  ["beltRotate", "Band drehen"],
  ["beltReverse", "Band umkehren"],
  ["stackMax", "Größten Wert im Stapel finden"],
  ["flipRec", "Reihe rekursiv spiegeln"],
  ["firstGap", "Erste Lücke finden"],
];
const lagerZufall: SetupGenerator = {
  typ: "setup",
  name: "lager.zufall",
  welt: "lager",
  label: "Zufällige Kisten im Lager",
  beschreibung:
    "Bei jedem Start stehen andere Kisten im Regal: Zahl der Kisten, Werte und freie Plätze wechseln. Das Ziel (sortiert, Zielreihe, Antwort …) gibt das `setup` vor und muss für jede Reihe gelten.",
  voraussetzung: "Das setup braucht ein Ziel, das für jede Reihe gilt (z. B. `sorted: true`, `maxLast: true`, `expectOutput: \"max\"`).",
  parameter: [
    bereich(1, 40, [3, 6], "anzahl", "Zahl der Kisten", "von … bis …"),
    bereich(0, 999, [1, 9], "werte", "Werte der Kisten", "kleinster und größter Wert"),
    zahl(0, 20, 0, "leer", "Freie Plätze am Ende"),
    {
      key: "art",
      label: "Art der Runde",
      hilfe: "Für Sonderformen mit eigener Aufstellung",
      art: "auswahl",
      auswahl: LAGER_ARTEN.map(([wert, label]) => ({ wert, label })),
      standard: "zeile",
    },
  ],
  anwenden(setup, p) {
    const anzahl = paar(p.anzahl, [3, 6]);
    const werte = paar(p.werte, [1, 9]);
    const regel: Record<string, unknown> = { min: anzahl[0], max: anzahl[1], values: werte };
    if (Number(p.leer) > 0) regel.empty = Number(p.leer);
    if (p.art && p.art !== "zeile") regel.kind = p.art;
    return mitRandom(setup, regel);
  },
  lesen(setup) {
    const r = random(setup);
    if (!r || !nurSchluessel(r, ["min", "max", "values", "empty", "kind"])) return null;
    if (typeof r.min !== "number" || typeof r.max !== "number" || !istBereich(r.values)) return null;
    return {
      anzahl: [r.min, r.max],
      werte: r.values,
      leer: typeof r.empty === "number" ? r.empty : 0,
      art: typeof r.kind === "string" ? r.kind : "zeile",
    };
  },
};

/* ------------------------------ Rakete ------------------------------ */

const raketeGenerator = (
  name: string,
  label: string,
  beschreibung: string,
  kind: string,
  parameter: ParamSpec[],
  bauen: (p: Parameter) => Record<string, unknown>,
  lesen: (r: Record<string, unknown>) => Record<string, unknown> | null,
): SetupGenerator => ({
  typ: "setup",
  name,
  welt: "rakete",
  label,
  beschreibung,
  parameter,
  anwenden: (setup, p) => mitRandom(setup, { kind, ...bauen(p) }),
  lesen(setup) {
    const r = random(setup);
    return r && r.kind === kind ? (lesen(r) as Parameter | null) : null;
  },
});
const raketeBreite = zahl(1, 9, 5, "breite", "Zahl der Spuren");
const raketeDichte = anteil(0.3, "dichte", "Anteil der Asteroiden", "0 = keine, 1 = voll");
const raketeGeneratoren: SetupGenerator[] = [
  raketeGenerator(
    "rakete.treiben",
    "Asteroiden in der eigenen Spur",
    "Asteroiden liegen in der Spur der Rakete; ausgewichen wird immer nach rechts. Höhe und Zahl der Ausweichmanöver wechseln.",
    "drift",
    [
      raketeBreite,
      zahl(1, 30, 6, "hoehe", "Zahl der Reihen"),
      raketeDichte,
      { ...zahl(1, 40, 8, "maxHoehe", "Größte Zahl der Reihen"), optional: true, hilfe: "Wenn gesetzt, wird die Höhe zwischen „Reihen“ und diesem Wert gewürfelt" },
      { ...zahl(0, 20, 2, "minAusweichen", "Mindestzahl Ausweichmanöver"), optional: true },
      { ...anteil(0.3, "ausweichChance", "Wahrscheinlichkeit eines Asteroiden in der Spur"), optional: true },
    ],
    (p) =>
      ohneLeere({
        width: p.breite,
        height: p.hoehe,
        density: p.dichte,
        heightMax: p.maxHoehe,
        minDodges: p.minAusweichen,
        dodgeChance: p.ausweichChance,
      }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "height", "density", "heightMax", "minDodges", "dodgeChance"])
        ? ohneLeere({
            breite: r.width as number,
            hoehe: r.height as number,
            dichte: r.density as number,
            maxHoehe: r.heightMax as number | undefined,
            minAusweichen: r.minDodges as number | undefined,
            ausweichChance: r.dodgeChance as number | undefined,
          })
        : null,
  ),
  raketeGenerator(
    "rakete.streuung",
    "Verstreute Asteroiden",
    "Asteroiden liegen verstreut, die Rakete startet in der Mitte und muss mehrmals nach links und rechts ausweichen.",
    "scatter",
    [
      raketeBreite,
      bereich(1, 40, [6, 9], "reihen", "Zahl der Reihen", "von … bis …"),
      raketeDichte,
      { ...zahl(0, 20, 3, "minAusweichen", "Mindestzahl Ausweichmanöver"), optional: true },
      { ...zahl(0, 20, 1, "minLinks", "Mindestzahl Ausweichmanöver nach links"), optional: true },
    ],
    (p) =>
      ohneLeere({
        width: p.breite,
        rows: paar(p.reihen, [6, 9]),
        density: p.dichte,
        minDodges: p.minAusweichen,
        minLeft: p.minLinks,
      }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "rows", "density", "minDodges", "minLeft"]) && istBereich(r.rows)
        ? ohneLeere({
            breite: r.width as number,
            reihen: r.rows as [number, number],
            dichte: r.density as number,
            minAusweichen: r.minDodges as number | undefined,
            minLinks: r.minLeft as number | undefined,
          })
        : null,
  ),
  raketeGenerator(
    "rakete.rueckkehr",
    "Ausweichen und zurück in die Stationsspur",
    "Einzelne Asteroiden in der Stationsspur; danach muss die Rakete in die Stationsspur zurück.",
    "return",
    [raketeBreite, zahl(0, 8, 2, "stationsspur", "Spur der Station (von links, ab 0)"), bereich(1, 40, [6, 9], "reihen", "Zahl der Reihen"), raketeDichte],
    (p) => ({ width: p.breite, station: p.stationsspur, rows: paar(p.reihen, [6, 9]), density: p.dichte }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "station", "rows", "density"]) && istBereich(r.rows)
        ? { breite: r.width as number, stationsspur: r.station as number, reihen: r.rows as [number, number], dichte: r.density as number }
        : null,
  ),
  raketeGenerator(
    "rakete.frei",
    "Freies Feld, Station in anderer Spur",
    "Keine Asteroiden; die Station liegt bei jedem Start in einer anderen Spur.",
    "free",
    [raketeBreite, bereich(1, 40, [5, 8], "reihen", "Zahl der Reihen")],
    (p) => ({ width: p.breite, rows: paar(p.reihen, [5, 8]) }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "rows"]) && istBereich(r.rows)
        ? { breite: r.width as number, reihen: r.rows as [number, number] }
        : null,
  ),
  raketeGenerator(
    "rakete.funkfeld",
    "Zufällige Stationsspur mit Asteroiden",
    "Die Stationsspur wechselt und Asteroiden sind verstreut; es gibt immer einen Weg.",
    "radio",
    [raketeBreite, bereich(1, 40, [6, 9], "reihen", "Zahl der Reihen"), raketeDichte],
    (p) => ({ width: p.breite, rows: paar(p.reihen, [6, 9]), density: p.dichte }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "rows", "density"]) && istBereich(r.rows)
        ? { breite: r.width as number, reihen: r.rows as [number, number], dichte: r.density as number }
        : null,
  ),
  raketeGenerator(
    "rakete.attrappen",
    "Feste Route mit Attrappen",
    "Die Route ist fest (F geradeaus, L links, R rechts); abseits davon liegen zufällige Asteroiden.",
    "decoys",
    [
      { key: "route", label: "Route", hilfe: "Buchstaben F, L, R, z. B. FFRFFLFF", art: "text", standard: "FFRFFLFF", muster: "^[FLR]+$", musterHilfe: "nur F, L und R" },
      raketeDichte,
    ],
    (p) => ({ route: p.route, density: p.dichte }),
    (r) =>
      nurSchluessel(r, ["kind", "route", "density"]) && typeof r.route === "string"
        ? { route: r.route, dichte: r.density as number }
        : null,
  ),
];
const raketeFunk: SetupGenerator = {
  typ: "setup",
  name: "rakete.funkspruch",
  welt: "rakete",
  label: "Zufälliger Funkspruch",
  beschreibung: "Der Funkspruch (und ein Schlüssel) kommt bei jedem Start neu aus dem Pool der Welt.",
  voraussetzung: "Das setup braucht ein `funk`-Feld mit der Art des Funkspruchs.",
  parameter: [],
  anwenden(setup) {
    const funk = (setup.funk ?? {}) as Record<string, unknown>;
    return { ...setup, funk: { ...funk, random: true } };
  },
  lesen(setup) {
    const funk = setup.funk as Record<string, unknown> | undefined;
    return funk?.random === true ? {} : null;
  },
};

/* ------------------------------ Turtle ------------------------------ */

const turtleStart: SetupGenerator = {
  typ: "setup",
  name: "turtle.start",
  welt: "turtle",
  label: "Zufälliger Startpunkt der Schildkröte",
  beschreibung: "Start (und Blickrichtung) wechseln; die Zielfigur wandert mit.",
  parameter: [
    bereich(-400, 400, [-50, 50], "x", "Start waagerecht", "von … bis …"),
    bereich(-400, 400, [-50, 50], "y", "Start senkrecht", "von … bis …"),
    {
      key: "richtungen",
      label: "Mögliche Blickrichtungen",
      hilfe: "in Grad, 0 = nach oben",
      art: "mehrfach",
      auswahl: [0, 90, 180, 270].map((n) => ({ wert: n, label: `${n}°` })),
      standard: [0],
    },
  ],
  anwenden: (setup, p) =>
    mitRandom(setup, {
      x: paar(p.x, [-50, 50]),
      y: paar(p.y, [-50, 50]),
      ...(Array.isArray(p.richtungen) && p.richtungen.length ? { headings: p.richtungen } : {}),
    }),
  lesen(setup) {
    const r = random(setup);
    if (!r || !nurSchluessel(r, ["x", "y", "headings"]) || !istBereich(r.x) || !istBereich(r.y)) return null;
    return { x: r.x, y: r.y, richtungen: Array.isArray(r.headings) ? (r.headings as number[]) : [0] };
  },
};

/* ------------------------------ Pixel ------------------------------ */

const PIXEL_MODI: [string, string][] = [
  ["barOne", "Ein Balken"],
  ["barTwo", "Zwei Balken"],
  ["barPair", "Zwei Balken als Liste"],
  ["barScaled", "Skalierter Balken"],
  ["barHoriz", "Waagerechter Balken"],
  ["barMax", "Größter Balken"],
  ["barSum", "Summe der Balken"],
  ["barCount", "Balken zählen"],
  ["barSort", "Balken sortieren"],
  ["rowBits", "Reihe aus Bits"],
  ["imageBits", "Bild aus Bits"],
  ["readRow", "Reihe lesen"],
  ["readImage", "Bild lesen"],
  ["rowNumbers", "Reihe aus Zahlen"],
  ["numbersToImage", "Zahlen zu Bild"],
  ["runsDecode", "Lauflängen entschlüsseln"],
  ["runsEncode", "Lauflängen verschlüsseln"],
  ["colourCodes", "Farbcodes"],
  ["compress", "Komprimieren"],
];
const pixelRegel = (
  name: string,
  label: string,
  beschreibung: string,
  kind: string,
  parameter: ParamSpec[],
  bauen: (p: Parameter) => Record<string, unknown>,
  lesen: (r: Record<string, unknown>) => Record<string, unknown> | null,
): SetupGenerator => ({
  typ: "setup",
  name,
  welt: "pixel",
  label,
  beschreibung,
  parameter,
  anwenden: (setup, p) => mitRandom(setup, { kind, ...bauen(p) }),
  lesen(setup) {
    const r = random(setup);
    return r && r.kind === kind ? (lesen(r) as Parameter | null) : null;
  },
});
const pixelGroesse = [bereich(1, 40, [3, 6], "breite", "Breite in Feldern"), bereich(1, 40, [3, 6], "hoehe", "Höhe in Feldern")];
const pixelGeneratoren: SetupGenerator[] = [
  pixelRegel(
    "pixel.groesse",
    "Zufällige Größe der Leinwand",
    "Breite und Höhe der Leinwand wechseln.",
    "size",
    [...pixelGroesse, { key: "quadratisch", label: "Quadratisch", art: "ja-nein", standard: false }, { key: "ungerade", label: "Ungerade Höhe", art: "ja-nein", standard: false }],
    (p) => ({ width: paar(p.breite, [3, 6]), height: paar(p.hoehe, [3, 6]), ...(p.quadratisch ? { square: true } : {}), ...(p.ungerade ? { odd: true } : {}) }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "height", "square", "odd"]) && istBereich(r.width) && istBereich(r.height)
        ? { breite: r.width, hoehe: r.height, quadratisch: r.square === true, ungerade: r.odd === true }
        : null,
  ),
  pixelRegel(
    "pixel.tuerme",
    "Zufällige Türme",
    "Türme zufälliger Höhe stehen auf der Leinwand.",
    "towers",
    pixelGroesse,
    (p) => ({ width: paar(p.breite, [3, 6]), height: paar(p.hoehe, [3, 6]) }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "height"]) && istBereich(r.width) && istBereich(r.height)
        ? { breite: r.width, hoehe: r.height }
        : null,
  ),
  pixelRegel(
    "pixel.listentuerme",
    "Zufällige Türme aus einer Liste",
    "Die Turmhöhen kommen als Liste über „nächste Eingabe“.",
    "listTowers",
    pixelGroesse,
    (p) => ({ width: paar(p.breite, [3, 6]), height: paar(p.hoehe, [3, 6]) }),
    (r) =>
      nurSchluessel(r, ["kind", "width", "height"]) && istBereich(r.width) && istBereich(r.height)
        ? { breite: r.width, hoehe: r.height }
        : null,
  ),
  pixelRegel(
    "pixel.daten",
    "Zufällige Daten (Balken, Bits, Bilder)",
    "Bei jedem Start entstehen neue Daten der gewählten Art.",
    "generate",
    [
      {
        key: "art",
        label: "Art der Daten",
        art: "auswahl",
        auswahl: PIXEL_MODI.map(([wert, label]) => ({ wert, label })),
        standard: "barOne",
      },
    ],
    (p) => ({ mode: p.art }),
    (r) => (nurSchluessel(r, ["kind", "mode"]) && typeof r.mode === "string" ? { art: r.mode } : null),
  ),
];

/* ------------------------------ Musik ------------------------------ */

const musikKarte: SetupGenerator = {
  typ: "setup",
  name: "musik.karte",
  welt: "musik",
  label: "Zufällige Notenkarte",
  beschreibung:
    "Bei jedem Start liegt eine neue Notenkarte als Eingabe bereit. Die Melodie, die gespielt werden soll, und die erwartete Ausgabe passen sich der Karte an.",
  parameter: [
    {
      key: "form",
      label: "Form der Eingabe",
      art: "auswahl",
      auswahl: [
        { wert: "folge", label: "Erst die Anzahl, dann die Töne" },
        { wert: "ende", label: "Die Töne, am Ende eine −1" },
        { wert: "liste", label: "Eine Liste mit allen Tönen" },
      ],
      standard: "folge",
    },
    {
      key: "ziel",
      label: "Was das Programm tun soll",
      art: "auswahl",
      auswahl: [
        { wert: "spielen", label: "Alle Töne spielen" },
        { wert: "krebs", label: "Alle Töne rückwärts spielen" },
        { wert: "hoechster", label: "Nur den höchsten Ton spielen und ausgeben" },
        { wert: "transponieren", label: "Alle Töne höher spielen (die Verschiebung kommt als erste Eingabe)" },
      ],
      standard: "spielen",
    },
    bereich(1, 14, [3, 7], "anzahl", "Zahl der Töne", "von … bis …"),
    bereich(0, 14, [0, 7], "tonhoehe", "Tonhöhen", "Zahlen von … bis …; 0 ist c, 7 das hohe c"),
    { ...bereich(1, 6, [1, 3], "verschiebung", "Verschiebung", "nur beim Höherspielen"), optional: true },
    { key: "zaehlen", label: "Anzahl der Töne ausgeben", art: "ja-nein", standard: false },
  ],
  anwenden: (setup, p) =>
    mitRandom(setup, {
      kind: "karte",
      form: p.form,
      count: paar(p.anzahl, [3, 7]),
      range: paar(p.tonhoehe, [0, 7]),
      ziel: p.ziel,
      ...(p.ziel === "transponieren" ? { shift: paar(p.verschiebung, [1, 3]) } : {}),
      ...(p.zaehlen ? { anzahl: true } : {}),
    }),
  lesen(setup) {
    const r = random(setup);
    if (
      !r ||
      r.kind !== "karte" ||
      !nurSchluessel(r, ["kind", "form", "count", "range", "ziel", "shift", "anzahl"]) ||
      !istBereich(r.count) ||
      !istBereich(r.range) ||
      typeof r.form !== "string" ||
      typeof r.ziel !== "string"
    )
      return null;
    return {
      form: r.form,
      ziel: r.ziel,
      anzahl: r.count,
      tonhoehe: r.range,
      ...(istBereich(r.shift) ? { verschiebung: r.shift } : {}),
      zaehlen: r.anzahl === true,
    };
  },
};

/* ------------------------------ Archiv, Automat ------------------------------ */

const archivZufall: SetupGenerator = {
  typ: "setup",
  name: "archiv.zufall",
  welt: "archiv",
  label: "Neue Daten bei jedem Start",
  beschreibung:
    "Die Tabellen der Naturstation werden bei jedem Start neu erzeugt. Die Musterabfrage (`reference`) bestimmt, was gesucht ist; ihr Ergebnis wird auf den neuen Daten berechnet.",
  parameter: [],
  anwenden: (setup) => mitRandom(setup, true),
  lesen: (setup) => (setup.random === true ? {} : null),
};
const automatWoerter: SetupGenerator = {
  typ: "setup",
  name: "automat.woerter",
  welt: "automat",
  label: "Zufällige Testwörter",
  beschreibung: "Zu den festen Testwörtern kommen bei jedem Start zufällige dazu.",
  parameter: [
    zahl(1, 40, 4, "anzahl", "Zahl der zufälligen Wörter"),
    zahl(0, 40, 0, "minLaenge", "Kürzeste Länge"),
    zahl(1, 40, 6, "maxLaenge", "Längste Länge"),
    { key: "extra", label: "Nur zum Ansehen", hilfe: "Die Wörter werden gezeigt, zählen aber nicht fürs Bestehen", art: "ja-nein", standard: false },
  ],
  anwenden: (setup, p) =>
    mitRandom(
      setup,
      ohneLeere({
        count: p.anzahl,
        maxLength: p.maxLaenge,
        minLength: Number(p.minLaenge) > 0 ? p.minLaenge : undefined,
        extra: p.extra ? true : undefined,
      }),
    ),
  lesen(setup) {
    const r = random(setup);
    if (!r || !nurSchluessel(r, ["count", "maxLength", "minLength", "extra"]) || typeof r.count !== "number" || typeof r.maxLength !== "number") return null;
    return { anzahl: r.count, maxLaenge: r.maxLength, minLaenge: typeof r.minLength === "number" ? r.minLength : 0, extra: r.extra === true };
  },
};

/* ------------------------------ Garten ------------------------------ */

const gartenVorbild: KartenGenerator = {
  typ: "karte",
  name: "garten.vorbild",
  welt: "garten",
  label: "Zufallswelt wie in einem eingebauten Level",
  beschreibung:
    "Die Welten wechseln wie in dem gewählten eingebauten Level (Weglängen, Abbiegungen, Karotten, Stationen). Die Musterlösung der jeweiligen Welt kommt mit.",
  parameter: [
    {
      key: "level",
      label: "Eingebautes Level",
      art: "auswahl",
      auswahl: Object.keys(EINGEBAUT)
        .sort()
        .map((wert) => ({ wert, label: wert })),
      standard: Object.keys(EINGEBAUT).sort()[0],
    },
  ],
  eigeneLoesung: true,
  runde(p, ctx) {
    const generator = EINGEBAUT[String(p.level)];
    if (!generator) throw new Error(`Unbekanntes Vorbild-Level „${p.level}“.`);
    return generator(ctx);
  },
};
const gartenGerade: KartenGenerator = {
  typ: "karte",
  name: "garten.gerade",
  welt: "garten",
  label: "Gerader Weg mit zufälliger Länge",
  beschreibung:
    "Ein gerader Weg zur Fahne; Länge und Karotten am Weg wechseln. Die Musterlösung des Levels muss jede Länge lösen (z. B. mit einer Schleife).",
  parameter: [bereich(2, 14, [3, 8], "laenge", "Länge des Wegs in Schritten"), anteil(0, "karotten", "Anteil der Schritte mit Karotte", "0 = keine Karotten")],
  runde(p, ctx) {
    const [min, max] = paar(p.laenge, [3, 8]);
    const n = ctx.int(min, max);
    let route = "";
    for (let i = 0; i < n; i++) route += (Number(p.karotten) > 0 && ctx.chance(Number(p.karotten)) ? "c" : "") + "F";
    return lay(route);
  },
};
const gartenEcken: KartenGenerator = {
  typ: "karte",
  name: "garten.ecken",
  welt: "garten",
  label: "Weg mit zufälligen Ecken",
  beschreibung:
    "Ein Weg aus geraden Stücken und Abbiegungen; Zahl und Länge der Stücke und die Drehrichtung wechseln.",
  parameter: [
    bereich(2, 6, [2, 3], "stuecke", "Zahl der geraden Stücke"),
    bereich(1, 8, [2, 5], "laenge", "Länge eines Stücks"),
    {
      key: "drehung",
      label: "Abbiegen",
      art: "auswahl",
      auswahl: [
        { wert: "gemischt", label: "links und rechts gemischt" },
        { wert: "L", label: "immer links" },
        { wert: "R", label: "immer rechts" },
      ],
      standard: "gemischt",
    },
  ],
  runde(p, ctx) {
    const [sMin, sMax] = paar(p.stuecke, [2, 3]);
    const [lMin, lMax] = paar(p.laenge, [2, 5]);
    const stuecke = ctx.int(sMin, sMax);
    let route = "";
    for (let i = 0; i < stuecke; i++) {
      route += "F".repeat(ctx.int(lMin, lMax));
      if (i < stuecke - 1) route += p.drehung === "gemischt" ? ctx.pick(["L", "R"]) : String(p.drehung);
    }
    return lay(route);
  },
};

/* ------------------------------ Verzeichnis ------------------------------ */

export const GENERATOREN: GeneratorDef[] = [
  gartenVorbild,
  gartenGerade,
  gartenEcken,
  lagerZufall,
  ...raketeGeneratoren,
  raketeFunk,
  turtleStart,
  ...pixelGeneratoren,
  musikKarte,
  archivZufall,
  automatWoerter,
];

export const generatorNamen = (): string[] => GENERATOREN.map((g) => g.name);
export const getGenerator = (name: string): GeneratorDef | undefined =>
  GENERATOREN.find((g) => g.name === name);
export const generatorenFuer = (welt: Welt): GeneratorDef[] => GENERATOREN.filter((g) => g.welt === welt);

/** Standardwerte aller nicht optionalen Parameter. */
export function standardParameter(def: GeneratorDef): Parameter {
  const werte: Parameter = {};
  for (const spec of def.parameter) if (!spec.optional) werte[spec.key] = structuredClone(spec.standard) as ParamWert;
  return werte;
}

export interface ParameterProblem {
  /** Name des Parameters, "" für den ganzen Block */
  key: string;
  meldung: string;
}

/** Prüft und ergänzt Einstellungen: unbekannte Namen, Typen, Grenzen. Gibt die vollständigen Werte zurück. */
export function parameterPruefen(
  def: GeneratorDef,
  eingabe: Record<string, unknown> | undefined,
): { werte: Parameter; probleme: ParameterProblem[] } {
  const probleme: ParameterProblem[] = [];
  const werte = standardParameter(def);
  const roh = eingabe ?? {};
  const bekannt = def.parameter.map((s) => s.key);
  for (const key of Object.keys(roh))
    if (!bekannt.includes(key))
      probleme.push({
        key,
        meldung: `Unbekannte Einstellung „${key}“ für ${def.name}. ${bekannt.length ? `Bekannt sind: ${bekannt.join(", ")}.` : "Dieser Generator hat keine Einstellungen."}`,
      });
  for (const spec of def.parameter) {
    if (!(spec.key in roh)) continue;
    const wert = roh[spec.key];
    const name = `„${spec.label}“ (${spec.key})`;
    const falsch = (text: string) => probleme.push({ key: spec.key, meldung: `${name}: ${text}` });
    switch (spec.art) {
      case "ganzzahl":
        if (typeof wert !== "number" || !Number.isInteger(wert)) falsch("braucht eine ganze Zahl.");
        else if (wert < spec.min || wert > spec.max) falsch(`muss zwischen ${spec.min} und ${spec.max} liegen (ist ${wert}).`);
        else werte[spec.key] = wert;
        break;
      case "dezimal":
        if (typeof wert !== "number" || !Number.isFinite(wert)) falsch("braucht eine Zahl.");
        else if (wert < spec.min || wert > spec.max) falsch(`muss zwischen ${spec.min} und ${spec.max} liegen (ist ${wert}).`);
        else werte[spec.key] = wert;
        break;
      case "bereich":
        if (!istBereich(wert) || !wert.every(Number.isInteger)) falsch("braucht zwei ganze Zahlen, z. B. [3, 6].");
        else if (wert[0] > wert[1]) falsch(`der erste Wert (${wert[0]}) darf nicht größer sein als der zweite (${wert[1]}).`);
        else if (wert[0] < spec.min || wert[1] > spec.max) falsch(`beide Werte müssen zwischen ${spec.min} und ${spec.max} liegen.`);
        else werte[spec.key] = wert;
        break;
      case "ja-nein":
        if (typeof wert !== "boolean") falsch("braucht true oder false.");
        else werte[spec.key] = wert;
        break;
      case "auswahl":
        if (!spec.auswahl.some((o) => o.wert === wert))
          falsch(`„${String(wert)}“ gibt es nicht. Erlaubt: ${spec.auswahl.slice(0, 12).map((o) => o.wert).join(", ")}${spec.auswahl.length > 12 ? " …" : ""}.`);
        else werte[spec.key] = wert as string | number;
        break;
      case "mehrfach":
        if (!Array.isArray(wert)) falsch("braucht eine Liste.");
        else if (!wert.length && !spec.optional) falsch("braucht mindestens einen Eintrag.");
        else {
          const unbekannt = wert.filter((w) => !spec.auswahl.some((o) => o.wert === w));
          if (unbekannt.length) falsch(`„${unbekannt.join(", ")}“ gibt es nicht. Erlaubt: ${spec.auswahl.map((o) => o.wert).join(", ")}.`);
          else werte[spec.key] = wert as (string | number)[];
        }
        break;
      case "text":
        if (typeof wert !== "string" || !wert.trim()) falsch("braucht einen Text.");
        else if (spec.muster && !new RegExp(spec.muster).test(wert)) falsch(`ist ungültig (${spec.musterHilfe ?? spec.muster}).`);
        else werte[spec.key] = wert;
        break;
    }
  }
  return { werte, probleme };
}

/** Wendet einen Setup-Generator auf eine Runde an (ohne zu prüfen; erst `parameterPruefen`). */
export function zufallAnwenden(def: SetupGenerator, setup: Setup, parameter: Parameter): Setup {
  return def.anwenden(structuredClone(setup), parameter);
}

/** Findet zu einer fertigen Zufallsregel im `setup` den Generator mit seinen Einstellungen (für den Export). */
export function zufallErkennen(welt: Welt, setup: Setup): { generator: string; parameter: Parameter } | null {
  for (const def of generatorenFuer(welt)) {
    if (def.typ !== "setup") continue;
    const parameter = def.lesen(setup);
    if (!parameter || parameterPruefen(def, parameter).probleme.length) continue;
    // Nur wenn das Zurückschreiben dieselbe Regel ergibt (verlustfrei).
    const { random: _alt, funk: _funk, ...ohne } = setup;
    const neu = def.anwenden(
      def.name === "rakete.funkspruch" ? { ...ohne, funk: { ...((setup.funk ?? {}) as object), random: undefined } } : ohne,
      { ...standardParameter(def), ...parameter },
    );
    if (def.name === "rakete.funkspruch") {
      if ((neu.funk as Record<string, unknown>).random === true) return { generator: def.name, parameter };
      continue;
    }
    if (kanonisch(neu.random) === kanonisch(setup.random)) return { generator: def.name, parameter };
  }
  return null;
}
