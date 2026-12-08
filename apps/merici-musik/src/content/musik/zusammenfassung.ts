/**
 * Kurztexte zu Musik-Aufgaben: was gefragt war und was das Kind eingegeben hat (Lehrkraft-Ansicht, MCP, Meldungen),
 * dazu die Fehlerart einer falschen Antwort. Reine Funktionen ohne Oberfläche. Töne mit deutschen Namen (c′, fis″).
 */
import { lageText, positionVon, tonAusMidi, tonName } from "@schule/noten/src/tonhoehe";
import { taktName, wertName } from "@schule/noten/src/rhythmus";
import type { Anzeige, Aufgabe, Eingaben, MusikLog, Pruefung } from "./aufgaben";

const SCHLUESSEL_NAME = { violin: "Violinschlüssel", bass: "Bassschlüssel" } as const;

/** Bild in Worten (ohne die gesuchte Antwort zu verraten, wo das Bild die Frage ist) */
export function anzeigeText(a: Anzeige): string {
  switch (a.art) {
    case "text":
      return a.text;
    case "noten":
      return `${SCHLUESSEL_NAME[a.schluessel]}: ${a.toene.map((t, i) => `${a.beschriftung?.[i] ? `${a.beschriftung[i]}: ` : ""}${tonName(t)} (${lageText(positionVon(t, a.schluessel))})`).join(", ")}`;
    case "rhythmus": {
      const teile = a.elemente.map((e) => ("luecke" in e ? "Lücke" : wertName(e)));
      return `${a.takt && a.taktartZeigen !== false ? `${taktName(a.takt)}: ` : ""}${teile.join(", ")}`;
    }
    case "taktart":
      return taktName(a.takt);
    case "klaviatur":
      return `Klaviatur, markiert: ${a.markiert.map((m) => tonName(tonAusMidi(m))).join(", ") || "nichts"}`;
  }
}

/** Was gegeben ist (Text für Lehrkraft und MCP) */
export function gegebenText(a: Aufgabe): string {
  switch (a.format) {
    case "S":
      return a.reiz ? anzeigeText(a.reiz) : "";
    case "N":
      return `${SCHLUESSEL_NAME[a.schluessel]}, gesucht ${tonName(a.ziel)}`;
    case "K":
      return `${anzeigeText(a.reiz)}${a.vorgabe?.length ? `; markiert: ${a.vorgabe.map((m) => tonName(tonAusMidi(m, a.zielTon?.vz === -1 ? -1 : 1))).join(", ")}` : ""}; gesucht die Taste ${tonName(a.zielTon ?? tonAusMidi(a.ziel))}`;
  }
}

/** Die richtige Antwort in Worten */
export function loesungText(a: Aufgabe): string {
  switch (a.format) {
    case "S":
      return a.optionen.find((o) => o.id === a.richtig)?.text ?? "";
    case "N":
      return tonName(a.ziel);
    case "K":
      return tonName(a.zielTon ?? tonAusMidi(a.ziel));
  }
}

/** Die Eingabe des Kindes in Worten */
export function antwortText(a: Aufgabe, e: Eingaben): string {
  switch (a.format) {
    case "S":
      return e.wahl ? (a.optionen.find((o) => o.id === e.wahl)?.text ?? e.wahl) : "";
    case "N":
      return e.ton ? `${tonName(e.ton)} (${lageText(positionVon(e.ton, a.schluessel))})` : "";
    case "K":
      return typeof e.taste === "number" ? `Taste ${tonName(tonAusMidi(e.taste))}` : "";
  }
}

/** Stichwörter der Fehlercodes für „Häufige Fehler“ */
const TAGS: Record<string, string> = {
  "antwort-falsch": "Antwort falsch",
  oktave: "Oktave verwechselt",
  "eine-stufe": "eine Stufe daneben",
  "zwei-stufen": "zwei Stufen daneben",
  "ton-falsch": "andere Note",
  "schwarze-taste": "schwarze statt weiße Taste",
  nachbartaste: "Nachbartaste",
  "taste-falsch": "andere Taste",
  nachbarton: "Nachbarton",
  "linie-verrutscht": "eine Linie verrutscht",
  "ton-verwechselt": "Note verwechselt",
  "begriff-verwechselt": "Fachbegriff verwechselt",
  "wert-verwechselt": "Notenwert verwechselt",
  "pause-verwechselt": "Pause verwechselt",
  "note-statt-pause": "Note und Pause verwechselt",
  "dauer-verdoppelt": "Dauer verdoppelt oder halbiert",
  "dauer-halbiert": "Dauer halbiert",
  "dauer-vervierfacht": "Dauer vervierfacht",
  "punkt-vergessen": "Punkt vergessen",
  "punkt-doppelt": "Punkt doppelt gezählt",
  "schritte-gezaehlt": "Schritte statt Anzahl gezählt",
  "zu-lang": "Takt zu voll",
  "zu-kurz": "Takt nicht voll",
  "taktart-falsch": "Taktart falsch gezählt",
  "gerade-ungerade": "gerade und ungerade verwechselt",
  "linie-zwischenraum": "Linie und Zwischenraum verwechselt",
  "falsch-gezaehlt": "falsch gezählt",
  "hoch-tief": "höher und tiefer verwechselt",
  "halbton-ganzton": "Halbton und Ganzton verwechselt",
  "taste-dazwischen": "Taste dazwischen übersehen",
  "vorzeichen-fehlt": "Vorzeichen vergessen",
  "vorzeichen-zuviel": "Vorzeichen zu viel",
  "vorzeichen-falsch": "Kreuz und b verwechselt",
  "vorzeichen-vergessen": "Vorzeichen vergessen",
  "vorzeichen-richtung": "Kreuz und b verwechselt",
  "schon-vorgegeben": "vorgegebene Taste getippt",
  "violin-gelesen": "wie im Violinschlüssel gelesen",
  "gleiche-stelle": "gleiche Stelle, anderer Schlüssel",
  "h-b-verwechselt": "h und b verwechselt",
  "kreuz-b-verwechselt": "Kreuz und b verwechselt",
  "namensbildung": "Name falsch gebildet",
  "andere-schreibweise": "Name mit dem anderen Vorzeichen",
  "weisse-taste": "weiße statt schwarze Taste",
  "vorzeichen-ohne-wirkung": "Wirkung des Vorzeichens verkannt",
  "aufloesung-alle": "Auflösungszeichen überschätzt",
  "aufloesung-tauscht": "Auflösungszeichen missverstanden",
  "geltung-note": "Geltung nur für eine Note",
  "geltung-stueck": "Geltung bis Stückende",
  "geltung-zeile": "Geltung bis Zeilenende",
  "geltung-pause": "Geltung bis zur Pause",
  "zeichen-endung-verwechselt": "Zeichen und Endung vertauscht",
  "vorzeichen-uebersehen": "Vorzeichen übersehen",
  "buchstabe-doppelt": "Buchstabe doppelt",
  "vorzeichen-zuwenig": "Vorzeichen zu wenig",
  "vorzeichen-falsche-stufe": "Vorzeichen an falscher Stufe",
  "schreibweise-falsch": "gleiche Taste, falsch geschrieben",
  "grundton-falsch": "Grundton falsch abgelesen",
  "grundton-einziges-b": "Grundton am einzigen b abgelesen",
  "anzahl-falsch": "Zahl der Vorzeichen falsch",
  "reihenfolge-falsch": "Reihenfolge der Vorzeichen falsch",
  "reihenfolge-zu-frueh": "Vorzeichen zu früh in der Reihe",
  "reihenfolge-zu-spaet": "Vorzeichen zu spät in der Reihe",
  "reihenfolge-vertauscht": "Töne vertauscht",
  "halbton-stelle-falsch": "Halbtonschritt an falscher Stelle",
  "muster-moll": "Muster von Moll",
  "bauplan-tonartabhaengig": "Bauplan je Tonart vermutet",
  "halbton-uebersehen": "Halbtonschritt übersehen",
  "ganzton-statt-halbton": "Ganz- und Halbton verwechselt",
  "alle-schritte": "alle Schritte gezählt",
  "falsch-gerechnet": "falsch gerechnet",
  "oktavton-vergessen": "Oktavton vergessen",
  "tasten-statt-toene": "Tasten statt Töne gezählt",
  "toene-statt-schritte": "Töne statt Schritte gezählt",
};

/** Keine Fehlvorstellungen, sondern fehlende Eingaben */
const KEINE_FEHLER = new Set(["keine-auswahl", "leer"]);

export interface MusikFehler {
  code: string;
  tag: string;
}

/** Fehlerart einer Prüfung: stabiler Code `musik.<unterkapitel>.<fehlercode>` und Stichwort (null = kein Fehler der Sache) */
export function fehlerArt(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): MusikFehler | null {
  const roh = p.fehlercode;
  if (p.richtig || !roh || KEINE_FEHLER.has(roh)) return null;
  const sauber = roh.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  return { code: `musik.${a.kompetenz.toLowerCase()}.${sauber}`.slice(0, 60), tag: TAGS[roh] ?? "Antwort falsch" };
}

const ERGEBNIS_WORT = { first: "im 1. Versuch richtig", second: "im 2. Versuch richtig", failed: "nicht gelöst" } as const;

/** Kurzfassung für Lehrkraft-Ansicht und MCP: Auftrag, Gegebenes, richtige Antwort, gegebene Antwort */
export function musikSummary(a: Aufgabe, log?: unknown): string {
  const gegeben = gegebenText(a);
  const ohnePunkt = (t: string) => t.replace(/\.$/, "");
  const kopf = `${a.titel}: ${a.auftrag}${gegeben ? ` Gegeben: ${ohnePunkt(gegeben)}.` : ""} Richtig: ${ohnePunkt(loesungText(a))}.`;
  const l = log as Partial<MusikLog> | undefined;
  if (!l || typeof l !== "object" || !l.antwort || typeof l.antwort !== "object" || !(l.ergebnis && l.ergebnis in ERGEBNIS_WORT)) return kopf;
  const antwort = antwortText(a, l.antwort);
  return `${kopf} Antwort: ${antwort || "(leer)"}; ${ERGEBNIS_WORT[l.ergebnis]}${l.tipps ? `; Tipps: ${l.tipps}` : ""}`;
}
