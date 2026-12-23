/**
 * Prüfregeln der Formate (docs/KODIERWELT.md, Abschnitt 4). Jede Prüfung liefert `richtig`, einen stabilen
 * `fehlercode` ohne Zahlen (für „Häufige Fehler“ der Lehrkraft) und einen Hinweis in „du“-Form, nie „Falsch“.
 */
import type { AufgabeB, AufgabeE, AufgabeF, AufgabeK, AufgabeO, AufgabeR, AufgabeS, AufgabeT, AufgabeZ, KZelle, Pruefung } from "./aufgaben";
import { bitsZuZahl, zuBasis } from "./zahlen";

const ok: Pruefung = { richtig: true };

export const normalisiere = (text: string): string => text.trim().replace(/\s+/g, "").toUpperCase();

/** Morse-Eingaben vereinheitlichen: Gedankenstriche, Minuszeichen und Unterstrich zählen als Strich, Mittelpunkte als Punkt. */
export const morseNormal = (text: string): string =>
  String(text ?? "")
    .replace(/[\u2010-\u2015\u2212\u2E3A\u2E3B\uFE58\uFE63\uFF0D_]/g, "-")
    .replace(/[\u00B7\u2022\u2219\u22C5\u2027\u30FB]/g, ".");

/** „0x“ oder „#“ vor einem Hex-Wert ist erlaubt und wird ignoriert (Eingabe schon ohne Leerzeichen, in Großbuchstaben). */
const ohneHexPraefix = (text: string): string => text.replace(/^(0X|#)(?=.)/, "");

/**
 * Große Zahlen dürfen mit Tausenderpunkten geschrieben werden („16.777.216“, auch „16'777'216“). Leerzeichen sind schon
 * durch `normalisiere` weg („16 777 216“). Nur ein Punkt, der Dreiergruppen abtrennt, zählt als Trenner: „1.5“ bleibt, wie es ist.
 * Nur für Zahl-Antworten (art „zahl“) gedacht, nicht für Bitfolgen.
 */
export function ohneTausenderpunkte(text: string): string {
  return /^\d{1,3}([.'\u2019]\d{3})+$/.test(text) ? text.replace(/[.'\u2019]/g, "") : text;
}

/** Führende Nullen entfernen (eine letzte Stelle bleibt). */
const ohneNullen = (text: string): string => text.replace(/^0+(?=.)/, "");

/** Der Name des Hilfsmittels einer Aufgabe, damit Hinweise nichts anderes nennen als das, was auf dem Bildschirm steht. */
function hilfsmittel(a: { tafel?: string; hilfeText?: string; reiz?: unknown }): "Tafel" | "Codebuch" | undefined {
  if (a.tafel) return "Tafel";
  const text = [a.hilfeText, JSON.stringify(a.reiz ?? "")].join(" ");
  return /Codebuch/.test(text) ? "Codebuch" : undefined;
}

/**
 * Satz über die erste falsche Stelle einer Eingabe; bei genau einem Fehler knapper, bei lauter Fehlern leer (der Zähler
 * „0 von 4 stimmen“ sagt es schon). `was` ist „Buchstabe“, „Stelle“ oder „Ziffer“.
 */
export function ersterFehlerSatz(was: string, index: number, richtige: number, gesamt: number): string {
  if (richtige === 0) return "";
  if (gesamt - richtige === 1) return `${was === "Stelle" || was === "Ziffer" ? "Die" : "Der"} ${index + 1}. ${was} stimmt noch nicht.`;
  return was === "Buchstabe" ? `Der erste Fehler steht beim ${index + 1}. Buchstaben.` : `Der erste Fehler steht bei der ${index + 1}. ${was}.`;
}

/**
 * Z: Die Rückmeldung nennt die Zahl der richtigen Paare, nicht welche. Das Kind hat nur zwei Versuche, Raten lohnt sich also nicht.
 */
export function pruefeZ(a: AufgabeZ, paare: Readonly<Record<string, string>>, _fehlversuche = 0): Pruefung {
  const gesetzt = Object.keys(paare).length;
  if (gesetzt < a.links.length) return { richtig: false, fehlercode: "unvollstaendig", hinweis: "Ordne zuerst alle Karten zu." };
  const richtige = a.links.filter((k) => paare[k.id] === a.loesung[k.id]).length;
  if (richtige === a.links.length) return ok;
  // Nur die Zahl der richtigen Paare, nicht welche: Sonst ließe sich die Lösung ohne Lesen der Folgen erraten.
  const mittel = hilfsmittel({ tafel: a.tafel, hilfeText: a.hilfeText });
  const lesen =
    a.hinweis ??
    (mittel === "Tafel"
      ? "Lies jede Karte genau und suche sie in der Tafel."
      : mittel === "Codebuch"
        ? "Lies jeden Buchstaben des Codes und suche ihn im Codebuch."
        : "Sieh dir jede Karte noch einmal genau an.");
  return {
    richtig: false,
    fehlercode: "paar-falsch",
    // Mehr als einen Fehlversuch gibt es nicht (nach dem zweiten steht die Lösung da): Die Zahl der richtigen Paare
    // gehört deshalb schon in die erste Rückmeldung.
    hinweis: `${richtige} von ${a.links.length} Zuordnungen stimmen. ${lesen}`,
  };
}

/** Welche linke Karte richtig zugeordnet ist (für die Anzeige nach dem Prüfen). */
export const zuordnungErgebnis = (a: AufgabeZ, paare: Readonly<Record<string, string>>): Record<string, boolean> =>
  Object.fromEntries(a.links.map((k) => [k.id, paare[k.id] === a.loesung[k.id]]));

export function pruefeE(a: AufgabeE, antwort: unknown, zahl?: string): Pruefung {
  if (a.geraet === "lampen") {
    // Lampen-Labor: jede Lampe an oder aus, genau wie das Ziel
    const ist = Array.isArray(antwort) ? antwort.map((x) => (Number(x) ? 1 : 0)) : [];
    const soll = (a.zielRgb ?? [0, 0, 0]).map((w) => (w > 0 ? 1 : 0));
    if (ist.length === 3 && soll.every((x, i) => x === ist[i])) return ok;
    return { richtig: false, fehlercode: "lampen-falsch", hinweis: "Schalte die Scheinwerfer so, dass die Mischung zum Ziel passt." };
  }
  if (a.geraet === "farbe") {
    const rgb = Array.isArray(antwort) ? antwort.map(Number) : [];
    const toleranz = a.toleranz ?? 0;
    if (a.zielRgb && rgb.length === 3 && a.zielRgb.every((wert, i) => Math.abs(rgb[i] - wert) <= toleranz)) return ok;
    return { richtig: false, fehlercode: "farbe-falsch", hinweis: "Stelle die drei Regler auf die Zielfarbe." };
  }
  if (a.geraet === "morse") {
    const text = normalisiere(morseNormal(String(antwort ?? "")));
    if (a.zielCode && text === normalisiere(a.zielCode)) return ok;
    return { richtig: false, fehlercode: "code-falsch", hinweis: "Vergleiche deine Zeichen mit der Morse-Tafel." };
  }
  if (a.geraet === "braille") {
    const punkte = Array.isArray(antwort) ? antwort.join("") : "";
    if (a.zielPunkte && punkte === a.zielPunkte.join("")) return ok;
    return { richtig: false, fehlercode: "braille-falsch", hinweis: "Vergleiche die erhöhten Punkte mit der Braille-Tafel." };
  }
  if (a.geraet === "winker") {
    const paar = Array.isArray(antwort) ? antwort.map(Number) : [];
    if (a.zielPaar && paar[0] === a.zielPaar[0] && paar[1] === a.zielPaar[1]) return ok;
    return { richtig: false, fehlercode: "winker-falsch", hinweis: "Vergleiche beide Armstellungen mit der Winker-Tafel." };
  }
  if (a.geraet === "raster") {
    // Pixelraster (Bildkodierung): Wert für Wert wie das Zielbild
    const soll = a.raster?.pixel ?? [];
    const ist = Array.isArray(antwort) ? antwort.map(Number) : [];
    if (soll.length > 0 && soll.length === ist.length && soll.every((wert, i) => wert === ist[i])) return ok;
    return { richtig: false, fehlercode: "bild-falsch", hinweis: "Male das Bild noch einmal, Zeile für Zeile nach der Bitfolge." };
  }
  const bits = Array.isArray(antwort) ? antwort.map(Number) : [];
  const stellen = a.stellen ?? bits.length;
  const soll = a.zielBits ?? zuBasis(a.ziel ?? 0, 2, stellen);
  const ziel = a.ziel ?? bitsZuZahl(soll.split("").map(Number));
  const wert = bitsZuZahl(bits);
  if (wert === ziel && (!a.zielBits || bits.join("") === a.zielBits)) {
    if (a.zahlAbfrage && Number(zahl) !== ziel)
      return { richtig: false, fehlercode: "zahl-falsch", hinweis: "Die Schalter stimmen. Rechne die Dezimalzahl aus den Stellenwerten der Einsen." };
    return ok;
  }
  // Von links vergleichen: Die erste Stelle, die vom Ziel abweicht, ist der Ansatzpunkt (nennt die Stelle, nicht die Lösung).
  const erste = Math.max(0, bits.findIndex((b, i) => String(b) !== soll[i]));
  // Fehlercode nach Lage der ersten Abweichung (oben, Mitte, unten) und Richtung, ohne Zahlen.
  const lage = erste < stellen / 3 ? "oben" : erste < (2 * stellen) / 3 ? "mitte" : "unten";
  return {
    richtig: false,
    fehlercode: `${soll[erste] === "1" ? "bit-fehlt" : "bit-zu-viel"}-${lage}`,
    hinweis:
      erste === 0
        ? "Schon der linke Schalter stimmt nicht. Frage dich: Passt der größte Stellenwert in die Zahl?"
        : erste === 1
          ? "Der linke Schalter stimmt. Beim zweiten stimmt etwas nicht."
          : `Von links gesehen stimmen die ersten ${erste} Schalter. Danach stimmt etwas nicht.`,
  };
}

export function pruefeT(a: AufgabeT, eingabe: string): Pruefung {
  const art = a.eingabe.art;
  const roh0 = String(eingabe ?? "").trim();
  if (!roh0) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst deine Antwort." };
  const roh = art === "morse" ? morseNormal(roh0) : roh0;
  const mittel = hilfsmittel({ tafel: a.tafel, reiz: a.reiz });
  const mitHinweis = (satz: string) => (a.hinweis ? `${satz} ${a.hinweis}` : satz);
  // Bei Morse ist die Trennung zwischen Buchstaben Teil des Verfahrens, kein Leerzeichen-Schmuck.
  if (art === "morse") {
    const gruppen = roh.split(/\s+/).filter(Boolean);
    const soll = a.erwartet.map((e) => e.trim().split(/\s+/).filter(Boolean));
    if (soll.some((erwartet) => erwartet.length === gruppen.length && erwartet.every((zeichen, i) => zeichen === gruppen[i]))) return ok;
    if (a.erwartet.some((e) => normalisiere(e) === normalisiere(roh)))
      return {
        richtig: false,
        fehlercode: "trennung-fehlt",
        hinweis: "Die Zeichen stimmen, aber die Buchstaben sind noch nicht getrennt. Setze zwischen zwei Buchstaben ein Leerzeichen.",
      };
    // Zähler nach Buchstaben (eine Gruppe je Buchstabe), nicht nach einzelnen Punkten und Strichen
    const erwartet = soll[0];
    if (gruppen.length !== erwartet.length)
      return {
        richtig: false,
        fehlercode: "laenge-falsch",
        hinweis: mitHinweis(`Das Wort hat ${erwartet.length} Buchstaben, du hast ${gruppen.length} ${gruppen.length === 1 ? "Gruppe" : "Gruppen"} geschrieben. Trenne die Buchstaben mit einem Leerzeichen.`),
      };
    const richtige = gruppen.filter((g, i) => g === erwartet[i]).length;
    const ersterIndex = gruppen.findIndex((g, i) => g !== erwartet[i]);
    return {
      richtig: false,
      fehlercode: "zeichen-falsch",
      hinweis: mitHinweis([`${richtige} von ${erwartet.length} Buchstaben stimmen.`, ersterFehlerSatz("Buchstabe", ersterIndex, richtige, erwartet.length)].filter(Boolean).join(" ")),
    };
  }
  let text = normalisiere(roh);
  let erwartetListe = a.erwartet.map(normalisiere);
  if (art === "hex") {
    text = ohneHexPraefix(text);
    erwartetListe = erwartetListe.map(ohneHexPraefix);
  } else if (art === "zahl") {
    // „0160“ und „160.“ sind dieselbe Zahl wie „160“
    text = ohneNullen(ohneTausenderpunkte(text.replace(/[.,;]+$/, "")));
    erwartetListe = erwartetListe.map(ohneNullen);
  } else if (art === "bits" && a.tafel !== "hex") {
    // Binärzahlen: mit und ohne führende Nullen richtig (bis acht Stellen), „0b“ davor ist erlaubt
    const ohne0b = text.replace(/^0B(?=[01])/, "");
    if (a.eingabe.genaueLaenge) {
      // Codes mit fester Länge (Hamming, Huffman): Jede Stelle zählt, auch eine 0 ganz vorne.
      text = ohne0b;
      if (!erwartetListe.includes(text) && erwartetListe.some((e) => e.length > text.length && ohneNullen(e) === ohneNullen(text)))
        return {
          richtig: false,
          fehlercode: "nullen-fehlen",
          hinweis: "Am Anfang fehlt mindestens eine 0. Bei diesem Code zählt jede Stelle, auch eine 0 ganz vorne. Schreibe alle Stellen auf.",
        };
    } else if (/^[01]{1,8}$/.test(ohne0b) && erwartetListe.some((e) => ohneNullen(e) === ohneNullen(ohne0b))) return ok;
  }
  if (erwartetListe.includes(text)) return ok;
  const erwartet = erwartetListe[0];
  if (text.length !== erwartet.length) {
    if (art === "zahl") {
      // Die Stellenzahl der Lösung wird nicht verraten, nur die Richtung.
      return {
        richtig: false,
        fehlercode: "laenge-falsch",
        hinweis: mitHinweis(`Deine Zahl ist ${text.length > erwartet.length ? "zu lang" : "zu kurz"}. Rechne noch einmal nach.`),
      };
    }
    const einheit = (n: number) => (art === "hex" || art === "bits" ? (n === 1 ? "Stelle" : "Stellen") : n === 1 ? "Buchstabe" : "Buchstaben");
    const bestimmter = art === "bits" || art === "hex" ? "Der Code" : "Das Wort";
    return {
      richtig: false,
      fehlercode: "laenge-falsch",
      hinweis: mitHinweis(`${bestimmter} hat ${erwartet.length} ${einheit(erwartet.length)}, du hast ${text.length} getippt. Zähle noch einmal.`),
    };
  }
  const richtige = [...text].filter((z, i) => z === erwartet[i]).length;
  const zaehler =
    art === "bits" || art === "hex"
      ? `${richtige} von ${erwartet.length} Stellen stimmen.`
      : art === "zahl"
        ? `${richtige} von ${erwartet.length} Ziffern stimmen.`
        : `${richtige} von ${erwartet.length} Buchstaben stimmen.`;
  // Die erste Stelle, die nicht stimmt (bei Zahlen aus einer Rechnung zählt die Stelle nichts)
  const ersterIndex = [...text].findIndex((z, i) => z !== erwartet[i]);
  const was = art === "bits" || art === "hex" ? "Stelle" : art === "zahl" ? "Ziffer" : "Buchstabe";
  const ersterFehler = ersterFehlerSatz(was, ersterIndex, richtige, erwartet.length);
  // Ein fester Hinweis ersetzt den Zähler nicht; bei Zahlen (Rechnung) zählt er nichts und fällt dann weg.
  if (a.hinweis) return { richtig: false, fehlercode: "inhalt-falsch", hinweis: art === "zahl" ? a.hinweis : [zaehler, ersterFehler, a.hinweis].filter(Boolean).join(" ") };
  const nachsehen = mittel === "Tafel" ? " Vergleiche den Rest noch einmal mit der Tafel." : mittel === "Codebuch" ? " Vergleiche den Rest noch einmal mit dem Codebuch." : art === "zahl" ? " Rechne die Zahl noch einmal nach." : " Sieh dir den Rest noch einmal genau an.";
  return { richtig: false, fehlercode: "zeichen-falsch", hinweis: `${[zaehler, ersterFehler].filter(Boolean).join(" ")}${nachsehen}` };
}

export function pruefeF(a: AufgabeF, gewaehlt: number | undefined): Pruefung {
  if (gewaehlt === undefined)
    return {
      richtig: false,
      fehlercode: "keine-auswahl",
      hinweis: a.art === "sequenz" ? "Tippe auf die Stelle, die du für falsch hältst." : "Tippe auf die Zeile, die du für falsch hältst.",
    };
  if (gewaehlt === a.fehlerIndex) return ok;
  // Stabile Kennung: welche Fehlerart das Kind übersehen hat (die der Aufgabe, z. B. `rest-falsch`), ohne Zahlen. Fehlt sie,
  // zählt nur, wo die falsche Wahl liegt (oberhalb oder unterhalb der echten Fehlstelle).
  return {
    richtig: false,
    fehlercode: a.fehlerCode ? `uebersehen-${a.fehlerCode}` : gewaehlt < a.fehlerIndex ? "falsche-zeile-oberhalb" : "falsche-zeile-unterhalb",
    hinweis: a.art === "sequenz" ? "Prüfe die anderen Stellen weiter." : "Rechne die anderen Stellen weiter nach.",
  };
}

export function pruefeS(a: AufgabeS, gewaehlt: string | undefined): Pruefung {
  if (!gewaehlt) return { richtig: false, fehlercode: "keine-auswahl", hinweis: "Wähle eine Antwort." };
  if (gewaehlt === a.richtig) return ok;
  // Rückmeldung genau für die gewählte falsche Antwort (der Ablenker kennt seinen Denkfehler)
  const gewaehlteOption = a.optionen.find((o) => o.id === gewaehlt);
  if (gewaehlteOption?.hinweis)
    return { richtig: false, fehlercode: gewaehlteOption.fehlercode ?? "antwort-falsch", hinweis: gewaehlteOption.hinweis };
  if (a.hinweis) return { richtig: false, fehlercode: gewaehlteOption?.fehlercode ?? "antwort-falsch", hinweis: a.hinweis };
  if (a.reiz.art === "bits")
    return { richtig: false, fehlercode: "bitreihe-falsch", hinweis: "Addiere die Stellenwerte der Einsen." };
  if (a.reiz.art === "text" && a.reiz.text.trim().startsWith("#"))
    return { richtig: false, fehlercode: "hex-falsch", hinweis: "Lies den Hex-Code in drei Zweierblöcken: Rot, Grün, Blau." };
  const werte = a.reiz.art === "text" ? a.reiz.text.split(", ").map((x) => Number(x.trim())) : [];
  const gleich = werte.length === 3 && werte.every(Number.isFinite) && werte[0] === werte[1] && werte[1] === werte[2];
  return {
    richtig: false,
    fehlercode: "farbe-falsch",
    hinweis: gleich
      ? "Sieh dir die drei Zahlen noch einmal an: Was haben sie gemeinsam, und wie groß sind sie?"
      : "Sieh dir die Mischung noch einmal an: Wie hell ist sie, und welche Grundfarbe überwiegt?",
  };
}

/** R: Das Ergebnis muss stimmen. Bei Basis 16 mit zwei Stellen (0A, nicht A), bei Basis 2 sind führende Nullen erlaubt. */
export function pruefeR(a: AufgabeR, ergebnis: string, zeilenFertig: boolean): Pruefung {
  if (!zeilenFertig) return { richtig: false, fehlercode: "zeilen-offen", hinweis: "Rechne zuerst alle Zeilen bis zum Quotienten 0." };
  const stellen = a.basis === 16 ? 2 : 0;
  const soll = zuBasis(a.zahl!, a.basis!, stellen);
  let eingabe = normalisiere(ergebnis);
  if (a.basis === 16) eingabe = ohneHexPraefix(eingabe);
  if (a.basis === 2) eingabe = eingabe.replace(/^0B(?=[01])/, "");
  if (eingabe === soll) return ok;
  if (a.basis === 2 && /^[01]{1,8}$/.test(eingabe) && ohneNullen(eingabe) === ohneNullen(soll)) return ok;
  if (a.basis === 16 && ohneNullen(eingabe) === ohneNullen(soll))
    return {
      richtig: false,
      fehlercode: "stelle-fehlt",
      hinweis: "Fast: Hier schreibst du immer zwei Stellen. Setze eine 0 davor.",
    };
  const umgekehrt = [...soll].reverse().join("");
  return {
    richtig: false,
    fehlercode: eingabe === umgekehrt ? "reste-umgekehrt" : "ergebnis-falsch",
    hinweis:
      eingabe === umgekehrt
        ? "Fast: Du hast die Reste von oben nach unten gelesen. Lies sie von unten nach oben."
        : a.basis === 16
          ? "Lies die Reste von unten nach oben und schreibe jede als Ziffer (10 ist A, 11 ist B, 12 ist C, 13 ist D, 14 ist E, 15 ist F)."
          : "Lies die Reste von unten nach oben und schreibe sie als Ziffern hintereinander.",
  };
}

/** R · Stellenwert- oder Viererblocktabelle: jede Zeile einzeln prüfen. */
export function stellenSoll(a: AufgabeR): string[] {
  const zahl = a.zahl ?? 0;
  const basis = a.basis === 16 ? 16 : 2;
  const stellen = a.stellen ?? (basis === 2 ? 8 : 2);
  if (basis === 16 && a.modus === "lesen") return hexLesenSoll(zahl).map(String);
  return basis === 2 && a.modus !== "schreiben"
    ? zuBasis(zahl, 2, stellen)
        .split("")
        .map((b, i) => (b === "1" ? String(2 ** (stellen - 1 - i)) : "0"))
    : [zuBasis(zahl, 2, 8).slice(0, 4), zuBasis(zahl, 2, 8).slice(4)];
}

/**
 * Hex nach dezimal (R, art „stellen“, basis 16, modus „lesen“): die Sollwerte der vier Felder des StellenFelds in der
 * Reihenfolge Wert links, Beitrag links (Wert mal 16), Wert rechts, Beitrag rechts (Wert mal 1). Die Summe ist `zahl`.
 */
export function hexLesenSoll(zahl: number): [number, number, number, number] {
  const links = Math.floor(zahl / 16) % 16;
  const rechts = zahl % 16;
  return [links, links * 16, rechts, rechts];
}

/** Prüfung der Hex-Stellenwerttabelle mit Fehlerarten (Plan Hexadezimalkodierung P1-1); `werte` wie bei `hexLesenSoll` */
function pruefeHexLesen(a: AufgabeR, werte: readonly string[], summe: string): Pruefung {
  const zahl = a.zahl ?? 0;
  const hex = zuBasis(zahl, 16, 2);
  const soll = hexLesenSoll(zahl);
  const eingabe = soll.map((_, i) => normalisiere(werte[i] ?? ""));
  if (eingabe.some((t) => !t) || (a.summe && !normalisiere(summe)))
    return { richtig: false, fehlercode: "zeilen-offen", hinweis: "Fülle zuerst alle Felder." };
  const n = eingabe.map((t) => (/^\d+$/.test(t) ? Number(t) : NaN));
  const wertFalsch = [0, 2].filter((i) => n[i] !== soll[i]);
  // Folgefehler: Ein falscher Wert mit passendem Beitrag ist ein Wertfehler, kein Rechenfehler
  const beitragPasst = n[1] === n[0] * 16 && n[3] === n[2];
  if (wertFalsch.length > 0) {
    const ziffern = wertFalsch.map((i) => hex[i / 2]);
    return {
      richtig: false,
      fehlercode: "ziffernwert-falsch",
      hinweis: `${ziffern.length === 1 ? `Der Wert der Ziffer ${ziffern[0]} stimmt` : `Die Werte der Ziffern ${ziffern[0]} und ${ziffern[1]} stimmen`} noch nicht. Schau in der Tafel nach.${beitragPasst ? " Dein Beitrag passt zu deinem Wert." : ""}`,
    };
  }
  if (n[1] !== soll[1] || n[3] !== soll[3]) {
    if (n[1] === soll[0] && n[3] === soll[2] * 16 && soll[0] !== 0 && soll[2] !== 0)
      return { richtig: false, fehlercode: "gewicht-vertauscht", hinweis: "Die rechte Ziffer ist die kleine Stelle. Links zählt 16, rechts 1." };
    if (n[1] === soll[0] && soll[0] !== 0)
      return { richtig: false, fehlercode: "gewicht-vergessen", hinweis: "Die linke Ziffer steht an der 16er-Stelle. Sie zählt 16 mal so viel." };
    return { richtig: false, fehlercode: "beitrag-falsch", hinweis: "Dein Beitrag passt noch nicht zu deinem Wert. Multipliziere noch einmal." };
  }
  if (a.summe && normalisiere(summe) !== String(zahl)) {
    if (normalisiere(summe) === String(soll[0] + soll[2]))
      return { richtig: false, fehlercode: "summe-quersumme", hinweis: "Du hast die beiden Werte addiert. Addiere die Beiträge." };
    return { richtig: false, fehlercode: "summe-falsch", hinweis: "Die Beiträge stimmen. Addiere sie noch einmal zur Dezimalzahl." };
  }
  return ok;
}

export function pruefeRStellen(a: AufgabeR, werte: readonly string[], summe = ""): Pruefung {
  if (a.basis === 16 && a.modus === "lesen") return pruefeHexLesen(a, werte, summe);
  const zahl = a.zahl ?? 0;
  const soll = stellenSoll(a);
  if (soll.some((_, i) => !(werte[i] ?? "").trim()))
    return { richtig: false, fehlercode: "zeilen-offen", hinweis: "Fülle zuerst alle Zeilen." };
  const falsch = soll.flatMap((wert, i) => (normalisiere(werte[i] ?? "") === wert ? [] : [i + 1]));
  if (falsch.length === 0) {
    if (a.summe && normalisiere(summe) !== String(zahl))
      return { richtig: false, fehlercode: "summe-falsch", hinweis: "Die Beiträge stimmen. Addiere sie noch einmal zur Dezimalzahl." };
    return ok;
  }
  return {
    richtig: false,
    fehlercode: "stelle-falsch",
    hinweis:
      falsch.length === 1
        ? `Zeile ${falsch[0]} stimmt noch nicht. Rechne die Stelle noch einmal.`
        : `Die Zeilen ${falsch.slice(0, -1).join(", ")} und ${falsch[falsch.length - 1]} stimmen noch nicht.`,
  };
}

/** R · RGB in Hex: erst alle drei Divisionswege, dann der gemeinsame Hex-Code. */
export function pruefeRFarben(
  a: AufgabeR,
  rechen: readonly { zeilenFertig: boolean }[],
  ergebnis: string,
): Pruefung {
  if (!rechen.every((r) => r.zeilenFertig))
    return { richtig: false, fehlercode: "zeilen-offen", hinweis: "Rechne alle drei Farbkanäle bis zum Quotienten 0." };
  const rgb = a.rgb ?? [0, 0, 0];
  const soll = `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
  if (ohneHexPraefix(normalisiere(ergebnis)) === soll.slice(1) || normalisiere(ergebnis) === soll) return ok;
  return {
    richtig: false,
    fehlercode: "hexcode-falsch",
    hinweis: "Lies die drei Restketten von unten nach oben und setze sie in der Reihenfolge Rot, Grün, Blau zusammen.",
  };
}

export function pruefeB(a: AufgabeB, antworten: readonly string[]): Pruefung {
  if (a.loesung.some((_, i) => !antworten[i])) return { richtig: false, fehlercode: "unvollstaendig", hinweis: "Fülle zuerst alle Lücken." };
  const falsche = a.loesung.flatMap((w, i) => (antworten[i] !== w ? [i + 1] : []));
  if (falsche.length === 0) return ok;
  return {
    richtig: false,
    fehlercode: "luecke-falsch",
    hinweis:
      falsche.length === 1
        ? `Lücke ${falsche[0]} passt noch nicht. Lies den Satz noch einmal.`
        : `Die Lücken ${falsche.slice(0, -1).join(", ")} und ${falsche[falsche.length - 1]} passen noch nicht. Lies den Satz noch einmal.`,
  };
}

export const luckenErgebnis = (a: AufgabeB, antworten: readonly string[]): boolean[] => a.loesung.map((w, i) => antworten[i] === w);

// ---------------------------------------------------------------------------
// S mit mehreren richtigen Antworten

/**
 * Mehrfachauswahl: genau die richtigen Optionen müssen gewählt sein. Die Rückmeldung sagt, ob etwas fehlt oder zu viel
 * gewählt ist, nicht welche Option (sonst ließe sich die Lösung durch Ausprobieren finden). Eine falsche Option mit eigenem
 * Hinweis meldet ihren Denkfehler.
 */
export function pruefeSMehrfach(a: AufgabeS, gewaehlt: readonly string[] | undefined): Pruefung {
  const soll = new Set(a.richtigMehrere ?? [a.richtig]);
  const ist = new Set(gewaehlt ?? []);
  if (ist.size === 0) return { richtig: false, fehlercode: "keine-auswahl", hinweis: "Wähle mindestens eine Antwort." };
  const fehlt = [...soll].filter((id) => !ist.has(id)).length;
  const zuViel = [...ist].filter((id) => !soll.has(id));
  if (fehlt === 0 && zuViel.length === 0) return ok;
  const mitHinweis = zuViel.map((id) => a.optionen.find((o) => o.id === id)).find((o) => o?.hinweis);
  if (fehlt > 0 && zuViel.length > 0)
    return {
      richtig: false,
      fehlercode: mitHinweis?.fehlercode ?? "auswahl-gemischt",
      hinweis: mitHinweis?.hinweis ?? "Etwas Richtiges fehlt noch, und etwas Gewähltes gehört nicht dazu. Prüfe jede Antwort einzeln.",
    };
  if (fehlt > 0)
    return {
      richtig: false,
      fehlercode: "auswahl-zu-wenig",
      hinweis: a.hinweis ?? "Es fehlt noch mindestens eine richtige Antwort. Prüfe auch die Antworten, die du nicht gewählt hast.",
    };
  return {
    richtig: false,
    fehlercode: mitHinweis?.fehlercode ?? "auswahl-zu-viel",
    hinweis: mitHinweis?.hinweis ?? "Eine deiner Antworten gehört nicht dazu. Prüfe jede gewählte Antwort noch einmal.",
  };
}

// ---------------------------------------------------------------------------
// O: Reihenfolge

/** Wie viele Karten von vorn schon an der richtigen Stelle stehen */
export function reihenfolgeRichtigBis(a: AufgabeO, ordnung: readonly string[]): number {
  let n = 0;
  while (n < a.loesung.length && ordnung[n] === a.loesung[n]) n++;
  return n;
}

/**
 * Reihenfolge: Der Hinweis nennt die erste falsche Stelle, nicht die richtige Karte dafür. Alle davor stehen richtig,
 * danach kann es durcheinander sein.
 */
export function pruefeO(a: AufgabeO, ordnung: readonly string[] | undefined): Pruefung {
  const ist = ordnung ?? [];
  if (ist.length !== a.loesung.length || new Set(ist).size !== ist.length)
    return { richtig: false, fehlercode: "unvollstaendig", hinweis: "Bring zuerst alle Karten in eine Reihenfolge." };
  const bis = reihenfolgeRichtigBis(a, ist);
  if (bis === a.loesung.length) return ok;
  const hinweis =
    bis === 0
      ? "Schon die erste Karte steht nicht an der richtigen Stelle. Überlege, womit es anfängt."
      : bis === 1
        ? "Die erste Karte steht richtig. Die zweite Stelle stimmt noch nicht."
        : `Die ersten ${bis} Karten stehen richtig. Die Karte an Stelle ${bis + 1} stimmt noch nicht.`;
  return { richtig: false, fehlercode: bis === 0 ? "reihenfolge-anfang" : "reihenfolge-falsch", hinweis: a.hinweis ? `${hinweis} ${a.hinweis}` : hinweis };
}

// ---------------------------------------------------------------------------
// K: Tabelle ausfüllen

/** Schlüssel einer Zelle in den Eingaben: „Zeile-Spalte“, beide ab 0 */
export const zellenSchluessel = (zeile: number, spalte: number): string => `${zeile}-${spalte}`;

export const istEingabeZelle = (zelle: KZelle): zelle is Exclude<KZelle, string> => typeof zelle !== "string";

/** Alle Eingabezellen in Leserichtung: Schlüssel und erlaubte Antworten */
export function eingabeZellen(a: AufgabeK): { schluessel: string; zeile: number; spalte: number; erwartet: readonly string[] }[] {
  const liste: { schluessel: string; zeile: number; spalte: number; erwartet: readonly string[] }[] = [];
  a.zeilen.forEach((zeile, z) =>
    zeile.forEach((zelle, s) => {
      if (istEingabeZelle(zelle)) liste.push({ schluessel: zellenSchluessel(z, s), zeile: z, spalte: s, erwartet: zelle.erwartet });
    }),
  );
  return liste;
}

/**
 * Eine Zelleneingabe vergleichbar machen: ohne Leerraum, Großbuchstaben, Anführungszeichen vereinheitlicht, Dezimalkomma
 * wie Punkt, Minuszeichen wie Bindestrich. So zählen „ 3,5“, „3.5“ und „+3.5“ gleich.
 */
export function zelleNormal(text: string): string {
  const roh = normalisiere(String(text ?? ""))
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/["\u201C\u201D\u201E\u2018\u2019]/g, "'");
  return /^[+-]?\d+,\d+$/.test(roh) ? roh.replace(",", ".").replace(/^\+/, "") : roh.replace(/^\+(?=\d)/, "");
}

/** Welche Eingabezellen stimmen (Schlüssel → richtig). Leere Zellen zählen als falsch. */
export function zellenErgebnis(a: AufgabeK, zellen: Readonly<Record<string, string>>): Record<string, boolean> {
  return Object.fromEntries(
    eingabeZellen(a).map((z) => {
      const ist = zelleNormal(zellen[z.schluessel] ?? "");
      return [z.schluessel, ist !== "" && z.erwartet.some((e) => zelleNormal(e) === ist)];
    }),
  );
}

/** Tabelle ausfüllen: erst alle Zellen gefüllt, dann je Zelle verglichen. Die falschen Zellen markiert die Ansicht. */
export function pruefeK(a: AufgabeK, zellen: Readonly<Record<string, string>> | undefined): Pruefung {
  const eingaben = zellen ?? {};
  const alle = eingabeZellen(a);
  if (alle.some((z) => !(eingaben[z.schluessel] ?? "").trim()))
    return { richtig: false, fehlercode: "unvollstaendig", hinweis: "Fülle zuerst alle weißen Zellen aus." };
  const ergebnis = zellenErgebnis(a, eingaben);
  const richtige = alle.filter((z) => ergebnis[z.schluessel]).length;
  if (richtige === alle.length) return ok;
  const erste = alle.find((z) => !ergebnis[z.schluessel])!;
  const wo = a.kopf[erste.spalte] ? ` Die erste steht in Zeile ${erste.zeile + 1}, Spalte „${a.kopf[erste.spalte]}“.` : ` Die erste steht in Zeile ${erste.zeile + 1}.`;
  const rest = alle.length - richtige;
  return {
    richtig: false,
    fehlercode: "zelle-falsch",
    hinweis: `${rest === 1 ? "Eine Zelle stimmt" : `${rest} Zellen stimmen`} noch nicht, sie sind markiert.${wo}${a.hinweis ? ` ${a.hinweis}` : ""}`,
  };
}
