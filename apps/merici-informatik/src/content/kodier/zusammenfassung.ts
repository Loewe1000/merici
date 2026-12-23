/**
 * Kurztexte zur Codierwerkstatt: Was das Kind eingegeben hat (für Lehrkraft-Ansicht, MCP und die Rückschau) und welche
 * Fehlerart zu einer falschen Antwort gehört. Reine Funktionen ohne Oberfläche, damit Server und Tests sie nutzen.
 */
import type { Anzeige, Aufgabe, Pruefung } from "./aufgaben";
import { ARM_NAMEN, punktNummern, type BraillePunkte } from "./codes";
import { rasterZuBits } from "./raster";
import { lampenText } from "./lampenHilfe";
import { alsAnzeigeListe, diagrammText, graphText, struktoText, tabelleText } from "./anzeigen";
import { FREIMAURER_TAFEL_TEXT, freimaurerText } from "./freimaurer";
import { programmAnzeigeText } from "./programmWelt";
import { eingabeZellen } from "./pruefen";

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
  /** Mehrzeichen-Einstellen: welche Zeichen das Kind schon eingestellt hat (fehlt: alle) */
  gesetzt?: boolean[];
  text?: string;
  /** gewählte Stelle (Format F), ab 0 */
  zeile?: number;
  wahl?: string;
  /** Mehrfachauswahl (Format S mit mehreren richtigen): die gewählten Optionen */
  wahlen?: string[];
  /** Reihenfolge (Format O): die ids der Karten, von oben nach unten */
  reihenfolge?: string[];
  /** Tabelle ausfüllen (Format K): Eingabe je Zelle, Schlüssel „Zeile-Spalte“ (beide ab 0) */
  zellen?: Record<string, string>;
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
    case "strichcode":
      return `Strichcode mit ${a.module.length} Modulen: ${a.module}`;
    case "farbe":
      return a.name ? `${a.name} (${a.rgb.join(", ")})` : a.rgb.join(", ");
    case "braille":
      return a.folge.map((p) => `Braille ${punktNummern(p as BraillePunkte).join("")}`).join(" ");
    case "winker":
      return a.folge.map(([l, r]) => `Winker links ${ARM_NAMEN[l]}, rechts ${ARM_NAMEN[r]}`).join("; ");
    case "code":
      return a.text;
    case "struktogramm":
      return `Struktogramm: ${struktoText(a.baum)}`;
    case "tabelle":
      return tabelleText(a.kopf, a.zeilen);
    case "graph":
      return graphText(a.knoten, a.kanten);
    case "diagramm":
      return diagrammText(a);
    case "programm":
      return programmAnzeigeText(a);
    case "freimaurer":
      return freimaurerText(a.zeichen);
    case "freimaurer-tafel":
      return FREIMAURER_TAFEL_TEXT;
  }
}

/**
 * Was die Bühne zusätzlich zeigt, als Text für die Lehrkraft-Zusammenfassung: nur bei Aufgaben mit weiteren Anzeigen
 * (S und K mit `zusatz`, O mit `reiz`). Aufgaben ohne sie haben keinen solchen Text, ihre Zusammenfassung bleibt gleich.
 */
export function gegebenText(a: Aufgabe): string {
  const liste: readonly Anzeige[] =
    a.format === "S" && a.zusatz?.length ? [a.reiz, ...a.zusatz] : a.format === "K" && a.zusatz?.length ? [...(a.reiz ? [a.reiz] : []), ...a.zusatz] : a.format === "O" ? alsAnzeigeListe(a.reiz) : [];
  return liste.map(anzeigeText).join(" ");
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
      if (a.richtigMehrere) return a.optionen.filter((o) => (e.wahlen ?? []).includes(o.id)).map((o) => o.text).join("; ");
      return a.optionen.find((o) => o.id === e.wahl)?.text ?? "";
    case "O":
      return (e.reihenfolge ?? []).map((id) => { const k = a.karten.find((x) => x.id === id); return k ? anzeigeText(k.anzeige) : "?"; }).join(" > ");
    case "K":
      return eingabeZellen(a).map((z) => `Zeile ${z.zeile + 1}, ${a.kopf[z.spalte] ?? `Spalte ${z.spalte + 1}`}: ${e.zellen?.[z.schluessel] ?? ""}`).join("; ");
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
  // Einführungsphase, Kryptologie (kapitel/codier-2-kryptologie.ts)
  "kr-trans-als-subst": "Transposition für Substitution gehalten",
  "kr-subst-als-trans": "Substitution für Transposition gehalten",
  "kr-trans-beides": "Verfahren nicht eindeutig erkannt",
  "kr-trans-buchstabe-fehlt": "Buchstaben passen nicht zum Klartext",
  "kr-trans-buchstaben-ersetzt": "Geheimtext hat andere Buchstaben",
  "kr-richtung-vertauscht": "Verschiebung in falscher Richtung",
  "kr-eins-daneben": "Um einen Platz verrutscht",
  "kr-nicht-konstant": "Verschiebung nicht überall gleich",
  "kr-nur-vertauscht": "Vertauscht statt ersetzt",
  "kr-raum-null-mitgezaehlt": "Schlüssel ohne Wirkung mitgezählt",
  "kr-raum-zu-wenig": "Schlüsselzahl zu klein gerechnet",
  "kr-raum-haelfte": "Nur die Hälfte der Schlüssel gezählt",
  "kr-raum-caesar-gewaehlt": "Caesar als größten Raum gewählt",
  "kr-raum-skytale-gewaehlt": "Skytale als größten Raum gewählt",
  "kr-raum-zuordnung-gewaehlt": "Zuordnung als größten Raum gewählt",
  "kr-sicher-caesar-sicher": "Caesar für sicher gehalten",
  "kr-sicher-lang": "Langen Text für sicherer gehalten",
  "kr-sicher-nur-trans": "Brute Force nur bei Transposition",
  "kr-sicher-schluessellaenge": "Schlüssellänge allein als Maß gewertet",
  "kr-sicher-fakultaet-verwechselt": "Schlüsselraum von Caesar verwechselt",
  "kr-sicher-textlaenge": "Schlüsselraum vom Text abhängig gedacht",
  "kr-haeuf-rang-verwechselt": "Platz der Häufigkeit verwechselt",
  "kr-haeuf-selten": "Seltenen Buchstaben gewählt",
  "kr-haeuf-immer-e": "E im Geheimtext erwartet",
  "kr-haeuf-kurz": "Kurzem Text vertraut",
  "kr-haeuf-trans": "Analyse bei Transposition überschätzt",
  "kr-haeuf-schluessel-noetig": "Schlüssel für die Analyse verlangt",
  "kr-haeuf-selten-q": "Seltenen Buchstaben für häufig gehalten",
  "kr-analyse-unentschieden": "Verfahren unentschieden gelassen",
  "kr-probe-sinnlos": "Sinnlosen Text als Lösung gewählt",
  "kr-fehlerursache-falsch": "Fehlerursache falsch bestimmt",
  "kr-vig-fehler-vermutet": "Fehler im Verfahren vermutet",
  "kr-vig-monoalph": "Vigenère für monoalphabetisch gehalten",
  "kr-vig-schluesselwechsel": "Schlüsselwechsel statt Wiederholung",
  "kr-vig-haeuf-caesar": "Caesar für Vigenère gehalten",
  "kr-vig-haeuf-trans": "Transposition für Vigenère gehalten",
  "kr-prog-ohne-rest": "Rest beim Teilen durch 26 vergessen",
  "kr-prog-buchstabe-statt-zahl": "Mit Buchstabe statt Stelle gerechnet",
  "kr-prog-rest-falsche-zahl": "Rest durch 25 statt durch 26",
  "kr-prog-rest-zu-frueh": "Rest an falscher Stelle gebildet",
  "kr-prog-klammer-fehlt": "Klammer um p + k vergessen",
  "kr-prog-ueberschrieben": "Ergebnis überschrieben statt angehängt",
  "kr-prog-rueckwaerts": "Buchstaben vorn statt hinten angehängt",
  "kr-prog-return-zu-frueh": "return zu früh",
  "kr-prog-kein-abbruch": "Abbruch beim falschen Wort vermutet",
  "kr-prog-falsche-stelle": "Fehler an falscher Stelle gesucht",
  "kr-prog-alphabet-verlaengert": "Alphabet verlängert statt Rest gebildet",
  "kr-muster-wiederholung-fehlt": "Wiederholung im Muster übersehen",
  "kr-muster-andere-stelle": "Wiederholung an anderer Stelle",
  "kr-muster-zu-viele-gleich": "Verschiedene Buchstaben gleichgesetzt",
  "kr-luecke-vergeben": "Vergebenen Buchstaben erneut benutzt",
  "kr-luecke-kein-wort": "Buchstabe ergibt kein Wort",
  "kr-kasiski-vielfaches": "Vielfaches der Schlüssellänge gewählt",
  "kr-kasiski-teiler-selten": "Seltenen Teiler gewählt",
  "kr-kasiski-abstand": "Abstand als Schlüssellänge genommen",
  "kr-tausch-geheim-gesehen": "Geheime Farbe für öffentlich gehalten",
  "kr-tausch-schluessel-gesehen": "Gemeinsame Farbe für verschickt gehalten",
  "kr-tausch-sym-als-asym": "Symmetrisch für asymmetrisch gehalten",
  "kr-tausch-asym-als-sym": "Asymmetrisch für symmetrisch gehalten",
  "kr-otp-wort": "Merkbares Wort als Schlüssel",
  "kr-otp-wiederholt": "Schlüssel wiederholt wie bei Vigenère",
  "kr-otp-verfahren-geheim": "Geheimes Verfahren verlangt",
  "kr-otp-mehrfach": "Schlüssel mehrfach benutzt",
  "kr-otp-kurz": "Kurzen Schlüssel erlaubt",
  "kr-otp-laenge": "Länge des Geheimtexts übersehen",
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
  "ean-modul-verlesen": "Modul im Strichcode verlesen",
  "ean-zeile-verrutscht": "Zeile der EAN-Tabelle verrutscht",
  "ean-r-statt-l": "R-Code statt L-Code genommen",
  "ean-l-statt-r": "L-Code statt R-Code genommen",
  "ean-gespiegelt": "Block gespiegelt geschrieben",
  "ean-block-falsch": "Block der EAN-8 falsch gelesen",
  "ean-rueckwaerts": "Strichcode rückwärts gelesen",
  "ean-rechts-l-code": "Rechte Hälfte nicht mit dem R-Code gelesen",
  "ean-nur-ziffern": "Andere Zeichen als Ziffern getippt",
  "ean-zehn-statt-null": "Prüfziffer 10 statt 0",
  "ean-summe-statt-pz": "Summe statt Prüfziffer",
  "ean-endziffer-statt-ergaenzung": "Endziffer der Summe statt Ergänzung",
  "ean-ohne-gewichte": "Prüfziffer ohne Gewichte gerechnet",
  "ean-gewichte-vertauscht": "Gewichte mit 1 begonnen",
  "ean-tippfehler-einzeln": "Einzelfehler für unbemerkt gehalten",
  "ean-tippfehler-nachbar": "Bemerkten Dreher für unbemerkt gehalten",
  "ean-tippfehler-zwei": "Zwei Fehler für unbemerkt gehalten",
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
  "nullen-fehlen": "Führende Nullen fehlen",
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
  // Reihenfolge, Tabelle ausfüllen, Mehrfachauswahl
  "reihenfolge-falsch": "Reihenfolge falsch",
  "reihenfolge-anfang": "Falscher Anfang der Reihenfolge",
  "zelle-falsch": "Zelle falsch ausgefüllt",
  "auswahl-zu-wenig": "Richtige Antwort nicht gewählt",
  "auswahl-zu-viel": "Falsche Antwort mitgewählt",
  "auswahl-gemischt": "Auswahl teils falsch",
  // Informatik-Kapitel (Beispielübungen der Welle 0)
  "ausgabegeraet-gewaehlt": "Ausgabegerät als Eingabe gewählt",
  "eingabegeraet-gewaehlt": "Eingabegerät als Ausgabe gewählt",
  "bauteil-verwechselt": "Bauteil verwechselt",
  "speicher-verwechselt": "Speicherarten verwechselt",
  "eva-verwechselt": "EVA-Schritte verwechselt",
  "eingabe-ausgabe-verwechselt": "Eingabe und Ausgabe verwechselt",
  "geraet-verwechselt": "Gerätefunktion verwechselt",
  "baustein-verwechselt": "Programmbaustein verwechselt",
  "tabellenbegriff-verwechselt": "Tabellenbegriffe verwechselt",
  "automat-kein-endzustand": "Kein Endzustand erreicht",
  // Programm mit Welt (Fehlerarten von `mutationen` in programmWelt.ts)
  zaehlfehler: "Schleife falsch gezählt",
  drehrichtung: "Drehrichtung verwechselt",
  "drehung-vergessen": "Drehung übersehen",
  "schritt-vergessen": "Schritt übersehen",
  "schritt-doppelt": "Schritt zu viel gezählt",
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
  "hex-als-dezimal-gelesen": "Hex-Byte als Dezimalzahl gelesen",
  "hex-ziffern-vertauscht": "Hex-Ziffern vertauscht",
  "zeilenumbruch-vergessen": "Zeilenumbruch 0A vergessen",
  "satzzeichen-verwechselt": "Satzzeichen verwechselt",
  "satzzeichen-vergessen": "Satzzeichen vergessen",
  "nur-buchstaben-gezaehlt": "Nur Buchstaben als Bytes gezählt",
  "ziffern-statt-bytes-gezaehlt": "Hex-Ziffern statt Bytes gezählt",
  "zeichen-statt-hex": "Zeichen statt Hex-Byte getippt",
  "differenz-vergessen": "Differenz 20 nicht angewendet",
  "differenz-dezimal": "32 als Hex-Zahl addiert",
  "differenz-richtung": "Differenz in falscher Richtung",
  "differenz-bei-allen": "Auch kleine Buchstaben um 20 erhöht",
  "pz-ganze-quersumme": "Ganze Quersumme statt letzter Ziffer",
  "pz-nicht-ergaenzt": "Summe nicht bis zum Zehner ergänzt",
  "pz-ziffer-vergessen": "Eine Ziffer nicht mitgerechnet",
  "pz-rechenfehler": "Quersumme falsch addiert",
  // Jahrgang 10, Kapitel 2 Netzwerke und Internet
  "net-server-als-client": "Server als Client gewählt",
  "net-verbinder-als-client": "Router oder Switch als Client gewählt",
  "net-endgeraet-gewaehlt": "Endgerät statt Router/Switch gewählt",
  "net-router-switch": "Router und Switch verwechselt",
  "net-zentral-dezentral": "Zentral und dezentral verwechselt",
  "net-verbindungen-gezaehlt": "Viele Verbindungen als zentral gedeutet",
  "net-mitte-gedeutet": "Gerät in der Mitte als dezentral gesehen",
  "net-weg-gesperrt": "Weg trotz Ausfall für frei gehalten",
  "net-ersatzweg-vorhanden": "Ersatzweg übersehen",
  "net-zentral-vorteil": "Zentralen Rechner als Vorteil gesehen",
  "net-dezentral-gedeutet": "Dezentral falsch gedeutet",
  "net-kabel-gespart": "Dezentral mit weniger Kabeln verwechselt",
  "net-geschwindigkeit-gedeutet": "Geschwindigkeit als Grund genannt",
  "net-router-unnoetig": "Router für unnötig gehalten",
  "net-weg-fest": "Festen Weg der Pakete angenommen",
  "net-dns-verwechselt": "Gerät statt DNS-Server gewählt",
  "net-dns-webserver": "Webserver statt DNS-Server gewählt",
  "net-dns-router": "Router statt DNS-Server gewählt",
  "net-ip-bereich": "Zahl über 255 übersehen",
  "net-ip-anzahl": "Anzahl der Zahlen übersehen",
  "net-ip-zeichen": "Buchstabe in der Adresse übersehen",
  "net-ip-trenner": "Falschen Trenner übersehen",
  "net-ip-gueltig-gewaehlt": "Gültige Adresse für ungültig gehalten",
  "net-weg-laenger": "Längeren Weg gewählt",
  "net-weg-leitung-fehlt": "Fehlende Leitung übersehen",
  "net-anderes-netz-gewaehlt": "Anderes Netz gewählt",
  "net-adresse-doppelt": "Schon vergebene Adresse gewählt",
  "net-adresse-reserviert": "Reservierte Adresse gewählt",
  "net-baustein-unnoetig": "Unnötigen Baustein gewählt",
  "net-verbunden-gewaehlt": "Angeschlossenes Gerät als getrennt",
  "net-linie-vorhanden": "Vorhandene Leitung als fehlend gewählt",
  "net-switch-internet": "Switch direkt am Internet angenommen",
  "net-lokal-als-verteilt": "Lokale Anwendung als verteilt gewählt",
  "net-verteilt-als-lokal": "Verteilte Anwendung als lokal gewählt",
  "net-art-falsch": "Lokal und verteilt verwechselt",
  "net-grund-falsch": "Begründung passt nicht zur Art",
  "net-info-gleichgesetzt": "Information und Daten gleichgesetzt",
  "net-info-eindeutig": "Eine einzige Darstellung angenommen",
  "net-daten-nur-zahlen": "Daten nur als Zahlen gesehen",
  "net-info-ist-bits": "Bits mit Information verwechselt",
  "net-deutung-vergessen": "Deutung der Daten vergessen",
  "net-mehr-daten": "Datenmenge mit Information gleichgesetzt",
  "net-daten-nur-computer": "Daten nur im Computer gesehen",
  "net-info-andere-zahl": "Darstellung einer anderen Zahl gewählt",
  "net-codierfehler-uebersehen": "Richtige Zeile für fehlerhaft gehalten",
  // Jahrgang 10, Kapitel 3 Internet und Datenschutz
  "nutzung-verwechselt": "Nutzungsart verwechselt",
  "anfrage-zu-allgemein": "Suchanfrage zu allgemein",
  "anfrage-unvollstaendig": "Wichtiges Stichwort fehlt",
  "anfrage-zu-lang": "Zu viele Füllwörter in der Suche",
  "anfrage-falscher-begriff": "Suchbegriffe passen nicht zum Ziel",
  "anfrage-mehrdeutig": "Mehrdeutiges Wort nicht eingegrenzt",
  "anzeige-verwechselt": "Anzeige im Treffer verwechselt",
  "suche-mythos": "Suchmaschine falsch eingeschätzt",
  "quelle-seite-falsch": "Seiten falsch verglichen",
  "quelle-aeusserlich": "Äußerlichkeit statt Merkmal",
  "url-subdomain": "Betreiber hinter Subdomain übersehen",
  "url-aehnlich": "Ähnliche Adresse für echt gehalten",
  "url-zusatz": "Adresse mit Zusatz für echt gehalten",
  "interesse-falsch": "Interesse des Betreibers verkannt",
  "chance-risiko-verwechselt": "Möglichkeit und Risiko verwechselt",
  "loeschen-mythos": "Löschen für endgültig gehalten",
  "schuetzenswert-verwechselt": "Besonders schützenswert verwechselt",
  "phishing-erfunden": "Merkmal steht nicht in der Mail",
  "berechtigung-noetig": "Nötigen App-Zugriff für unnötig gehalten",
  "einnahme-falsch": "Einnahmequelle falsch zugeordnet",
  "https-verwechselt": "http und https verwechselt",
  "urteil-falsch": "Sicherheit falsch eingeschätzt",
  "recht-verwechselt": "Datenschutzrecht verwechselt",
  "recht-mythos": "Irrtum über Datenschutzregeln",
  "rechtsgrundlage-falsch": "Rechtsgrundlage falsch gewählt",
  // Jahrgang 9, Sensoren und Aktoren
  "sa-sensor-aktor": "Sensor und Aktor verwechselt",
  "sa-sensor-unpassend": "Unpassenden Sensor gewählt",
  "sa-bauteil-zuviel": "Überflüssiges Bauteil gewählt",
  "sa-zeile-rolle": "Rolle einer Programmzeile verwechselt",
  "sa-hell-dunkel": "Hell und dunkel verwechselt",
  "sa-werte-verglichen": "Messwerte falsch verglichen",
  "sa-schwelle-niedrig": "Schwellenwert zu niedrig",
  "sa-schwelle-hoch": "Schwellenwert zu hoch",
  "sa-und-oder": "„und“ und „oder“ verwechselt",
  "sa-bedingung-nein": "Bedingung nicht erfüllt",
  "sa-vergleich-umgekehrt": "Vergleichszeichen falsch herum",
  "sa-ausgaben-vertauscht": "Ausgaben vertauscht",
  "sa-sensor-programm": "Falscher Sensor im Programm",
  "sa-schwelle-programm": "Falscher Schwellenwert im Programm",
  "sa-zeile-in-ordnung": "Richtige Zeile für falsch gehalten",
  "sa-ereignis-ueberschrieben": "Überschriebenes Bild gewählt",
  "sa-ereignis-nicht": "Ereignis nicht eingetreten",
  "sa-ereignis-ignoriert": "Ereignisse nicht beachtet",
  // Jahrgang 9, Algorithmen (jg9-2-algorithmen.ts)
  "schachtelung-falsch": "Verzweigung in die Schleife geschachtelt",
  "ja-nein-vertauscht": "Ja- und Nein-Zweig vertauscht",
  "blick-falsch": "Blickrichtung falsch bestimmt",
  "verzweigung-ignoriert": "Verzweigung beim Ausführen ignoriert",
  "ziel-ungeprueft": "Ziel nicht genau geprüft",
  "vorbei-verwechselt": "Vorbeilaufen am Ziel falsch beurteilt",
  "verfehlt-verwechselt": "Verfehlen des Ziels falsch beurteilt",
  "absturz-verwechselt": "Absturz falsch beurteilt",
  "falscher-block": "Falschen Block gewählt",
  "falsche-stelle": "Block an falscher Stelle eingefügt",
  "karotte-ausgelassen": "Prüfen und Sammeln vergessen",
  "reihenfolge-vertauscht": "Reihenfolge in der Schleife vertauscht",
  "sammeln-ohne-pruefen": "Sammeln ohne Prüfung",
  "welt-nicht-geprueft": "Programm nicht in jeder Welt geprüft",
  "hilfsvariable-nicht-benutzt": "Hilfsvariable falsch benutzt",
  "zuweisung-ueberschreibt": "Überschriebenen Wert vergessen",
  "wert-falsch-gerechnet": "Wert der Variablen falsch ausgerechnet",
  "zaehler-zuruecksetzen": "Zähler in jedem Durchlauf zurückgesetzt",
  "zaehler-immer-zaehlen": "Zähler außerhalb der Bedingung erhöht",
  "zaehler-sonst-zweig": "Zähler im falschen Zweig erhöht",
  "zaehler-falscher-start": "Zähler mit falschem Startwert begonnen",
  // Jahrgang 10, Algorithmen vertiefen (kapitel/jg10-1-algorithmen-vertiefen.ts)
  "symbol-anweisung-gewaehlt": "Baustein für eine Anweisung gehalten",
  "symbol-folge-gewaehlt": "Baustein für eine Folge gehalten",
  "symbol-verzweigung-gewaehlt": "Baustein für eine Verzweigung gehalten",
  "symbol-schleife-gewaehlt": "Baustein für eine Schleife gehalten",
  "strukto-rechnung": "Rechnung oder Startwert abweichend",
  "strukto-operator": "Vergleichszeichen abweichend",
  "strukto-grenzzahl": "Zahl in der Bedingung abweichend",
  "strukto-zweige": "Ja- und Nein-Zweig vertauscht",
  "strukto-schleifengrenze": "Anfang oder Ende der Schleife abweichend",
  "strukto-reihenfolge": "Reihenfolge der Schritte vertauscht",
  "luecke-grenze": "Grenzfall „gleich“ falsch behandelt",
  "luecke-richtung": "Vergleich in falscher Richtung",
  "test-normalfall": "Normalfall statt Grenzwert gewählt",
  "test-andere-grenze": "Grenzwert einer anderen Grenze",
  "test-falsche-seite": "Grenze nur von einer Seite getestet",
  "zeile-return": "Fehler in der Rückgabe gesucht",
  "zeile-andere-bedingung": "Richtige Bedingung als Fehler gewählt",
  "teil-anderes-teilproblem": "Schritt falschem Teilproblem zugeordnet",
  "teil-fremder-schritt": "Schritt eines anderen Teilproblems",
  "teil-reihenfolge": "Blöcke in falscher Reihenfolge",
  "teil-luecke": "Teilproblem im Ablauf vergessen",
  "teil-fremd": "Fremden Block im Ablauf übersehen",
  // Automaten (Q2, Kapitel 1)
  "automat-start-falsch": "Startzustand falsch erkannt",
  "automat-ende-falsch": "Endzustand falsch erkannt",
  "automat-zustandszahl": "Zustände falsch gezählt",
  "automat-alphabet": "Alphabet falsch abgelesen",
  "automat-sprache-falsch": "Sprache passt nicht zum Automaten",
  "automat-fehlerzustand": "Fehlerzustand nicht erkannt",
  "automat-zustand-falsch": "Zustand nach dem Wort falsch",
  "automat-folge-falsch": "Zustandsfolge falsch gelesen",
  "automat-kuerzestes-wort": "Kürzestes Wort falsch bestimmt",
  "automat-ablehnen-grund": "Grund der Ablehnung falsch",
  "automat-bedeutung-falsch": "Bedeutung des Zustands falsch",
  "automat-endzustaende-falsch": "Endzustände falsch gewählt",
  "automat-kante-falsch": "Kante führt zum falschen Zustand",
  "mealy-ein-aus-verwechselt": "Eingabe und Ausgabe vertauscht",
  "mealy-wie-dea": "Mealy-Automat mit DEA verwechselt",
  "mealy-ausgabe-falsch": "Ausgabe falsch bestimmt",
  "mealy-zustand-falsch": "Folgezustand falsch",
  "mealy-start-falsch": "Im falschen Zustand gestartet",
  "mealy-eingabe-falsch": "Eingabe passt nicht zur Ausgabe",
  "mealy-funktion-falsch": "Funktion des Automaten falsch",
  "grenzen-regulaer-verwechselt": "Erkennbare Sprache als unmöglich",
  "grenzen-wort-falsch": "Wort der Sprache falsch beurteilt",
  "grenzen-begruendung-falsch": "Grund für die Grenze falsch",
  "grenzen-begrenzt": "Begrenzte Sprache falsch eingeordnet",
  "grenzen-zustaende-falsch": "Zustandszahl falsch bestimmt",
  // Q1, Datenbanken (kapitel/q1-2-datenbanken.ts)
  "db-datensaetze-attribute": "Datensätze und Attribute vertauscht",
  "db-schluessel-name": "Name als Schlüssel gewählt",
  "db-schluessel-wert": "Wertattribut als Schlüssel gewählt",
  "db-reihenfolge-statt-schluessel": "Zeilenreihenfolge statt Schlüssel",
  "db-fk-falsche-seite": "Fremdschlüssel auf der falschen Seite",
  "db-verknuepfung-wert": "Über Werte statt Schlüssel verknüpft",
  "db-fk-ohne-ziel": "Fremdschlüssel ohne Gegenstück",
  "db-begriff-schluessel": "Schlüssel mit Redundanz verwechselt",
  "db-redundanz-anomalie": "Redundanz mit Anomalie verwechselt",
  "db-anomalie-art": "Art der Anomalie verwechselt",
  "db-redundanz-statt-anomalie": "Redundanz statt Anomalie gewählt",
  "db-anomalie-harmlos": "Harmlosen Fall als Anomalie gewählt",
  "db-zerlegen-attribut": "Attribut in falscher Tabelle",
  "db-where-und-oder": "AND und OR verwechselt",
  "db-where-grenze": "Grenze falsch (über, ab, unter, bis)",
  "db-bedingung-vergessen": "Teil der Bedingung vergessen",
  "db-vergleich-umgekehrt": "Vergleichszeichen in falscher Richtung",
  "db-wert-falsch": "Falscher Vergleichswert",
  "db-select-falsche-spalte": "Falsche Spalte hinter SELECT",
  "db-select-spaltenwahl": "Spalten im Ergebnis falsch bestimmt",
  "db-verbund-pk-pk": "Zwei Primärschlüssel verglichen",
  "db-verbund-spalten": "Falsche Spalten verbunden",
  "db-verbund-ohne-bedingung": "Verbundbedingung fehlt",
  "db-verbund-filter-fehlt": "Einschränkung im Verbund vergessen",
  "db-aggregat-verwechselt": "Aggregatfunktion verwechselt",
  "db-aggregat-ohne-where": "WHERE bei Aggregat vergessen",
  "db-aggregat-spalte": "Aggregat auf falscher Spalte",
  "db-gruppe-falsch": "Falsche Spalte hinter GROUP BY",
  "db-dsgvo-personenbezug": "Personenbezug falsch eingeschätzt",
  "db-dsgvo-recht": "Betroffenenrecht verwechselt",
  "db-dsgvo-grundsatz": "DSGVO-Grundsatz verwechselt",
  "db-dsgvo-aussage": "Aussage zur DSGVO falsch eingeschätzt",
  "db-loeschen-name": "Löschen über den Namen",
  "db-loeschen-alles": "Alle Datensätze gelöscht",
  "db-loeschen-falsche-id": "Datensatz einer anderen Person gewählt",
  // Q2, Objektorientierte Programmierung (kapitel/q2-2-oop.ts)
  "oop-begriff-klasse": "Als Klasse gehalten",
  "oop-begriff-konstruktor": "Als Konstruktor gehalten",
  "oop-begriff-attribut": "Als Attribut gehalten",
  "oop-begriff-methode": "Als Methode gehalten",
  "oop-begriff-objekt": "Als Objekterzeugung gehalten",
  "oop-begriff-aufruf": "Als Methodenaufruf gehalten",
  "oop-objekt-verwechselt": "Wert des anderen Objekts genommen",
  "oop-startwert-statt-ergebnis": "Startwert statt Ergebnis genommen",
  "oop-wert-falsch-gerechnet": "Wert falsch ausgerechnet",
  "oop-self-im-kopf-vergessen": "self im Methodenkopf vergessen",
  "oop-self-vor-attribut-vergessen": "self. vor dem Attribut vergessen",
  "oop-attribut-ueberschrieben": "Attribut überschrieben statt geändert",
  "oop-bereich-name": "Als Klassenname gelesen",
  "oop-bereich-attribute": "Als Attribut gelesen",
  "oop-bereich-methoden": "Als Methode gelesen",
  "oop-attribut-fehlt": "Attribut fehlt",
  "oop-methode-fehlt": "Methode fehlt",
  "oop-name-weicht-ab": "Name weicht ab",
  "oop-datentyp-falsch": "Datentyp im Diagramm falsch",
  "oop-eintrag-zu-viel": "Eintrag zu viel im Diagramm",
  "oop-benoetigte-methode-fehlt": "Benutzte Methode fehlt",
  "oop-eintrag-erfunden": "Eintrag nicht in der Beschreibung",
  "oop-stelle-parameter": "Als Parameter gehalten",
  "oop-stelle-argument": "Als Argument gehalten",
  "oop-stelle-rueckgabe": "Als Rückgabewert gehalten",
  "oop-stelle-attribut": "Als Attribut gehalten",
  "oop-none-statt-wert": "None statt Rückgabewert erwartet",
  "oop-zu-viele-ausgaben": "Ausgaben zu viel gezählt",
  "oop-print-statt-return": "print mit return verwechselt",
  "oop-ausgabe-in-methode-uebersehen": "Ausgabe in der Methode übersehen",
  "oop-return-print-verwechselt": "return und print verwechselt",
  "oop-attribut-aenderung-verwechselt": "Attributänderung falsch beurteilt",
  "oop-attribut-statt-return": "Attribut geändert statt zurückgegeben",
  "oop-return-vergessen":"return vergessen",
  "oop-doppelpunkt-vergessen":"Doppelpunkt vergessen",
  "oop-parameter-ignoriert": "Parameter nicht verwendet",
  "oop-art-global": "Als globale Variable gehalten",
  "oop-art-lokal": "Als lokale Variable gehalten",
  "oop-art-attribut": "Als Attribut gehalten",
  "oop-lokale-ausserhalb-sichtbar": "Lokale Variable außerhalb gesehen",
  "oop-ausgabe-vor-fehler-vergessen": "Ausgabe vor dem Fehler vergessen",
  "oop-global-vergessen": "global vergessen",
  "oop-fehler-uebersehen": "Fehler im Programm übersehen",
  "oop-fehlerart-verwechselt": "Fehlerart verwechselt",
  "oop-global-lesen-verboten": "Globales Lesen für Fehler gehalten",
  "oop-global-geaendert": "Globale Variable als geändert gedacht",
  "oop-lokal-statt-global": "Lokale statt globale Variable geändert",
  "oop-global-ueberschrieben": "Globalen Wert ersetzt statt erhöht",
  "oop-typ-als-int": "Als int gehalten",
  "oop-typ-als-float": "Als float gehalten",
  "oop-typ-als-str": "Als str gehalten",
  "oop-typ-als-bool": "Als bool gehalten",
  "oop-int-teilt-wert": "Zahl wie ein geteiltes Objekt behandelt",
  "oop-objekt-kopie-gedacht": "Objektreferenz als Kopie gedacht",
  "oop-is-gleich-verwechselt": "is mit gleichem Aufbau verwechselt",
  "oop-gleichheit-attribute-gedacht": "== als Attributvergleich gedacht",
  // Q1, Kapitel 1 Datenanalyse und KI
  "da-begriff-vertauscht": "Datensatz, Attribut, Wert vertauscht",
  "da-begriff-tabelle": "Ganze Tabelle statt Teil gewählt",
  "da-struktur-mehrere": "Mehrere Werte je Zelle vermutet",
  "da-struktur-einheiten": "Verschiedene Einheiten vermutet",
  "da-struktur-schreibweise": "Schreibweisen als Problem vermutet",
  "da-struktur-fehlend": "Fehlende Werte vermutet",
  "da-schluessel-doppelt": "Schlüssel mit doppelten Werten gewählt",
  "da-filter-nicht-erfuellt": "Datensatz erfüllt den Filter nicht",
  "da-formel-andere-funktion": "Formel liefert etwas anderes",
  "da-dg-typ-saeulen": "Säulendiagramm gewählt",
  "da-dg-typ-linie": "Liniendiagramm gewählt",
  "da-dg-typ-kreis": "Kreisdiagramm gewählt",
  "da-dg-aussage-falsch": "Aussage passt nicht zum Diagramm",
  "da-dg-achse-saeulenhoehe": "Säulenhöhe statt Achsenwerte verglichen",
  "da-perz-falsches-gatter": "Einstellung ergibt falsches Gatter",
  "da-perz-aussage-falsch": "Falsche Aussage zum Perzeptron gewählt",
  "da-knn-alle-gezaehlt": "Alle Punkte statt nächste gezählt",
  "da-baum-falscher-ast": "Im Baum falsch abgebogen",
  "da-test-menge-gedacht": "Menge der Daten statt Trennung gedacht",
  "da-test-fehler-noetig": "Fehler beim Test für nötig gehalten",
  "da-regel-statt-lernen": "Feste Regeln für Lernen gehalten",
  "da-halluz-sicher-klingt": "Sicherem Ton geglaubt",
  "da-halluz-wiederholung": "Wiederholung für Beweis gehalten",
  "da-halluz-ehrlich-bitten": "Bitte um Ehrlichkeit statt Prüfung",
  "da-datenschutz-harmlos": "Harmlose Eingabe als kritisch gewählt",
  "da-bias-gruppe-verwechselt": "Bevorzugte Gruppe verwechselt",
  "da-bias-gleich": "Verzerrung in den Daten übersehen",
  // Q2 Kapitel 3: Sortieren und Datenstrukturen
  "reihung-ab-eins": "Index ab 1 gezählt",
  "reihung-daneben": "Eine Stelle daneben gelesen",
  "reihung-index-als-wert": "Index mit Wert verwechselt",
  "reihung-position-statt-index": "Platznummer statt Index genannt",
  "reihung-von-hinten": "Von hinten statt von vorn gezählt",
  "reihung-insert-ersetzt": "insert ersetzt statt einzufügen",
  "reihung-pop-vorn": "pop() vorn statt hinten",
  "reihung-append-vorn": "append vorn statt hinten",
  "reihung-pop-null-hinten": "pop(0) hinten statt vorn",
  "reihung-operation-vergessen": "Eine Operation vergessen",
  "suche-linear-statt-binaer": "Linear statt binär begonnen",
  "suche-ende-statt-mitte": "Ende statt Mitte geprüft",
  "suche-mitte-daneben": "Mitte um einen Platz verfehlt",
  "suche-unsortiert": "Unsortierte Liste für sortiert gehalten",
  "sort-schon-fertig": "Liste schon fertig sortiert gedacht",
  "sort-nur-ein-tausch": "Nur ein Paar verglichen",
  "sort-selection-statt-bubble": "Selectionsort statt Bubblesort",
  "sort-paare-ausgelassen": "Nachbarpaare ausgelassen",
  "sort-bubble-statt-selection": "Bubblesort statt Selectionsort",
  "sort-nachruecken": "Werte nachgerückt statt getauscht",
  "sort-schritte-falsch": "Zu viele oder zu wenige Schritte",
  "sort-tausch-statt-einfuegen": "Getauscht statt eingefügt",
  "sort-nicht-eingefuegt": "Wert nicht eingefügt",
  "sort-vorn-eingefuegt": "Wert immer ganz vorn eingefügt",
  "sort-einfuegen-daneben": "Einfügestelle um eins verfehlt",
  "sort-bubble-gewaehlt": "Bubblesort für passend gehalten",
  "sort-selection-gewaehlt": "Selectionsort für passend gehalten",
  "sort-insertion-gewaehlt": "Insertionsort für passend gehalten",
  "stapel-wie-schlange": "Stapel wie eine Schlange gelesen",
  "schlange-wie-stapel": "Schlange wie einen Stapel gelesen",
  "stapel-mitte-gewaehlt": "Wert aus der Mitte gewählt",
  "stapel-schlange-verwechselt": "Stapel und Schlange verwechselt",
  "klammer-art-falsch": "Klammerart passt nicht",
  "klammer-zu-viel": "Schließende Klammer ohne öffnende",
  "klammer-offen": "Öffnende Klammer nie geschlossen",
  "zk-ende-dabei": "Endindex beim Ausschnitt mitgezählt",
  "zk-grenze-daneben": "Ausschnittgrenze um eins verfehlt",
  "zk-ab-eins": "Zeichen ab 1 gezählt",
  "zk-vorn-statt-hinten": "Vom Anfang statt vom Ende gezählt",
  "zk-kein-palindrom": "Kein Palindrom für Palindrom gehalten",
  "zk-nur-enden": "Nur Anfang und Ende verglichen",
  "zk-laenge-statt-inhalt": "Länge statt Inhalt geprüft",
  "zk-reversed-objekt": "reversed mit Wort verglichen",
  "zk-andere-bedingung": "Bedingung prüft etwas anderes",
  "aufwand-linear-gewaehlt": "Linear für passend gehalten",
  "aufwand-quadratisch-gewaehlt": "Quadratisch für passend gehalten",
  "aufwand-log-gewaehlt": "Logarithmisch für passend gehalten",
  "lauf-falsch-gezaehlt": "Lauf falsch gezählt",
  "lauf-zahl-hinten": "Zahl hinter das Zeichen gesetzt",
  "lauf-eins-vergessen": "Einzelzeichen ohne 1 notiert",
  "lauf-lohnt-doch": "Lauflänge verkürzt hier doch",
  "huff-haeufigkeit-vertauscht": "Häufigkeit und Codelänge vertauscht",
  "huff-haeufigkeit-ignoriert": "Häufigkeiten nicht verglichen",
  "huff-praefix": "Code ist Anfang eines anderen",
  "ean-preis": "Prüfziffer mit Preis verwechselt",
  "ean-anzahl": "Prüfziffer mit Ziffernzahl verwechselt",
  "ean-pz-stelle": "Prüfziffer mit Artikelziffer verwechselt",
  "ean-gueltig-gewaehlt": "Gültige Nummer als Lesefehler gewählt",
  "ham-pruefmenge": "Paritätsgruppe falsch gewählt",
  "ham-erkennen-korrigieren": "Erkennen und Korrigieren verwechselt",
  "ham-ein-bit": "Mehrere Fehler korrigierbar geglaubt",
  "ham-paritaet-stelle": "Stelle der Paritätsbits falsch",
  "ham-paritaet-gerade": "Gerade und ungerade Parität verwechselt",
  "ham-qr-korrektur": "QR-Fehlerkorrektur übersehen",
  "vn-komponente-verwechselt": "Komponente verwechselt",
  "vn-bus-verwechselt": "Busart verwechselt",
  "vn-aussage-falsch": "Aussage zum Rechneraufbau falsch",
  "py-baustein-verwechselt": "Grundbaustein verwechselt",
  "py-einrueckung": "Einrückung übersehen",
  "py-range-ende": "Endwert von range mitgezählt",
  "py-range-start": "Startwert von range falsch",
  "py-range-schritt": "Schrittweite von range übersehen",
  "py-koerper-uebersehen": "Rechnung im Schleifenrumpf übersehen",
  "py-schleife-rumpf": "Schleifenrumpf falsch abgegrenzt",
  "py-bedingung-grenze": "Grenzwert der Bedingung falsch",
  "py-bedingung-rest": "Rest bei Modulo falsch gedeutet",
  "py-bedingung-gleich": "== statt Vergleich mit Grenze",
  "py-bedingung-falsch": "Bedingung falsch ausgewertet",
  "py-zweig-falsch": "Falschen Zweig der Verzweigung gewählt",
  "py-elif-alle": "if ohne elif wie elif gelesen",
  "py-while-ende": "Ende der while-Schleife falsch",
  "py-zeilen-reihenfolge": "Reihenfolge der Zeilen im Rumpf",
  "py-startwert-falsch": "Startwert des Zählers falsch",
  "py-strukto-schleife": "Schleife im Struktogramm falsch",
  "py-strukto-rumpf": "Rumpf im Struktogramm falsch",
  "py-strukto-zweig": "Ja und Nein im Struktogramm vertauscht",
  "py-strukto-bedingung": "Bedingung im Struktogramm falsch",
  "py-strukto-anweisung": "Anweisung im Struktogramm falsch",
  "py-zuweisung-alt": "Alten Wert nicht überschrieben",
  "py-variable-verwechselt": "Variablen verwechselt",
  "py-rechenfehler": "Rechenfehler beim Ausführen",
  "py-zuweisung-form": "Gültige Zuweisung als Fehler gewählt",
  "py-index-null": "Index beginnt bei 0",
  "py-index-negativ": "Negativer Index falsch gedeutet",
  "py-laenge-falsch": "Länge einer Zeichenkette falsch",
  "py-plus-leerzeichen": "Plus setzt kein Leerzeichen",
  "py-zeichenkette-alt": "Alte Zeichenkette statt neuer",
  "py-wiederholung-zaehlen": "Wiederholung mit * falsch gezählt",
  "py-argument-statt-rueckgabe": "Argument statt Rückgabewert genannt",
  "py-funktion-reihenfolge": "Reihenfolge der Argumente vertauscht",
  "py-funktion-rolle": "Rolle einer Funktionszeile verwechselt",
  "py-parameter-argument": "Parameter und Argument verwechselt",
  "py-return-print": "return und print verwechselt",
  "py-none": "None bei fehlendem return übersehen",
  "py-formel-falsch": "Formel der Funktion falsch",
  "py-parameter-fehlt": "Name ist kein Parameter",
  "py-return-fehlt": "return fehlt in der Funktion",
  "py-luecke-ueberschreibt": "Überschreibt statt zu addieren",
  "py-luecke-ohne-zuweisung": "Rechnung ohne Zuweisung",
  "py-luecke-variable": "Falsche Variable verändert",
  "py-luecke-wert": "Falscher Wert addiert",
  "py-luecke-rechenzeichen": "Rechenzeichen falsch",
  "py-luecke-ausgabe": "print statt Zuweisung",
  "py-fehlermeldung": "Fehlermeldung falsch gedeutet",
  "py-fehler-stelle": "Fehler an falscher Stelle gesucht",
  "py-fehler-aenderung": "Änderung behebt den Fehler nicht",
  "kr-nicht-verschoben": "Buchstabe nicht verschoben",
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

/** Wann die Aufgabe gelöst wurde; „second“ heißt: nach einem Fehlversuch (in früher gespeicherten Runden bei Programmen auch erst im 3. Versuch). */
export function ergebnisWort(ergebnis: keyof typeof ERGEBNIS_WORT, versuche?: number): string {
  return ergebnis === "second" && typeof versuche === "number" && versuche > 2 ? `im ${versuche}. Versuch richtig` : ERGEBNIS_WORT[ergebnis];
}

/** Kurzfassung für Lehrkraft-Ansicht und MCP: Auftrag, gegebene Antwort, richtig oder falsch */
export function kodierSummary(a: Aufgabe, log?: unknown): string {
  const gegeben = gegebenText(a);
  const kopf = `${a.titel} (${a.station}, ${a.kompetenz}): ${a.auftrag}${gegeben ? ` Gegeben: ${gegeben}` : ""}`;
  const l = log as Partial<KodierLog> | undefined;
  if (!l || typeof l !== "object" || !l.antwort || typeof l.antwort !== "object" || !(l.ergebnis && l.ergebnis in ERGEBNIS_WORT)) return kopf;
  const antwort = antwortText(a, l.antwort);
  return `${kopf} Antwort: ${antwort || "(leer)"}; ${ergebnisWort(l.ergebnis, l.versuche)}${l.tipps ? `; Tipps: ${l.tipps}` : ""}`;
}
