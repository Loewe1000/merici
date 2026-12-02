/**
 * Feinere Rückmeldung für die Hexadezimal-Übungen (HX1, HX2). Jede Funktion bekommt die Prüfung der Grundregeln
 * (`pruefen.ts`) und verbessert nur die Rückmeldung eines Fehlversuchs: Ob eine Antwort richtig ist, entscheidet
 * weiter allein `pruefen.ts`. Eine richtige Antwort und alle Aufgaben anderer Themen kommen unverändert zurück.
 * Die Fehlercodes sind stabil und ohne Zahlen (Auswertung der Lehrkraft).
 */
import type { Aufgabe, AufgabeB, AufgabeE, AufgabeF, AufgabeR, AufgabeT, AufgabeZ, Pruefung } from "./aufgaben";
import type { Eingaben } from "./zusammenfassung";
import { ZIFFERN, bitsZuZahl, restZiffern, vonBasis, zuBasis } from "./zahlen";
import { bitsNachHex, hexLesenDiagnose, hexNachDezimal } from "./hexLesenHilfe";
import { byteSchalter, rechenFehlerHinweis } from "./hexRechenHilfe";

const sauber = (text: string): string => String(text ?? "").trim().replace(/\s+/g, "").toUpperCase();
const ohnePraefix = (text: string): string => text.replace(/^(0X|#)(?=.)/, "");
const ohneNullen = (text: string): string => text.replace(/^0+(?=.)/, "");
const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/**
 * Ein Hex-Code mit zwei Stellen, der aus einer Dezimalzahl entstanden ist (hx2-hex-schreiben und das Ergebnis von
 * hx2-division-hex): typische Fehler beim Aufschreiben der Reste.
 */
function hexCode(zahl: number, eingabe: string, basis: Pruefung): Pruefung {
  const soll = zuBasis(zahl, 16, 2);
  const text = ohnePraefix(sauber(eingabe));
  if (!text) return basis;
  const q = Math.floor(zahl / 16);
  const r = zahl % 16;
  if (/[^0-9A-F]/.test(text))
    return nein("hex-zeichen", "Im Hex-System gibt es nur die Ziffern 0 bis 9 und die Buchstaben A bis F. Schreibe jede Stelle als ein Zeichen.");
  if (text === String(zahl)) return nein("noch-dezimal", "Das ist noch die Dezimalzahl. Teile sie durch 16 und schreibe die Reste als Hex-Ziffern.");
  if ((q >= 10 || r >= 10) && text === `${q}${r}`)
    return nein(
      "reste-als-zahl",
      `Du hast ${q} und ${r} einfach nebeneinander geschrieben. Jede Stelle hat nur ein Zeichen, ab 10 ist das ein Buchstabe. Welche deiner Zahlen ist größer als 9?`,
    );
  if (soll[0] !== soll[1] && text === `${soll[1]}${soll[0]}`)
    return nein("reste-umgekehrt", "Fast: Die beiden Ziffern stehen vertauscht. Der Quotient steht links, der Rest rechts.");
  if (text.length === 1 && ohneNullen(soll) === text) return nein("stelle-fehlt", "Fast: Ein Hex-Code hat hier immer zwei Stellen. Setze eine 0 davor.");
  if (text.length === 2) {
    const wert = vonBasis(text, 16);
    const probe = `Dein Code ${text} steht für ${wert}, gesucht ist ${zahl}.`;
    if (text[0] === soll[0]) return nein("rechte-ziffer-falsch", `Die linke Ziffer stimmt. Die rechte nicht: Sie ist der Rest der Division durch 16. ${probe}`);
    if (text[1] === soll[1]) return nein("linke-ziffer-falsch", `Die rechte Ziffer stimmt. Die linke nicht: Sie ist der Quotient der Division durch 16. ${probe}`);
    return nein("zeichen-falsch", `Keine der beiden Ziffern stimmt. Rechne die Division durch 16 noch einmal. ${probe}`);
  }
  return basis;
}

/** Hex-Byte → acht Bit (Eintippen). */
function hexByte(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  const hex = a.reiz[0]?.art === "text" ? sauber(a.reiz[0].text) : "";
  const soll = a.erwartet[0];
  if (hex.length !== 2 || soll?.length !== 8) return basis;
  const gruppen = String(eingabe ?? "").trim().split(/\s+/).filter(Boolean);
  const text = sauber(eingabe).replace(/^0B(?=[01])/, "");
  if (/[^01]/.test(text)) {
    if (/^[0-9A-F]+$/.test(text)) return nein("noch-hex", "Das sind noch Hex-Ziffern. Schreibe für jede Ziffer vier Bit, nur aus 0 und 1.");
    return nein("bit-zeichen", "Ein Bitmuster besteht nur aus 0 und 1. Prüfe, ob sich ein anderes Zeichen eingeschlichen hat (zum Beispiel ein O statt einer 0).");
  }
  if (gruppen.length === 2 && gruppen.some((g) => g.length < 4))
    return nein("stelle-fehlt", "Ein Viererblock hat immer vier Bit. Fülle vorne mit Nullen auf, zum Beispiel 0101 statt 101.");
  if (text.length !== 8) return basis;
  const [l, r] = [text.slice(0, 4), text.slice(4)];
  const [sl, sr] = [soll.slice(0, 4), soll.slice(4)];
  if (sl !== sr && l === sr && r === sl)
    return nein("bloecke-vertauscht", `Die beiden Viererblöcke stehen vertauscht. Die linke Ziffer ${hex[0]} ergibt den linken Block.`);
  const block = (b: string, seite: string, ziffer: string) =>
    `Dein ${seite} Block ${b} steht für ${ZIFFERN[parseInt(b, 2)]}, gesucht ist ${ziffer}.`;
  if (l === sl) return nein("rechter-block-falsch", `Der linke Block stimmt. ${block(r, "rechter", hex[1])}`);
  if (r === sr) return nein("linker-block-falsch", `Der rechte Block stimmt. ${block(l, "linker", hex[0])}`);
  return nein("beide-bloecke-falsch", `Beide Blöcke stimmen noch nicht. Wandle jede Hex-Ziffer einzeln um. ${block(l, "linker", hex[0])}`);
}

/** Zwei Viererblöcke zu einem Hex-Byte (geführte Tabelle). */
function viererbloecke(a: AufgabeR, werte: readonly string[], basis: Pruefung): Pruefung {
  if (basis.fehlercode !== "stelle-falsch" || a.zahl === undefined) return basis;
  const hex = zuBasis(a.zahl, 16, 2);
  const bin = zuBasis(a.zahl, 2, 8);
  const soll = [bin.slice(0, 4), bin.slice(4)];
  const ist = [0, 1].map((i) => sauber(werte[i] ?? ""));
  if (ist.some((w) => w.length > 0 && w.length < 4))
    return nein("stelle-fehlt", "Ein Viererblock hat immer vier Bit. Fülle vorne mit Nullen auf, zum Beispiel 0101 statt 101.");
  if (soll[0] !== soll[1] && ist[0] === soll[1] && ist[1] === soll[0])
    return nein("bloecke-vertauscht", "Die beiden Blöcke stehen vertauscht. Die linke Hex-Ziffer gehört in die obere Zeile.");
  const zeilen = [0, 1].flatMap((i) =>
    ist[i] === soll[i] ? [] : [`Zeile ${i + 1} (Hex-Ziffer ${hex[i]}) stimmt noch nicht, denn ${ist[i]} steht für ${ZIFFERN[parseInt(ist[i], 2)]}.`],
  );
  return nein("stelle-falsch", `${zeilen.join(" ")} Addiere die Stellenwerte 8, 4, 2 und 1 der Einsen.`);
}

/** Hex-Bytes den Bitmustern zuordnen. */
function zuordnen(a: AufgabeZ, paare: Readonly<Record<string, string>>, basis: Pruefung): Pruefung {
  if (basis.fehlercode !== "paar-falsch") return basis;
  const bitsVon = (id: string): string => {
    const anzeige = a.rechts.find((k) => k.id === id)?.anzeige;
    return anzeige?.art === "text" ? sauber(anzeige.text) : anzeige?.art === "bits" ? anzeige.bits.join("") : "";
  };
  const falsch = a.links.filter((k) => paare[k.id] !== a.loesung[k.id]);
  const richtige = a.links.length - falsch.length;
  let vertauscht = false;
  let halb = false;
  for (const k of falsch) {
    const soll = bitsVon(a.loesung[k.id]);
    const ist = bitsVon(paare[k.id]);
    if (soll.length !== 8 || ist.length !== 8) continue;
    if (ist === soll.slice(4) + soll.slice(0, 4)) vertauscht = true;
    else if (ist.slice(0, 4) === soll.slice(0, 4) || ist.slice(4) === soll.slice(4)) halb = true;
  }
  const zahl = `${richtige} von ${a.links.length} Zuordnungen stimmen.`;
  if (vertauscht)
    return nein("bloecke-vertauscht", `${zahl} Achte auf die Reihenfolge: Die linke Hex-Ziffer ergibt die ersten vier Bit, die rechte die letzten vier.`);
  if (halb) return nein("paar-falsch", `${zahl} Bei einem Byte stimmt nur ein Viererblock. Vergleiche immer beide Blöcke.`);
  return basis;
}

/** Eine Hex-Ziffer mit vier Schaltern einstellen. */
function hexziffer(a: AufgabeE, bits: readonly number[], basis: Pruefung): Pruefung {
  if (basis.richtig || a.ziel === undefined || !a.zielText || bits.length !== 4) return basis;
  const wert = bitsZuZahl(bits);
  const soll = zuBasis(a.ziel, 2, 4);
  const ist = bits.join("");
  const erste = [...ist].findIndex((b, i) => b !== soll[i]);
  if (erste < 0) return basis;
  const gewicht = 8 >> erste;
  const davor = [...soll].slice(0, erste).reduce((s, b, i) => s + Number(b) * (8 >> i), 0);
  const rest = a.ziel - davor;
  const frage =
    soll[erste] === "1"
      ? `Passt die ${gewicht} in ${rest}? Dann muss dieser Schalter an sein.`
      : `Die ${gewicht} passt nicht in ${rest}. Dieser Schalter muss aus sein.`;
  const deine = `Deine Schalter zeigen ${ist} = ${wert}${wert > 9 ? ` = ${ZIFFERN[wert]}` : ""}. Gesucht ist ${a.zielText}${a.zielText === String(a.ziel) ? "" : ` = ${a.ziel}`}.`;
  return { ...basis, hinweis: `${deine} Schalter ${erste + 1} von links: ${frage}` };
}

/** Lückentext: zwei Hex-Ziffern eines Bytes. */
function zweiZiffern(a: AufgabeB, luecken: readonly string[], basis: Pruefung): Pruefung {
  if (basis.fehlercode !== "luecke-falsch") return basis;
  const byte = a.teile.find((t): t is string => typeof t === "string" && /^[01]{4} ?[01]{4}$/.test(t));
  if (!byte) return basis;
  const bin = byte.replace(/\s+/g, "");
  const bloecke = [bin.slice(0, 4), bin.slice(4)];
  const soll = a.loesung;
  if (soll[0] !== soll[1] && luecken[0] === soll[1] && luecken[1] === soll[0])
    return nein("bloecke-vertauscht", "Fast: Die beiden Ziffern stehen vertauscht. Der linke Block ergibt die linke Ziffer.");
  const falsch = [0, 1].filter((i) => luecken[i] !== soll[i]);
  const saetze = falsch.map((i) => {
    const seite = i === 0 ? "linke" : "rechte";
    return `Der ${seite} Block ${bloecke[i]} ist noch nicht richtig umgerechnet. Zähle die Stellenwerte 8, 4, 2 und 1 seiner Einsen zusammen. Der Block ergibt ${parseInt(bloecke[i], 2)}. Welche Hex-Ziffer ist das?`;
  });
  return nein("luecke-falsch", saetze.join(" "));
}

/**
 * Fehler suchen in der Hex-Rechnung: Wer eine richtige Zeile antippt, bekommt ihre Probe gezeigt (so lernt er, selbst
 * nachzurechnen), wer das Ergebnis antippt, den Hinweis, ob es zu den gezeigten Resten passt. Die Fehlstelle verrät nichts.
 */
function divisionsFehler(a: AufgabeF, gewaehlt: number | undefined, basis: Pruefung): Pruefung {
  if (basis.richtig || gewaehlt === undefined || !a.zeilen || a.zahl === undefined) return basis;
  if (gewaehlt === a.zeilen.length) {
    // Das Ergebnis angetippt, obwohl es zu den gezeigten Resten passt
    if (a.ergebnis === restZiffern(a.zeilen)) return { ...basis, hinweis: "Das Ergebnis passt zu den Resten der Zeilen, von unten nach oben gelesen. Rechne die Zeilen nach, eine nach der anderen." };
    return basis;
  }
  const z = a.zeilen[gewaehlt];
  if (!z) return basis;
  const stimmt = z.quotient * z.divisor + z.rest === z.dividend && z.rest < z.divisor && (gewaehlt === 0 ? z.dividend === a.zahl : z.dividend === a.zeilen[gewaehlt - 1].quotient);
  if (!stimmt) return basis;
  const schluss = a.fehlerIndex === a.zeilen.length ? "Gehen alle Zeilen auf, liegt der Fehler im Ergebnis." : "Suche weiter.";
  return { ...basis, hinweis: `Zeile ${gewaehlt + 1} stimmt, die Probe geht auf:\n${z.quotient} · ${z.divisor} + ${z.rest} = ${z.dividend}\n${schluss}` };
}

/**
 * Verbessert die Rückmeldung einer falschen Antwort in den Hex-Übungen. Alles andere (andere Themen, richtige
 * Antworten, nicht erkannte Fehler) bleibt, wie `pruefen.ts` es meldet.
 */
export function hexDiagnose(a: Aufgabe, e: Eingaben, basis: Pruefung): Pruefung {
  if (basis.richtig) return basis;
  switch (a.id) {
    case "hx2-hex-schreiben":
      return a.format === "T" ? hexCode(parseInt(a.reiz[0]?.art === "text" ? a.reiz[0].text : "", 10), e.text ?? "", basis) : basis;
    case "hx2-division-hex":
      return a.format === "R" && a.zahl !== undefined && basis.fehlercode === "ergebnis-falsch" ? hexCode(a.zahl, e.rechen?.ergebnis ?? "", basis) : basis;
    case "hx1-hex-byte":
      return a.format === "T" ? hexByte(a, e.text ?? "", basis) : basis;
    case "hx1-viererbloecke":
      return a.format === "R" ? viererbloecke(a, e.stellenWerte ?? [], basis) : basis;
    case "hx1-hex-zuordnen":
      return a.format === "Z" ? zuordnen(a, e.paare ?? {}, basis) : basis;
    case "hx1-hexziffer-einstellen":
      return a.format === "E" ? hexziffer(a, e.bits ?? [], basis) : basis;
    case "hx1-byte-schalter":
      return a.format === "E" ? byteSchalter(a, e.bits ?? [], basis) : basis;
    case "hx3-rechenfehler":
      return a.format === "F" ? rechenFehlerHinweis(a, e.zeile, basis) : basis;
    case "kodier-luecken-hex-zwei-stellen":
      return a.format === "B" ? zweiZiffern(a, e.luecken ?? [], basis) : basis;
    case "hx2-division-fehler":
      return a.format === "F" ? divisionsFehler(a, e.zeile, basis) : basis;
    case "hx3-hex-stellenwerte":
    case "rg3-hex-zurueckrechnen":
      return a.format === "R" ? hexLesenDiagnose(a, e, basis) : basis;
    case "hx3-hex-nach-dezimal":
      return a.format === "T" ? hexNachDezimal(a, e.text ?? "", basis) : basis;
    case "hx1-bits-nach-hex":
      return a.format === "T" ? bitsNachHex(a, e.text ?? "", basis) : basis;
    default:
      return basis;
  }
}

/**
 * Programm hx2-programm-hex: ergänzt die Meldung der Kurs-Engine um den Hinweis, der im Auftrag fehlt (ganzzahlig
 * teilen, immer zwei Stellen). Andere Programme bleiben unverändert.
 */
export function hexProgrammHinweis(aufgabeId: string, meldung: string): string {
  if (aufgabeId !== "hx2-programm-hex") return meldung;
  if (/ganze Zahl/.test(meldung))
    return `${meldung} Tipp: Mit / entsteht eine Kommazahl. Ganzzahlig teilen geht so: (zahl - zahl % 16) / 16.`;
  const gezeigt = /Sie zeigt „([^“]*)“/.exec(meldung)?.[1];
  if (gezeigt === "nichts") return `${meldung} Benutze gib_aus(), damit etwas in der Ausgabe steht.`;
  if (gezeigt !== undefined && gezeigt.length !== 2) return `${meldung} Der Hex-Code hat immer zwei Stellen, auch bei kleinen Zahlen (7 wird zu 07).`;
  return meldung;
}
