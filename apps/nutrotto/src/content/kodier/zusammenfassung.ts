/**
 * Kurztexte zur Codierwerkstatt: Was das Kind eingegeben hat (für Lehrkraft-Ansicht, MCP und die Rückschau) und welche
 * Fehlerart zu einer falschen Antwort gehört. Reine Funktionen ohne Oberfläche, damit Server und Tests sie nutzen.
 */
import type { Anzeige, Aufgabe, Pruefung } from "./aufgaben";
import { ARM_NAMEN, punktNummern, type BraillePunkte } from "./codes";
import { rasterZuBits } from "./raster";
import { lampenText } from "./lampenHilfe";

/** Alles, was ein Kind in einer Aufgabe eingeben kann; je Format sind nur die passenden Felder gefüllt (JSON-tauglich). */
export interface Eingaben {
  paare?: Record<string, string>;
  bits?: number[];
  schalterZahl?: string;
  farbe?: number[];
  /** Lampen-Labor: Rot, Grün, Blau, je 1 (an) oder 0 (aus) */
  lampen?: number[];
  morse?: string;
  punkte?: number[];
  paar?: number[];
  /** Mehrzeichen-Einstellen: je Zeichen die Eingabe (Arme, Punkte oder Morse-Text) */
  folge?: (number[] | string)[];
  text?: string;
  /** gewählte Stelle (Format F), ab 0 */
  zeile?: number;
  wahl?: string;
  /** Rechenweg (Format R): Ergebnis und ob alle Zeilen fertig sind (die Zeilen selbst stehen in `zeilen`) */
  rechen?: { ergebnis: string; zeilenFertig: boolean; zeilen?: unknown[] };
  stellenWerte?: string[];
  stellenSumme?: string;
  farbRechen?: { ergebnis: string; zeilenFertig: boolean; zeilen?: unknown[] }[];
  farbErgebnis?: string;
  luecken?: string[];
  /** Pixelraster (Bildkodierung): die Werte aller Pixel, Zeile für Zeile */
  pixel?: number[];
  /** Das Programm (Format P), Python */
  programm?: string;
}

/** Protokoll einer Aufgabe (ExerciseView → onResult(…, log)) */
export interface KodierLog {
  v: 1;
  ergebnis: "first" | "second" | "failed";
  /** gemachte Prüfungen (1 oder 2) */
  versuche: number;
  /** höchste aufgedeckte Tippstufe (0 bis 3) */
  tipps: number;
  /** die letzte Eingabe */
  antwort: Eingaben;
  /** Fehlercodes der falschen Versuche (ohne Kompetenz-Präfix) */
  fehler?: string[];
}

export function anzeigeText(a: Anzeige): string {
  switch (a.art) {
    case "text":
      return a.text;
    case "morse":
      return a.code;
    case "bits":
      return a.bits.join("");
    case "raster":
      return `Bild ${a.raster.breite} mal ${a.raster.hoehe}, ${a.raster.bitProPixel} Bit je Pixel: ${rasterZuBits(a.raster)}`;
    case "bitstrom":
      return a.bits;
    case "farbe":
      return a.name ? `${a.name} (${a.rgb.join(", ")})` : a.rgb.join(", ");
    case "braille":
      return a.folge.map((p) => `Braille ${punktNummern(p as BraillePunkte).join("")}`).join(" ");
    case "winker":
      return a.folge.map(([l, r]) => `Winker links ${ARM_NAMEN[l]}, rechts ${ARM_NAMEN[r]}`).join("; ");
  }
}

const rgbText = (werte: readonly number[] | undefined) => (werte ? werte.join(", ") : "");

/** Mehrzeichen-Einstellen: je Zeichen eine Angabe, durch Semikolon getrennt */
function folgeText(a: Extract<Aufgabe, { format: "E" }>, folge: readonly (readonly number[] | string)[]): string {
  const namen = [...(a.wort ?? "")];
  return folge
    .map((z, i) => {
      const kopf = namen[i] === " " ? "Wortgrenze: " : namen[i] ? `${namen[i]}: ` : "";
      if (typeof z === "string") return `${kopf}${z}`;
      if (a.zielZellen) return `${kopf}Punkte ${punktNummern(z as unknown as BraillePunkte).join("")}`;
      return `${kopf}links ${ARM_NAMEN[z[0]] ?? "?"}, rechts ${ARM_NAMEN[z[1]] ?? "?"}`;
    })
    .join("; ");
}

/** Die Antwort des Kindes in einem Satz (leer, wenn nichts eingegeben wurde) */
export function antwortText(a: Aufgabe, e: Eingaben): string {
  switch (a.format) {
    case "Z": {
      const paare = e.paare ?? {};
      return a.links
        .map((k) => {
          const ziel = a.rechts.find((r) => r.id === paare[k.id]);
          return `${anzeigeText(k.anzeige)} → ${ziel ? anzeigeText(ziel.anzeige) : "?"}`;
        })
        .join("; ");
    }
    case "E": {
      if (a.zielPaare || a.zielZellen || a.zielCodes) return folgeText(a, e.folge ?? []);
      if (a.geraet === "raster") return e.pixel && a.raster ? `Bild ${rasterZuBits({ ...a.raster, pixel: e.pixel })}` : "";
      if (a.geraet === "lampen") return e.lampen ? lampenText(e.lampen) : "";
      if (a.geraet === "farbe") return `Regler ${rgbText(e.farbe)}`;
      if (a.geraet === "morse") return e.morse ?? "";
      if (a.geraet === "braille") return e.punkte ? `Punkte ${punktNummern(e.punkte as unknown as BraillePunkte).join("")}` : "";
      if (a.geraet === "winker") return e.paar ? `links ${ARM_NAMEN[e.paar[0]] ?? "?"}, rechts ${ARM_NAMEN[e.paar[1]] ?? "?"}` : "";
      return `Schalter ${(e.bits ?? []).join("")}${e.schalterZahl ? `, Zahl ${e.schalterZahl}` : ""}`;
    }
    case "T":
      return e.text ?? "";
    case "F":
      return e.zeile === undefined ? "" : `Stelle ${e.zeile + 1}`;
    case "S":
      return a.optionen.find((o) => o.id === e.wahl)?.text ?? "";
    case "R": {
      if (a.art === "stellen") return `${(e.stellenWerte ?? []).join(" | ")}${e.stellenSumme ? `, Summe ${e.stellenSumme}` : ""}`;
      if (a.art === "farben") return e.farbErgebnis ?? "";
      return e.rechen?.ergebnis ?? "";
    }
    case "B":
      return (e.luecken ?? []).join(", ");
    case "P":
      return e.programm?.trim() ?? "";
  }
}

// ---------------------------------------------------------------------------
// Fehlerarten

const TAGS: Record<string, string> = {
  "paar-falsch": "Zuordnung vertauscht",
  "farbe-falsch": "Farbe falsch eingestellt",
  "lampen-falsch": "Lampen falsch geschaltet",
  "lampen-zu-viel": "Lampe zu viel an",
  "lampen-zu-wenig": "Licht fehlt",
  "lampen-falsche-auswahl": "Falsche Lampe gewählt",
  "lampen-schwarz": "Schwarz ist kein Licht",
  "grau-vertauscht": "Hell und dunkel vertauscht",
  "farben-addiert": "Lampenstufen addiert statt malgenommen",
  "nur-eine-lampe": "Nur die Stufen einer Lampe gezählt",
  "nur-zwei-lampen": "Nur zwei Lampen gezählt",
  "stufe-null-vergessen": "Stufe 0 nicht mitgezählt",
  "bits-rueckwaerts": "Lampenreihenfolge gedreht",
  "block-nur-einmal": "Grau-Block nicht dreimal geschrieben",
  "block-dezimal": "Dezimalzahl statt Hex-Block geschrieben",
  "grau-bloecke-ungleich": "Blöcke bei Grau nicht gleich",
  "block-falsch": "Hex-Block des Grautons falsch",
  "code-falsch": "Morsezeichen falsch",
  "braille-falsch": "Braille-Punkte falsch",
  "winker-falsch": "Arme falsch gestellt",
  "winker-wort-falsch": "Wort falsch gewinkt",
  "winker-gespiegelt": "Winker gespiegelt gelesen",
  "winker-ein-arm": "Nur ein Arm gelesen",
  "winker-anderer-buchstabe": "Figur eines anderen Buchstabens gewählt",
  "winker-kein-buchstabe": "Stellung gewählt, die es nicht gibt",
  "winker-arm-versetzt": "Arm einen Schritt daneben",
  "winker-arme-vertauscht": "Arme vertauscht",
  "winker-wort-fehlt": "Pause nicht beachtet",
  "bergzeichen-reihenfolge": "Reihenfolge der Zeichen vertauscht",
  "bergzeichen-zeichen": "Zeichen der neuen Tafel falsch gelesen",
  "braille-zellen-falsch": "Braille-Zellen falsch eingestellt",
  "morse-satz-falsch": "Morse-Zeichen im Satz falsch",
  "wortgrenze-fehlt": "Wortgrenze im Morse-Satz falsch",
  "satz-wort-falsch": "Wort der Nachricht falsch gelesen",
  "wortzahl-falsch": "Zahl der Wörter falsch",
  "schalter-gezaehlt": "Schalter gezählt statt Muster",
  "mal-statt-hoch": "Schalterzahl mal 2 gerechnet",
  "quadriert": "Schalterzahl mit sich selbst malgenommen",
  "null-vergessen": "Muster mit allem aus nicht mitgezählt",
  "einmal-zu-oft": "Einmal zu oft verdoppelt",
  "einmal-zu-selten": "Einmal zu selten verdoppelt",
  "zu-wenig-muster": "Zu wenige Muster für die Anzahl",
  "eins-zu-viel": "Einen Schalter zu viel",
  "ein-schalter-je-ding": "Einen Schalter je Sache gerechnet",
  "schalter-addiert": "Muster addiert statt verdoppelt",
  "verdoppeln-falsch": "Verdoppeln falsch beschrieben",
  "bei-eins-angefangen": "Zählung bei 1 statt 0 begonnen",
  "groesste-gleich-anzahl": "Größte Zahl gleich Anzahl gesetzt",
  "anzahl-gleich-groesste": "Null als Zahl nicht mitgezählt",
  "abstand-falsch": "Größte Zahl und Anzahl falsch verglichen",
  "passt-grenze": "Größte Zahl für zu groß gehalten",
  "passt-doch": "Passende Zahl für zu groß gehalten",
  "nicht-weitergezaehlt": "Nicht weitergezählt",
  "alles-an": "Alle Schalter eingeschaltet",
  "uebertrag-vergessen": "Übertrag vergessen",
  "uebertrag-bricht-ab": "Übertrag zu früh beendet",
  "uebertrag-zu-weit": "Übertrag zu weit getragen",
  "zahl-falsch": "Dezimalzahl falsch",
  "trennung-fehlt": "Buchstaben nicht getrennt",
  "laenge-falsch": "Länge stimmt nicht",
  "inhalt-falsch": "Inhalt falsch",
  "zeichen-falsch": "Zeichen verwechselt",
  "falsche-zeile-oberhalb": "Falsche Stelle gewählt",
  "falsche-zeile-unterhalb": "Falsche Stelle gewählt",
  "antwort-falsch": "Falsche Antwort gewählt",
  "bitreihe-falsch": "Bitreihe falsch gelesen",
  "hex-falsch": "Hex-Code falsch gelesen",
  "stelle-fehlt": "Führende Null fehlt",
  "reste-umgekehrt": "Reste falsch herum gelesen",
  "ergebnis-falsch": "Ergebnis falsch",
  "summe-falsch": "Summe falsch",
  "stelle-falsch": "Stelle falsch eingetragen",
  "hexcode-falsch": "Hex-Code falsch zusammengesetzt",
  "hexcode-buchstabe-ueber-f": "Buchstabe nach F im Hex-Code",
  "hexcode-zu-kurz": "Hex-Code zu kurz",
  "hexcode-zu-lang": "Hex-Code zu lang",
  "hexcode-gueltig-gewaehlt": "Gültigen Code für ungültig gehalten",
  "luecke-falsch": "Lücke falsch gefüllt",
  // Hex nach dezimal (Stellenwerttabelle mit 16er und 1er)
  "ziffernwert-falsch": "Wert einer Hex-Ziffer falsch",
  "gewicht-vergessen": "Stellenwert 16 vergessen",
  "gewicht-vertauscht": "Stellenwerte 16 und 1 vertauscht",
  "beitrag-falsch": "Beitrag falsch berechnet",
  "summe-quersumme": "Werte statt Beiträge addiert",
  "mal-zehn": "Mit 10 statt 16 gerechnet",
  "summe-hintereinander": "Zahlen hintereinander geschrieben",
  "summe-zu-gross": "Wert über 255",
  // Hex-Byte als Dezimalzahl schreiben
  "hex-abgeschrieben": "Hex-Byte abgeschrieben",
  quersumme: "Ziffernwerte nur addiert",
  "ziffern-vertauscht": "Hex-Ziffern vertauscht gelesen",
  "werte-nebeneinander": "Ziffernwerte nebeneinander geschrieben",
  "nur-links": "Beitrag der rechten Ziffer vergessen",
  "ziffernwert-daneben": "Ziffernwert um eins daneben",
  "zu-gross": "Zahl über 255",
  // Binär nach Hex
  "noch-bits": "Bits statt Hex-Ziffern geschrieben",
  "blockwerte-dezimal": "Blockwerte nebeneinander geschrieben",
  "block-gespiegelt": "Viererblock rückwärts gelesen",
  "ziffer-daneben": "Hex-Ziffer um eins daneben",
  "wert-statt-ziffer": "Wert statt Hex-Ziffer gewählt",
  "alphabet-position": "Im Alphabet statt in Hex gezählt",
  programm: "Programm läuft nicht richtig",
  // Binärkodierung
  "bitreihe-gespiegelt": "Bitreihe von rechts gelesen",
  "nullen-gezaehlt": "Nullen statt Einsen gezählt",
  "stellenwert-verrutscht": "Stellenwert vergessen oder zu viel",
  "bitreihe-abgeschrieben": "Bitreihe abgeschrieben",
  "einsen-gezaehlt": "Einsen gezählt statt addiert",
  "null-ohne-wirkung": "Alte Zahl noch einmal genannt",
  "null-an-dezimalzahl": "Null an die Dezimalzahl gehängt",
  "mehr-einsen-gewaehlt": "Zahl mit den meisten Einsen gewählt",
  "laenge-uebersehen": "Länge der Binärzahl übersehen",
  "stelle-uebersehen": "Vergleich von links nicht beendet",
  // Hexadezimalkodierung
  "reste-als-zahl": "Reste als Dezimalzahlen notiert",
  "noch-dezimal": "Dezimalzahl statt Hex geschrieben",
  "noch-hex": "Hex-Ziffern statt Bits geschrieben",
  "bloecke-vertauscht": "Viererblöcke vertauscht",
  "linker-block-falsch": "Linker Viererblock falsch",
  "rechter-block-falsch": "Rechter Viererblock falsch",
  "beide-bloecke-falsch": "Beide Viererblöcke falsch",
  "linke-ziffer-falsch": "Linke Hex-Ziffer falsch",
  "rechte-ziffer-falsch": "Rechte Hex-Ziffer falsch",
  "hex-zeichen": "Ungültiges Zeichen im Hex-Code",
  "bit-zeichen": "Ungültiges Zeichen im Bitmuster",
  // Brailleschrift
  "braille-zu-viele": "Punkt zu viel erhöht",
  "braille-zu-wenige": "Punkt fehlt",
  "braille-gemischt": "Punkte zu viel und zu wenig",
  "braille-reihe-falsch": "Falsche Zellenreihe gewählt",
  "braille-nummern-zeilenweise": "Nummern Reihe für Reihe gezählt",
  "braille-bits-spaltenweise": "Bitfolge spaltenweise gelesen",
  "braille-punktzahl-falsch": "Zahl der erhöhten Punkte falsch",
  "braille-leer-mitgezaehlt": "Leerzeichen-Muster mitgezählt",
  "braille-zwei-moeglichkeiten": "Möglichkeiten je Punkt falsch",
  "falsche-stelle-links": "Falsche Stelle gewählt",
  "falsche-stelle-rechts": "Falsche Stelle gewählt",
  // Morsecode
  "morse-folge-falsch": "Falsche Morsefolge gewählt",
  "morse-wort-falsch": "Falsches Wort zur Morsefolge gewählt",
  "ziffer-falsch": "Morse-Ziffer falsch gelesen",
  "ziffer-vertauscht": "Morse-Ziffer gespiegelt gelesen",
  "muster-laenge": "Ziffer mit falscher Zeichenzahl gewählt",
  "muster-gespiegelt": "Muster der Ziffern gespiegelt",
  "dauer-pausen-vergessen": "Pausen im Buchstaben nicht gezählt",
  "dauer-buchstabenpause": "Buchstabenpausen falsch gezählt",
  "dauer-strich": "Strich nicht als 3 Einheiten gerechnet",
  "pausen-zeichenzahl": "Zeichenzahl ohne Pausen nicht beachtet",
  "pausen-zeichen": "Zeichen ohne Pausen nicht verglichen",
  "braille-buchstaben-statt-ziffern": "Buchstaben statt Ziffern gelesen",
  "braille-null-als-zehn": "Braille-J als 10 gelesen",
  // Bildkodierung
  "bild-falsch": "Bild falsch ausgemalt",
  "raster-vertauscht": "Weiß und Schwarz vertauscht",
  "raster-spaltenweise": "Spaltenweise statt zeilenweise",
  "raster-versatz": "Zeilenumbruch verrutscht",
  "zeile-falsch": "Zeile der Bitfolge falsch",
  "stufe-falsch": "Graustufe falsch kodiert",
  "zweierblock-verrutscht": "Zweierblöcke falsch gebildet",
  "breite-falsch": "Falsche Breite gewählt",
  "pbm-breite-hoehe": "PBM: Höhe statt Breite gelesen",
  "pbm-breite-pixel": "PBM: Pixelzahl statt Breite",
  "pbm-breite-summe": "PBM: Breite und Höhe addiert",
  "pbm-zeilen-breite": "PBM: Breite statt Zeilenzahl",
  "pbm-zeilen-kopf-mitgezaehlt": "PBM: Kopfzeilen mitgezählt",
  "pbm-zeilen-pixel": "PBM: Pixelzahl statt Zeilenzahl",
  "pbm-pixel-summe": "PBM: Pixel addiert statt mal",
  "pbm-pixel-eine-zeile": "PBM: nur eine Zeile gezählt",
  "pbm-pixel-kopf-mitgezaehlt": "PBM: Kopfzeilen als Pixel gezählt",
  "pbm-p1-breite": "PBM: P1 als Breite gedeutet",
  "pbm-p1-grau": "PBM: P1 als Graustufen gedeutet",
  "pbm-p1-farbe": "PBM: P1 als Farbbild gedeutet",
  "pbm-fehler-p1": "PBM: P1 fälschlich als Fehler",
  "pbm-fehler-ziffern": "PBM: Nullen und Einsen als Fehler",
  "pbm-fehler-vertauscht": "PBM: Breite und Höhe verdächtigt",
  "summe-statt-produkt": "Breite und Höhe addiert",
  "bit-pro-pixel-vergessen": "Bit pro Pixel nicht beachtet",
  "byte-statt-bit": "Bit und Byte verwechselt",
  "grautoene-vertauscht": "Hellgrau und dunkelgrau vertauscht",
  "bit-statt-stufen": "Zahl der Bit statt der Stufen",
  "bit-mal-zwei": "Bit mal 2 statt verdoppelt",
  "einmal-falsch-verdoppelt": "Einmal zu selten oder zu oft verdoppelt",
  "stufen-statt-bit": "Zahl der Stufen statt der Bit",
  "bit-pro-pixel-falsch": "Bei Schwarzweiß 2 Bit je Pixel gerechnet",
  "mal-statt-durch-acht": "Mit 8 multipliziert statt geteilt",
  // Unbekannte Kodierungen
  "wort-passt-nicht": "Falsches Wort zum Code gewählt",
  "code-abgeschrieben": "Code abgeschrieben statt decodiert",
  "richtung-verkehrt": "Codebuch in falscher Richtung benutzt",
  verzaehlt: "Im Alphabet um eins verzählt",
  "wort-abgeschrieben": "Wort statt Code abgeschrieben",
  nachbarspalte: "Nachbarspalte im Codebuch abgelesen",
  "trennung-falsch": "Trennung der Zahlen falsch",
  "zahlenformat-falsch": "Zahlenformat nicht beachtet",
  "ab-null": "Alphabet bei 0 begonnen",
  "buchstabenzahl-falsch": "Alphabetnummer falsch",
  "zahlenanzahl-falsch": "Anzahl der Zahlen stimmt nicht",
  "nummern-abgeschrieben": "Nummern statt Zeichen abgeschrieben",
  "ascii-nachbar": "Nachbarzeichen in der Tafel",
  "ascii-leerzeichen-vergessen": "Leerzeichen vergessen",
  "ascii-nummer-statt-zeichen": "Nummer statt Zeichen getippt",
  "ascii-ziffer-statt-buchstabe": "Ziffer statt Buchstabe",
  "ascii-buchstabe-statt-ziffer": "Buchstabe statt Ziffer",
  "gross-klein": "Groß und klein verwechselt",
  "alphabetnummer-statt-ascii": "Alphabetnummer statt ASCII-Nummer",
  "ascii-keine-nummer": "Keine Nummern getippt",
  "nicht-zusammengefasst": "Dreiergruppen nicht zusammengefasst",
  "erstes-bit": "Nur erstes Zeichen je Gruppe genommen",
  "pz-ganze-quersumme": "Ganze Quersumme statt letzter Ziffer",
  "pz-nicht-ergaenzt": "Summe nicht bis zum Zehner ergänzt",
  "pz-ziffer-vergessen": "Eine Ziffer nicht mitgerechnet",
  "pz-rechenfehler": "Quersumme falsch addiert",
};

/** Was in einer „Fehler finden“-Aufgabe falsch war (`uebersehen-<Fehlerart>`: Das Kind hat diese Fehlerart nicht gefunden) */
const UEBERSEHEN: Record<string, string> = {
  "rest-falsch": "falscher Rest",
  "quotient-falsch": "falscher Quotient",
  "reste-falsch-gelesen": "Reste falsch herum",
  "letzter-rest-vergessen": "letzter Rest fehlt",
  "ergebnis-dezimal": "Reste als Dezimalzahl",
  "braillezelle-falsch": "falsche Braille-Zelle",
  "morsezeichen-falsch": "verrutschtes Morsezeichen",
  "lesezeichen-falsch": "falsch gelesenes Zeichen",
  "codebuch-falsch": "falsch decodiert",
  "bildzeile-falsch": "falsche Zeile der Bitfolge",
  "verfahren-falsch": "falsch umgesetzt",
  "bit": "gekipptes Bit im Muster",
  "doppelt": "doppeltes Muster",
  "vertauscht": "vertauschte Bits im Muster",
  "ziffernwert-falsch": "falscher Wert der Hex-Ziffer",
  "gewicht-falsch": "falscher Stellenwert",
  "malrechnung-falsch": "falsche Malaufgabe",
  "summe-falsch": "falsch addierte Summe",
  quersumme: "Werte statt Beiträge addiert",
  "winker-arm-versetzt": "Arm einen Schritt daneben",
  "winker-arme-vertauscht": "vertauschte Arme",
};

/** Keine Fehlvorstellungen, sondern fehlende Eingaben */
const KEINE_FEHLER = new Set(["unvollstaendig", "zeilen-offen", "keine-auswahl", "leer"]);

export interface KodierFehler {
  code: string;
  tag: string;
}

/** Fehlerart einer Prüfung: stabiler Code `kodier.<kompetenz>.<fehlercode>` und Stichwort (null = kein Fehler der Sache) */
export function fehlerArt(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): KodierFehler | null {
  const roh = p.fehlercode;
  if (p.richtig || !roh || KEINE_FEHLER.has(roh)) return null;
  const sauber = roh.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  const code = `kodier.${a.kompetenz.toLowerCase()}.${sauber}`.slice(0, 60);
  const uebersehen = roh.startsWith("uebersehen-") ? UEBERSEHEN[roh.slice("uebersehen-".length)] : undefined;
  const tag =
    TAGS[roh] ??
    (uebersehen
      ? `Übersehen: ${uebersehen}`
      : roh.startsWith("bit-fehlt")
        ? "Schalter fehlt"
        : roh.startsWith("bit-zu-viel")
          ? "Schalter zu viel"
          : "Antwort falsch");
  return { code, tag };
}

const ERGEBNIS_WORT = { first: "im 1. Versuch richtig", second: "im 2. Versuch richtig", failed: "nicht gelöst" } as const;

/** Wann die Aufgabe gelöst wurde; „second“ heißt: nach einem Fehlversuch, bei Programmen auch erst im 3. Versuch (`versuche` im Protokoll). */
export function ergebnisWort(ergebnis: keyof typeof ERGEBNIS_WORT, versuche?: number): string {
  return ergebnis === "second" && typeof versuche === "number" && versuche > 2 ? `im ${versuche}. Versuch richtig` : ERGEBNIS_WORT[ergebnis];
}

/** Kurzfassung für Lehrkraft-Ansicht und MCP: Auftrag, gegebene Antwort, richtig oder falsch */
export function kodierSummary(a: Aufgabe, log?: unknown): string {
  const kopf = `${a.titel} (${a.station}, ${a.kompetenz}): ${a.auftrag}`;
  const l = log as Partial<KodierLog> | undefined;
  if (!l || typeof l !== "object" || !l.antwort || typeof l.antwort !== "object" || !(l.ergebnis && l.ergebnis in ERGEBNIS_WORT)) return kopf;
  const antwort = antwortText(a, l.antwort);
  return `${kopf} Antwort: ${antwort || "(leer)"}; ${ergebnisWort(l.ergebnis, l.versuche)}${l.tipps ? `; Tipps: ${l.tipps}` : ""}`;
}
