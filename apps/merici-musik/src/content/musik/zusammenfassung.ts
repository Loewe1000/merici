/**
 * Kurztexte zu Musik-Aufgaben: was gefragt war und was das Kind eingegeben hat (Lehrkraft-Ansicht, MCP, Meldungen),
 * dazu die Fehlerart einer falschen Antwort. Reine Funktionen ohne Oberfläche. Töne mit deutschen Namen (c′, fis″).
 */
import { lageText, positionVon, tonAusMidi, tonName } from "@schule/noten/src/tonhoehe";
import { taktName } from "@schule/noten/src/rhythmus";
import type { Anzeige, Aufgabe, AufgabeAlle, Eingaben, MusikLog, Pruefung } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";
import { KETTE_TAGS } from "./kapitel/kette-tags";
import { einzeilig, gabelBeschreibung, rhythmusTeile, SCHLUESSEL_NAME, vorzeichnungKurz } from "./anzeige-text";
import { MOLL_QUINTEN_TAGS } from "./kapitel/moll-quinten-tags";
import { INTERVALL_TAGS } from "./kapitel/intervall-tags";
import { RHYTHMUS_TAGS } from "./kapitel/rhythmus-tags";

const ohnePunktKurz = (t: string) => t.replace(/\.$/, "");

/** Bild in Worten (ohne die gesuchte Antwort zu verraten, wo das Bild die Frage ist) */
export function anzeigeText(a: Anzeige): string {
  switch (a.art) {
    case "text":
      return einzeilig(a.text);
    case "noten": {
      const vz = a.vorzeichnung ? ` mit Vorzeichnung (${vorzeichnungKurz(a.vorzeichnung)})` : "";
      return `${SCHLUESSEL_NAME[a.schluessel]}${vz}${a.toene.length ? ": " : ""}${a.toene.map((t, i) => `${a.beschriftung?.[i] ? `${a.beschriftung[i]}: ` : ""}${tonName(t)} (${lageText(positionVon(t, a.schluessel))})`).join(", ")}`;
    }
    case "akkord":
      return `Akkord im ${SCHLUESSEL_NAME[a.schluessel]}${a.name ? ` (${a.name})` : ""}, von unten: ${a.toene.map((t) => tonName(t)).join(", ")}`;
    case "vorzeichnung":
      return `${SCHLUESSEL_NAME[a.schluessel]} mit Vorzeichnung: ${vorzeichnungKurz(a.vorzeichnung)}`;
    case "rhythmus": {
      const kopf = [a.takt && a.taktartZeigen !== false ? taktName(a.takt) : "", a.auftakt ? "mit Auftakt" : ""].filter(Boolean).join(", ");
      return `${kopf ? `${kopf}: ` : ""}${rhythmusTeile(a).join(", ")}`;
    }
    case "taktart":
      return taktName(a.takt);
    case "gabel":
      return gabelBeschreibung(a.richtung);
    case "klaviatur":
      return `Klaviatur, markiert: ${a.markiert.map((m) => tonName(tonAusMidi(m))).join(", ") || "nichts"}`;
  }
}

/** Was gegeben ist (Text für Lehrkraft und MCP) */
export function gegebenText(a: AufgabeAlle): string {
  switch (a.format) {
    case "H":
      return `${SCHLUESSEL_NAME[a.schluessel]}, Reihe: ${a.toene.map((t) => tonName(t)).join(", ")}; gesucht die Halbtonschritte (${a.halbtoene.length} Stellen)`;
    case "V":
      return `${SCHLUESSEL_NAME[a.schluessel]}, Stammtöne: ${a.toene.map((t) => tonName(t)).join(", ")}; gesucht die Vorzeichen`;
    case "C":
      return [a.reiz ? anzeigeText(a.reiz) : "", ...a.schritte.map((_, i) => `Schritt ${i + 1} (${a.schritte[i].titel}): ${ohnePunktKurz(a.schritte[i].auftrag)}`)].filter(Boolean).join("; ");
    case "S":
      return a.reiz ? anzeigeText(a.reiz) : "";
    case "N":
      return `${SCHLUESSEL_NAME[a.schluessel]}${a.gegeben?.length ? `, gegeben: ${a.gegeben.map((t) => tonName(t)).join(", ")}` : ""}, gesucht ${tonName(a.ziel)}`;
    case "Z":
      return `Links: ${a.links.map((k) => k.text).join("; ")}. Rechts: ${a.rechts.map((k) => k.text).join("; ")}`;
    case "K":
      if (a.ziele) return `${a.reiz ? `${anzeigeText(a.reiz)}; ` : ""}gesucht die Tastenfolge (${a.ziele.length} Tasten)`;
      return `${a.reiz ? anzeigeText(a.reiz) : ""}${a.vorgabe?.length ? `; markiert: ${a.vorgabe.map((m) => tonName(tonAusMidi(m, a.zielTon?.vz === -1 ? -1 : 1))).join(", ")}` : ""}; gesucht die Taste ${tonName(a.zielTon ?? tonAusMidi(a.ziel))}`;
  }
}

/** Die richtige Antwort in Worten */
export function loesungText(a: AufgabeAlle): string {
  switch (a.format) {
    case "H":
      return a.halbtoene.map((k) => `zwischen Ton ${k + 1} und ${k + 2}`).join(" und ");
    case "V":
      return a.toene.map((t, i) => tonName({ ...t, vz: a.ziel[i] as -1 | 0 | 1 })).join(", ");
    case "C":
      return a.schritte.map((_, i) => `${i + 1}. ${ohnePunktKurz(loesungText(schrittAlsAufgabe(a, i)))}`).join("; ");
    case "S":
      return a.optionen.find((o) => o.id === a.richtig)?.text ?? "";
    case "N":
      return tonName(a.ziel);
    case "Z":
      return a.links.map((k) => `${k.text} → ${a.rechts.find((r) => r.id === a.loesung[k.id])?.text ?? ""}`).join("; ");
    case "K":
      if (a.ziele) return a.ziele.map((m, i) => tonName(a.zielToene?.[i] ?? tonAusMidi(m))).join(", ");
      return tonName(a.zielTon ?? tonAusMidi(a.ziel));
  }
}

/** Die Eingabe des Kindes in Worten */
export function antwortText(a: AufgabeAlle, e: Eingaben): string {
  switch (a.format) {
    case "H": {
      const m = [...(e.luecken ?? [])].sort((x, y) => x - y);
      return m.length ? m.map((k) => `zwischen Ton ${k + 1} und ${k + 2}`).join(" und ") : "";
    }
    case "V":
      return e.zeichen ? a.toene.map((t, i) => tonName({ ...t, vz: (e.zeichen?.[i] ?? 0) as -1 | 0 | 1 })).join(", ") : "";
    case "C": {
      const teile = a.schritte.map((_, i) => (e.schritte?.[i] ? antwortText(schrittAlsAufgabe(a, i), e.schritte[i]) : "")).map((t, i) => (t ? `${i + 1}. ${t}` : ""));
      return teile.filter(Boolean).join("; ");
    }
    case "S":
      return e.wahl ? (a.optionen.find((o) => o.id === e.wahl)?.text ?? e.wahl) : "";
    case "N":
      return e.ton ? `${tonName(e.ton)} (${lageText(positionVon(e.ton, a.schluessel))})` : "";
    case "Z":
      return Object.keys(e.paare ?? {}).length
        ? a.links.map((k) => `${k.text} → ${a.rechts.find((r) => r.id === e.paare?.[k.id])?.text ?? "(offen)"}`).join("; ")
        : "";
    case "K":
      if (a.ziele) return e.tasten?.length ? `Tasten ${e.tasten.map((m) => tonName(tonAusMidi(m))).join(", ")}` : "";
      return typeof e.taste === "number" ? `Taste ${tonName(tonAusMidi(e.taste))}` : "";
  }
}

/** Stichwörter der Fehlercodes für „Häufige Fehler“ */
const TAGS: Record<string, string> = {
  // Dreiklänge und Kadenz (Jg. 7)
  "akkorde-vertauscht": "Akkordfolge vertauscht",
  "b-h-verwechselt": "b und h verwechselt",
  "nicht-eng": "Dreiklang nicht eng gesetzt",
  "buchstabe-daneben": "Buchstaben falsch gezählt",
  "dur-moll-vertauscht": "Dur und Moll vertauscht",
  "erste-haelfte-falsch": "erste Hälfte falsch",
  "fehler-erfunden": "Fehler erfunden",
  "fehler-uebersehen": "Fehler übersehen",
  "fremd-dur-als-hauptdreiklang": "Dur-Dreiklang als Hauptdreiklang",
  "funktion-doppelt": "Funktion doppelt gewählt",
  "grundstellung-statt-umkehrung": "Grundstellung statt Umkehrung",
  "grundton-buchstabe-daneben": "Grundton falsch benannt",
  "grundton-stufe-falsch": "Grundton falsch gezählt",
  "grundton-verschoben": "Grundton verschoben",
  "grundton-vorzeichen-falsch": "Vorzeichen am Grundton falsch",
  "hauptdreiklang-uebersehen": "Hauptdreiklang übersehen",
  "m-vergessen": "Moll-Zeichen vergessen",
  "m-zuviel": "Moll-Zeichen zu viel",
  "melodieton-nicht-im-akkord": "Ton gehört nicht zum Akkord",
  "mittelton-als-akkordton": "Durchgangston als Akkordton",
  "mittlerer-ton-als-grundton": "mittleren Ton als Grundton",
  "moll-als-hauptdreiklang": "Moll-Dreiklang als Hauptdreiklang",
  "moll-statt-dur": "Moll statt Dur",
  "nur-ein-ton-beachtet": "nur einen Ton beachtet",
  "oberster-ton-als-grundton": "obersten Ton als Grundton",
  "quinte-halbton-falsch": "Quinte um einen Halbton daneben",
  "nachbar-halbton-falsch": "Nachbartaste, Halbtöne nicht passend",
  "rolle-falsch": "Rolle der Töne verwechselt",
  "s-d-vertauscht": "Subdominante und Dominante vertauscht",
  "schluss-nicht-tonika": "Schluss nicht auf der Tonika",
  "stufe-falsch-gezaehlt": "Stufe falsch gezählt",
  "terz-als-grundton": "Terz als Grundton",
  "terz-groesse-vertauscht": "große und kleine Terz vertauscht",
  "terz-reihenfolge-vertauscht": "Reihenfolge der Terzen vertauscht",
  "tiefster-ton-als-grundton": "tiefsten Ton als Grundton",
  "tonart-falsch": "falsche Tonart",
  "tonika-falsch-erkannt": "Tonika falsch erkannt",
  "tonika-nicht-erkannt": "Tonika nicht erkannt",
  "tonika-statt-s-d": "Tonika statt S oder D",
  "tonika-verwechselt": "Tonika verwechselt",
  "umkehrung-statt-grundstellung": "Umkehrung statt Grundstellung",
  "umkehrung-vertauscht": "Umkehrungen vertauscht",
  "veraenderung-nicht-beachtet": "Veränderung nicht beachtet",
  "vorzeichen-der-tonart-uebersehen": "Vorzeichen der Tonart übersehen",
  "vorzeichen-im-symbol-vergessen": "Vorzeichen im Symbol vergessen",
  "vorzeichen-nicht-gezaehlt": "Vorzeichen nicht gezählt",
  "zaehlfehler-zu-viel": "zu viele Halbtöne gezählt",
  "zaehlfehler-zu-wenig": "zu wenige Halbtöne gezählt",
  "zweite-haelfte-falsch": "zweite Hälfte falsch",
  ...MOLL_QUINTEN_TAGS,
  ...INTERVALL_TAGS,
  ...RHYTHMUS_TAGS,
  ...KETTE_TAGS,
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
  "buchstabe-falsch": "falscher Buchstabe für die Stufe",
  "grundton-falsch": "Grundton falsch abgelesen",
  "grundton-einziges-b": "Grundton am einzigen b abgelesen",
  "anzahl-falsch": "Zahl der Vorzeichen falsch",
  "reihenfolge-falsch": "Reihenfolge der Vorzeichen falsch",
  "reihenfolge-zu-frueh": "Vorzeichen zu früh in der Reihe",
  "reihenfolge-zu-spaet": "Vorzeichen zu spät in der Reihe",
  "reihenfolge-vertauscht": "Töne vertauscht",
  "folge-richtung": "Richtung der Folge verwechselt",
  "folge-reihenfolge": "Taste an falscher Stelle der Folge",
  "zu-viele-tasten": "zu viele Tasten getippt",
  "paar-falsch": "Karten falsch zugeordnet",
  "schon-gegeben": "gegebene Note noch einmal gesetzt",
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
  // Kapitel jg5-3 (Dynamik, Tempo und Ausdruck)
  "dynamik-gegenteil": "leise und laut verwechselt",
  "dynamik-nachbar": "Nachbarstufe der Lautstärke gewählt",
  "dynamik-mezzo-verwechselt": "mittelleise und mittellaut verwechselt",
  "dynamik-statt-tempo": "Tempo statt Lautstärke gewählt",
  "dynamik-extrem-vertauscht": "leisestes und lautestes vertauscht",
  "dynamik-nicht-extrem": "mittleren Wert statt Extrem gewählt",
  "dynamik-reihe-umgekehrt": "Reihe der Lautstärken falsch herum",
  "dynamik-nachbarn-vertauscht": "zwei Nachbarn der Reihe vertauscht",
  "dynamik-richtung-vertauscht": "lauter und leiser verwechselt",
  "dynamik-zustand-statt-wandel": "fester Wert statt Veränderung",
  "dynamik-wandel-statt-zustand": "Veränderung statt fester Wert",
  "dynamik-sprung-statt-wandel": "plötzlich statt allmählich",
  "dynamik-wandel-ignoriert": "Wandelwort übersehen",
  "tempo-gegenteil": "langsam und schnell verwechselt",
  "tempo-nachbar": "nah liegendes Tempo gewählt",
  "tempo-statt-lautstaerke": "Lautstärke statt Tempo gewählt",
  "tempo-extrem-vertauscht": "langsamstes und schnellstes vertauscht",
  "tempo-nicht-extrem": "mittleres Tempo statt Extrem gewählt",
  "tempo-reihe-umgekehrt": "Reihe der Tempi falsch herum",
  "tempo-nachbarn-vertauscht": "zwei Nachbarn der Tempo-Reihe vertauscht",
  "tempo-richtung-vertauscht": "schneller und langsamer verwechselt",
  "tempo-sprung-statt-wandel": "plötzlich statt allmählich (Tempo)",
  "tempo-wandel-ignoriert": "Wandelwort übersehen (Tempo)",
  "tempo-a-tempo-falsch": "‚a tempo‘ falsch gedeutet",
  "artikulation-staccato-als-leise": "staccato als leise gedeutet",
  "artikulation-legato-als-langsam": "legato als langsam gedeutet",
  "artikulation-akzent-als-forte": "Akzent als laut gedeutet",
  "artikulation-fermate-als-ende": "Fermate als Ende gedeutet",
  "artikulation-staccato-legato-vertauscht": "staccato und legato vertauscht",
  "artikulation-begriff-verwechselt": "Spielanweisung verwechselt",
  "artikulation-andere-angabe": "Angabe für anderen Teil gewählt",
  "zeichen-punkt-akzent-vertauscht": "Punkt und Akzentzeichen verwechselt",
  "zeichen-fermate-verwechselt": "Fermate verwechselt",
  "zeichen-punktierung-verwechselt": "Punktierung verwechselt",
  "zeichen-fehlt": "Bild ohne Zeichen gewählt",
  "zeichen-position-daneben": "Zeichen an falscher Note gesehen",
  "ausdruck-bereich-vertauscht": "Bereich der Angabe verwechselt",
  "ausdruck-richtung-vertauscht": "Richtung der Veränderung verwechselt",
  "ausdruck-gegenteil": "Gegenzustand gewählt",
  "ausdruck-wandel-statt-zustand": "Veränderung statt fester Wert gewählt",
  "ausdruck-mehrheit-gewaehlt": "Angabe aus der Mehrheit gewählt",
};

/** Keine Fehlvorstellungen, sondern fehlende Eingaben */
const KEINE_FEHLER = new Set(["keine-auswahl", "leer", "unvollstaendig"]);

export interface MusikFehler {
  code: string;
  tag: string;
}

/** Fehlerart einer Prüfung: stabiler Code `musik.<unterkapitel>.<fehlercode>` und Stichwort (null = kein Fehler der Sache) */
export function fehlerArt(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): MusikFehler | null {
  const roh = p.fehlercode;
  if (p.richtig || !roh || KEINE_FEHLER.has(roh)) return null;
  const sauber = roh.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  const tag = TAGS[roh] ?? "Antwort falsch";
  // Kette: Code und Stichwort nennen den Schritt, damit die Auswertung zeigt, wo ein Kind hängt
  if (p.schritt !== undefined) return { code: `musik.${a.kompetenz.toLowerCase()}.s${p.schritt + 1}-${sauber}`.slice(0, 60), tag: `${SCHRITT_VORSATZ(p.schritt)}${tag}` };
  return { code: `musik.${a.kompetenz.toLowerCase()}.${sauber}`.slice(0, 60), tag };
}

/** Vorsatz des Stichworts einer Kette: „Schritt 2: “ */
export const SCHRITT_VORSATZ = (schritt: number) => `Schritt ${schritt + 1}: `;

/** Fehlerarten einer Prüfung: eine je Fehlercode (bei Z je falschem Paar), ohne doppelte */
export function fehlerArten(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): MusikFehler[] {
  const codes = p.fehlercodes?.length ? p.fehlercodes : [p.fehlercode];
  const arten = codes.map((c) => fehlerArt(a, { ...p, fehlercode: c })).filter((x): x is MusikFehler => x !== null);
  return arten.filter((x, i) => arten.findIndex((y) => y.code === x.code) === i);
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
